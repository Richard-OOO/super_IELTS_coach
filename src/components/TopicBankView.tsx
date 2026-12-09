import { useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  Download,
  FileJson,
  Loader2,
  Plus,
  Search,
  Sparkles,
  Trash2,
  Upload,
} from 'lucide-react';
import { filterTopics } from '../utils/ieltsScoring';
import {
  buildNormalizedTopicBank,
  generateSampleTopicBankJson,
  normalizeDifficulty,
  normalizeExamPart,
  parseTopicBankJson,
} from '../utils/topicImporter';
import type {
  ExamPart,
  IeltsTopic,
  ImportedTopicDraft,
  TopicBank,
} from '../types/ielts';

interface TopicBankViewProps {
  topicBanks: TopicBank[];
  topics: IeltsTopic[];
  activeTopicId: string;
  onSelectTopic: (topic: IeltsTopic) => void;
  onImportBank: (bank: TopicBank, importedTopics: IeltsTopic[]) => void;
  onDeleteBank: (bankId: string) => void;
}

const PART_FILTERS: Array<{ id: ExamPart | 'all'; label: string }> = [
  { id: 'all', label: '全部题型' },
  { id: 'part1', label: 'Part 1' },
  { id: 'part2', label: 'Part 2 话题卡' },
  { id: 'part3', label: 'Part 3 讨论' },
  { id: 'full', label: '全真套题' },
];

type ImportMode = 'ai_text' | 'json_file' | 'manual';

const SAMPLE_SEASON_RAW_TEXT = `2026年 9-12月 雅思口语换题季新题精选

Part 1 - Public Parks & Green Spaces (城市公园)
1. How often do you visit public parks in your city?
2. What activities do people usually do in parks on weekends?
3. Do you think cities need more green spaces today?

Part 2 - Describe a book or podcast that changed how you think about a topic
You should say:
- what the book or podcast was about
- when and why you came across it
- which idea surprised you the most
- and explain how it influenced your perspective afterwards
Follow-up: Do you prefer reading physical books or listening to podcasts?

Part 3 - Reading Habits & Information Overload (阅读习惯与信息过载)
1. Why do fewer young adults read long-form books compared with previous generations?
2. How can people distinguish reliable analysis from superficial content online?`;

