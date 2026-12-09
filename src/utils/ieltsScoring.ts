import type {
  CriterionKey,
  ExamPart,
  IeltsTopic,
  SpeechMetrics,
  TranscriptMessage,
} from '../types/ielts';

/**
 * Official IELTS Band Rounding Formula:
 * Average of 4 equally weighted criteria rounded to nearest 0.5:
 * - .25 rounds UP to .5
 * - .75 rounds UP to next whole band
 * - .125 rounds DOWN to .0
 * - .625 rounds DOWN to .5
 */
export function roundToHalfBand(rawScore: number): number {
  const clamped = Math.max(0, Math.min(9, Number.isFinite(rawScore) ? rawScore : 0));
  return Math.floor(clamped * 2 + 0.5) / 2;
}

export function calculateOverallBand(scores: Record<CriterionKey, number>): number {
  const sum = scores.FC + scores.LR + scores.GRA + scores.P;
  const average = sum / 4;
  return roundToHalfBand(average);
}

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

export function analyzeSpeechMetrics(
  messages: TranscriptMessage[],
  durationSeconds: number
): SpeechMetrics {
  const candidateTurns = messages.filter(
    (m) => m.role === 'candidate' && m.text.trim().length > 0
  );

  if (candidateTurns.length === 0) {
    return {
      candidateWordCount: 0,
      candidateUtterances: 0,
      estimatedWpm: 0,
      fillerCount: 0,
      fillerRatePer100Words: 0,
      topFillers: [],
      lexicalDiversity: 0,
      avgWordsPerTurn: 0,
    };
  }

  const combinedText = candidateTurns.map((t) => t.text).join(' ');
  const normalized = combinedText.toLowerCase();
  const tokens = normalized.match(/[a-z]+(?:'[a-z]+)?/g) ?? [];
  const wordCount = tokens.length;

  const fillerCounts = new Map<string, number>();

  for (const token of tokens) {
    if (SINGLE_WORD_FILLERS.has(token)) {
      fillerCounts.set(token, (fillerCounts.get(token) ?? 0) + 1);
    }
  }

  for (const phrase of MULTI_WORD_FILLERS) {
    const regex = new RegExp(`\\b${phrase}\\b`, 'gi');
    const matches = normalized.match(regex);
    if (matches && matches.length > 0) {
      fillerCounts.set(phrase, (fillerCounts.get(phrase) ?? 0) + matches.length);
    }
  }

  let totalFillers = 0;
  for (const count of fillerCounts.values()) {
    totalFillers += count;
  }

  const topFillers = Array.from(fillerCounts.entries())
    .map(([word, count]) => ({ word, count }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 4);

  const uniqueTokens = new Set(tokens);
  const lexicalDiversity =
    wordCount > 0 ? Math.round((uniqueTokens.size / wordCount) * 100) / 100 : 0;

  // Estimate speaking duration for candidate (if examiner also spoke, candidate speaks ~65% of session unless short)
  const effectiveMinutes = Math.max(durationSeconds / 60, 0.25);
  const estimatedWpm = wordCount > 0 ? Math.round(wordCount / effectiveMinutes) : 0;

  const fillerRatePer100Words =
    wordCount > 0 ? Math.round((totalFillers / wordCount) * 1000) / 10 : 0;

  return {
    candidateWordCount: wordCount,
    candidateUtterances: candidateTurns.length,
    estimatedWpm,
    fillerCount: totalFillers,
    fillerRatePer100Words,
    topFillers,
    lexicalDiversity,
    avgWordsPerTurn: Math.round(wordCount / candidateTurns.length),
  };
}

export function filterTopics(
  topics: IeltsTopic[],
  partFilter: ExamPart | 'all',
  categoryFilter: string,
  searchQuery: string
): IeltsTopic[] {
  const q = searchQuery.trim().toLowerCase();
  return topics.filter((topic) => {
    if (partFilter !== 'all' && topic.part !== partFilter) return false;
    if (categoryFilter !== 'all' && topic.category !== categoryFilter) return false;
    if (!q) return true;
    return (
      topic.title.toLowerCase().includes(q) ||
      topic.titleZh.toLowerCase().includes(q) ||
      topic.category.toLowerCase().includes(q) ||
      topic.questions.some((item) => item.toLowerCase().includes(q)) ||
      (topic.cueCard?.prompt.toLowerCase().includes(q) ?? false)
    );
  });
}

export function formatTimer(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function getBandVerdictLabel(band: number): { en: string; zh: string } {
  if (band >= 8.5) return { en: 'Expert User', zh: '专家级表达' };
  if (band >= 7.5) return { en: 'Very Good User', zh: '优秀高分段' };
  if (band >= 6.5) return { en: 'Competent to Good', zh: '良好达标段' };
  if (band >= 5.5) return { en: 'Modest User', zh: '基础沟通段' };
  return { en: 'Developing User', zh: '起步巩固段' };
}
