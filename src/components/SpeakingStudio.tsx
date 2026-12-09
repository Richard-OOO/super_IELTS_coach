import { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  BookOpen,
  CheckCircle2,
  Clock,
  FileCheck2,
  Loader2,
  Mic,
  MicOff,
  PhoneOff,
  Play,
  RotateCcw,
  Send,
  Volume2,
} from 'lucide-react';
import { AcousticWaveform } from './AcousticWaveform';
import { STRICTNESS_PROFILES } from '../data/ieltsRubricSkill';
import { analyzeSpeechMetrics, formatTimer } from '../utils/ieltsScoring';
import type {
  ConnectionState,
  ExamPart,
  ExaminerVoice,
  IeltsTopic,
  StrictnessMode,
  TranscriptMessage,
} from '../types/ielts';
import type { MutableRefObject } from 'react';

interface SpeakingStudioProps {
  part: ExamPart;
  onPartChange: (part: ExamPart) => void;
  topic: IeltsTopic;
  onOpenTopicBank: () => void;
  voiceName: ExaminerVoice;
  onVoiceChange: (voice: ExaminerVoice) => void;
  targetBand: string;
  onTargetBandChange: (band: string) => void;
  strictness: StrictnessMode;
  onOpenSkillView: () => void;
  connectionState: ConnectionState;
  errorMessage: string | null;
  isMuted: boolean;
  micAvailable: boolean;
  transcript: TranscriptMessage[];
  elapsedSeconds: number;
  micLevelRef: MutableRefObject<number>;
  examinerLevelRef: MutableRefObject<number>;
  onStartLive: () => void;
  onDisconnect: () => void;
  onToggleMute: () => void;
  onSendTextTurn: (text: string) => void;
  onResetTranscript: () => void;
  onLoadSampleAnswer: () => void;
  onEvaluate: () => void;
  isEvaluating: boolean;
  evalError: string | null;
}

const PART_TABS: Array<{ id: ExamPart; label: string; duration: string }> = [
  { id: 'part1', label: 'Part 1 日常问答', duration: '4–5m' },
  { id: 'part2', label: 'Part 2 话题陈述', duration: '1m+2m' },
  { id: 'part3', label: 'Part 3 深度探讨', duration: '4–5m' },
  { id: 'full', label: '全真模考', duration: '11–14m' },
];

const VOICE_OPTIONS: Array<{ id: ExaminerVoice; label: string }> = [
  { id: 'Zephyr', label: 'Zephyr · 沉稳英式男考官' },
  { id: 'Kore', label: 'Kore · 清晰英式女考官' },
  { id: 'Puck', label: 'Puck · 温和互动考官' },
  { id: 'Charon', label: 'Charon · 学术严谨考官' },
];

const TARGET_BANDS = ['Band 6.5', 'Band 7.0', 'Band 7.5', 'Band 8.0+'];

