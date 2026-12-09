import type {
  CriterionEvaluation,
  CriterionKey,
  EvaluationReport,
  ExamPart,
  ExaminerVoice,
  IeltsTopic,
  PracticeSessionRecord,
  SpeechMetrics,
  StrictnessMode,
  TopicBank,
  TopicBankSourceType,
  TranscriptTurnLineItem,
} from '../types/ielts';

/**
 * Validation constants synchronized verbatim with firebase-blueprint.json & firestore.rules.
 */
export const BLUEPRINT_LIMITS = {
  ID_PATTERN: /^[a-zA-Z0-9_-]+$/,
  MAX_ID_LEN: 128,
  MAX_DISPLAY_NAME_LEN: 120,
  MAX_BANK_NAME_LEN: 120,
  MAX_SEASON_LABEL_LEN: 60,
  MAX_DESCRIPTION_LEN: 500,
  MAX_CATEGORY_LEN: 64,
  MAX_TITLE_LEN: 180,
  MAX_TARGET_BAND_LEN: 24,
  MAX_CUE_PROMPT_LEN: 500,
  MAX_CUE_FOLLOWUP_LEN: 400,
  MAX_LIST_ITEM_LEN: 600,
  MAX_TURN_TEXT_LEN: 4000,
  MAX_SUMMARY_LEN: 1500,
  MAX_CRITERION_SUMMARY_LEN: 800,
  MAX_SKILL_SOURCE_LEN: 240,
  MAX_QUESTIONS: 12,
  MAX_CUE_BULLETS: 8,
  MAX_PART3_QUESTIONS: 10,
  MAX_LEXICAL_HINTS: 12,
  MAX_TOP_FILLERS: 10,
  MAX_EVIDENCE_ITEMS: 6,
  MAX_SENTENCE_UPGRADES: 10,
  MAX_LEXICAL_UPGRADES: 12,
  MAX_ACTION_PLAN: 8,
  MAX_DETECTED_FILLERS: 25,
} as const;

export function sanitizeId(raw: string, fallbackPrefix = 'id'): string {
  const cleaned = String(raw || '')
    .replace(/[^a-zA-Z0-9_-]/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, BLUEPRINT_LIMITS.MAX_ID_LEN);
  if (cleaned.length > 0 && BLUEPRINT_LIMITS.ID_PATTERN.test(cleaned)) {
    return cleaned;
  }
  return `${fallbackPrefix}-${Date.now()}`;
}

export function isValidEntityId(id: unknown): id is string {
  return (
    typeof id === 'string' &&
    id.length >= 1 &&
    id.length <= BLUEPRINT_LIMITS.MAX_ID_LEN &&
    BLUEPRINT_LIMITS.ID_PATTERN.test(id)
  );
}

function clampString(val: unknown, maxLen: number, fallback = ''): string {
  const str = typeof val === 'string' ? val.trim() : '';
  const result = str.length > 0 ? str : fallback;
  return result.slice(0, maxLen);
}

function clampStringArray(
  arr: unknown,
  maxItems: number,
  maxItemLen: number = BLUEPRINT_LIMITS.MAX_LIST_ITEM_LEN
): string[] {
  if (!Array.isArray(arr)) return [];
  return arr
    .filter((item): item is string => typeof item === 'string' && item.trim().length > 0)
    .slice(0, maxItems)
    .map((item) => item.trim().slice(0, maxItemLen));
}

function clampInt(val: unknown, min: number, max: number): number {
  const num = Number(val);
  if (!Number.isFinite(num)) return min;
  return Math.max(min, Math.min(max, Math.round(num)));
}

function clampNumber(val: unknown, min: number, max: number): number {
  const num = Number(val);
  if (!Number.isFinite(num)) return min;
  return Math.max(min, Math.min(max, num));
}

