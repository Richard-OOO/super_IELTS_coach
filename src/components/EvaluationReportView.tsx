import { useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Download,
  Loader2,
  RotateCcw,
} from 'lucide-react';
import { BandRadarChart } from './BandRadarChart';
import { IELTS_RUBRIC_SPECS, STRICTNESS_PROFILES } from '../data/ieltsRubricSkill';
import { formatTimer, getBandVerdictLabel } from '../utils/ieltsScoring';
import { enrichTranscriptTurns } from '../utils/topicImporter';
import { FIREBASE_DATABASE_ID } from '../firebase';
import type { CriterionKey, PracticeSessionRecord } from '../types/ielts';

interface EvaluationReportViewProps {
  session: PracticeSessionRecord;
  ownerUid?: string | null;
  isLoadingTurns?: boolean;
  onPracticeAgain: (topicId: string) => void;
  onBackToHistory: () => void;
}

type DetailTab = 'overview' | 'turns' | 'upgrades' | 'entities';

const CRITERIA_KEYS: CriterionKey[] = ['FC', 'LR', 'GRA', 'P'];

export function EvaluationReportView({
  session,
  ownerUid,
  isLoadingTurns = false,
  onPracticeAgain,
  onBackToHistory,
}: EvaluationReportViewProps) {
  const [activeTab, setActiveTab] = useState<DetailTab>('overview');
  const { report, speechMetrics } = session;
  const verdict = getBandVerdictLabel(report.overallBand);

  const turnDetails =
    session.turnDetails && session.turnDetails.length > 0
      ? session.turnDetails
      : enrichTranscriptTurns(session.id, session.transcript);

  const effectiveTurnCount =
    turnDetails.length > 0 ? turnDetails.length : session.turnCount ?? 0;

  const radarScores: Record<CriterionKey, number> = {
    FC: report.criteria.FC.score,
    LR: report.criteria.LR.score,
    GRA: report.criteria.GRA.score,
    P: report.criteria.P.score,
  };

  const handleExportSubmissionJson = () => {
    const blob = new Blob([JSON.stringify(session, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${session.id}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="max-w-[1280px] mx-auto px-4 sm:px-6 py-6 sm:py-8 space-y-6">
      {/* Top Action Bar */}
      <div className="flex flex-wrap items-start justify-between gap-4 pb-5 border-b border-[#E5E7EB]">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2 text-xs text-[#64748B]">
            <button
              type="button"
              onClick={onBackToHistory}
              className="inline-flex items-center gap-1 text-[#172554] hover:underline font-medium"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              返回提交明细列表
            </button>
            <span aria-hidden="true">·</span>
            <span className="font-mono text-[#0F172A]">{session.id}</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono uppercase">{session.part}</span>
            <span aria-hidden="true">·</span>
            <span>{STRICTNESS_PROFILES[report.strictnessUsed].label}</span>
          </div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#0F172A]">
            雅思口语提交明细与四维诊断报告
          </h1>
          <p className="text-sm text-[#475569]">
            {session.topicTitle} — {session.topicTitleZh} · 所属题库：{session.bankName || '2026 当季核心官方题库'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={handleExportSubmissionJson}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-[#0F172A] bg-white border border-[#CBD5E1] hover:bg-[#F8FAFC] rounded-lg transition-colors whitespace-nowrap shrink-0"
          >
            <Download className="w-3.5 h-3.5" />
            导出提交 JSON
          </button>
          <button
            type="button"
            onClick={() => onPracticeAgain(session.topicId)}
            className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-[#172554] hover:bg-[#1E3A8A] rounded-lg transition-colors whitespace-nowrap shrink-0"
          >
            <RotateCcw className="w-4 h-4" />
            用此题再练一轮
          </button>
        </div>
      </div>

      {/* Hero Overall Band Score + Radar Chart (Always visible summary header) */}
      <section
        aria-label="总分与四维概览"
        className="bg-white border border-[#E5E7EB] rounded-xl p-6 grid grid-cols-1 lg:grid-cols-[1.4fr_320px] gap-6 items-center"
      >
        <div className="space-y-5">
          <div className="flex flex-wrap items-baseline gap-5">
            <div>
              <div className="text-xs text-[#64748B] mb-1">
                Overall Band Score（四项均权进位）
              </div>
              <div className="flex items-baseline gap-3">
                <span
                  data-testid="overall-band-score"
                  className="font-display text-5xl sm:text-6xl font-bold tabular-nums text-[#0F172A]"
                >
                  {report.overallBand.toFixed(1)}
                </span>
                <span className="text-sm font-medium text-[#172554]">
                  {verdict.en} · {verdict.zh}
                </span>
              </div>
            </div>

            <div className="flex items-center gap-5 border-l border-[#E5E7EB] pl-5">
              {CRITERIA_KEYS.map((key) => (
                <div key={key}>
                  <div className="text-[11px] font-mono text-[#64748B]">
                    {key}
                  </div>
                  <div className="font-mono text-lg font-semibold tabular-nums text-[#0F172A]">
                    {report.criteria[key].score.toFixed(1)}
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="space-y-2 pt-3 border-t border-[#F1F5F9]">
            <p className="text-sm text-[#0F172A] leading-relaxed">
              {report.examinerSummaryZh}
            </p>
            <p className="text-xs text-[#64748B] leading-relaxed">
              {report.examinerSummaryEn}
            </p>
          </div>

          {/* Speech Metrics Row */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-1">
            <div className="bg-[#FAF9F6] border border-[#E5E7EB] rounded-lg px-3.5 py-2.5">
              <div className="text-[11px] text-[#64748B]">模考时长</div>
              <div className="font-mono text-sm font-semibold tabular-nums text-[#0F172A]">
                {formatTimer(session.durationSeconds)}
              </div>
            </div>
            <div className="bg-[#FAF9F6] border border-[#E5E7EB] rounded-lg px-3.5 py-2.5">
              <div className="text-[11px] text-[#64748B]">逐轮对话明细</div>
              <div className="font-mono text-sm font-semibold tabular-nums text-[#0F172A]">
                {effectiveTurnCount} 轮 / {speechMetrics.candidateWordCount} 词
              </div>
            </div>
            <div className="bg-[#FAF9F6] border border-[#E5E7EB] rounded-lg px-3.5 py-2.5">
              <div className="text-[11px] text-[#64748B]">估测语速</div>
              <div className="font-mono text-sm font-semibold tabular-nums text-[#0F172A]">
                {speechMetrics.estimatedWpm} WPM
              </div>
            </div>
            <div className="bg-[#FAF9F6] border border-[#E5E7EB] rounded-lg px-3.5 py-2.5">
              <div className="text-[11px] text-[#64748B]">填充词密度</div>
              <div className="font-mono text-sm font-semibold tabular-nums text-[#0F172A]">
                {speechMetrics.fillerCount} 次（{speechMetrics.fillerRatePer100Words}%）
              </div>
            </div>
          </div>
        </div>

        <BandRadarChart scores={radarScores} />
      </section>

      {/* Submission Line-Item Detail Tabs */}
      <div
        role="tablist"
        aria-label="切换提交明细视图"
        className="grid grid-cols-2 sm:inline-flex items-center gap-1 p-1 bg-[#F1F5F9] rounded-lg border border-[#E2E8F0] w-full sm:w-auto"
      >
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'overview'}
          onClick={() => setActiveTab('overview')}
          className={`px-3.5 py-2 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 text-center ${
            activeTab === 'overview'
              ? 'bg-white text-[#0F172A] shadow-xs'
              : 'text-[#475569] hover:text-[#0F172A]'
          }`}
        >
          四维细则明细（4 项）
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'turns'}
          onClick={() => setActiveTab('turns')}
          className={`px-3.5 py-2 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 text-center ${
            activeTab === 'turns'
              ? 'bg-white text-[#0F172A] shadow-xs'
              : 'text-[#475569] hover:text-[#0F172A]'
          }`}
        >
          逐轮对话明细（{effectiveTurnCount} 轮）
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'upgrades'}
          onClick={() => setActiveTab('upgrades')}
          className={`px-3.5 py-2 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 text-center ${
            activeTab === 'upgrades'
              ? 'bg-white text-[#0F172A] shadow-xs'
              : 'text-[#475569] hover:text-[#0F172A]'
          }`}
        >
          句式与词汇精修（{report.sentenceUpgrades.length + report.lexicalUpgrades.length} 条）
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'entities'}
          onClick={() => setActiveTab('entities')}
          className={`px-3.5 py-2 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 text-center ${
            activeTab === 'entities'
              ? 'bg-white text-[#0F172A] shadow-xs'
              : 'text-[#475569] hover:text-[#0F172A]'
          }`}
        >
          实体血缘与数据模型
        </button>
      </div>

      {/* TAB 1: Four Criteria + Action Plan */}
      {activeTab === 'overview' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {CRITERIA_KEYS.map((key) => {
              const spec = IELTS_RUBRIC_SPECS[key];
              const item = report.criteria[key];
              return (
                <article
                  key={key}
                  className="bg-white border border-[#E5E7EB] rounded-xl p-5 space-y-4"
                >
                  <div className="flex items-start justify-between gap-3 pb-3 border-b border-[#F1F5F9]">
                    <div>
                      <div className="text-xs font-mono text-[#64748B]">
                        {spec.key} · {spec.nameEn}
                      </div>
                      <h3 className="text-base font-semibold text-[#0F172A]">
                        {spec.nameZh}
                      </h3>
                    </div>
                    <div className="font-display text-2xl font-bold tabular-nums text-[#172554]">
                      {item.score.toFixed(1)}
                    </div>
                  </div>

                  <p className="text-sm text-[#334155] leading-relaxed">
                    {item.matchedBandSummary}
                  </p>

                  {item.evidenceQuotes.length > 0 && (
                    <div className="space-y-1.5">
                      <div className="text-xs font-semibold text-[#475569]">
                        原话得分依据（Transcript Evidence）
                      </div>
                      <ul className="space-y-1.5">
                        {item.evidenceQuotes.map((quote, idx) => (
                          <li
                            key={idx}
                            className="text-xs text-[#334155] bg-[#FAF9F6] border border-[#E5E7EB] rounded-md px-3 py-2 italic"
                          >
                            “{quote}”
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                    <div className="space-y-1">
                      <div className="text-xs font-semibold text-[#059669]">
                        当前优势
                      </div>
                      <ul className="space-y-1 text-xs text-[#334155] leading-relaxed">
                        {item.strengths.map((s, idx) => (
                          <li key={idx}>• {s}</li>
                        ))}
                      </ul>
                    </div>
                    <div className="space-y-1">
                      <div className="text-xs font-semibold text-[#9F1239]">
                        冲击 +0.5 分的关键差距
                      </div>
                      <ul className="space-y-1 text-xs text-[#334155] leading-relaxed">
                        {item.gapsToNextBand.map((g, idx) => (
                          <li key={idx}>• {g}</li>
                        ))}
                      </ul>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>

          {report.actionPlanZh.length > 0 && (
            <section className="bg-white border border-[#E5E7EB] rounded-xl p-5 sm:p-6 space-y-3">
              <h2 className="text-base font-semibold text-[#0F172A]">
                下一轮模考 3 步提分行动清单
              </h2>
              <ol className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm text-[#334155]">
                {report.actionPlanZh.map((step, idx) => (
                  <li
                    key={idx}
                    className="bg-[#FAF9F6] border border-[#E5E7EB] rounded-lg p-4 space-y-1.5 leading-relaxed"
                  >
                    <div className="font-mono text-xs font-semibold text-[#172554]">
                      STEP 0{idx + 1}
                    </div>
                    <p className="text-xs sm:text-sm">{step}</p>
                  </li>
                ))}
              </ol>
            </section>
          )}
        </div>
      )}

      {/* TAB 2: Per-Turn Line-Item Audit Table */}
      {activeTab === 'turns' && (
        <section
          aria-label="逐轮对话明细账本"
          className="bg-white border border-[#E5E7EB] rounded-xl overflow-hidden"
        >
          <div className="px-5 py-4 border-b border-[#F1F5F9] flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-base font-semibold text-[#0F172A]">
                逐轮对话明细（TranscriptTurnLineItem）
              </h2>
              <p className="text-xs text-[#64748B]">
                精确记录该次提交下每一轮考官提问与考生作答的词数、填充词检测及时间戳
              </p>
            </div>
            <span className="font-mono text-xs tabular-nums text-[#64748B]">
              外键 submissionId: {session.id}
            </span>
          </div>

          {isLoadingTurns ? (
            <div className="p-8 flex items-center justify-center gap-2 text-xs text-[#64748B]">
              <Loader2 className="w-4 h-4 animate-spin text-[#172554]" />
              正在从云端 Firestore 子集合读取逐轮对话明细...
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-[#FAF9F6] border-b border-[#E5E7EB] text-[11px] font-medium text-[#64748B]">
                  <th className="py-3 px-4 font-mono whitespace-nowrap">轮次</th>
                  <th className="py-3 px-4 whitespace-nowrap">角色</th>
                  <th className="py-3 px-4 font-mono whitespace-nowrap">词数</th>
                  <th className="py-3 px-4 whitespace-nowrap">填充词审计</th>
                  <th className="py-3 px-4 whitespace-nowrap">逐字稿内容</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F1F5F9] text-sm">
                {turnDetails.map((turn) => (
                  <tr key={turn.id} className="align-top hover:bg-[#FAF9F6]/60">
                    <td className="py-3.5 px-4 font-mono text-xs tabular-nums text-[#64748B] whitespace-nowrap">
                      #{String(turn.turnIndex).padStart(2, '0')}
                    </td>
                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <span
                        className={`text-xs font-semibold ${
                          turn.role === 'candidate'
                            ? 'text-[#172554]'
                            : 'text-[#475569]'
                        }`}
                      >
                        {turn.role === 'candidate' ? 'Candidate 考生' : 'Examiner 考官'}
                      </span>
                      <div className="font-mono text-[11px] tabular-nums text-[#94A3B8]">
                        {new Date(turn.timestamp).toLocaleTimeString('zh-CN', {
                          hour: '2-digit',
                          minute: '2-digit',
                          second: '2-digit',
                        })}
                      </div>
                    </td>
                    <td className="py-3.5 px-4 font-mono text-xs tabular-nums text-[#0F172A] whitespace-nowrap">
                      {turn.wordCount}
                    </td>
                    <td className="py-3.5 px-4 text-xs whitespace-nowrap">
                      {turn.role === 'examiner' ? (
                        <span className="text-[#94A3B8]">—</span>
                      ) : turn.fillerCount === 0 ? (
                        <span className="text-[#059669]">0 次（流畅）</span>
                      ) : (
                        <span className="text-[#9F1239] font-mono">
                          {turn.fillerCount} 次（{turn.detectedFillers.join(', ')}）
                        </span>
                      )}
                    </td>
                    <td className="py-3.5 px-4 text-sm text-[#0F172A] leading-relaxed min-w-[280px]">
                      {turn.text}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          )}
        </section>
      )}

      {/* TAB 3: Sentence & Lexical Upgrade Details */}
      {activeTab === 'upgrades' && (
        <div className="space-y-6">
          <section className="space-y-4">
            <h2 className="text-base font-semibold text-[#0F172A]">
              逐句精修明细（SentenceUpgradeItem · {report.sentenceUpgrades.length} 条）
            </h2>
            {report.sentenceUpgrades.map((up, idx) => (
              <div
                key={up.id ?? idx}
                className="bg-white border border-[#E5E7EB] rounded-xl p-5 space-y-3"
              >
                <div className="flex items-center justify-between text-xs text-[#64748B]">
                  <span className="font-mono font-medium text-[#172554]">
                    #{idx + 1} · 强化维度 {up.focus} · 目标 {up.targetBand}
                  </span>
                </div>
                <div className="grid grid-cols-1 lg:grid-cols-[1fr_auto_1fr] gap-3 items-center">
                  <div className="bg-[#FAF9F6] border border-[#E5E7EB] rounded-lg p-3.5">
                    <div className="text-[11px] text-[#64748B] mb-1">
                      你的原始表达
                    </div>
                    <p className="text-sm text-[#334155] leading-relaxed">
                      {up.original}
                    </p>
                  </div>
                  <ArrowRight
                    aria-hidden="true"
                    className="w-4 h-4 text-[#94A3B8] hidden lg:block"
                  />
                  <div className="bg-[#EFF6FF]/60 border border-[#BFDBFE] rounded-lg p-3.5">
                    <div className="text-[11px] text-[#172554] font-medium mb-1">
                      高分考官示范（{up.targetBand}）
                    </div>
                    <p className="text-sm font-medium text-[#0F172A] leading-relaxed">
                      {up.upgraded}
                    </p>
                  </div>
                </div>
                <p className="text-xs text-[#475569] leading-relaxed">
                  解析：{up.explanationZh}
                </p>
              </div>
            ))}
          </section>

          <section className="bg-white border border-[#E5E7EB] rounded-xl p-5 sm:p-6 space-y-4">
            <h2 className="text-base font-semibold text-[#0F172A]">
              高分搭配替换明细（LexicalUpgradeItem · {report.lexicalUpgrades.length} 条）
            </h2>
            <div className="divide-y divide-[#F1F5F9]">
              {report.lexicalUpgrades.map((lex, idx) => (
                <div key={lex.id ?? idx} className="py-3 first:pt-0 last:pb-0 space-y-1">
                  <div className="flex flex-wrap items-center gap-2 text-sm">
                    <span className="text-[#64748B] line-through">{lex.basic}</span>
                    <span aria-hidden="true" className="text-[#94A3B8]">→</span>
                    <span className="font-semibold text-[#172554]">{lex.advanced}</span>
                  </div>
                  <p className="text-xs text-[#475569]">{lex.usageExample}</p>
                </div>
              ))}
            </div>
          </section>
        </div>
      )}

      {/* TAB 4: Entity Lineage & Normalized Data Snapshot */}
      {activeTab === 'entities' && (
        <section
          aria-label="实体关系与数据模型快照"
          className="bg-white border border-[#E5E7EB] rounded-xl p-5 sm:p-6 space-y-5"
        >
          <div>
            <h2 className="text-base font-semibold text-[#0F172A]">
              本次提交的实体血缘关系（Normalized Entity Lineage）
            </h2>
            <p className="text-xs text-[#64748B] mt-1">
              清晰呈现 TopicBank → Topic → Submission → 子明细集合（Turns / Criteria / Upgrades）的主外键关联。
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="bg-[#FAF9F6] border border-[#E5E7EB] rounded-lg p-4 space-y-1.5">
              <div className="font-mono text-xs font-semibold text-[#172554]">
                1. TopicBank（所属题库集）
              </div>
              <div className="text-sm font-medium text-[#0F172A]">
                {session.bankName || '2026 当季核心官方题库'}
              </div>
              <div className="font-mono text-[11px] text-[#64748B]">
                PK: {session.bankId || 'bank-2026-official'}
              </div>
            </div>

            <div className="bg-[#FAF9F6] border border-[#E5E7EB] rounded-lg p-4 space-y-1.5">
              <div className="font-mono text-xs font-semibold text-[#172554]">
                2. IeltsTopic（关联题目）
              </div>
              <div className="text-sm font-medium text-[#0F172A]">
                {session.topicTitle}
              </div>
              <div className="font-mono text-[11px] text-[#64748B]">
                PK: {session.topicId} · FK bankId
              </div>
            </div>

            <div className="bg-[#FAF9F6] border border-[#E5E7EB] rounded-lg p-4 space-y-1.5">
              <div className="font-mono text-xs font-semibold text-[#9F1239]">
                3. Submission（本次提交主单）
              </div>
              <div className="text-sm font-medium text-[#0F172A]">
                Overall {report.overallBand.toFixed(1)} · Voice {session.examinerVoice || 'Zephyr'}
              </div>
              <div className="font-mono text-[11px] text-[#64748B]">
                PK: {session.id} · {effectiveTurnCount} Turns · 4 Criteria · {report.sentenceUpgrades.length} Upgrades
              </div>
            </div>
          </div>

          <div className="space-y-2">
            <div className="text-xs font-medium text-[#475569]">
              完整规范实体结构与 Firestore 路径快照（Normalized Record）
            </div>
            <pre className="p-4 bg-[#0F172A] text-[#E2E8F0] text-xs font-mono leading-relaxed rounded-lg overflow-x-auto max-h-80">
              {JSON.stringify(
                {
                  databaseId: FIREBASE_DATABASE_ID,
                  storageOrigin: session.storageOrigin ?? (ownerUid ? 'firestore' : 'local'),
                  firestorePaths: {
                    topicBankDoc: `/users/${ownerUid || '{uid}'}/topicBanks/${session.bankId || 'bank-2026-official'}`,
                    submissionDoc: `/users/${ownerUid || '{uid}'}/submissions/${session.id}`,
                    turnsSubcollection: `/users/${ownerUid || '{uid}'}/submissions/${session.id}/turns/{turnId}`,
                  },
                  submissionId: session.id,
                  foreignKeys: {
                    bankId: session.bankId || 'bank-2026-official',
                    topicId: session.topicId,
                  },
                  metadata: {
                    part: session.part,
                    examinerVoice: session.examinerVoice || 'Zephyr',
                    targetBand: session.targetBand || 'Band 7.5',
                    strictness: report.strictnessUsed,
                    durationSeconds: session.durationSeconds,
                    createdAt: session.createdAt,
                  },
                  lineItemCounts: {
                    transcriptTurns: effectiveTurnCount,
                    criteriaEvaluations: 4,
                    sentenceUpgrades: report.sentenceUpgrades.length,
                    lexicalUpgrades: report.lexicalUpgrades.length,
                  },
                  scores: {
                    overallBand: report.overallBand,
                    FC: report.criteria.FC.score,
                    LR: report.criteria.LR.score,
                    GRA: report.criteria.GRA.score,
                    P: report.criteria.P.score,
                  },
                },
                null,
                2
              )}
            </pre>
          </div>
        </section>
      )}
    </div>
  );
}
