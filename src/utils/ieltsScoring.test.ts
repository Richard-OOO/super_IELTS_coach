import test from 'node:test';
import assert from 'node:assert/strict';
import {
  analyzeSpeechMetrics,
  calculateOverallBand,
  filterTopics,
  formatTimer,
  roundToHalfBand,
} from './ieltsScoring';
import {
  buildExaminerSystemInstruction,
  buildScoringSkillMarkdown,
} from '../data/ieltsRubricSkill';
import { IELTS_TOPICS } from '../data/ieltsTopics';
import type { TranscriptMessage } from '../types/ielts';

test('official IELTS band rounding follows exact .25 and .75 rules', () => {
  assert.equal(roundToHalfBand(6.0), 6.0);
  assert.equal(roundToHalfBand(6.125), 6.0);
  assert.equal(roundToHalfBand(6.25), 6.5);
  assert.equal(roundToHalfBand(6.625), 6.5);
  assert.equal(roundToHalfBand(6.75), 7.0);
  assert.equal(roundToHalfBand(7.875), 8.0);
  assert.equal(roundToHalfBand(9.4), 9.0);
  assert.equal(roundToHalfBand(-1), 0.0);
});

test('calculateOverallBand averages 4 equally weighted IELTS criteria', () => {
  assert.equal(calculateOverallBand({ FC: 7, LR: 7, GRA: 6.5, P: 6.5 }), 7.0);
  assert.equal(calculateOverallBand({ FC: 6.5, LR: 6.5, GRA: 6, P: 6 }), 6.5);
  assert.equal(calculateOverallBand({ FC: 7, LR: 6, GRA: 6, P: 6 }), 6.5);
  assert.equal(calculateOverallBand({ FC: 6, LR: 6, GRA: 6, P: 6.5 }), 6.0);
  assert.equal(calculateOverallBand({ FC: 8, LR: 8, GRA: 7.5, P: 7.5 }), 8.0);
});

test('analyzeSpeechMetrics computes words, fillers, WPM, and lexical diversity', () => {
  const transcript: TranscriptMessage[] = [
    {
      id: '1',
      role: 'examiner',
      text: 'Do you enjoy living in your hometown?',
      timestamp: 1000,
    },
    {
      id: '2',
      role: 'candidate',
      text: 'Well, um, I actually enjoy my hometown because, you know, the coastal parks are peaceful and the public transport is very convenient.',
      timestamp: 2000,
    },
  ];

  const metrics = analyzeSpeechMetrics(transcript, 30);
  assert.equal(metrics.candidateUtterances, 1);
  assert.equal(metrics.candidateWordCount, 22);
  assert.equal(metrics.fillerCount, 3); // um, actually, you know
  assert.equal(metrics.estimatedWpm, 44);
  assert.ok(metrics.lexicalDiversity > 0.8);
});

test('filterTopics filters by exam part, category, and bilingual query', () => {
  const part2Only = filterTopics(IELTS_TOPICS, 'part2', 'all', '');
  assert.ok(part2Only.length >= 3);
  assert.ok(part2Only.every((t) => t.part === 'part2'));

  const techTopics = filterTopics(IELTS_TOPICS, 'all', 'Technology', '');
  assert.ok(techTopics.length >= 2);
  assert.ok(techTopics.every((t) => t.category === 'Technology'));

  const zhSearch = filterTopics(IELTS_TOPICS, 'all', 'all', '人工智能');
  assert.equal(zhSearch.length, 1);
  assert.equal(zhSearch[0].id, 'p3-ai-workforce');
});

test('formatTimer renders zero-padded MM:SS values', () => {
  assert.equal(formatTimer(0), '00:00');
  assert.equal(formatTimer(65), '01:05');
  assert.equal(formatTimer(125), '02:05');
});

test('GitHub IELTS Skill builders inject 4 criteria and topic cues', () => {
  const skillMd = buildScoringSkillMarkdown('strict');
  assert.match(skillMd, /kevin0818-lxd\/ielts-speaking-coach/);
  assert.match(skillMd, /Fluency and Coherence/);
  assert.match(skillMd, /Lexical Resource/);
  assert.match(skillMd, /Grammatical Range and Accuracy/);
  assert.match(skillMd, /Pronunciation/);

  const topic = IELTS_TOPICS.find((t) => t.part === 'part2')!;
  const examinerPrompt = buildExaminerSystemInstruction({
    part: 'part2',
    topic,
    targetBand: 'Band 7.5',
    strictness: 'standard',
  });
  assert.match(examinerPrompt, /Gemini 4 Live/);
  assert.match(examinerPrompt, new RegExp(topic.title));
});
