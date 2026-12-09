# BandCraft IELTS Speaking Studio — Firestore Security Specification (Phase 0 TDD)

## 1. Relational Data Invariants
1. **Strict Ownership Isolation**: Every entity lives beneath `/users/{userId}`. No authenticated user may read, list, create, update, or delete another user's `UserProfile`, `TopicBank`, `IeltsTopic`, `PracticeSubmission`, or `TranscriptTurnLineItem`.
2. **Verified Identity Gate**: All writes require `request.auth != null && request.auth.uid == userId && request.auth.token.email_verified == true`.
3. **Referential Integrity (`TopicBank -> IeltsTopic`)**: An `IeltsTopic` document can only exist under `/users/{userId}/topicBanks/{bankId}/topics/{topicId}` if `incoming().bankId == bankId` and the parent `TopicBank` exists (`existsAfter` on create, `exists` on get/update/delete).
4. **Referential Integrity (`TopicBank -> PracticeSubmission -> TranscriptTurnLineItem`)**: A `PracticeSubmission` must reference either `'bank-2026-official'` or an existing `TopicBank` under the same `userId`. A `TranscriptTurnLineItem` can only be created atomically alongside or beneath an existing `PracticeSubmission` (`existsAfter`) with `incoming().submissionId == submissionId`.
5. **Terminal State Immutability**: Once created with `status == 'completed'`, `PracticeSubmission` and `TranscriptTurnLineItem` records cannot be modified (`allow update: if false`).
6. **Temporal Integrity**: All `createdAt` and `updatedAt` timestamps must match `request.time`. `createdAt` and `ownerId`/`uid` are immutable after creation.
7. **Volumetric & Key Hygiene**: Every string has strict `.size()` caps, every ID matches `^[a-zA-Z0-9_\-]+$`, bounded arrays enforce `.size() <= MAX` plus element type checks, and every write enforces `hasAll` + `hasOnly` (no shadow/ghost fields).

## 2. The "Dirty Dozen" Adversarial Payloads (Must All Be Denied)
1. **Cross-Tenant Read/Write**: User B (`uid-attacker`) attempts to create a `TopicBank` under `/users/uid-victim/topicBanks/bank-1`.
2. **OwnerId Spoofing**: User A creates a `TopicBank` under `/users/uid-a/topicBanks/bank-1` with `ownerId: "uid-victim"`.
3. **Unverified Email Bypass**: User A with `email_verified: false` attempts to write `/users/uid-a/topicBanks/bank-1`.
4. **Shadow/Ghost Field Injection**: User A creates a `UserProfile` including an undeclared field `isAdmin: true`.
5. **ID Poisoning**: User A attempts to create a `TopicBank` with a malicious 200-character or slash/symbol `bankId` (`"../../admin"`).
6. **Client-Forged Timestamp**: User A creates a `TopicBank` with a backdated client timestamp instead of `request.time`.
7. **Orphaned Topic Creation**: User A creates `/users/uid-a/topicBanks/nonexistent-bank/topics/t-1` without creating `nonexistent-bank` in the same batch.
8. **Foreign Key Mismatch (`bankId`)**: User A creates `/users/uid-a/topicBanks/bank-a/topics/t-1` with `bankId: "bank-b"`.
9. **Terminal State Tampering**: User A attempts to `update` a completed `PracticeSubmission` to raise `overallBand` from `6.5` to `9.0`.
10. **Unbounded Array / Denial-of-Wallet**: User A creates an `IeltsTopic` with 50 `questions` (exceeding max 12) or a 10KB `title` string.
11. **Orphaned Submission Bank Reference**: User A creates a `PracticeSubmission` referencing `bankId: "bank-does-not-exist"` (neither `'bank-2026-official'` nor an existing custom bank).
12. **Blanket User Enumeration / Unscoped List**: User A attempts `list` on `/users` or `list` on `/users/uid-b/submissions`.
