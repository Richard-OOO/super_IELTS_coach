import { GoogleGenAI, Type } from '@google/genai';
import {
  buildScoringSkillMarkdown,
  GITHUB_SKILL_REFERENCES,
} from '../src/data/ieltsRubricSkill';
import { calculateOverallBand, roundToHalfBand } from '../src/utils/ieltsScoring';
import type {
  CriterionEvaluation,
  CriterionKey,
  EvaluationReport,
  ExamPart,
  IeltsTopic,
  SpeechMetrics,
  StrictnessMode,
  TranscriptMessage,
} from '../src/types/ielts';

// Shared module-scope client for structured text evaluation (gemini-4-hydrogen)
export const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  httpOptions: {
    headers: {
      'User-Agent': 'aistudio-build',
    },
  },
});

// Dedicated module-scope Live API client configured with v1beta for gemini-4-live
export const liveAi = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  apiVersion: 'v1beta',
  httpOptions: {
    headers: {
      'User-Agent': 'aistudio-build',
    },
  },
});

const criterionSchema = {
  type: Type.OBJECT,
  properties: {
    score: {
      type: Type.NUMBER,
      description: 'IELTS band score between 1.0 and 9.0 in 0.5 increments.',
    },
    matchedBandSummary: {
      type: Type.STRING,
      description:
        'Concise Chinese explanation of why the candidate matches this official band descriptor.',
    },
    evidenceQuotes: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
      description: '1 to 3 short verbatim English quotes from the candidate transcript.',
    },
    strengths: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
      description: '1 to 2 concrete strengths in Chinese.',
    },
    gapsToNextBand: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
      description: '1 to 2 concrete gaps preventing the next +0.5 band in Chinese.',
    },
  },
  required: [
    'score',
    'matchedBandSummary',
    'evidenceQuotes',
    'strengths',
    'gapsToNextBand',
  ],
};

export async function evaluateSpeakingSession(params: {
  part: ExamPart;
  topic: IeltsTopic;
  transcript: TranscriptMessage[];
  speechMetrics: SpeechMetrics;
  durationSeconds: number;
  strictness: StrictnessMode;
}): Promise<EvaluationReport> {
  if (!process.env.GEMINI_API_KEY) {
    throw new Error('GEMINI_API_KEY is not configured on the server.');
  }

  const { part, topic, transcript, speechMetrics, durationSeconds, strictness } =
    params;

  const formattedTranscript = transcript
    .map(
      (msg, idx) =>
        `[${idx + 1}] ${msg.role === 'examiner' ? 'Examiner' : 'Candidate'}: ${msg.text}`
    )
    .join('\n');

  const skillInstruction = buildScoringSkillMarkdown(strictness);

  const userPrompt = `Evaluate the following IELTS Speaking practice transcript using the IELTS Speaking Scoring Skill rubric.

SESSION CONTEXT:
- Exam Section: ${part.toUpperCase()}
- Topic: ${topic.title} (${topic.titleZh})
- Duration: ${durationSeconds} seconds
- Candidate Word Count: ${speechMetrics.candidateWordCount}
- Candidate Turns: ${speechMetrics.candidateUtterances}
- Estimated Speech Rate: ${speechMetrics.estimatedWpm} WPM
- Detected Filler Count: ${speechMetrics.fillerCount} (${speechMetrics.fillerRatePer100Words} per 100 words)
- Lexical Diversity (TTR): ${speechMetrics.lexicalDiversity}

TRANSCRIPT:
${formattedTranscript}

INSTRUCTIONS:
1. Score all four official IELTS Speaking criteria (FC, LR, GRA, P) honestly on the 1.0–9.0 scale in 0.5 increments.
2. For Pronunciation (P), infer intelligibility, chunking, rhythm, word choice naturalness, and ASR transcript fidelity cleanly; note in Chinese if the transcript was typed or brief.
3. Quote exact English phrases from the Candidate's actual turns as evidenceQuotes.
4. Provide 2 to 4 high-impact Sentence Upgrades rewriting the candidate's actual sentences into natural Band 8.0+ English, with clear Chinese coaching explanations.
5. Provide 3 to 5 Lexical Upgrades (basic phrase -> advanced collocation + example sentence).
6. Provide 3 specific, actionable Chinese practice steps in actionPlanZh.`;

  const response = await ai.models.generateContent({
    model: 'gemini-4-hydrogen',
    contents: userPrompt,
    config: {
      systemInstruction: skillInstruction,
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          FC: criterionSchema,
          LR: criterionSchema,
          GRA: criterionSchema,
          P: criterionSchema,
          examinerSummaryZh: {
            type: Type.STRING,
            description: '2-3 sentence overall examiner assessment in Chinese.',
          },
          examinerSummaryEn: {
            type: Type.STRING,
            description: '2 sentence overall examiner assessment in English.',
          },
          sentenceUpgrades: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                original: { type: Type.STRING },
                upgraded: { type: Type.STRING },
                targetBand: { type: Type.STRING },
                focus: { type: Type.STRING, description: 'One of FC, LR, GRA, P' },
                explanationZh: { type: Type.STRING },
              },
              required: [
                'original',
                'upgraded',
                'targetBand',
                'focus',
                'explanationZh',
              ],
            },
          },
          lexicalUpgrades: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                basic: { type: Type.STRING },
                advanced: { type: Type.STRING },
                usageExample: { type: Type.STRING },
              },
              required: ['basic', 'advanced', 'usageExample'],
            },
          },
          actionPlanZh: {
            type: Type.ARRAY,
            items: { type: Type.STRING },
          },
        },
        required: [
          'FC',
          'LR',
          'GRA',
          'P',
          'examinerSummaryZh',
          'examinerSummaryEn',
          'sentenceUpgrades',
          'lexicalUpgrades',
          'actionPlanZh',
        ],
      },
    },
  });

  const rawText = (response.text ?? '').trim();
  if (!rawText) {
    throw new Error('Empty evaluation response from Gemini.');
  }

  const parsed = JSON.parse(rawText);

  const normalizeCriterion = (
    key: CriterionKey,
    data: Omit<CriterionEvaluation, 'criterion'>
  ): CriterionEvaluation => ({
    criterion: key,
    score: roundToHalfBand(Number(data?.score ?? 6.0)),
    matchedBandSummary: data?.matchedBandSummary ?? '',
    evidenceQuotes: Array.isArray(data?.evidenceQuotes)
      ? data.evidenceQuotes.slice(0, 3)
      : [],
    strengths: Array.isArray(data?.strengths) ? data.strengths.slice(0, 3) : [],
    gapsToNextBand: Array.isArray(data?.gapsToNextBand)
      ? data.gapsToNextBand.slice(0, 3)
      : [],
  });

  const criteria: Record<CriterionKey, CriterionEvaluation> = {
    FC: normalizeCriterion('FC', parsed.FC),
    LR: normalizeCriterion('LR', parsed.LR),
    GRA: normalizeCriterion('GRA', parsed.GRA),
    P: normalizeCriterion('P', parsed.P),
  };

  const overallBand = calculateOverallBand({
    FC: criteria.FC.score,
    LR: criteria.LR.score,
    GRA: criteria.GRA.score,
    P: criteria.P.score,
  });

  const validCriteria: CriterionKey[] = ['FC', 'LR', 'GRA', 'P'];

  return {
    overallBand,
    criteria,
    examinerSummaryZh: parsed.examinerSummaryZh ?? '',
    examinerSummaryEn: parsed.examinerSummaryEn ?? '',
    sentenceUpgrades: Array.isArray(parsed.sentenceUpgrades)
      ? parsed.sentenceUpgrades.map(
          (item: {
            original?: string;
            upgraded?: string;
            targetBand?: string;
            focus?: string;
            explanationZh?: string;
          }, idx: number) => ({
            id: `upg-${Date.now()}-${idx + 1}`,
            original: item.original ?? '',
            upgraded: item.upgraded ?? '',
            targetBand: item.targetBand ?? 'Band 8.0',
            focus: validCriteria.includes(item.focus as CriterionKey)
              ? (item.focus as CriterionKey)
              : 'LR',
            explanationZh: item.explanationZh ?? '',
          })
        )
      : [],
    lexicalUpgrades: Array.isArray(parsed.lexicalUpgrades)
      ? parsed.lexicalUpgrades.map(
          (item: { basic?: string; advanced?: string; usageExample?: string }, idx: number) => ({
            id: `lex-${Date.now()}-${idx + 1}`,
            basic: item.basic ?? '',
            advanced: item.advanced ?? '',
            usageExample: item.usageExample ?? '',
          })
        )
      : [],
    actionPlanZh: Array.isArray(parsed.actionPlanZh) ? parsed.actionPlanZh : [],
    strictnessUsed: strictness,
    skillSource: `${GITHUB_SKILL_REFERENCES[0].repo} + Official IELTS Public Band Descriptors`,
  };
}

