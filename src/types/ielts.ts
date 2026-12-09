export type ExamPart = 'part1' | 'part2' | 'part3' | 'full';

export type StrictnessMode = 'standard' | 'strict' | 'supportive';

export type ExaminerVoice = 'Zephyr' | 'Kore' | 'Puck' | 'Charon';

export type CriterionKey = 'FC' | 'LR' | 'GRA' | 'P';

export type AppView = 'intro' | 'studio' | 'report' | 'skill' | 'topics' | 'history';

export type ConnectionState =
  | 'idle'
  | 'connecting'
  | 'listening'
  | 'examiner_speaking'
  | 'error';

export type TopicBankSourceType =
  | 'builtin'
  | 'imported_ai'
  | 'imported_json'
  | 'manual';

/**
 * Normalized Entity 1: TopicBank (1:N -> IeltsTopic)
 */
export interface TopicBank {
  id: string;
  name: string;
  seasonLabel: string;
  sourceType: TopicBankSourceType;
  description: string;
  createdAt: string;
}

/**
 * Normalized Entity 2: IeltsTopic (N:1 -> TopicBank, 1:N -> PracticeSessionRecord)
 */
export interface IeltsTopic {
  id: string;
  bankId: string;
  part: ExamPart;
  category: string;
  title: string;
  titleZh: string;
  difficulty: 'Band 6.0+' | 'Band 7.0+' | 'Band 8.0+';
  /** Opening questions for Part 1 or abstract discussion questions for Part 3 */
  questions: string[];
  /** Cue card prompt & bullet points for Part 2 or Full Mock */
  cueCard?: {
    prompt: string;
    bullets: string[];
    followUp: string;
  };
  /** Part 3 extension questions when running Full Mock */
  part3Questions?: string[];
  /** Useful high-band lexical hints (optional toggle in practice) */
  lexicalHints: string[];
  createdAt?: string;
}

/**
 * Live Transcript Message (during active session before submission commit)
 */
export interface TranscriptMessage {
  id: string;
  role: 'examiner' | 'candidate';
  text: string;
  timestamp: number;
  part?: ExamPart;
}

/**
 * Normalized Entity 4: TranscriptTurnLineItem (N:1 -> PracticeSessionRecord)
 * Stored per turn with word count, filler detection, and sequential index.
 */
export interface TranscriptTurnLineItem extends TranscriptMessage {
  submissionId: string;
  turnIndex: number;
  wordCount: number;
  fillerCount: number;
  detectedFillers: string[];
}

export interface SpeechMetrics {
  candidateWordCount: number;
  candidateUtterances: number;
  estimatedWpm: number;
  fillerCount: number;
  fillerRatePer100Words: number;
  topFillers: Array<{ word: string; count: number }>;
  lexicalDiversity: number; // Type-Token Ratio 0-1
  avgWordsPerTurn: number;
}

/**
 * Normalized Entity 5: CriterionEvaluation (4 per Submission)
 */
export interface CriterionEvaluation {
  criterion: CriterionKey;
  score: number;
  matchedBandSummary: string;
  evidenceQuotes: string[];
  strengths: string[];
  gapsToNextBand: string[];
}

/**
 * Normalized Entity 6: SentenceUpgrade (N:1 -> Submission)
 */
export interface SentenceUpgrade {
  id?: string;
  original: string;
  upgraded: string;
  targetBand: string;
  focus: CriterionKey;
  explanationZh: string;
}

export interface LexicalUpgradeItem {
  id?: string;
  basic: string;
  advanced: string;
  usageExample: string;
}

export interface EvaluationReport {
  overallBand: number;
  criteria: Record<CriterionKey, CriterionEvaluation>;
  examinerSummaryZh: string;
  examinerSummaryEn: string;
  sentenceUpgrades: SentenceUpgrade[];
  lexicalUpgrades: LexicalUpgradeItem[];
  actionPlanZh: string[];
  strictnessUsed: StrictnessMode;
  skillSource: string;
}

/**
 * Normalized Entity 3: PracticeSessionRecord / Submission
 * Links bankId -> topicId -> submissionId -> turns / criteria / sentenceUpgrades / lexicalUpgrades
 */
export interface PracticeSessionRecord {
  id: string;
  createdAt: string;
  bankId: string;
  bankName: string;
  topicId: string;
  topicTitle: string;
  topicTitleZh: string;
  part: ExamPart;
  examinerVoice: ExaminerVoice;
  targetBand: string;
  durationSeconds: number;
  turnCount?: number;
  storageOrigin?: 'firestore' | 'local';
  transcript: TranscriptMessage[];
  turnDetails: TranscriptTurnLineItem[];
  speechMetrics: SpeechMetrics;
  report: EvaluationReport;
}

export interface BandDescriptorRow {
  band: number;
  label: string;
  en: string;
  zh: string;
  examSignal: string;
}

export interface CriterionRubricSpec {
  key: CriterionKey;
  nameEn: string;
  nameZh: string;
  weightLabel: string;
  summaryZh: string;
  codeIndicators: string[];
  descriptors: BandDescriptorRow[];
}

export interface SkillRepoReference {
  repo: string;
  url: string;
  artifact: string;
  contributionZh: string;
}

export interface ImportedTopicDraft {
  part: ExamPart;
  category: string;
  title: string;
  titleZh: string;
  difficulty: 'Band 6.0+' | 'Band 7.0+' | 'Band 8.0+';
  questions: string[];
  cueCard?: {
    prompt: string;
    bullets: string[];
    followUp: string;
  };
  part3Questions?: string[];
  lexicalHints: string[];
}