export function sanitizeTopicBankForFirestore(
  bank: TopicBank,
  ownerId: string,
  topicCount: number,
  timestampValue: unknown
) {
  const validSources: TopicBankSourceType[] = [
    'builtin',
    'imported_ai',
    'imported_json',
    'manual',
  ];
  const sourceType: TopicBankSourceType = validSources.includes(bank.sourceType)
    ? bank.sourceType
    : 'imported_json';

  return {
    id: sanitizeId(bank.id, 'bank'),
    ownerId: sanitizeId(ownerId, 'user'),
    name: clampString(bank.name, BLUEPRINT_LIMITS.MAX_BANK_NAME_LEN, 'Custom IELTS Bank'),
    seasonLabel: clampString(bank.seasonLabel, BLUEPRINT_LIMITS.MAX_SEASON_LABEL_LEN, '2026'),
    sourceType,
    description: clampString(bank.description, BLUEPRINT_LIMITS.MAX_DESCRIPTION_LEN, ''),
    topicCount: clampInt(topicCount, 0, 500),
    createdAt: timestampValue,
    updatedAt: timestampValue,
  };
}

export function sanitizeTopicForFirestore(
  topic: IeltsTopic,
  ownerId: string,
  bankId: string,
  timestampValue: unknown
) {
  const validParts: ExamPart[] = ['part1', 'part2', 'part3', 'full'];
  const part: ExamPart = validParts.includes(topic.part) ? topic.part : 'part1';

  const validDiffs = ['Band 6.0+', 'Band 7.0+', 'Band 8.0+'] as const;
  const difficulty = validDiffs.includes(topic.difficulty)
    ? topic.difficulty
    : 'Band 7.0+';

  const questions = clampStringArray(topic.questions, BLUEPRINT_LIMITS.MAX_QUESTIONS);
  const safeQuestions =
    questions.length > 0
      ? questions
      : [clampString(topic.title, BLUEPRINT_LIMITS.MAX_LIST_ITEM_LEN, 'Tell me about this topic.')];

  const payload: Record<string, unknown> = {
    id: sanitizeId(topic.id, 'topic'),
    ownerId: sanitizeId(ownerId, 'user'),
    bankId: sanitizeId(bankId, 'bank'),
    part,
    category: clampString(topic.category, BLUEPRINT_LIMITS.MAX_CATEGORY_LEN, 'General'),
    title: clampString(topic.title, BLUEPRINT_LIMITS.MAX_TITLE_LEN, 'IELTS Speaking Topic'),
    titleZh: clampString(topic.titleZh, BLUEPRINT_LIMITS.MAX_TITLE_LEN, '雅思口语话题'),
    difficulty,
    questions: safeQuestions,
    lexicalHints: clampStringArray(topic.lexicalHints, BLUEPRINT_LIMITS.MAX_LEXICAL_HINTS),
    createdAt: timestampValue,
  };

  if (topic.cueCard && topic.cueCard.prompt?.trim()) {
    payload.cueCard = {
      prompt: clampString(topic.cueCard.prompt, BLUEPRINT_LIMITS.MAX_CUE_PROMPT_LEN, topic.title),
      bullets: clampStringArray(topic.cueCard.bullets, BLUEPRINT_LIMITS.MAX_CUE_BULLETS),
      followUp: clampString(topic.cueCard.followUp, BLUEPRINT_LIMITS.MAX_CUE_FOLLOWUP_LEN, ''),
    };
  }

  if (topic.part3Questions && topic.part3Questions.length > 0) {
    payload.part3Questions = clampStringArray(
      topic.part3Questions,
      BLUEPRINT_LIMITS.MAX_PART3_QUESTIONS
    );
  }

  return payload;
}

