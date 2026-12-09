import type {
  ExamPart,
  IeltsTopic,
  ImportedTopicDraft,
  TopicBank,
  TopicBankSourceType,
  TranscriptMessage,
  TranscriptTurnLineItem,
} from '../types/ielts';

const VALID_PARTS: ExamPart[] = ['part1', 'part2', 'part3', 'full'];
const VALID_DIFFICULTIES = ['Band 6.0+', 'Band 7.0+', 'Band 8.0+'] as const;

const SINGLE_WORD_FILLERS = new Set([
  'um',
  'uh',
  'er',
  'erm',
  'ah',
  'hmm',
  'like',
  'actually',
  'basically',
  'literally',
]);

const MULTI_WORD_FILLERS = ['you know', 'sort of', 'kind of', 'i mean'];

export function sanitizeSlugId(prefix: string, seed: string): string {
  const clean = seed
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 32);
  const rand = Math.random().toString(36).slice(2, 7);
  return `${prefix}-${clean || 'item'}-${rand}`;
}

export function normalizeDifficulty(
  raw?: string
): 'Band 6.0+' | 'Band 7.0+' | 'Band 8.0+' {
  if (raw && VALID_DIFFICULTIES.includes(raw as (typeof VALID_DIFFICULTIES)[number])) {
    return raw as 'Band 6.0+' | 'Band 7.0+' | 'Band 8.0+';
  }
  return 'Band 7.0+';
}

export function normalizeExamPart(raw?: string): ExamPart {
  const lower = (raw ?? '').trim().toLowerCase().replace(/\s+/g, '');
  if (VALID_PARTS.includes(lower as ExamPart)) return lower as ExamPart;
  if (lower.includes('1')) return 'part1';
  if (lower.includes('2') || lower.includes('cue')) return 'part2';
  if (lower.includes('3')) return 'part3';
  if (lower.includes('full') || lower.includes('mock')) return 'full';
  return 'part1';
}

/**
 * Validates and normalizes imported JSON payload (supports either an array of topics
 * or an object { bankName, seasonLabel, topics: [...] }).
 */
export function parseTopicBankJson(rawJson: string): {
  bankName?: string;
  seasonLabel?: string;
  drafts: ImportedTopicDraft[];
  errors: string[];
} {
  let parsed: unknown;
  try {
    parsed = JSON.parse(rawJson);
  } catch {
    return {
      drafts: [],
      errors: ['JSON 格式无法解析，请检查逗号、引号或括号是否完整。'],
    };
  }

  let rawTopics: unknown[] = [];
  let bankName: string | undefined;
  let seasonLabel: string | undefined;

  if (Array.isArray(parsed)) {
    rawTopics = parsed;
  } else if (parsed && typeof parsed === 'object') {
    const obj = parsed as Record<string, unknown>;
    if (typeof obj.bankName === 'string' && obj.bankName.trim()) {
      bankName = obj.bankName.trim();
    }
    if (typeof obj.seasonLabel === 'string' && obj.seasonLabel.trim()) {
      seasonLabel = obj.seasonLabel.trim();
    }
    if (Array.isArray(obj.topics)) {
      rawTopics = obj.topics;
    } else {
      return {
        drafts: [],
        errors: ['JSON 对象缺少 topics 数组字段。'],
      };
    }
  } else {
    return {
      drafts: [],
      errors: ['顶层 JSON 必须是题目数组或包含 topics 数组的对象。'],
    };
  }

  if (rawTopics.length === 0) {
    return { drafts: [], errors: ['导入数据中至少需要包含 1 道题目。'] };
  }

  const drafts: ImportedTopicDraft[] = [];
  const errors: string[] = [];

  rawTopics.forEach((item, idx) => {
    if (!item || typeof item !== 'object') {
      errors.push(`第 ${idx + 1} 条记录不是有效的对象。`);
      return;
    }
    const rec = item as Record<string, unknown>;
    const title = typeof rec.title === 'string' ? rec.title.trim() : '';
    const titleZh =
      typeof rec.titleZh === 'string' && rec.titleZh.trim()
        ? rec.titleZh.trim()
        : title;
    const part = normalizeExamPart(
      typeof rec.part === 'string' ? rec.part : 'part1'
    );
    const category =
      typeof rec.category === 'string' && rec.category.trim()
        ? rec.category.trim()
        : 'Custom Season';
    const difficulty = normalizeDifficulty(
      typeof rec.difficulty === 'string' ? rec.difficulty : undefined
    );

    const questions = Array.isArray(rec.questions)
      ? rec.questions
          .filter((q): q is string => typeof q === 'string' && q.trim().length > 0)
          .map((q) => q.trim())
      : [];

    let cueCard: ImportedTopicDraft['cueCard'];
    if (rec.cueCard && typeof rec.cueCard === 'object') {
      const cc = rec.cueCard as Record<string, unknown>;
      const prompt =
        typeof cc.prompt === 'string' && cc.prompt.trim()
          ? cc.prompt.trim()
          : title;
      const bullets = Array.isArray(cc.bullets)
        ? cc.bullets
            .filter((b): b is string => typeof b === 'string' && b.trim().length > 0)
            .map((b) => b.trim())
        : [];
      const followUp =
        typeof cc.followUp === 'string' && cc.followUp.trim()
          ? cc.followUp.trim()
          : 'Would you recommend this experience to others?';
      if (prompt) {
        cueCard = {
          prompt,
          bullets:
            bullets.length > 0
              ? bullets
              : [
                  'what it is and when it happened',
                  'who was involved',
                  'how you felt about it',
                  'and explain why it was memorable',
                ],
          followUp,
        };
      }
    }

    if (!title && !cueCard?.prompt && questions.length === 0) {
      errors.push(`第 ${idx + 1} 条记录缺少标题或问题内容，已跳过。`);
      return;
    }

    const finalTitle = title || cueCard?.prompt || questions[0];
    const finalQuestions =
      questions.length > 0
        ? questions
        : cueCard?.prompt
          ? [cueCard.prompt]
          : [finalTitle];

    const lexicalHints = Array.isArray(rec.lexicalHints)
      ? rec.lexicalHints
          .filter((h): h is string => typeof h === 'string' && h.trim().length > 0)
          .map((h) => h.trim())
          .slice(0, 8)
      : [];

    const part3Questions = Array.isArray(rec.part3Questions)
      ? rec.part3Questions
          .filter((q): q is string => typeof q === 'string' && q.trim().length > 0)
          .map((q) => q.trim())
      : undefined;

    drafts.push({
      part,
      category,
      title: finalTitle,
      titleZh: titleZh || finalTitle,
      difficulty,
      questions: finalQuestions,
      cueCard:
        part === 'part2' || part === 'full'
          ? cueCard ?? {
              prompt: finalQuestions[0],
              bullets: [
                'what it is and how you encountered it',
                'who you shared it with',
                'what made it stand out',
                'and explain why it matters to you',
              ],
              followUp: 'Do you think most people share a similar view?',
            }
          : cueCard,
      part3Questions,
      lexicalHints,
    });
  });

  return { bankName, seasonLabel, drafts, errors };
}

