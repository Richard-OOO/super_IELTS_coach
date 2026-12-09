import { useCallback, useEffect, useRef, useState } from 'react';
import {
  downsampleBuffer,
  float32ToPcm16Base64,
  pcm16Base64ToFloat32,
} from '../utils/audioPcm';
import type {
  ConnectionState,
  ExamPart,
  ExaminerVoice,
  IeltsTopic,
  StrictnessMode,
  TranscriptMessage,
} from '../types/ielts';

interface StartSessionOptions {
  part: ExamPart;
  topic: IeltsTopic;
  voiceName: ExaminerVoice;
  targetBand: string;
  strictness: StrictnessMode;
}

export function useGeminiLiveSession() {
  const [connectionState, setConnectionState] =
    useState<ConnectionState>('idle');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isMuted, setIsMuted] = useState(false);
  const [micAvailable, setMicAvailable] = useState(true);
  const [transcript, setTranscript] = useState<TranscriptMessage[]>([]);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);

  // Audio level refs (0..1) read by requestAnimationFrame canvas without re-rendering React at 60Hz
  const micLevelRef = useRef(0);
  const examinerLevelRef = useRef(0);

  const wsRef = useRef<WebSocket | null>(null);
  const inputCtxRef = useRef<AudioContext | null>(null);
  const outputCtxRef = useRef<AudioContext | null>(null);
  const mediaStreamRef = useRef<MediaStream | null>(null);
  const processorRef = useRef<ScriptProcessorNode | null>(null);
  const nextStartTimeRef = useRef<number>(0);
  const activeSourcesRef = useRef<Set<AudioBufferSourceNode>>(new Set());
  const isMutedRef = useRef(false);
  const activePartRef = useRef<ExamPart>('part1');
  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    isMutedRef.current = isMuted;
  }, [isMuted]);

  const stopScheduledAudio = useCallback(() => {
    for (const source of activeSourcesRef.current) {
      try {
        source.stop();
      } catch {
        // Ignore already stopped sources
      }
    }
    activeSourcesRef.current.clear();
    if (outputCtxRef.current) {
      nextStartTimeRef.current = outputCtxRef.current.currentTime;
    } else {
      nextStartTimeRef.current = 0;
    }
    examinerLevelRef.current = 0;
  }, []);

  const appendOrMergeTranscript = useCallback(
    (role: 'examiner' | 'candidate', chunk: string) => {
      const cleaned = chunk;
      if (!cleaned.trim()) return;

      setTranscript((prev) => {
        const last = prev[prev.length - 1];
        if (last && last.role === role) {
          const needsSpace =
            !last.text.endsWith(' ') &&
            !cleaned.startsWith(' ') &&
            !/^[.,!?;:']/.test(cleaned);
          const merged = `${last.text}${needsSpace ? ' ' : ''}${cleaned}`;
          return [
            ...prev.slice(0, -1),
            { ...last, text: merged, timestamp: Date.now() },
          ];
        }
        return [
          ...prev,
          {
            id: `${role}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
            role,
            text: cleaned.trimStart(),
            timestamp: Date.now(),
            part: activePartRef.current,
          },
        ];
      });
    },
    []
  );

  const playPcm24kChunk = useCallback((base64Pcm: string) => {
    if (!outputCtxRef.current) {
      outputCtxRef.current = new AudioContext({ sampleRate: 24000 });
    }
    const ctx = outputCtxRef.current;
    if (ctx.state === 'suspended') {
      void ctx.resume();
    }

    const float32 = pcm16Base64ToFloat32(base64Pcm);
    if (float32.length === 0) return;

    // Compute RMS amplitude for examiner waveform visualization
    let sumSq = 0;
    for (let i = 0; i < float32.length; i++) {
      sumSq += float32[i] * float32[i];
    }
    const rms = Math.sqrt(sumSq / float32.length);
    examinerLevelRef.current = Math.min(1, rms * 4.5);

    const buffer = ctx.createBuffer(1, float32.length, 24000);
    buffer.getChannelData(0).set(float32);

    const source = ctx.createBufferSource();
    source.buffer = buffer;
    source.connect(ctx.destination);

    const now = ctx.currentTime;
    const startAt = Math.max(now + 0.015, nextStartTimeRef.current);
    source.start(startAt);
    nextStartTimeRef.current = startAt + buffer.duration;

    activeSourcesRef.current.add(source);
    setConnectionState('examiner_speaking');

    source.onended = () => {
      activeSourcesRef.current.delete(source);
      if (activeSourcesRef.current.size === 0) {
        examinerLevelRef.current = 0;
        setConnectionState((prev) =>
          prev === 'examiner_speaking' ? 'listening' : prev
        );
      }
    };
  }, []);

  const cleanupResources = useCallback(() => {
    if (timerRef.current !== null) {
      window.clearInterval(timerRef.current);
      timerRef.current = null;
    }

    stopScheduledAudio();

    if (processorRef.current) {
      processorRef.current.onaudioprocess = null;
      processorRef.current.disconnect();
      processorRef.current = null;
    }

    if (mediaStreamRef.current) {
      for (const track of mediaStreamRef.current.getTracks()) {
        track.stop();
      }
      mediaStreamRef.current = null;
    }

    if (inputCtxRef.current) {
      void inputCtxRef.current.close();
      inputCtxRef.current = null;
    }

    if (outputCtxRef.current) {
      void outputCtxRef.current.close();
      outputCtxRef.current = null;
    }

    if (wsRef.current) {
      if (wsRef.current.readyState === WebSocket.OPEN) {
        wsRef.current.send(JSON.stringify({ type: 'stop' }));
      }
      wsRef.current.close();
      wsRef.current = null;
    }

    micLevelRef.current = 0;
    examinerLevelRef.current = 0;
  }, [stopScheduledAudio]);

  const disconnect = useCallback(() => {
    cleanupResources();
    setConnectionState('idle');
  }, [cleanupResources]);

  const startSession = useCallback(
    async (options: StartSessionOptions) => {
      cleanupResources();
      setErrorMessage(null);
      setConnectionState('connecting');
      setElapsedSeconds(0);
      setIsMuted(false);
      isMutedRef.current = false;
      activePartRef.current = options.part;

      // Initialize 24kHz output playback AudioContext inside user gesture
      outputCtxRef.current = new AudioContext({ sampleRate: 24000 });
      nextStartTimeRef.current = outputCtxRef.current.currentTime;

      // Request microphone stream (degrade gracefully to text-turn mode if mic unavailable)
      let stream: MediaStream | null = null;
      try {
        if (navigator.mediaDevices?.getUserMedia) {
          stream = await navigator.mediaDevices.getUserMedia({
            audio: {
              echoCancellation: true,
              noiseSuppression: true,
              autoGainControl: true,
              channelCount: 1,
            },
          });
          setMicAvailable(true);
        } else {
          setMicAvailable(false);
        }
      } catch {
        setMicAvailable(false);
      }

      const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
      const ws = new WebSocket(`${protocol}//${window.location.host}/api/live`);
      wsRef.current = ws;

      ws.onopen = () => {
        ws.send(
          JSON.stringify({
            type: 'setup',
            part: options.part,
            topic: options.topic,
            voiceName: options.voiceName,
            targetBand: options.targetBand,
            strictness: options.strictness,
          })
        );
      };

      ws.onmessage = (event) => {
        try {
          const msg = JSON.parse(event.data as string);
          if (msg.type === 'ready') {
            setConnectionState('listening');
            if (timerRef.current === null) {
              timerRef.current = window.setInterval(() => {
                setElapsedSeconds((s) => s + 1);
              }, 1000);
            }

            if (stream) {
              mediaStreamRef.current = stream;
              const inputCtx = new AudioContext({ sampleRate: 16000 });
              inputCtxRef.current = inputCtx;
              const source = inputCtx.createMediaStreamSource(stream);
              const processor = inputCtx.createScriptProcessor(4096, 1, 1);
              processorRef.current = processor;

              processor.onaudioprocess = (audioEvent) => {
                if (
                  isMutedRef.current ||
                  ws.readyState !== WebSocket.OPEN
                ) {
                  micLevelRef.current = 0;
                  return;
                }
                const rawChannel = audioEvent.inputBuffer.getChannelData(0);

                // Compute mic RMS for live waveform canvas
                let sumSq = 0;
                for (let i = 0; i < rawChannel.length; i++) {
                  sumSq += rawChannel[i] * rawChannel[i];
                }
                micLevelRef.current = Math.min(
                  1,
                  Math.sqrt(sumSq / rawChannel.length) * 6
                );

                const resampled = downsampleBuffer(
                  rawChannel,
                  inputCtx.sampleRate,
                  16000
                );
                const base64 = float32ToPcm16Base64(resampled);
                ws.send(JSON.stringify({ type: 'audio', audio: base64 }));
              };

              source.connect(processor);
              processor.connect(inputCtx.destination);
            }
          } else if (msg.type === 'audio' && msg.data) {
            playPcm24kChunk(msg.data);
          } else if (msg.type === 'input_transcript' && msg.text) {
            appendOrMergeTranscript('candidate', msg.text);
          } else if (msg.type === 'output_transcript' && msg.text) {
            appendOrMergeTranscript('examiner', msg.text);
          } else if (msg.type === 'interrupted') {
            stopScheduledAudio();
            setConnectionState('listening');
          } else if (msg.type === 'error') {
            setErrorMessage(msg.message || '语音考官连接异常');
            setConnectionState('error');
          } else if (msg.type === 'closed') {
            setConnectionState('idle');
          }
        } catch {
          // Ignore malformed frame
        }
      };

      ws.onerror = () => {
        setErrorMessage('WebSocket 连接中断，请确认服务已启动后重试。');
        setConnectionState('error');
      };

      ws.onclose = () => {
        if (timerRef.current !== null) {
          window.clearInterval(timerRef.current);
          timerRef.current = null;
        }
        setConnectionState((prev) => (prev === 'error' ? 'error' : 'idle'));
      };
    },
    [
      appendOrMergeTranscript,
      cleanupResources,
      playPcm24kChunk,
      stopScheduledAudio,
    ]
  );

  const sendTextTurn = useCallback(
    (text: string) => {
      const trimmed = text.trim();
      if (!trimmed) return;
      appendOrMergeTranscript('candidate', trimmed);
      if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
        wsRef.current.send(JSON.stringify({ type: 'text', text: trimmed }));
      }
    },
    [appendOrMergeTranscript]
  );

  const resetTranscript = useCallback(() => {
    setTranscript([]);
    setElapsedSeconds(0);
    setErrorMessage(null);
  }, []);

  const toggleMute = useCallback(() => {
    setIsMuted((prev) => !prev);
  }, []);

  useEffect(() => {
    return () => {
      cleanupResources();
    };
  }, [cleanupResources]);

  return {
    connectionState,
    errorMessage,
    isMuted,
    micAvailable,
    transcript,
    elapsedSeconds,
    micLevelRef,
    examinerLevelRef,
    startSession,
    disconnect,
    sendTextTurn,
    resetTranscript,
    toggleMute,
    setTranscript,
  };
}