export function SpeakingStudio({
  part,
  onPartChange,
  topic,
  onOpenTopicBank,
  voiceName,
  onVoiceChange,
  targetBand,
  onTargetBandChange,
  strictness,
  onOpenSkillView,
  connectionState,
  errorMessage,
  isMuted,
  micAvailable,
  transcript,
  elapsedSeconds,
  micLevelRef,
  examinerLevelRef,
  onStartLive,
  onDisconnect,
  onToggleMute,
  onSendTextTurn,
  onResetTranscript,
  onLoadSampleAnswer,
  onEvaluate,
  isEvaluating,
  evalError,
}: SpeakingStudioProps) {
  const [prepSecondsLeft, setPrepSecondsLeft] = useState(60);
  const [prepRunning, setPrepRunning] = useState(false);
  const [prepNotes, setPrepNotes] = useState('');
  const [showLexicalHints, setShowLexicalHints] = useState(false);
  const [textDraft, setTextDraft] = useState('');
  const transcriptEndRef = useRef<HTMLDivElement | null>(null);

  const isLive =
    connectionState === 'listening' ||
    connectionState === 'examiner_speaking' ||
    connectionState === 'connecting';

  useEffect(() => {
    setPrepRunning(false);
    setPrepSecondsLeft(60);
    setPrepNotes('');
  }, [topic.id, part]);

  useEffect(() => {
    if (!prepRunning) return;
    const id = window.setInterval(() => {
      setPrepSecondsLeft((prev) => {
        if (prev <= 1) {
          setPrepRunning(false);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [prepRunning]);

  useEffect(() => {
    transcriptEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }, [transcript.length]);

  const speechMetrics = useMemo(
    () => analyzeSpeechMetrics(transcript, Math.max(elapsedSeconds, 45)),
    [transcript, elapsedSeconds]
  );

  const handleTextSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!textDraft.trim()) return;
    onSendTextTurn(textDraft);
    setTextDraft('');
  };

  const statusMeta = (() => {
    switch (connectionState) {
      case 'connecting':
        return {
          text: '正在连接 Gemini 4 Live 语音考官...',
          tone: 'text-[#475569]',
          icon: <Loader2 className="w-4 h-4 animate-spin text-[#1E3A8A]" />,
        };
      case 'examiner_speaking':
        return {
          text: '考官正在提问发言 · 可随时自然打断',
          tone: 'text-[#B91C1C]',
          icon: <Volume2 className="w-4 h-4 text-[#B91C1C]" />,
        };
      case 'listening':
        return {
          text: isMuted
            ? '麦克风已静音 · 取消静音后继续作答'
            : '正在实时聆听你的英语作答',
          tone: 'text-[#1E3A8A]',
          icon: isMuted ? (
            <MicOff className="w-4 h-4 text-[#64748B]" />
          ) : (
            <Mic className="w-4 h-4 text-[#1E3A8A]" />
          ),
        };
      case 'error':
        return {
          text: '语音连接中断 · 请重试或使用文字作答',
          tone: 'text-[#B91C1C]',
          icon: <AlertCircle className="w-4 h-4 text-[#B91C1C]" />,
        };
      default:
        return {
          text: '考场已就绪 · 点击下方按钮连接实时语音考官',
          tone: 'text-[#475569]',
          icon: <CheckCircle2 className="w-4 h-4 text-[#059669]" />,
        };
    }
  })();

  return (
    <div className="max-w-[1280px] mx-auto px-4 sm:px-6 py-6 sm:py-8 space-y-6">
      {/* Top workspace mode switcher row */}
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4 pb-5 border-b border-[#E2E8F0]">
        <div>
          <p className="text-xs text-[#64748B] mb-1">
            Gemini 4 Live 实时双向语音考官 · GitHub 雅思评分标准 Skill 驱动
          </p>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#0F172A] tracking-tight">
            雅思口语实景模考室
          </h1>
        </div>

        {/* Segmented Exam Part Selector */}
        <div
          role="tablist"
          aria-label="选择雅思口语考试环节"
          className="grid grid-cols-2 sm:inline-flex items-center gap-1 p-1 bg-[#F1F5F9] rounded-lg border border-[#E2E8F0] w-full sm:w-auto self-start"
        >
          {PART_TABS.map((tab) => {
            const active = part === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                disabled={isLive}
                onClick={() => onPartChange(tab.id)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 text-center disabled:opacity-50 ${
                  active
                    ? 'bg-white text-[#0F172A] shadow-xs'
                    : 'text-[#475569] hover:text-[#0F172A]'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Main Two-Zone Educational Sandbox Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-[1.45fr_1fr] gap-6 items-start">
        {/* LEFT ZONE: Interactive Exam Stage + Gemini 4 Live Voice Console */}
        <section
          aria-label="实时考场与题目卡"
          className="bg-white border border-[#E2E8F0] rounded-xl p-5 sm:p-6 space-y-5"
        >
          {/* Topic Header & Unboxed Metadata */}
          <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3 pb-4 border-b border-[#F1F5F9]">
            <div className="space-y-1 min-w-0">
              <div className="flex flex-wrap items-center gap-2 text-xs text-[#64748B]">
                <span className="font-mono font-medium text-[#1E3A8A]">
                  {topic.part.toUpperCase()}
                </span>
                <span aria-hidden="true">·</span>
                <span>{topic.category}</span>
                <span aria-hidden="true">·</span>
                <span>推荐难度 {topic.difficulty}</span>
              </div>
              <h2 className="font-display text-xl sm:text-2xl font-bold text-[#0F172A] leading-snug">
                {topic.title}
              </h2>
              <p className="text-sm text-[#475569]">{topic.titleZh}</p>
            </div>

            <button
              type="button"
              onClick={onOpenTopicBank}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-[#1E3A8A] bg-[#EFF6FF] hover:bg-[#DBEAFE] rounded-lg transition-colors whitespace-nowrap shrink-0 self-start"
            >
              <BookOpen className="w-3.5 h-3.5" />
              更换题库话题
            </button>
          </div>

          {/* Primary Live Voice Console (Above the Fold Anchor) */}
          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <div className={`inline-flex items-center gap-2 font-medium ${statusMeta.tone}`}>
                {statusMeta.icon}
                <span>{statusMeta.text}</span>
              </div>
              <div className="inline-flex items-center gap-1.5 font-mono tabular-nums text-[#475569]">
                <Clock className="w-3.5 h-3.5 text-[#64748B]" />
                <span>模考计时 {formatTimer(elapsedSeconds)}</span>
              </div>
            </div>

            <AcousticWaveform
              connectionState={connectionState}
              micLevelRef={micLevelRef}
              examinerLevelRef={examinerLevelRef}
            />

            {!micAvailable && isLive && (
              <p className="text-xs text-[#B45309] bg-[#FFFBEB] border border-[#FDE68A] rounded-lg px-3 py-2">
                当前环境未检测到可用麦克风，已自动切换为“语音听题 + 文字作答”模式。你可以在右侧输入框输入英文回答，考官仍会用真实人声回复你。
              </p>
            )}

            {errorMessage && (
              <div
                role="alert"
                className="text-xs text-[#991B1B] bg-[#FEF2F2] border border-[#FECACA] rounded-lg px-3.5 py-2.5 flex items-start gap-2"
              >
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{errorMessage}</span>
              </div>
            )}

            {/* Primary Live Controls + Compact Config Row */}
            <div className="flex flex-wrap items-center justify-between gap-3 pt-0.5">
              <div className="flex flex-wrap items-center gap-2.5">
                {!isLive ? (
                  <button
                    type="button"
                    onClick={onStartLive}
                    className="inline-flex items-center justify-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-[#1E3A8A] hover:bg-[#1E40AF] rounded-lg transition-colors whitespace-nowrap shrink-0"
                  >
                    <Play className="w-4 h-4" />
                    连接 Gemini 4 Live 考官开始对话
                  </button>
                ) : (
                  <>
                    <button
                      type="button"
                      onClick={onDisconnect}
                      className="inline-flex items-center justify-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-[#B91C1C] hover:bg-[#991B1B] rounded-lg transition-colors whitespace-nowrap shrink-0"
                    >
                      <PhoneOff className="w-4 h-4" />
                      结束实时对话
                    </button>
                    <button
                      type="button"
                      onClick={onToggleMute}
                      className="inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-medium text-[#0F172A] bg-white border border-[#CBD5E1] hover:bg-[#F8FAFC] rounded-lg transition-colors whitespace-nowrap shrink-0"
                    >
                      {isMuted ? (
                        <>
                          <MicOff className="w-4 h-4 text-[#B91C1C]" />
                          取消静音
                        </>
                      ) : (
                        <>
                          <Mic className="w-4 h-4 text-[#1E3A8A]" />
                          静音麦克风
                        </>
                      )}
                    </button>
                  </>
                )}

                {transcript.length > 0 && !isLive && (
                  <button
                    type="button"
                    onClick={onResetTranscript}
                    className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-[#475569] hover:text-[#0F172A] transition-colors whitespace-nowrap shrink-0"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    清空记录
                  </button>
                )}
              </div>

              <button
                type="button"
                onClick={onOpenSkillView}
                className="text-xs font-medium text-[#475569] hover:text-[#1E3A8A] whitespace-nowrap shrink-0 transition-colors"
              >
                评分模式：{STRICTNESS_PROFILES[strictness].label} · 调整
              </button>
            </div>
          </div>

          {/* Active Cue Card or Question Guide */}
          {topic.cueCard && (part === 'part2' || part === 'full') ? (
            <div className="bg-[#F8FAFC] border border-[#E2E8F0] rounded-lg p-4 sm:p-5 space-y-3.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-semibold text-[#1E3A8A]">
                  Part 2 官方话题卡（Cue Card）
                </span>
                <div className="flex items-center gap-2">
                  <span className="font-mono text-xs tabular-nums text-[#475569] whitespace-nowrap">
                    准备计时：{formatTimer(prepSecondsLeft)}
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      if (prepSecondsLeft === 0) setPrepSecondsLeft(60);
                      setPrepRunning((r) => !r);
                    }}
                    className="px-2.5 py-1 text-xs font-medium bg-white border border-[#CBD5E1] text-[#0F172A] rounded-md hover:bg-[#F1F5F9] transition-colors whitespace-nowrap shrink-0"
                  >
                    {prepRunning ? '暂停计时' : prepSecondsLeft === 60 ? '1 分钟准备' : '继续计时'}
                  </button>
                  {prepSecondsLeft < 60 && (
                    <button
                      type="button"
                      aria-label="重置准备计时"
                      onClick={() => {
                        setPrepRunning(false);
                        setPrepSecondsLeft(60);
                      }}
                      className="p-1 text-[#64748B] hover:text-[#0F172A]"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </div>

              <p className="text-sm sm:text-base font-semibold text-[#0F172A] leading-relaxed">
                {topic.cueCard.prompt}
              </p>

              <div className="space-y-1">
                <p className="text-xs text-[#64748B]">You should say:</p>
                <ul className="space-y-1 pl-4 list-disc text-sm text-[#334155]">
                  {topic.cueCard.bullets.map((bullet) => (
                    <li key={bullet}>{bullet}</li>
                  ))}
                </ul>
              </div>

              <div className="pt-2 border-t border-[#E2E8F0]">
                <label
                  htmlFor="part2-prep-notes"
                  className="block text-xs font-medium text-[#475569] mb-1"
                >
                  1 分钟关键词草稿板（仅自己可见）
                </label>
                <textarea
                  id="part2-prep-notes"
                  rows={2}
                  value={prepNotes}
                  onChange={(e) => setPrepNotes(e.target.value)}
                  placeholder="速记 3-4 个关键词（例：When / Specific anecdote / Turning point / Reflection）..."
                  className="w-full px-3 py-1.5 text-sm bg-white border border-[#CBD5E1] rounded-lg focus:outline-none focus:border-[#1E3A8A] placeholder:text-[#94A3B8]"
                />
              </div>
            </div>
          ) : (
            <div className="bg-[#F8FAFC] border border-[#E2E8F0] rounded-lg p-4 sm:p-5 space-y-3">
              <div className="flex items-center justify-between gap-3">
                <span className="text-xs font-semibold text-[#1E3A8A]">
                  本轮参考考官问题列表（考官会根据你的回答实时追问）
                </span>
                <span className="text-xs text-[#64748B] font-mono tabular-nums whitespace-nowrap shrink-0">
                  {topic.questions.length} 题
                </span>
              </div>
              <ol className="space-y-2 text-sm text-[#334155]">
                {topic.questions.map((question, idx) => (
                  <li key={question} className="flex gap-2.5 leading-relaxed">
                    <span className="font-mono text-xs text-[#64748B] pt-0.5 tabular-nums shrink-0">
                      0{idx + 1}.
                    </span>
                    <span>{question}</span>
                  </li>
                ))}
              </ol>
            </div>
          )}

          {/* Voice, Target Band & Lexical Hints Footer Strip */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-[#F1F5F9]">
            <div>
              <label
                htmlFor="examiner-voice-select"
                className="block text-xs font-medium text-[#475569] mb-1"
              >
                考官声线（Gemini 4 Live）
              </label>
              <select
                id="examiner-voice-select"
                disabled={isLive}
                value={voiceName}
                onChange={(e) => onVoiceChange(e.target.value as ExaminerVoice)}
                className="w-full h-9 px-3 text-xs font-medium text-[#0F172A] bg-white border border-[#CBD5E1] rounded-lg focus:outline-none focus:border-[#1E3A8A] disabled:bg-[#F8FAFC] disabled:text-[#94A3B8]"
              >
                {VOICE_OPTIONS.map((opt) => (
                  <option key={opt.id} value={opt.id}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="target-band-select"
                className="block text-xs font-medium text-[#475569] mb-1"
              >
                你的目标分数
              </label>
              <select
                id="target-band-select"
                disabled={isLive}
                value={targetBand}
                onChange={(e) => onTargetBandChange(e.target.value)}
                className="w-full h-9 px-3 text-xs font-medium text-[#0F172A] bg-white border border-[#CBD5E1] rounded-lg focus:outline-none focus:border-[#1E3A8A] disabled:bg-[#F8FAFC] disabled:text-[#94A3B8]"
              >
                {TARGET_BANDS.map((band) => (
                  <option key={band} value={band}>
                    {band}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Optional Lexical Hints Disclosure */}
          <div className="flex flex-col gap-2">
            <button
              type="button"
              aria-expanded={showLexicalHints}
              onClick={() => setShowLexicalHints((v) => !v)}
              className="text-xs font-medium text-[#475569] hover:text-[#1E3A8A] self-start transition-colors"
            >
              {showLexicalHints
                ? '隐藏 Band 7.5+ 地道搭配提示'
                : '查看本话题 Band 7.5+ 地道搭配提示（默认隐藏以还原考场）'}
            </button>
            {showLexicalHints && (
              <div className="text-xs text-[#334155] bg-[#F8FAFC] border border-[#E2E8F0] rounded-lg px-4 py-3 leading-relaxed">
                <span className="font-medium text-[#0F172A] mr-2">
                  参考搭配：
                </span>
                {topic.lexicalHints.join('  ·  ')}
              </div>
            )}
          </div>
        </section>

        {/* RIGHT ZONE: Live Transcript Stream + Real-Time Speech Metrics + Skill Evaluation */}
        <aside
          aria-label="实时转写与评分面板"
          className="bg-white border border-[#E2E8F0] rounded-xl p-5 sm:p-6 flex flex-col gap-5"
        >
          <div className="flex items-center justify-between gap-3 pb-4 border-b border-[#F1F5F9]">
            <div>
              <h2 className="text-base font-semibold text-[#0F172A]">
                实时口语逐字稿
              </h2>
              <p className="text-xs text-[#64748B]">
                自动记录考官提问与你的作答转写，用于四维精准打分
              </p>
            </div>
            <span className="font-mono text-xs tabular-nums text-[#475569]">
              {transcript.length} 轮
            </span>
          </div>

          {/* Live Speech Telemetry Strip (Tabular Numerals) */}
          <div className="grid grid-cols-4 gap-2 py-3 px-3.5 bg-[#F8FAFC] border border-[#E2E8F0] rounded-lg">
            <div>
              <div className="text-[11px] text-[#64748B]">作答词数</div>
              <div className="font-mono text-sm font-semibold tabular-nums text-[#0F172A]">
                {speechMetrics.candidateWordCount}
              </div>
            </div>
            <div>
              <div className="text-[11px] text-[#64748B]">估测语速</div>
              <div className="font-mono text-sm font-semibold tabular-nums text-[#0F172A]">
                {speechMetrics.estimatedWpm > 0
                  ? `${speechMetrics.estimatedWpm}`
                  : '—'}
                <span className="text-[10px] font-normal text-[#64748B] ml-0.5">
                  WPM
                </span>
              </div>
            </div>
            <div>
              <div className="text-[11px] text-[#64748B]">填充词</div>
              <div className="font-mono text-sm font-semibold tabular-nums text-[#0F172A]">
                {speechMetrics.fillerCount}
              </div>
            </div>
            <div>
              <div className="text-[11px] text-[#64748B]">词汇丰富度</div>
              <div className="font-mono text-sm font-semibold tabular-nums text-[#0F172A]">
                {speechMetrics.lexicalDiversity > 0
                  ? `${Math.round(speechMetrics.lexicalDiversity * 100)}%`
                  : '—'}
              </div>
            </div>
          </div>

          {/* Transcript Scroll Container */}
          <div
            data-testid="live-transcript-list"
            className="min-h-[250px] max-h-[340px] overflow-y-auto space-y-3 pr-1"
          >
            {transcript.length === 0 ? (
              <div className="h-[230px] flex flex-col items-center justify-center text-center px-4 space-y-3 border border-dashed border-[#CBD5E1] rounded-lg bg-[#F8FAFC]/60">
                <p className="text-sm font-medium text-[#334155]">
                  尚未开始对话记录
                </p>
                <p className="text-xs text-[#64748B] max-w-xs leading-relaxed">
                  点击左侧“连接 Gemini 4 Live 考官开始对话”直接开口练习，或在下方输入英文作答内容进行文本演练。
                </p>
                <button
                  type="button"
                  onClick={onLoadSampleAnswer}
                  className="text-xs font-medium text-[#1E3A8A] hover:underline"
                >
                  载入一段模拟考生作答以快速体验 Skill 评分
                </button>
              </div>
            ) : (
              transcript.map((item) => (
                <div
                  key={item.id}
                  className={`rounded-lg px-3.5 py-2.5 text-sm leading-relaxed border ${
                    item.role === 'examiner'
                      ? 'bg-[#F8FAFC] border-[#E2E8F0] text-[#334155]'
                      : 'bg-[#EFF6FF]/60 border-[#BFDBFE] text-[#0F172A]'
                  }`}
                >
                  <div className="flex items-center justify-between text-[11px] text-[#64748B] mb-1">
                    <span className="font-semibold text-[#0F172A]">
                      {item.role === 'examiner' ? 'Examiner 考官' : 'You 考生'}
                    </span>
                    <span className="font-mono tabular-nums">
                      {new Date(item.timestamp).toLocaleTimeString('zh-CN', {
                        hour: '2-digit',
                        minute: '2-digit',
                        second: '2-digit',
                      })}
                    </span>
                  </div>
                  <p>{item.text}</p>
                </div>
              ))
            )}
            <div ref={transcriptEndRef} />
          </div>

          {/* Text Turn Input (Always available as backup or quick input) */}
          <form onSubmit={handleTextSubmit} className="flex items-center gap-2">
            <label htmlFor="candidate-text-turn" className="sr-only">
              输入英文口语作答内容
            </label>
            <input
              id="candidate-text-turn"
              type="text"
              value={textDraft}
              onChange={(e) => setTextDraft(e.target.value)}
              placeholder={
                isLive
                  ? '也可以直接输入英文回复发给实时考官...'
                  : '无麦克风时，可在此输入你的英文作答再生成评分...'
              }
              className="flex-1 h-10 px-3 text-sm bg-white border border-[#CBD5E1] rounded-lg focus:outline-none focus:border-[#1E3A8A] placeholder:text-[#94A3B8]"
            />
            <button
              type="submit"
              aria-label="发送英文作答"
              disabled={!textDraft.trim()}
              className="h-10 px-3.5 inline-flex items-center justify-center gap-1.5 text-xs font-medium text-white bg-[#0F172A] hover:bg-[#1E293B] rounded-lg disabled:opacity-40 transition-colors shrink-0"
            >
              <Send className="w-3.5 h-3.5" />
              发送
            </button>
          </form>

          {evalError && (
            <div
              role="alert"
              className="text-xs text-[#991B1B] bg-[#FEF2F2] border border-[#FECACA] rounded-lg px-3 py-2"
            >
              {evalError}
            </div>
          )}

          {/* Primary Skill Evaluation CTA */}
          <div className="pt-3 border-t border-[#F1F5F9] space-y-2">
            <button
              type="button"
              onClick={onEvaluate}
              disabled={isEvaluating || speechMetrics.candidateWordCount === 0}
              className="w-full py-2.5 px-4 inline-flex items-center justify-center gap-2 text-sm font-semibold text-white bg-[#0F172A] hover:bg-[#1E293B] rounded-lg disabled:opacity-40 transition-colors"
            >
              {isEvaluating ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  正在按 GitHub IELTS Skill 四维评分...
                </>
              ) : (
                <>
                  <FileCheck2 className="w-4 h-4" />
                  生成官方四维雅思评分报告（FC / LR / GRA / P）
                </>
              )}
            </button>
            <p className="text-[11px] text-[#64748B] text-center">
              严格依据 FC · LR · GRA · P 官方 Band Descriptors 与 0.5 分进位规则生成诊断
            </p>
          </div>
        </aside>
      </div>
    </div>
  );
}