function sanitizeSpeechMetrics(metrics: SpeechMetrics): SpeechMetrics {
  return {
    candidateWordCount: clampInt(metrics.candidateWordCount, 0, 50000),
    candidateUtterances: clampInt(metrics.candidateUtterances, 0, 500),
    estimatedWpm: clampNumber(metrics.estimatedWpm, 0, 500),
    fillerCount: clampInt(metrics.fillerCount, 0, 5000),
    fillerRatePer100Words: clampNumber(metrics.fillerRatePer100Words, 0, 100),
    topFillers: Array.isArray(metrics.topFillers)
      ? metrics.topFillers.slice(0, BLUEPRINT_LIMITS.MAX_TOP_FILLERS).map((f) => ({
          word: clampString(f.word, 40, 'um'),
          count: clampInt(f.count, 0, 5000),
        }))
      : [],
    lexicalDiversity: clampNumber(metrics.lexicalDiversity, 0, 1),
    avgWordsPerTurn: clampNumber(metrics.avgWordsPerTurn, 0, 5000),
  };
}

function sanitizeCriterionEval(
  item: CriterionEvaluation,
  expectedKey: CriterionKey
): CriterionEvaluation {
  return {
    criterion: expectedKey,
    score: clampNumber(item?.score ?? 6.0, 0, 9),
    matchedBandSummary: clampString(
      item?.matchedBandSummary,
      BLUEPRINT_LIMITS.MAX_CRITERION_SUMMARY_LEN,
      'Assessed against IELTS Band Descriptors.'
    ),
    evidenceQuotes: clampStringArray(item?.evidenceQuotes, BLUEPRINT_LIMITS.MAX_EVIDENCE_ITEMS),
    strengths: clampStringArray(item?.strengths, BLUEPRINT_LIMITS.MAX_EVIDENCE_ITEMS),
    gapsToNextBand: clampStringArray(item?.gapsToNextBand, BLUEPRINT_LIMITS.MAX_EVIDENCE_ITEMS),
  };
}

function sanitizeReport(report: EvaluationReport): EvaluationReport {
  const validStrictness: StrictnessMode[] = ['standard', 'strict', 'supportive'];
  const strictnessUsed: StrictnessMode = validStrictness.includes(report.strictnessUsed)
    ? report.strictnessUsed
    : 'standard';

  const validKeys: CriterionKey[] = ['FC', 'LR', 'GRA', 'P'];

  return {
    overallBand: clampNumber(report.overallBand, 0, 9),
    criteria: {
      FC: sanitizeCriterionEval(report.criteria.FC, 'FC'),
      LR: sanitizeCriterionEval(report.criteria.LR, 'LR'),
      GRA: sanitizeCriterionEval(report.criteria.GRA, 'GRA'),
      P: sanitizeCriterionEval(report.criteria.P, 'P'),
    },
    examinerSummaryZh: clampString(
      report.examinerSummaryZh,
      BLUEPRINT_LIMITS.MAX_SUMMARY_LEN,
      '已完成四维雅思口语评估。'
    ),
    examinerSummaryEn: clampString(
      report.examinerSummaryEn,
      BLUEPRINT_LIMITS.MAX_SUMMARY_LEN,
      'Four-criterion IELTS Speaking evaluation completed.'
    ),
    sentenceUpgrades: Array.isArray(report.sentenceUpgrades)
      ? report.sentenceUpgrades.slice(0, BLUEPRINT_LIMITS.MAX_SENTENCE_UPGRADES).map((u, idx) => ({
          id: sanitizeId(u.id || `su-${idx + 1}`, 'su'),
          original: clampString(u.original, 600, 'Original response'),
          upgraded: clampString(u.upgraded, 600, 'Upgraded response'),
          targetBand: clampString(u.targetBand, 24, 'Band 8.0'),
          focus: validKeys.includes(u.focus) ? u.focus : 'LR',
          explanationZh: clampString(u.explanationZh, 500, '优化表达地道度与结构。'),
        }))
      : [],
    lexicalUpgrades: Array.isArray(report.lexicalUpgrades)
      ? report.lexicalUpgrades.slice(0, BLUEPRINT_LIMITS.MAX_LEXICAL_UPGRADES).map((l, idx) => ({
          id: sanitizeId(l.id || `lu-${idx + 1}`, 'lu'),
          basic: clampString(l.basic, 120, 'good'),
          advanced: clampString(l.advanced, 160, 'compelling'),
          usageExample: clampString(l.usageExample, 400, ''),
        }))
      : [],
    actionPlanZh: clampStringArray(report.actionPlanZh, BLUEPRINT_LIMITS.MAX_ACTION_PLAN),
    strictnessUsed,
    skillSource: clampString(
      report.skillSource,
      BLUEPRINT_LIMITS.MAX_SKILL_SOURCE_LEN,
      'GitHub IELTS Speaking Coach Skill'
    ),
  };
}

