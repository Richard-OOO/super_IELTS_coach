import { useEffect, useRef } from 'react';
import type { MutableRefObject } from 'react';
import type { ConnectionState } from '../types/ielts';

interface AcousticWaveformProps {
  connectionState: ConnectionState;
  micLevelRef: MutableRefObject<number>;
  examinerLevelRef: MutableRefObject<number>;
}

export function AcousticWaveform({
  connectionState,
  micLevelRef,
  examinerLevelRef,
}: AcousticWaveformProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const stateRef = useRef<ConnectionState>(connectionState);

  useEffect(() => {
    stateRef.current = connectionState;
  }, [connectionState]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animId = 0;
    const barCount = 44;
    const smoothed = new Float32Array(barCount).fill(0.08);
    let phase = 0;

    const draw = () => {
      const dpr = window.devicePixelRatio || 1;
      const width = canvas.clientWidth;
      const height = canvas.clientHeight;
      if (canvas.width !== Math.floor(width * dpr) || canvas.height !== Math.floor(height * dpr)) {
        canvas.width = Math.floor(width * dpr);
        canvas.height = Math.floor(height * dpr);
      }

      ctx.save();
      ctx.scale(dpr, dpr);
      ctx.clearRect(0, 0, width, height);

      const currentState = stateRef.current;
      const isExaminer = currentState === 'examiner_speaking';
      const isListening = currentState === 'listening';
      const isConnecting = currentState === 'connecting';

      const activeLevel = isExaminer
        ? Math.max(examinerLevelRef.current, 0.28)
        : isListening
          ? Math.max(micLevelRef.current, 0.14)
          : isConnecting
            ? 0.2
            : 0.06;

      phase += isExaminer ? 0.14 : isListening ? 0.09 : 0.03;

      const centerY = height / 2;
      const gap = width / barCount;
      const barWidth = Math.max(2.5, Math.min(4.5, gap * 0.45));

      const barColor = isExaminer
        ? '#B91C1C'
        : isListening
          ? '#1E3A8A'
          : isConnecting
            ? '#475569'
            : '#CBD5E1';

      ctx.fillStyle = barColor;

      for (let i = 0; i < barCount; i++) {
        const norm = (i / (barCount - 1)) * 2 - 1; // -1 to 1
        const envelope = Math.exp(-norm * norm * 2.4);
        const wave =
          Math.abs(Math.sin(phase + i * 0.42)) * 0.6 +
          Math.abs(Math.cos(phase * 0.7 - i * 0.28)) * 0.4;
        const target = Math.max(0.07, activeLevel * envelope * (0.45 + wave * 0.9));
        smoothed[i] += (target - smoothed[i]) * 0.22;

        const barHeight = Math.max(4, smoothed[i] * (height - 14));
        const x = i * gap + (gap - barWidth) / 2;
        const y = centerY - barHeight / 2;

        ctx.beginPath();
        ctx.roundRect(x, y, barWidth, barHeight, 2);
        ctx.fill();
      }

      ctx.restore();
      animId = window.requestAnimationFrame(draw);
    };

    animId = window.requestAnimationFrame(draw);
    return () => {
      window.cancelAnimationFrame(animId);
    };
  }, [examinerLevelRef, micLevelRef]);

  return (
    <div
      data-testid="acoustic-waveform"
      data-state={connectionState}
      className="w-full h-20 rounded-lg bg-[#F8FAFC] border border-[#E2E8F0] px-3 py-2 flex items-center"
    >
      <canvas
        ref={canvasRef}
        aria-label="实时语音声波监测"
        className="w-full h-full block"
      />
    </div>
  );
}
