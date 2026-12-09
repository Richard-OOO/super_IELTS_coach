import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  BLUEPRINT_LIMITS,
  isValidEntityId,
  sanitizeId,
  sanitizeSubmissionForFirestore,
  sanitizeTopicBankForFirestore,
  sanitizeTopicForFirestore,
  sanitizeTurnForFirestore,
} from './src/utils/firestoreSanitizers.ts';
import { SEEDED_SESSIONS, BUILTIN_TOPIC_BANK, IELTS_TOPICS } from './src/data/ieltsTopics.ts';

const RULES_PATH = path.resolve(process.cwd(), 'firestore.rules');
const BLUEPRINT_PATH = path.resolve(process.cwd(), 'firebase-blueprint.json');

const rulesText = fs.readFileSync(RULES_PATH, 'utf8');
const blueprint = JSON.parse(fs.readFileSync(BLUEPRINT_PATH, 'utf8'));

test('firestore.rules enforces default-deny safety net, v2 syntax, and covers every blueprint collection', () => {
  assert.match(rulesText, /rules_version\s*=\s*'2'/);
  assert.match(rulesText, /match \/\{document=\*\*\}\s*\{\s*allow read, write: if false;/);

  const requiredMatchBlocks = [
    'match /users/{userId}',
    'match /topicBanks/{bankId}',
    'match /topics/{topicId}',
    'match /submissions/{submissionId}',
    'match /turns/{turnId}',
  ];
  for (const block of requiredMatchBlocks) {
    assert.ok(rulesText.includes(block), `Missing match block: ${block}`);
  }
  assert.equal(Object.keys(blueprint.firestore).length, 5);
});

test('Dirty Dozen security assertions: verified email, PII isolation, atomicity, and terminal locking', () => {
  // #3 Unverified email bypass blocked
  assert.match(rulesText, /request\.auth\.token\.email_verified == true/);
  // #12 Blanket user listing blocked
  assert.match(rulesText, /match \/users\/\{userId\}\s*\{[\s\S]*?allow list: if false;/);
  // #7 & #11 Parent Master Gate & Atomicity via existsAfter/getAfter
  assert.match(rulesText, /existsAfter\(\/databases\/\$\(database\)\/documents\/users\/\$\(userId\)\/topicBanks\/\$\(bankId\)\)/);
  assert.match(rulesText, /existsAfter\(\/databases\/\$\(database\)\/documents\/users\/\$\(userId\)\/submissions\/\$\(submissionId\)\)/);
  // #9 Terminal state locking on completed submissions and turns
  const updateFalseMatches = rulesText.match(/allow update: if false;/g) || [];
  assert.equal(updateFalseMatches.length, 2);
  // #6 Temporal integrity via request.time
  assert.match(rulesText, /incoming\(\)\.createdAt == request\.time/);
  assert.match(rulesText, /incoming\(\)\.updatedAt == request\.time/);
});

test('ID Poisoning & Payload Sanitizers enforce blueprint volumetric limits', () => {
  // #5 ID poisoning payloads rejected by isValidEntityId
  assert.equal(isValidEntityId('../../admin'), false);
  assert.equal(isValidEntityId('a'.repeat(129)), false);
  assert.equal(isValidEntityId(''), false);
  assert.equal(isValidEntityId('bank-2026_Q4'), true);

  // Sanitizer safely normalizes malicious IDs
  const safeId = sanitizeId('../../admin?drop=1');
  assert.equal(isValidEntityId(safeId), true);

  // #10 Oversized arrays and strings truncated to blueprint limits
  const oversizedTopic = {
    ...IELTS_TOPICS[0],
    title: 'X'.repeat(500),
    questions: Array.from({ length: 50 }, (_, i) => `Question ${i + 1}`),
    lexicalHints: Array.from({ length: 30 }, (_, i) => `hint-${i + 1}`),
  };
  const sanitizedTopic = sanitizeTopicForFirestore(
    oversizedTopic,
    'uid-test-123',
    'bank-custom-1',
    'SERVER_TS'
  );
  assert.equal((sanitizedTopic.title as string).length, BLUEPRINT_LIMITS.MAX_TITLE_LEN);
  assert.equal((sanitizedTopic.questions as string[]).length, BLUEPRINT_LIMITS.MAX_QUESTIONS);
  assert.equal((sanitizedTopic.lexicalHints as string[]).length, BLUEPRINT_LIMITS.MAX_LEXICAL_HINTS);
});

test('Sanitized TopicBank, Submission, and TurnLineItem payloads match exact blueprint key contracts', () => {
  const bankDoc = sanitizeTopicBankForFirestore(
    BUILTIN_TOPIC_BANK,
    'uid-owner-1',
    9,
    'SERVER_TS'
  );
  assert.deepEqual(
    Object.keys(bankDoc).sort(),
    ['createdAt', 'description', 'id', 'name', 'ownerId', 'seasonLabel', 'sourceType', 'topicCount', 'updatedAt']
  );

  const sub = SEEDED_SESSIONS[0];
  const subDoc = sanitizeSubmissionForFirestore(
    sub,
    'uid-owner-1',
    sub.turnDetails.length,
    'SERVER_TS'
  );
  assert.equal(subDoc.status, 'completed');
  assert.equal(subDoc.ownerId, 'uid-owner-1');
  assert.equal(Number.isInteger(subDoc.durationSeconds), true);
  assert.equal(Number.isInteger(subDoc.turnCount), true);

  const turnDoc = sanitizeTurnForFirestore(
    sub.turnDetails[0],
    'uid-owner-1',
    sub.id,
    sub.part,
    'SERVER_TS'
  );
  assert.equal(turnDoc.submissionId, sub.id);
  assert.equal(turnDoc.ownerId, 'uid-owner-1');
  assert.equal(Number.isInteger(turnDoc.turnIndex), true);
});