export function sanitizeSubmissionForFirestore(
  record: PracticeSessionRecord,
  ownerId: string,
  turnCount: number,
  timestampValue: unknown
) {
  const validParts: ExamPart[] = ['part1', 'part2', 'part3', 'full'];
  const validVoices: ExaminerVoice[] = ['Zephyr', 'Kore', 'Puck', 'Charon'];

  return {
    id: sanitizeId(record.id, 'sub'),
    ownerId: sanitizeId(ownerId, 'user'),
    bankId: sanitizeId(record.bankId || 'bank-2026-official', 'bank'),
    bankName: clampString(record.bankName, BLUEPRINT_LIMITS.MAX_BANK_NAME_LEN, '2026 当季核心官方题库'),
    topicId: sanitizeId(record.topicId, 'topic'),
    topicTitle: clampString(record.topicTitle, BLUEPRINT_LIMITS.MAX_TITLE_LEN, 'IELTS Topic'),
    topicTitleZh: clampString(record.topicTitleZh, BLUEPRINT_LIMITS.MAX_TITLE_LEN, '雅思话题'),
    part: validParts.includes(record.part) ? record.part : 'part2',
    examinerVoice: validVoices.includes(record.examinerVoice) ? record.examinerVoice : 'Zephyr',
    targetBand: clampString(record.targetBand, BLUEPRINT_LIMITS.MAX_TARGET_BAND_LEN, 'Band 7.5'),
    durationSeconds: clampInt(record.durationSeconds, 0, 14400),
    turnCount: clampInt(turnCount, 0, 500),
    overallBand: clampNumber(record.report.overallBand, 0, 9),
    status: 'completed' as const,
    speechMetrics: sanitizeSpeechMetrics(record.speechMetrics),
    report: sanitizeReport(record.report),
    createdAt: timestampValue,
  };
}

export function sanitizeTurnForFirestore(
  turn: TranscriptTurnLineItem,
  ownerId: string,
  submissionId: string,
  fallbackPart: ExamPart,
  timestampValue: unknown
) {
  const validParts: ExamPart[] = ['part1', 'part2', 'part3', 'full'];
  const part: ExamPart = turn.part && validParts.includes(turn.part) ? turn.part : fallbackPart;

  return {
    id: sanitizeId(turn.id, 'turn'),
    ownerId: sanitizeId(ownerId, 'user'),
    submissionId: sanitizeId(submissionId, 'sub'),
    turnIndex: clampInt(turn.turnIndex, 1, 500),
    role: turn.role === 'examiner' ? 'examiner' : 'candidate',
    text: clampString(turn.text, BLUEPRINT_LIMITS.MAX_TURN_TEXT_LEN, '...'),
    timestamp: clampInt(turn.timestamp, 0, Number.MAX_SAFE_INTEGER),
    part,
    wordCount: clampInt(turn.wordCount, 0, 5000),
    fillerCount: clampInt(turn.fillerCount, 0, 500),
    detectedFillers: clampStringArray(turn.detectedFillers, BLUEPRINT_LIMITS.MAX_DETECTED_FILLERS, 40),
    createdAt: timestampValue,
  };
}