/**
 * Commit validated topic drafts into normalized TopicBank + IeltsTopic[] entities
 * preserving strict relational integrity via bankId.
 */
export function buildNormalizedTopicBank(params: {
  name: string;
  seasonLabel: string;
  description: string;
  sourceType: TopicBankSourceType;
  drafts: ImportedTopicDraft[];
}): { bank: TopicBank; topics: IeltsTopic[] } {
  const now = new Date().toISOString();
  const bankId = sanitizeSlugId('bank', params.name);
  const bank: TopicBank = {
    id: bankId,
    name: params.name.trim(),
    seasonLabel: params.seasonLabel.trim() || '自定义题季',
    sourceType: params.sourceType,
    description:
      params.description.trim() ||
      `包含 ${params.drafts.length} 道雅思口语题目的自定义题库集。`,
    createdAt: now,
  };

  const topics: IeltsTopic[] = params.drafts.map((draft, idx) => ({
    id: sanitizeSlugId(`topic-${idx + 1}`, draft.title),
    bankId,
    part: draft.part,
    category: draft.category,
    title: draft.title,
    titleZh: draft.titleZh,
    difficulty: draft.difficulty,
    questions: draft.questions,
    cueCard: draft.cueCard,
    part3Questions: draft.part3Questions,
    lexicalHints:
      draft.lexicalHints.length > 0
        ? draft.lexicalHints
        : ['speak from personal experience', 'offer a balanced perspective'],
    createdAt: now,
  }));

  return { bank, topics };
}

/**
 * Enrich raw transcript turns into normalized TranscriptTurnLineItem entities
 * bound to a submissionId with per-turn word count and filler audit.
 */
export function enrichTranscriptTurns(
  submissionId: string,
  messages: TranscriptMessage[]
): TranscriptTurnLineItem[] {
  return messages.map((msg, idx) => {
    const normalized = msg.text.toLowerCase();
    const tokens = normalized.match(/[a-z]+(?:'[a-z]+)?/g) ?? [];
    const detectedFillers: string[] = [];

    if (msg.role === 'candidate') {
      for (const token of tokens) {
        if (SINGLE_WORD_FILLERS.has(token)) {
          detectedFillers.push(token);
        }
      }
      for (const phrase of MULTI_WORD_FILLERS) {
        const regex = new RegExp(`\\b${phrase}\\b`, 'gi');
        const matches = normalized.match(regex);
        if (matches) {
          for (let i = 0; i < matches.length; i++) {
            detectedFillers.push(phrase);
          }
        }
      }
    }

    return {
      ...msg,
      submissionId,
      turnIndex: idx + 1,
      wordCount: tokens.length,
      fillerCount: detectedFillers.length,
      detectedFillers,
    };
  });
}

export function generateSampleTopicBankJson(): string {
  const sample = {
    bankName: '2026年 9-12月 当季高频题库',
    seasonLabel: '2026 Q4 换题季',
    topics: [
      {
        part: 'part1',
        category: 'Daily Life',
        title: 'Outer Space & Stargazing',
        titleZh: '星空观测与太空探索',
        difficulty: 'Band 6.0+',
        questions: [
          'Have you ever learned about outer space and stars at school?',
          'Do you enjoy looking at the night sky where you live?',
          'Would you be interested in travelling to space if it were affordable?',
        ],
        lexicalHints: ['light pollution', 'sense of wonder', 'commercial spaceflight'],
      },
      {
        part: 'part2',
        category: 'Experiences',
        title: 'A Time You Helped Someone Solve a Tricky Problem',
        titleZh: '一次帮助他人解决棘手难题的经历',
        difficulty: 'Band 7.0+',
        questions: ['Describe a time when you helped someone solve a difficult problem.'],
        cueCard: {
          prompt: 'Describe a time when you helped someone solve a difficult problem.',
          bullets: [
            'who the person was and what the problem involved',
            'how you came up with a practical solution',
            'how long it took to resolve',
            'and explain how both of you felt afterwards',
          ],
          followUp: 'Do you usually ask others for help or solve problems on your own?',
        },
        lexicalHints: ['think outside the box', 'break the issue down', 'immense relief'],
      },
    ],
  };
  return JSON.stringify(sample, null, 2);
}