export function TopicBankView({
  topicBanks,
  topics,
  activeTopicId,
  onSelectTopic,
  onImportBank,
  onDeleteBank,
}: TopicBankViewProps) {
  const [selectedBankId, setSelectedBankId] = useState<string>('all');
  const [partFilter, setPartFilter] = useState<ExamPart | 'all'>('all');
  const [categoryFilter, setCategoryFilter] = useState<string>('all');
  const [query, setQuery] = useState('');

  // Importer Panel State
  const [showImporter, setShowImporter] = useState(false);
  const [importMode, setImportMode] = useState<ImportMode>('ai_text');
  const [bankName, setBankName] = useState('2026 当季自定义导入题库');
  const [seasonLabel, setSeasonLabel] = useState('2026 Q4 换题季');
  const [rawText, setRawText] = useState('');
  const [jsonInput, setJsonInput] = useState('');
  const [isParsingAi, setIsParsingAi] = useState(false);
  const [importErrors, setImportErrors] = useState<string[]>([]);
  const [previewDrafts, setPreviewDrafts] = useState<ImportedTopicDraft[]>([]);
  const [importSuccessMessage, setImportSuccessMessage] = useState<string | null>(
    null
  );

  // Manual single-topic form state
  const [manualPart, setManualPart] = useState<ExamPart>('part2');
  const [manualCategory, setManualCategory] = useState('Daily Life');
  const [manualTitle, setManualTitle] = useState('');
  const [manualTitleZh, setManualTitleZh] = useState('');
  const [manualQuestionsText, setManualQuestionsText] = useState('');
  const [manualBulletsText, setManualBulletsText] = useState('');
  const [manualHintsText, setManualHintsText] = useState('');

  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const topicsInSelectedBank = useMemo(() => {
    if (selectedBankId === 'all') return topics;
    return topics.filter((t) => t.bankId === selectedBankId);
  }, [selectedBankId, topics]);

  const categories = useMemo(() => {
    const unique = Array.from(new Set(topicsInSelectedBank.map((t) => t.category)));
    return ['all', ...unique];
  }, [topicsInSelectedBank]);

  const filtered = useMemo(
    () => filterTopics(topicsInSelectedBank, partFilter, categoryFilter, query),
    [topicsInSelectedBank, partFilter, categoryFilter, query]
  );

  const bankTopicCounts = useMemo(() => {
    const counts = new Map<string, number>();
    for (const topic of topics) {
      counts.set(topic.bankId, (counts.get(topic.bankId) ?? 0) + 1);
    }
    return counts;
  }, [topics]);

  const handleAiParse = async () => {
    setImportErrors([]);
    setImportSuccessMessage(null);
    if (rawText.trim().length < 15) {
      setImportErrors(['请先粘贴当季题库文本（至少 15 个字符），或点击“载入换题季示例文本”。']);
      return;
    }

    setIsParsingAi(true);
    try {
      const response = await fetch('/api/topics/parse', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ rawText }),
      });
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || 'AI 题库解析失败，请稍后重试。');
      }

      if (data.suggestedBankName) setBankName(data.suggestedBankName);
      if (data.suggestedSeasonLabel) setSeasonLabel(data.suggestedSeasonLabel);

      const drafts: ImportedTopicDraft[] = Array.isArray(data.topics)
        ? data.topics.map((item: Record<string, unknown>) => ({
            part: normalizeExamPart(String(item.part ?? 'part1')),
            category: String(item.category || 'Season Bank'),
            title: String(item.title || 'Untitled Topic'),
            titleZh: String(item.titleZh || item.title || '自定义口语话题'),
            difficulty: normalizeDifficulty(String(item.difficulty ?? 'Band 7.0+')),
            questions: Array.isArray(item.questions)
              ? item.questions.map(String)
              : [String(item.title ?? '')],
            cueCard:
              item.cueCard && typeof item.cueCard === 'object'
                ? {
                    prompt: String(
                      (item.cueCard as Record<string, unknown>).prompt ||
                        item.title ||
                        ''
                    ),
                    bullets: Array.isArray(
                      (item.cueCard as Record<string, unknown>).bullets
                    )
                      ? (
                          (item.cueCard as Record<string, unknown>)
                            .bullets as unknown[]
                        ).map(String)
                      : [],
                    followUp: String(
                      (item.cueCard as Record<string, unknown>).followUp ||
                        'Would you recommend this to others?'
                    ),
                  }
                : undefined,
            lexicalHints: Array.isArray(item.lexicalHints)
              ? item.lexicalHints.map(String)
              : [],
          }))
        : [];

      if (drafts.length === 0) {
        setImportErrors(['未能从文本中识别出有效题目，请补充完整的英文或中文题干。']);
      } else {
        setPreviewDrafts(drafts);
      }
    } catch (err) {
      setImportErrors([
        err instanceof Error ? err.message : '解析请求失败，请检查网络或重试。',
      ]);
    } finally {
      setIsParsingAi(false);
    }
  };

  const handleValidateJson = (textOverride?: string) => {
    setImportErrors([]);
    setImportSuccessMessage(null);
    const source = textOverride ?? jsonInput;
    const result = parseTopicBankJson(source);
    if (result.bankName) setBankName(result.bankName);
    if (result.seasonLabel) setSeasonLabel(result.seasonLabel);
    if (result.errors.length > 0) {
      setImportErrors(result.errors);
    }
    setPreviewDrafts(result.drafts);
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const content = String(reader.result ?? '');
      if (file.name.endsWith('.json')) {
        setImportMode('json_file');
        setJsonInput(content);
        handleValidateJson(content);
      } else {
        setImportMode('ai_text');
        setRawText(content);
        setImportErrors([]);
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const handleCommitImportedBank = () => {
    setImportErrors([]);
    if (!bankName.trim()) {
      setImportErrors(['请填写新题库集名称（例如：2026年9-12月当季题库）。']);
      return;
    }
    if (previewDrafts.length === 0) {
      setImportErrors(['请先解析或校验出至少 1 道题目再保存导入。']);
      return;
    }

    const { bank, topics: newTopics } = buildNormalizedTopicBank({
      name: bankName,
      seasonLabel,
      description:
        importMode === 'ai_text'
          ? `通过 Gemini AI 结构化解析导入，共 ${previewDrafts.length} 题。`
          : `通过 JSON 文件规范校验导入，共 ${previewDrafts.length} 题。`,
      sourceType: importMode === 'ai_text' ? 'imported_ai' : 'imported_json',
      drafts: previewDrafts,
    });

    onImportBank(bank, newTopics);
    setSelectedBankId(bank.id);
    setPreviewDrafts([]);
    setRawText('');
    setJsonInput('');
    setImportSuccessMessage(
      `已成功导入题库集「${bank.name}」（共 ${newTopics.length} 题），并绑定规范实体 bankId: ${bank.id}。`
    );
  };

  const handleManualSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setImportErrors([]);
    setImportSuccessMessage(null);

    if (!manualTitle.trim()) {
      setImportErrors(['请填写英文题目标题。']);
      return;
    }
    const questions = manualQuestionsText
      .split('\n')
      .map((l) => l.trim())
      .filter(Boolean);
    if (questions.length === 0) {
      setImportErrors(['请至少输入 1 条英文考官问题或 Cue Card 主题句。']);
      return;
    }
    const bullets = manualBulletsText
      .split('\n')
      .map((l) => l.trim())
      .filter(Boolean);
    const lexicalHints = manualHintsText
      .split(/[,，\n]/)
      .map((l) => l.trim())
      .filter(Boolean);

    const draft: ImportedTopicDraft = {
      part: manualPart,
      category: manualCategory.trim() || 'Custom',
      title: manualTitle.trim(),
      titleZh: manualTitleZh.trim() || manualTitle.trim(),
      difficulty: manualPart === 'part3' ? 'Band 8.0+' : 'Band 7.0+',
      questions,
      cueCard:
        manualPart === 'part2' || manualPart === 'full'
          ? {
              prompt: questions[0],
              bullets:
                bullets.length > 0
                  ? bullets
                  : [
                      'what it is and when it happened',
                      'who was involved',
                      'what details stood out',
                      'and explain why it was meaningful to you',
                    ],
              followUp: 'Would you share this experience with friends?',
            }
          : undefined,
      lexicalHints,
    };

    const { bank, topics: created } = buildNormalizedTopicBank({
      name: bankName.trim() || '我的手工自建题库',
      seasonLabel: seasonLabel.trim() || '手工录入',
      description: `手工录入的雅思口语自建题库。`,
      sourceType: 'manual',
      drafts: [draft],
    });

    onImportBank(bank, created);
    setSelectedBankId(bank.id);
    setManualTitle('');
    setManualTitleZh('');
    setManualQuestionsText('');
    setManualBulletsText('');
    setManualHintsText('');
    setImportSuccessMessage(
      `已保存自定义题目「${created[0].title}」至题库集「${bank.name}」。`
    );
  };

  const handleExportBankJson = (bank: TopicBank) => {
    const bankTopics = topics.filter((t) => t.bankId === bank.id);
    const payload = {
      bankName: bank.name,
      seasonLabel: bank.seasonLabel,
      exportedAt: new Date().toISOString(),
      topics: bankTopics.map(({ id: _id, bankId: _bid, ...rest }) => rest),
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${bank.id}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="max-w-[1280px] mx-auto px-4 sm:px-6 py-6 sm:py-8 space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-4 pb-5 border-b border-[#E5E7EB]">
        <div>
          <p className="text-xs text-[#64748B] mb-1">
            TopicBank (1) → Topic (N) 规范实体管理 · 支持导入当季换题库并直接用于实时语音模考
          </p>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#0F172A]">
            雅思口语题库与当季题库导入
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={() => {
              setShowImporter((v) => !v);
              setImportErrors([]);
              setImportSuccessMessage(null);
            }}
            className={`inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 ${
              showImporter
                ? 'bg-[#0F172A] text-white'
                : 'bg-[#172554] text-white hover:bg-[#1E3A8A]'
            }`}
          >
            <Upload className="w-4 h-4" />
            {showImporter ? '收起导入面板' : '导入当前 / 当季题库'}
          </button>
        </div>
      </div>

      {/* Feedback Banner */}
      {importSuccessMessage && (
        <div
          role="status"
          className="bg-[#ECFDF5] border border-[#A7F3D0] text-[#065F46] rounded-xl px-4 py-3 text-sm flex items-center justify-between gap-3"
        >
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>{importSuccessMessage}</span>
          </div>
          <button
            type="button"
            onClick={() => setImportSuccessMessage(null)}
            className="text-xs font-medium underline shrink-0"
          >
            关闭
          </button>
        </div>
      )}

      {/* Expandable Topic Bank Importer Workspace */}
      {showImporter && (
        <section
          aria-label="当季题库导入工作台"
          className="bg-white border border-[#CBD5E1] rounded-xl p-5 sm:p-6 space-y-5"
        >
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-4 border-b border-[#F1F5F9]">
            <div>
              <h2 className="font-display text-xl font-bold text-[#0F172A]">
                导入新的当季题库集（TopicBank）
              </h2>
              <p className="text-xs text-[#64748B] mt-0.5">
                导入后会创建独立的 TopicBank 实体并自动关联其下所有 Topic，随时可筛选、导出或切入考场。
              </p>
            </div>

            <div
              role="tablist"
              aria-label="选择导入方式"
              className="inline-flex flex-wrap items-center gap-1 p-1 bg-[#F1F5F9] rounded-lg border border-[#E2E8F0] self-start"
            >
              <button
                type="button"
                role="tab"
                aria-selected={importMode === 'ai_text'}
                onClick={() => {
                  setImportMode('ai_text');
                  setImportErrors([]);
                }}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                  importMode === 'ai_text'
                    ? 'bg-white text-[#0F172A] shadow-xs'
                    : 'text-[#475569] hover:text-[#0F172A]'
                }`}
              >
                AI 智能解析原始文本
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={importMode === 'json_file'}
                onClick={() => {
                  setImportMode('json_file');
                  setImportErrors([]);
                }}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                  importMode === 'json_file'
                    ? 'bg-white text-[#0F172A] shadow-xs'
                    : 'text-[#475569] hover:text-[#0F172A]'
                }`}
              >
                JSON / 文件导入
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={importMode === 'manual'}
                onClick={() => {
                  setImportMode('manual');
                  setImportErrors([]);
                }}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                  importMode === 'manual'
                    ? 'bg-white text-[#0F172A] shadow-xs'
                    : 'text-[#475569] hover:text-[#0F172A]'
                }`}
              >
                单题手工录入
              </button>
            </div>
          </div>

          {/* Shared Bank Metadata Inputs */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label
                htmlFor="import-bank-name"
                className="block text-xs font-medium text-[#475569] mb-1"
              >
                题库集名称（TopicBank Name）
              </label>
              <input
                id="import-bank-name"
                type="text"
                value={bankName}
                onChange={(e) => setBankName(e.target.value)}
                placeholder="例如：2026年 9-12月 当季新题库"
                className="w-full h-10 px-3 text-sm bg-white border border-[#CBD5E1] rounded-lg focus:outline-none focus:border-[#172554]"
              />
            </div>
            <div>
              <label
                htmlFor="import-season-label"
                className="block text-xs font-medium text-[#475569] mb-1"
              >
                题季标签（Season Label）
              </label>
              <input
                id="import-season-label"
                type="text"
                value={seasonLabel}
                onChange={(e) => setSeasonLabel(e.target.value)}
                placeholder="例如：2026 Q4 换题季"
                className="w-full h-10 px-3 text-sm bg-white border border-[#CBD5E1] rounded-lg focus:outline-none focus:border-[#172554]"
              />
            </div>
          </div>

          {/* Mode 1: AI Raw Text Parse */}
          {importMode === 'ai_text' && (
            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <label
                  htmlFor="ai-raw-topic-text"
                  className="text-xs font-medium text-[#475569]"
                >
                  粘贴任意格式的当季题单（支持中英混合、Part 1/2/3、Markdown 或从 PDF 复制的原文）
                </label>
                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={() => setRawText(SAMPLE_SEASON_RAW_TEXT)}
                    className="text-xs font-medium text-[#172554] hover:underline"
                  >
                    填入 2026 换题季示例文本
                  </button>
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="text-xs font-medium text-[#475569] hover:text-[#0F172A] underline"
                  >
                    从本地 .txt / .md 文件读取
                  </button>
                </div>
              </div>

              <textarea
                id="ai-raw-topic-text"
                rows={7}
                value={rawText}
                onChange={(e) => setRawText(e.target.value)}
                placeholder="在此粘贴你收集的当季雅思口语 Part 1 / Part 2 Cue Card / Part 3 题库文本..."
                className="w-full p-3.5 text-sm bg-[#FAF9F6] border border-[#CBD5E1] rounded-lg focus:outline-none focus:border-[#172554] font-sans leading-relaxed"
              />

              <div className="flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={handleAiParse}
                  disabled={isParsingAi}
                  className="inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold text-white bg-[#172554] hover:bg-[#1E3A8A] rounded-lg disabled:opacity-50 transition-colors"
                >
                  {isParsingAi ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      正在使用 Gemini 结构化提取题目...
                    </>
                  ) : (
                    <>
                      <Sparkles className="w-4 h-4" />
                      AI 智能解析为标准题库
                    </>
                  )}
                </button>
              </div>
            </div>
          )}

          {/* Mode 2: JSON / File Import */}
          {importMode === 'json_file' && (
            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <label
                  htmlFor="json-topic-input"
                  className="text-xs font-medium text-[#475569]"
                >
                  粘贴标准 JSON 题库包，或上传本地 `.json` 文件
                </label>
                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={() => {
                      const sample = generateSampleTopicBankJson();
                      setJsonInput(sample);
                      handleValidateJson(sample);
                    }}
                    className="inline-flex items-center gap-1 text-xs font-medium text-[#172554] hover:underline"
                  >
                    <FileJson className="w-3.5 h-3.5" />
                    载入标准 JSON 模板并校验
                  </button>
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="text-xs font-medium text-[#475569] hover:text-[#0F172A] underline"
                  >
                    上传本地 JSON 文件
                  </button>
                </div>
              </div>

              <textarea
                id="json-topic-input"
                rows={8}
                value={jsonInput}
                onChange={(e) => setJsonInput(e.target.value)}
                placeholder='{ "bankName": "2026年 9-12月 当季题库", "topics": [ ... ] }'
                className="w-full p-3.5 text-xs font-mono bg-[#0F172A] text-[#E2E8F0] border border-[#334155] rounded-lg focus:outline-none focus:border-[#1E3A8A] leading-relaxed"
              />

              <button
                type="button"
                onClick={() => handleValidateJson()}
                className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-[#0F172A] bg-[#F1F5F9] hover:bg-[#E2E8F0] border border-[#CBD5E1] rounded-lg transition-colors"
              >
                校验 JSON 并生成导入预览
              </button>
            </div>
          )}

          {/* Mode 3: Manual Form */}
          {importMode === 'manual' && (
            <form onSubmit={handleManualSubmit} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label
                    htmlFor="manual-part"
                    className="block text-xs font-medium text-[#475569] mb-1"
                  >
                    考试环节
                  </label>
                  <select
                    id="manual-part"
                    value={manualPart}
                    onChange={(e) => setManualPart(e.target.value as ExamPart)}
                    className="w-full h-10 px-3 text-sm bg-white border border-[#CBD5E1] rounded-lg"
                  >
                    <option value="part1">Part 1 日常问答</option>
                    <option value="part2">Part 2 话题陈述</option>
                    <option value="part3">Part 3 深度探讨</option>
                    <option value="full">全真模考套题</option>
                  </select>
                </div>
                <div>
                  <label
                    htmlFor="manual-category"
                    className="block text-xs font-medium text-[#475569] mb-1"
                  >
                    话题分类
                  </label>
                  <input
                    id="manual-category"
                    type="text"
                    value={manualCategory}
                    onChange={(e) => setManualCategory(e.target.value)}
                    className="w-full h-10 px-3 text-sm bg-white border border-[#CBD5E1] rounded-lg"
                  />
                </div>
                <div>
                  <label
                    htmlFor="manual-title-zh"
                    className="block text-xs font-medium text-[#475569] mb-1"
                  >
                    中文标题
                  </label>
                  <input
                    id="manual-title-zh"
                    type="text"
                    value={manualTitleZh}
                    onChange={(e) => setManualTitleZh(e.target.value)}
                    placeholder="例：一本改变你想法的书"
                    className="w-full h-10 px-3 text-sm bg-white border border-[#CBD5E1] rounded-lg"
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="manual-title-en"
                  className="block text-xs font-medium text-[#475569] mb-1"
                >
                  英文题目标题（必填）
                </label>
                <input
                  id="manual-title-en"
                  type="text"
                  value={manualTitle}
                  onChange={(e) => setManualTitle(e.target.value)}
                  placeholder="Example: A Book That Changed Your Perspective"
                  className="w-full h-10 px-3 text-sm bg-white border border-[#CBD5E1] rounded-lg"
                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label
                    htmlFor="manual-questions"
                    className="block text-xs font-medium text-[#475569] mb-1"
                  >
                    英文考官提问 / Cue Card 主题句（每行一条）
                  </label>
                  <textarea
                    id="manual-questions"
                    rows={4}
                    value={manualQuestionsText}
                    onChange={(e) => setManualQuestionsText(e.target.value)}
                    placeholder="Describe a book that changed the way you think..."
                    className="w-full p-3 text-sm bg-white border border-[#CBD5E1] rounded-lg"
                  />
                </div>

                <div>
                  <label
                    htmlFor="manual-bullets"
                    className="block text-xs font-medium text-[#475569] mb-1"
                  >
                    Part 2 提示要点（可选，每行一条）
                  </label>
                  <textarea
                    id="manual-bullets"
                    rows={4}
                    value={manualBulletsText}
                    onChange={(e) => setManualBulletsText(e.target.value)}
                    placeholder={'what the book was about\nwhen you read it\nwhy it left an impression'}
                    className="w-full p-3 text-sm bg-white border border-[#CBD5E1] rounded-lg"
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="manual-hints"
                  className="block text-xs font-medium text-[#475569] mb-1"
                >
                  Band 7.5+ 地道搭配提示（可选，用逗号分隔）
                </label>
                <input
                  id="manual-hints"
                  type="text"
                  value={manualHintsText}
                  onChange={(e) => setManualHintsText(e.target.value)}
                  placeholder="broaden my horizons, thought-provoking argument, paradigm shift"
                  className="w-full h-10 px-3 text-sm bg-white border border-[#CBD5E1] rounded-lg"
                />
              </div>

              <button
                type="submit"
                className="inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold text-white bg-[#172554] hover:bg-[#1E3A8A] rounded-lg transition-colors"
              >
                <Plus className="w-4 h-4" />
                保存此题为新题库
              </button>
            </form>
          )}

          {/* Hidden shared file input */}
          <input
            ref={fileInputRef}
            type="file"
            accept=".json,.txt,.md"
            onChange={handleFileUpload}
            className="hidden"
          />

          {/* Validation Errors */}
          {importErrors.length > 0 && (
            <div
              role="alert"
              className="bg-[#FEF2F2] border border-[#FECACA] text-[#991B1B] rounded-lg p-3.5 text-xs space-y-1"
            >
              {importErrors.map((err, idx) => (
                <div key={idx} className="flex items-start gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{err}</span>
                </div>
              ))}
            </div>
          )}

          {/* Parsed Preview Ledger before Commit */}
          {previewDrafts.length > 0 && (
            <div className="border-t border-[#E5E7EB] pt-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h3 className="text-sm font-semibold text-[#0F172A]">
                    待导入题目明细预览（共 {previewDrafts.length} 题）
                  </h3>
                  <p className="text-xs text-[#64748B]">
                    确认无误后点击右侧按钮写入题库实体并立即可用于模考
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleCommitImportedBank}
                  className="inline-flex items-center gap-2 px-5 py-2 text-sm font-semibold text-white bg-[#059669] hover:bg-[#047857] rounded-lg transition-colors whitespace-nowrap shrink-0"
                >
                  <CheckCircle2 className="w-4 h-4" />
                  确认保存为题库集（{previewDrafts.length} 题）
                </button>
              </div>

              <div className="border border-[#E2E8F0] rounded-lg divide-y divide-[#F1F5F9] max-h-64 overflow-y-auto bg-[#FAF9F6]">
                {previewDrafts.map((draft, idx) => (
                  <div
                    key={`${draft.title}-${idx}`}
                    className="p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs"
                  >
                    <div className="space-y-0.5 min-w-0">
                      <div className="flex items-center gap-2 text-[#64748B]">
                        <span className="font-mono font-semibold text-[#172554] uppercase">
                          {draft.part}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span>{draft.category}</span>
                        <span aria-hidden="true">·</span>
                        <span>{draft.questions.length} 条问题</span>
                      </div>
                      <div className="font-semibold text-[#0F172A] truncate">
                        {draft.title} — {draft.titleZh}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        setPreviewDrafts((prev) =>
                          prev.filter((_, i) => i !== idx)
                        )
                      }
                      className="text-[#64748B] hover:text-[#B91C1C] shrink-0 self-start sm:self-center"
                    >
                      移除
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}
        </section>
      )}

      {/* TopicBank Entity Selector Strip */}
      <section aria-label="题库集列表" className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-semibold text-[#0F172A]">
            已载入的题库集（TopicBank 实体）
          </h2>
          <span className="text-xs font-mono tabular-nums text-[#64748B]">
            共 {topicBanks.length} 套 · {topics.length} 道题
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <button
            type="button"
            onClick={() => setSelectedBankId('all')}
            className={`text-left p-4 rounded-xl border transition-colors ${
              selectedBankId === 'all'
                ? 'bg-[#EFF6FF]/60 border-[#172554]'
                : 'bg-white border-[#E5E7EB] hover:border-[#94A3B8]'
            }`}
          >
            <div className="flex items-center justify-between text-xs text-[#64748B] mb-1">
              <span className="font-mono font-semibold text-[#172554]">ALL BANKS</span>
              <span className="font-mono tabular-nums">{topics.length} 题</span>
            </div>
            <div className="text-sm font-semibold text-[#0F172A]">
              全部已载入题库
            </div>
            <p className="text-xs text-[#64748B] mt-1">
              合并浏览官方内置题库与你导入的全部当季换题库
            </p>
          </button>

          {topicBanks.map((bank) => {
            const count = bankTopicCounts.get(bank.id) ?? 0;
            const active = selectedBankId === bank.id;
            return (
              <div
                key={bank.id}
                className={`p-4 rounded-xl border transition-colors flex flex-col justify-between gap-3 ${
                  active
                    ? 'bg-[#EFF6FF]/60 border-[#172554]'
                    : 'bg-white border-[#E5E7EB] hover:border-[#94A3B8]'
                }`}
              >
                <button
                  type="button"
                  onClick={() => setSelectedBankId(bank.id)}
                  className="text-left space-y-1"
                >
                  <div className="flex items-center justify-between gap-2 text-xs text-[#64748B]">
                    <span>{bank.seasonLabel}</span>
                    <span className="font-mono tabular-nums">{count} 题</span>
                  </div>
                  <div className="text-sm font-semibold text-[#0F172A]">
                    {bank.name}
                  </div>
                  <p className="text-xs text-[#64748B] line-clamp-2">
                    {bank.description}
                  </p>
                </button>

                <div className="flex items-center justify-between pt-2 border-t border-[#F1F5F9] text-[11px] text-[#64748B]">
                  <span className="font-mono truncate max-w-[160px]">{bank.id}</span>
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      aria-label={`导出 ${bank.name} 为 JSON`}
                      onClick={() => handleExportBankJson(bank)}
                      className="inline-flex items-center gap-1 text-[#172554] hover:underline"
                    >
                      <Download className="w-3 h-3" />
                      导出
                    </button>
                    {bank.sourceType !== 'builtin' && (
                      <button
                        type="button"
                        aria-label={`删除题库 ${bank.name}`}
                        onClick={() => {
                          onDeleteBank(bank.id);
                          if (selectedBankId === bank.id) {
                            setSelectedBankId('all');
                          }
                        }}
                        className="inline-flex items-center gap-1 text-[#9F1239] hover:underline"
                      >
                        <Trash2 className="w-3 h-3" />
                        删除
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Filter & Search Row */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 pt-2">
        <div
          role="tablist"
          aria-label="按考试环节筛选"
          className="grid grid-cols-2 sm:inline-flex items-center gap-1 p-1 bg-[#F1F5F9] rounded-lg border border-[#E2E8F0] self-start w-full sm:w-auto"
        >
          {PART_FILTERS.map((pf) => {
            const active = partFilter === pf.id;
            return (
              <button
                key={pf.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setPartFilter(pf.id)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 text-center ${
                  active
                    ? 'bg-white text-[#0F172A] shadow-xs'
                    : 'text-[#475569] hover:text-[#0F172A]'
                }`}
              >
                {pf.label}
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="relative flex-1 sm:w-64">
            <Search
              aria-hidden="true"
              className="w-4 h-4 text-[#64748B] absolute left-3 top-1/2 -translate-y-1/2"
            />
            <label htmlFor="topic-search" className="sr-only">
              搜索中英文话题
            </label>
            <input
              id="topic-search"
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="搜索话题关键词（中/英文）..."
              className="w-full h-9 pl-9 pr-3 text-xs bg-white border border-[#CBD5E1] rounded-lg focus:outline-none focus:border-[#172554]"
            />
          </div>

          <select
            aria-label="按主题领域筛选"
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className="h-9 px-3 text-xs font-medium text-[#0F172A] bg-white border border-[#CBD5E1] rounded-lg focus:outline-none focus:border-[#172554]"
          >
            {categories.map((cat) => (
              <option key={cat} value={cat}>
                {cat === 'all' ? '全部主题领域' : cat}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Topic Grid */}
      {filtered.length === 0 ? (
        <div className="bg-white border border-[#E5E7EB] rounded-xl p-10 text-center space-y-2">
          <p className="text-sm font-medium text-[#0F172A]">
            未找到匹配的口语题目
          </p>
          <button
            type="button"
            onClick={() => {
              setSelectedBankId('all');
              setPartFilter('all');
              setCategoryFilter('all');
              setQuery('');
            }}
            className="text-xs font-medium text-[#172554] hover:underline"
          >
            重置全部筛选条件
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {filtered.map((topic) => {
            const isCurrent = topic.id === activeTopicId;
            return (
              <article
                key={topic.id}
                className={`bg-white rounded-xl p-5 border flex flex-col justify-between gap-4 transition-colors ${
                  isCurrent
                    ? 'border-[#172554] bg-[#EFF6FF]/20'
                    : 'border-[#E5E7EB] hover:border-[#94A3B8]'
                }`}
              >
                <div className="space-y-2">
                  <div className="flex items-center gap-2 text-xs text-[#64748B]">
                    <span className="font-mono font-semibold text-[#172554]">
                      {topic.part.toUpperCase()}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>{topic.category}</span>
                    <span aria-hidden="true">·</span>
                    <span>{topic.difficulty}</span>
                  </div>
                  <h3 className="font-display text-lg font-bold text-[#0F172A] leading-snug">
                    {topic.title}
                  </h3>
                  <p className="text-xs font-medium text-[#475569]">
                    {topic.titleZh}
                  </p>
                  <p className="text-xs text-[#64748B] leading-relaxed line-clamp-3">
                    {topic.cueCard ? topic.cueCard.prompt : topic.questions[0]}
                  </p>
                </div>

                <div className="pt-3 border-t border-[#F1F5F9] flex items-center justify-between gap-2">
                  <span className="text-[11px] text-[#64748B]">
                    {isCurrent ? '当前考场题目' : `含 ${topic.lexicalHints.length} 组高分搭配`}
                  </span>
                  <button
                    type="button"
                    onClick={() => onSelectTopic(topic)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-white bg-[#0F172A] hover:bg-[#172554] rounded-lg transition-colors whitespace-nowrap shrink-0"
                  >
                    选用此题模考
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
