import { useState } from 'react';
import { Check, Copy, ExternalLink } from 'lucide-react';
import {
  buildScoringSkillMarkdown,
  GITHUB_SKILL_REFERENCES,
  IELTS_RUBRIC_SPECS,
  STRICTNESS_PROFILES,
} from '../data/ieltsRubricSkill';
import type { CriterionKey, StrictnessMode } from '../types/ielts';

interface RubricSkillViewProps {
  strictness: StrictnessMode;
  onStrictnessChange: (mode: StrictnessMode) => void;
  onReturnToStudio: () => void;
}

const CRITERIA_ORDER: CriterionKey[] = ['FC', 'LR', 'GRA', 'P'];
const STRICTNESS_ORDER: StrictnessMode[] = ['standard', 'strict', 'supportive'];

export function RubricSkillView({
  strictness,
  onStrictnessChange,
  onReturnToStudio,
}: RubricSkillViewProps) {
  const [activeCriterion, setActiveCriterion] = useState<CriterionKey>('FC');
  const [copied, setCopied] = useState(false);

  const spec = IELTS_RUBRIC_SPECS[activeCriterion];
  const skillMarkdown = buildScoringSkillMarkdown(strictness);

  const handleCopySkill = async () => {
    try {
      await navigator.clipboard.writeText(skillMarkdown);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      // Fallback ignored in headless environments without clipboard permission
    }
  };

  return (
    <div className="max-w-[1280px] mx-auto px-4 sm:px-6 py-6 sm:py-8 space-y-8">
      {/* Page Header */}
      <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-4 pb-5 border-b border-[#E2E8F0]">
        <div className="space-y-1.5 max-w-2xl">
          <p className="text-xs text-[#64748B]">
            GitHub 开源评分 Skill 整合 · 官方 IELTS Speaking Band Descriptors（四项各占 25%）
          </p>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#0F172A]">
            雅思口语评分标准 Skill 引擎
          </h1>
          <p className="text-sm text-[#475569] leading-relaxed">
            本工具参考 GitHub 开源雅思口语评测项目（如 kevin0818-lxd/ielts-speaking-coach 的 SKILL.md 与 scoring-rubric.md），将官方 Band 5–9 评分细则直接注入 Gemini 4 Live 考官与评估模型。
          </p>
        </div>

        <button
          type="button"
          onClick={onReturnToStudio}
          className="px-4 py-2 text-sm font-medium text-white bg-[#1E3A8A] hover:bg-[#1E40AF] rounded-lg transition-colors whitespace-nowrap shrink-0 self-start md:self-auto"
        >
          应用当前 Skill 开始模考
        </button>
      </div>

      {/* Calibration Strictness Selector */}
      <section aria-label="评分严格度校准" className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-semibold text-[#0F172A]">
            01. 考官评分严格度校准
          </h2>
          <span className="text-xs text-[#64748B]">
            当前生效：{STRICTNESS_PROFILES[strictness].label}
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {STRICTNESS_ORDER.map((mode) => {
            const profile = STRICTNESS_PROFILES[mode];
            const isSelected = strictness === mode;
            return (
              <button
                key={mode}
                type="button"
                aria-pressed={isSelected}
                onClick={() => onStrictnessChange(mode)}
                className={`text-left p-4 rounded-xl border transition-colors ${
                  isSelected
                    ? 'bg-[#EFF6FF]/70 border-[#1E3A8A]'
                    : 'bg-white border-[#E2E8F0] hover:border-[#94A3B8]'
                }`}
              >
                <div className="flex items-center justify-between gap-2 mb-1.5">
                  <span className="text-sm font-semibold text-[#0F172A]">
                    {profile.label}
                  </span>
                  <span className="text-xs font-mono text-[#1E3A8A]">
                    {isSelected ? '已启用' : '点击切换'}
                  </span>
                </div>
                <p className="text-xs text-[#475569] leading-relaxed">
                  {profile.shortDesc}
                </p>
              </button>
            );
          })}
        </div>
      </section>

      {/* Interactive 4-Dimension Band Descriptor Matrix */}
      <section aria-label="四大评分维度细则矩阵" className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <h2 className="text-base font-semibold text-[#0F172A]">
            02. 四大核心评分维度（Band 5–9 对照表）
          </h2>

          <div
            role="tablist"
            aria-label="选择评分维度"
            className="inline-flex flex-wrap items-center gap-1 p-1 bg-[#F1F5F9] rounded-lg border border-[#E2E8F0] self-start"
          >
            {CRITERIA_ORDER.map((key) => {
              const item = IELTS_RUBRIC_SPECS[key];
              const isActive = activeCriterion === key;
              return (
                <button
                  key={key}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  onClick={() => setActiveCriterion(key)}
                  className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                    isActive
                      ? 'bg-white text-[#0F172A] shadow-xs'
                      : 'text-[#475569] hover:text-[#0F172A]'
                  }`}
                >
                  {key} · {item.nameZh}
                </button>
              );
            })}
          </div>
        </div>

        <div className="bg-white border border-[#E2E8F0] rounded-xl p-5 sm:p-6 space-y-5">
          <div className="flex flex-col lg:flex-row lg:items-start lg:justify-between gap-4 pb-4 border-b border-[#F1F5F9]">
            <div className="space-y-1">
              <div className="text-xs text-[#64748B]">
                <span className="font-mono font-semibold text-[#1E3A8A]">
                  {spec.key}
                </span>
                <span className="mx-2" aria-hidden="true">
                  ·
                </span>
                <span>{spec.nameEn}</span>
                <span className="mx-2" aria-hidden="true">
                  ·
                </span>
                <span>{spec.weightLabel}</span>
              </div>
              <h3 className="text-lg font-semibold text-[#0F172A]">
                {spec.nameZh}
              </h3>
              <p className="text-sm text-[#475569]">{spec.summaryZh}</p>
            </div>

            <div className="lg:max-w-md bg-[#F8FAFC] border border-[#E2E8F0] rounded-lg p-3.5">
              <div className="text-xs font-semibold text-[#0F172A] mb-1.5">
                Skill 代码量化指标（Key Rubric Indicators）
              </div>
              <ul className="space-y-1 text-xs text-[#475569]">
                {spec.codeIndicators.map((ind) => (
                  <li key={ind}>— {ind}</li>
                ))}
              </ul>
            </div>
          </div>

          {/* Band Rows Table */}
          <div className="divide-y divide-[#F1F5F9]">
            {spec.descriptors.map((row) => (
              <div
                key={row.band}
                className="py-4 grid grid-cols-1 lg:grid-cols-[130px_1fr_1fr] gap-3 lg:gap-6 items-start"
              >
                <div>
                  <div className="font-mono text-base font-semibold tabular-nums text-[#0F172A]">
                    Band {row.band}.0
                  </div>
                  <div className="text-xs text-[#64748B]">
                    {row.label.split('·')[1]?.trim()}
                  </div>
                </div>
                <div className="space-y-1">
                  <p className="text-sm text-[#0F172A] leading-relaxed">
                    {row.zh}
                  </p>
                  <p className="text-xs text-[#1E3A8A]">
                    考场特征：{row.examSignal}
                  </p>
                </div>
                <p className="text-xs text-[#64748B] leading-relaxed">
                  {row.en}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* GitHub Reference Repos + Live SKILL.md Prompt Viewer */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
        <section
          aria-label="GitHub 开源参考仓库"
          className="bg-white border border-[#E2E8F0] rounded-xl p-5 sm:p-6 space-y-4"
        >
          <h2 className="text-base font-semibold text-[#0F172A]">
            03. 参考的 GitHub 开源评分 Skill 仓库
          </h2>
          <div className="divide-y divide-[#F1F5F9]">
            {GITHUB_SKILL_REFERENCES.map((ref) => (
              <div key={ref.repo} className="py-3.5 first:pt-0 last:pb-0 space-y-1">
                <div className="flex items-center justify-between gap-2">
                  <a
                    href={ref.url}
                    target="_blank"
                    rel="noreferrer"
                    className="font-mono text-xs font-semibold text-[#1E3A8A] hover:underline inline-flex items-center gap-1"
                  >
                    {ref.repo}
                    <ExternalLink className="w-3 h-3" />
                  </a>
                  <span className="text-[11px] font-mono text-[#64748B]">
                    {ref.artifact}
                  </span>
                </div>
                <p className="text-xs text-[#475569] leading-relaxed">
                  {ref.contributionZh}
                </p>
              </div>
            ))}
          </div>
        </section>

        <section
          aria-label="实时注入的 SKILL.md 提示词"
          className="bg-white border border-[#E2E8F0] rounded-xl p-5 sm:p-6 space-y-3"
        >
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="text-base font-semibold text-[#0F172A]">
                04. 当前注入模型的 SKILL.md 源码
              </h2>
              <p className="text-xs text-[#64748B]">
                随严格度校准实时更新，直接作为系统规则驱动评分
              </p>
            </div>
            <button
              type="button"
              onClick={handleCopySkill}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[#0F172A] bg-[#F8FAFC] hover:bg-[#F1F5F9] border border-[#CBD5E1] rounded-lg transition-colors whitespace-nowrap shrink-0"
            >
              {copied ? (
                <>
                  <Check className="w-3.5 h-3.5 text-[#059669]" />
                  已复制
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5" />
                  复制 SKILL.md
                </>
              )}
            </button>
          </div>

          <pre className="p-4 bg-[#0F172A] text-[#E2E8F0] text-xs font-mono leading-relaxed rounded-lg overflow-x-auto max-h-[340px] whitespace-pre-wrap">
            {skillMarkdown}
          </pre>
        </section>
      </div>
    </div>
  );
}
