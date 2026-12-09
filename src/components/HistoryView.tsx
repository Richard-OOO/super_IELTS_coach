import { ArrowRight, Cloud, Database, Loader2, LogIn, Trash2 } from 'lucide-react';
import type { User } from 'firebase/auth';
import { formatTimer } from '../utils/ieltsScoring';
import type { PracticeSessionRecord } from '../types/ielts';

interface HistoryViewProps {
  sessions: PracticeSessionRecord[];
  user: User | null;
  isSyncingCloud: boolean;
  localPendingCount: number;
  onSignIn: () => void;
  onSyncLocalToCloud: () => void;
  onOpenReport: (session: PracticeSessionRecord) => void;
  onDeleteSession: (id: string) => void;
  onStartNewPractice: () => void;
}

export function HistoryView({
  sessions,
  user,
  isSyncingCloud,
  localPendingCount,
  onSignIn,
  onSyncLocalToCloud,
  onOpenReport,
  onDeleteSession,
  onStartNewPractice,
}: HistoryViewProps) {
  const avgBand =
    sessions.length > 0
      ? (
          sessions.reduce((acc, s) => acc + s.report.overallBand, 0) /
          sessions.length
        ).toFixed(1)
      : '—';

  const bestBand =
    sessions.length > 0
      ? Math.max(...sessions.map((s) => s.report.overallBand)).toFixed(1)
      : '—';

  const totalTurns = sessions.reduce(
    (acc, s) =>
      acc +
      (s.turnCount ?? (s.turnDetails?.length || s.transcript.length)),
    0
  );

  return (
    <div className="max-w-[1280px] mx-auto px-4 sm:px-6 py-6 sm:py-8 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-5 border-b border-[#E5E7EB]">
        <div>
          <p className="text-xs text-[#64748B] mb-1">
            Submission (1) → Turns / Criteria / Upgrades (N) · 点击任意提交查看完整四维与逐轮明细
          </p>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#0F172A]">
            口语提交明细与成绩档案
          </h1>
        </div>
        <button
          type="button"
          onClick={onStartNewPractice}
          className="px-4 py-2 text-sm font-medium text-white bg-[#172554] hover:bg-[#1E3A8A] rounded-lg transition-colors whitespace-nowrap shrink-0 self-start sm:self-auto"
        >
          开始新一轮模考
        </button>
      </div>

      {/* Real Firestore Database Sync Bar */}
      <div className="bg-white border border-[#E5E7EB] rounded-xl px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-start gap-3">
          <Database className="w-4 h-4 text-[#172554] mt-0.5 shrink-0" />
          <div className="text-xs space-y-0.5">
            {user ? (
              <>
                <div className="font-semibold text-[#0F172A]">
                  已连接真实云端 Firestore 数据库（{user.email}）
                </div>
                <p className="text-[#64748B]">
                  题库集、题目、提交主单及逐轮对话明细按规范化子集合实时持久化至云端，支持跨设备恢复。
                </p>
              </>
            ) : (
              <>
                <div className="font-semibold text-[#0F172A]">
                  当前处于本地预览模式 · 登录 Google 账号即启用真实 Firestore 云端持久化
                </div>
                <p className="text-[#64748B]">
                  登录后，你的当季导入题库与每一份提交的逐轮对话明细都将写入专属云端数据库。
                </p>
              </>
            )}
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {!user ? (
            <button
              type="button"
              onClick={onSignIn}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-white bg-[#172554] hover:bg-[#1E3A8A] rounded-lg transition-colors whitespace-nowrap shrink-0"
            >
              <LogIn className="w-3.5 h-3.5" />
              Google 登录并开启云端库
            </button>
          ) : localPendingCount > 0 ? (
            <button
              type="button"
              disabled={isSyncingCloud}
              onClick={onSyncLocalToCloud}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-[#172554] bg-[#EFF6FF] border border-[#BFDBFE] hover:bg-[#DBEAFE] rounded-lg transition-colors whitespace-nowrap shrink-0 disabled:opacity-50"
            >
              {isSyncingCloud ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Cloud className="w-3.5 h-3.5" />
              )}
              将本地 {localPendingCount} 条记录迁入云端
            </button>
          ) : null}
        </div>
      </div>

      {/* KPI Summary Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-[#E5E7EB] rounded-xl p-4">
          <div className="text-xs text-[#64748B]">累计提交场次</div>
          <div className="font-display text-2xl font-bold tabular-nums text-[#0F172A] mt-1">
            {sessions.length}
          </div>
        </div>
        <div className="bg-white border border-[#E5E7EB] rounded-xl p-4">
          <div className="text-xs text-[#64748B]">平均总分（Overall）</div>
          <div className="font-display text-2xl font-bold tabular-nums text-[#172554] mt-1">
            {avgBand}
          </div>
        </div>
        <div className="bg-white border border-[#E5E7EB] rounded-xl p-4">
          <div className="text-xs text-[#64748B]">历史最高分</div>
          <div className="font-display text-2xl font-bold tabular-nums text-[#059669] mt-1">
            {bestBand}
          </div>
        </div>
        <div className="bg-white border border-[#E5E7EB] rounded-xl p-4">
          <div className="text-xs text-[#64748B]">沉淀逐轮明细总数</div>
          <div className="font-mono text-2xl font-semibold tabular-nums text-[#0F172A] mt-1">
            {totalTurns} 轮
          </div>
        </div>
      </div>

      {/* Session Archive Ledger */}
      {sessions.length === 0 ? (
        <div className="bg-white border border-[#E5E7EB] rounded-xl p-10 text-center space-y-3">
          <p className="text-sm font-medium text-[#0F172A]">
            还没有已保存的提交记录
          </p>
          <p className="text-xs text-[#64748B]">
            完成一次实时语音或文字模考并生成评分报告后，系统会连同逐轮对话明细自动归档到这里。
          </p>
          <button
            type="button"
            onClick={onStartNewPractice}
            className="px-4 py-2 text-xs font-medium text-white bg-[#172554] rounded-lg"
          >
            前往模考练习
          </button>
        </div>
      ) : (
        <div className="bg-white border border-[#E5E7EB] rounded-xl divide-y divide-[#F1F5F9]">
          {sessions.map((session) => {
            const turnsCount =
              session.turnCount ??
              (session.turnDetails?.length || session.transcript.length);
            const upgradesCount =
              session.report.sentenceUpgrades.length +
              session.report.lexicalUpgrades.length;

            return (
              <div
                key={session.id}
                className="p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4 hover:bg-[#FAF9F6] transition-colors"
              >
                <div className="space-y-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-2 text-xs text-[#64748B]">
                    <span className="font-mono font-semibold text-[#172554] uppercase">
                      {session.part}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono">{session.id}</span>
                    <span aria-hidden="true">·</span>
                    <span>{session.bankName || '2026 当季核心官方题库'}</span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono tabular-nums">
                      {new Date(session.createdAt).toLocaleString('zh-CN', {
                        month: '2-digit',
                        day: '2-digit',
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </span>
                  </div>
                  <h2 className="text-base font-semibold text-[#0F172A] truncate">
                    {session.topicTitle} — {session.topicTitleZh}
                  </h2>
                  <div className="flex flex-wrap items-center gap-3 text-xs text-[#64748B] font-mono tabular-nums">
                    <span>时长 {formatTimer(session.durationSeconds)}</span>
                    <span aria-hidden="true">·</span>
                    <span>{turnsCount} 轮对话明细</span>
                    <span aria-hidden="true">·</span>
                    <span>{upgradesCount} 条精修记录</span>
                    <span aria-hidden="true">·</span>
                    <span>{session.speechMetrics.candidateWordCount} 词</span>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-5 shrink-0">
                  <div className="flex items-center gap-3.5 text-xs font-mono tabular-nums text-[#475569]">
                    <span>FC {session.report.criteria.FC.score.toFixed(1)}</span>
                    <span>LR {session.report.criteria.LR.score.toFixed(1)}</span>
                    <span>GRA {session.report.criteria.GRA.score.toFixed(1)}</span>
                    <span>P {session.report.criteria.P.score.toFixed(1)}</span>
                  </div>

                  <div className="font-display text-2xl font-bold tabular-nums text-[#0F172A] min-w-[3.2rem] text-right">
                    {session.report.overallBand.toFixed(1)}
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => onOpenReport(session)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-white bg-[#0F172A] hover:bg-[#172554] rounded-lg transition-colors whitespace-nowrap shrink-0"
                    >
                      查看提交明细
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      aria-label={`删除记录 ${session.topicTitleZh}`}
                      onClick={() => onDeleteSession(session.id)}
                      className="p-2 text-[#64748B] hover:text-[#9F1239] rounded-lg hover:bg-[#FEF2F2] transition-colors"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
