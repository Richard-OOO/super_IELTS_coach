import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildNormalizedTopicBank,
  enrichTranscriptTurns,
  generateSampleTopicBankJson,
  parseTopicBankJson,
} from './topicImporter';
import type { TranscriptMessage } from '../types/ielts';

test('parseTopicBankJson validates sample JSON template cleanly', () => {
  const raw = generateSampleTopicBankJson();
  const parsed = parseTopicBankJson(raw);

  assert.equal(parsed.errors.length, 0);
  assert.equal(parsed.bankName, '2026年 9-12月 当季高频题库');
  assert.equal(parsed.seasonLabel, '2026 Q4 换题季');
  assert.equal(parsed.drafts.length, 2);
  assert.equal(parsed.drafts[0].part, 'part1');
  assert.equal(parsed.drafts[1].part, 'part2');
  assert.ok(parsed.drafts[1].cueCard?.bullets.length === 4);
});

test('parseTopicBankJson rejects malformed JSON or empty arrays with explicit errors', () => {
  const bad = parseTopicBankJson('{not valid json');
  assert.equal(bad.drafts.length, 0);
  assert.ok(bad.errors.length > 0);

  const empty = parseTopicBankJson('{"topics": []}');
  assert.equal(empty.drafts.length, 0);
  assert.ok(empty.errors.length > 0);
});

test('buildNormalizedTopicBank preserves strict bankId foreign keys across topics', () => {
  const parsed = parseTopicBankJson(generateSampleTopicBankJson());
  const { bank, topics } = buildNormalizedTopicBank({
    name: parsed.bankName ?? 'Custom Bank',
    seasonLabel: parsed.seasonLabel ?? '2026 Q4',
    description: 'Imported test bank',
    sourceType: 'imported_json',
    drafts: parsed.drafts,
  });

  assert.ok(bank.id.startsWith('bank-'));
  assert.equal(topics.length, 2);
  for (const topic of topics) {
    assert.equal(topic.bankId, bank.id);
    assert.ok(topic.id.startsWith('topic-'));
  }
});

test('enrichTranscriptTurns binds submissionId, sequential turnIndex, wordCount, and filler details', () => {
  const rawTurns: TranscriptMessage[] = [
    {
      id: 't1',
      role: 'examiner',
      text: 'Do you enjoy living in your city?',
      timestamp: 1000,
    },
    {
      id: 't2',
      role: 'candidate',
      text: 'Well, um, I actually love the coastal parks, you know, they are peaceful.',
      timestamp: 2000,
    },
  ];

  const items = enrichTranscriptTurns('sub-123', rawTurns);
  assert.equal(items.length, 2);
  assert.equal(items[0].submissionId, 'sub-123');
  assert.equal(items[0].turnIndex, 1);
  assert.equal(items[0].fillerCount, 0); // Examiner turns don't penalize fillers
  assert.equal(items[1].submissionId, 'sub-123');
  assert.equal(items[1].turnIndex, 2);
  assert.equal(items[1].wordCount, 13);
  assert.equal(items[1].fillerCount, 3); // um, actually, you know
  assert.deepEqual(items[1].detectedFillers, ['um', 'actually', 'you know']);
});