export async function parseRawTopicBankWithGemini(rawText: string) {
  if (!process.env.GEMINI_API_KEY) {
    throw new Error('GEMINI_API_KEY is not configured on the server.');
  }

  const response = await ai.models.generateContent({
    model: 'gemini-4-hydrogen',
    contents: `Extract structured IELTS Speaking topics from the following raw season question bank text (may mix Chinese and English, Part 1/2/3 prompts, or Cue Cards).

RAW TEXT:
${rawText.slice(0, 12000)}

RULES:
1. Return up to 12 cleanly structured IELTS Speaking topics.
2. Detect part accurately: "part1", "part2", "part3", or "full".
3. For every "part2" or "full" topic, include cueCard with prompt, 4 bullets, and a natural followUp question.
4. Provide natural English title and concise Chinese titleZh.
5. Provide 3-4 Band 7.5+ English lexicalHints (idiomatic collocations) relevant to each topic.`,
    config: {
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          suggestedBankName: { type: Type.STRING },
          suggestedSeasonLabel: { type: Type.STRING },
          topics: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                part: { type: Type.STRING },
                category: { type: Type.STRING },
                title: { type: Type.STRING },
                titleZh: { type: Type.STRING },
                difficulty: { type: Type.STRING },
                questions: {
                  type: Type.ARRAY,
                  items: { type: Type.STRING },
                },
                cueCard: {
                  type: Type.OBJECT,
                  properties: {
                    prompt: { type: Type.STRING },
                    bullets: {
                      type: Type.ARRAY,
                      items: { type: Type.STRING },
                    },
                    followUp: { type: Type.STRING },
                  },
                },
                lexicalHints: {
                  type: Type.ARRAY,
                  items: { type: Type.STRING },
                },
              },
              required: ['part', 'category', 'title', 'titleZh', 'questions', 'lexicalHints'],
            },
          },
        },
        required: ['suggestedBankName', 'suggestedSeasonLabel', 'topics'],
      },
    },
  });

  const text = (response.text ?? '').trim();
  if (!text) {
    throw new Error('题库解析返回为空，请检查粘贴内容。');
  }
  return JSON.parse(text);
}
