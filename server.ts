import 'dotenv/config';
import express from 'express';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { WebSocket, WebSocketServer } from 'ws';
import { LiveServerMessage, Modality } from '@google/genai';
import {
  evaluateSpeakingSession,
  liveAi,
  parseRawTopicBankWithGemini,
} from './server/gemini';
import { buildExaminerSystemInstruction } from './src/data/ieltsRubricSkill';
import type {
  ExamPart,
  ExaminerVoice,
  IeltsTopic,
  SpeechMetrics,
  StrictnessMode,
  TranscriptMessage,
} from './src/types/ielts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const PORT = Number(process.env.PORT || 3000);

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '2mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({
      status: 'ok',
      liveModel: 'gemini-4-live',
      evaluatorModel: 'gemini-4-hydrogen',
      hasApiKey: Boolean(process.env.GEMINI_API_KEY),
    });
  });

  app.post('/api/topics/parse', async (req, res) => {
    try {
      const { rawText } = req.body as { rawText?: string };
      if (!rawText || rawText.trim().length < 15) {
        res.status(400).json({
          error: '请粘贴至少 15 个字符的题库文本或题目列表。',
        });
        return;
      }
      const parsed = await parseRawTopicBankWithGemini(rawText);
      res.json(parsed);
    } catch (err) {
      const message =
        err instanceof Error ? err.message : '题库智能解析失败，请稍后重试。';
      console.error('[POST /api/topics/parse] error:', message);
      res.status(500).json({ error: message });
    }
  });

  app.post('/api/evaluate', async (req, res) => {
    try {
      const {
        part,
        topic,
        transcript,
        speechMetrics,
        durationSeconds,
        strictness,
      } = req.body as {
        part: ExamPart;
        topic: IeltsTopic;
        transcript: TranscriptMessage[];
        speechMetrics: SpeechMetrics;
        durationSeconds: number;
        strictness: StrictnessMode;
      };

      if (!Array.isArray(transcript) || transcript.length === 0) {
        res.status(400).json({
          error: '请至少完成一轮口语作答后再生成雅思评分报告。',
        });
        return;
      }

      const candidateHasSpeech = transcript.some(
        (m) => m.role === 'candidate' && m.text.trim().length > 0
      );
      if (!candidateHasSpeech) {
        res.status(400).json({
          error: '未检测到考生作答内容，请先开口回答或输入英文作答内容。',
        });
        return;
      }

      const report = await evaluateSpeakingSession({
        part: part ?? 'part1',
        topic,
        transcript,
        speechMetrics,
        durationSeconds: Number(durationSeconds || 60),
        strictness: strictness ?? 'standard',
      });

      res.json({ report });
    } catch (err) {
      const message =
        err instanceof Error ? err.message : '评估服务暂时不可用，请稍后重试。';
      console.error('[POST /api/evaluate] error:', message);
      res.status(500).json({ error: message });
    }
  });

  const server = http.createServer(app);

  // WebSocket bridge for Gemini 4 Live real-time bidirectional voice examiner
  const wss = new WebSocketServer({ server, path: '/api/live' });

  wss.on('connection', (clientWs: WebSocket) => {
    let liveSessionPromise: ReturnType<typeof liveAi.live.connect> | null =
      null;
    let isClosed = false;

    const safeSend = (payload: Record<string, unknown>) => {
      if (clientWs.readyState === WebSocket.OPEN) {
        clientWs.send(JSON.stringify(payload));
      }
    };

    const closeLiveSession = async () => {
      if (!liveSessionPromise) return;
      const promiseRef = liveSessionPromise;
      liveSessionPromise = null;
      try {
        const session = await promiseRef;
        session.close();
      } catch {
        // Session may already be closed
      }
    };

    clientWs.on('message', async (raw) => {
      let msg: {
        type?: string;
        part?: ExamPart;
        topic?: IeltsTopic;
        voiceName?: ExaminerVoice;
        targetBand?: string;
        strictness?: StrictnessMode;
        audio?: string;
        text?: string;
      };

      try {
        msg = JSON.parse(raw.toString());
      } catch {
        safeSend({ type: 'error', message: 'Invalid WebSocket payload.' });
        return;
      }

      if (msg.type === 'setup') {
        if (!process.env.GEMINI_API_KEY) {
          safeSend({
            type: 'error',
            message:
              '服务器未检测到 GEMINI_API_KEY，请在 AI Studio Settings > Secrets 中确认密钥配置。',
          });
          return;
        }

        await closeLiveSession();

        const part = msg.part ?? 'part1';
        const topic = msg.topic;
        const voiceName = msg.voiceName ?? 'Zephyr';
        const targetBand = msg.targetBand ?? 'Band 7.5';
        const strictness = msg.strictness ?? 'standard';

        if (!topic) {
          safeSend({ type: 'error', message: '缺少当前练习题目配置。' });
          return;
        }

        const systemInstruction = buildExaminerSystemInstruction({
          part,
          topic,
          targetBand,
          strictness,
        });

        try {
          liveSessionPromise = liveAi.live.connect({
            model: 'gemini-4-live',
            config: {
              responseModalities: [Modality.AUDIO],
              speechConfig: {
                voiceConfig: {
                  prebuiltVoiceConfig: { voiceName },
                },
              },
              inputAudioTranscription: {},
              outputAudioTranscription: {},
              systemInstruction,
            },
            callbacks: {
              onopen: () => {
                if (!isClosed) {
                  safeSend({ type: 'ready', voiceName, model: 'gemini-4-live' });
                }
              },
              onmessage: (liveMessage: LiveServerMessage) => {
                if (isClosed) return;
                const serverContent = liveMessage.serverContent;

                if (serverContent?.inputTranscription?.text) {
                  safeSend({
                    type: 'input_transcript',
                    text: serverContent.inputTranscription.text,
                  });
                }

                if (serverContent?.outputTranscription?.text) {
                  safeSend({
                    type: 'output_transcript',
                    text: serverContent.outputTranscription.text,
                  });
                }

                for (const partItem of serverContent?.modelTurn?.parts ?? []) {
                  if (partItem.inlineData?.data) {
                    safeSend({
                      type: 'audio',
                      data: partItem.inlineData.data,
                    });
                  }
                }

                if (serverContent?.interrupted) {
                  safeSend({ type: 'interrupted' });
                }

                if (serverContent?.turnComplete) {
                  safeSend({ type: 'turn_complete' });
                }
              },
              onerror: (event) => {
                const errText =
                  event instanceof Error
                    ? event.message
                    : 'Gemini 4 Live 连接发生异常，请重试。';
                console.error('[Gemini Live] error:', errText);
                safeSend({ type: 'error', message: errText });
              },
              onclose: () => {
                if (!isClosed) {
                  safeSend({ type: 'closed' });
                }
              },
            },
          });

          const session = await liveSessionPromise;
          // Prompt examiner to open the IELTS room naturally right after setup
          session.sendRealtimeInput({
            text: 'Please greet the candidate briefly as a certified IELTS Speaking examiner and ask your opening question for this topic.',
          });
        } catch (err) {
          const errMsg =
            err instanceof Error
              ? err.message
              : '无法连接 Gemini 4 Live 实时语音服务。';
          console.error('[Gemini Live] connect failed:', errMsg);
          safeSend({ type: 'error', message: errMsg });
          liveSessionPromise = null;
        }
        return;
      }

      if (msg.type === 'audio' && msg.audio && liveSessionPromise) {
        try {
          const session = await liveSessionPromise;
          session.sendRealtimeInput({
            audio: {
              data: msg.audio,
              mimeType: 'audio/pcm;rate=16000',
            },
          });
        } catch (err) {
          console.error('[Gemini Live] audio send error:', err);
        }
        return;
      }

      if (msg.type === 'text' && msg.text && liveSessionPromise) {
        try {
          const session = await liveSessionPromise;
          session.sendRealtimeInput({ text: msg.text });
        } catch (err) {
          console.error('[Gemini Live] text send error:', err);
          safeSend({ type: 'error', message: '发送文字回复失败，请检查连接状态。' });
        }
        return;
      }

      if (msg.type === 'stop') {
        await closeLiveSession();
        safeSend({ type: 'closed' });
      }
    });

    clientWs.on('close', () => {
      isClosed = true;
      void closeLiveSession();
    });
  });

  if (process.env.NODE_ENV === 'production') {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  } else {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  server.listen(PORT, '0.0.0.0', () => {
    console.log(
      `BandCraft IELTS Speaking Studio running at http://localhost:${PORT}`
    );
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
