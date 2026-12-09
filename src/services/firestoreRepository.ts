import {
  collection,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import type { User } from 'firebase/auth';
import { db, handleFirestoreError, OperationType } from '../firebase';
import {
  sanitizeId,
  sanitizeSubmissionForFirestore,
  sanitizeTopicBankForFirestore,
  sanitizeTopicForFirestore,
  sanitizeTurnForFirestore,
} from '../utils/firestoreSanitizers';
import type {
  ExaminerVoice,
  IeltsTopic,
  PracticeSessionRecord,
  StrictnessMode,
  TopicBank,
  TranscriptTurnLineItem,
} from '../types/ielts';

function toIsoString(val: unknown): string {
  if (val instanceof Timestamp) {
    return val.toDate().toISOString();
  }
  if (typeof val === 'string' && val.length > 0) {
    return val;
  }
  return new Date().toISOString();
}

export interface UserPreferencesInput {
  targetBand: string;
  preferredVoice: ExaminerVoice;
  strictness: StrictnessMode;
}

export async function upsertUserProfile(
  user: User,
  prefs: UserPreferencesInput
): Promise<void> {
  const path = `users/${user.uid}`;
  const ref = doc(db, 'users', user.uid);
  try {
    const snap = await getDoc(ref);
    const displayName = (user.displayName || user.email?.split('@')[0] || 'IELTS Learner').slice(
      0,
      120
    );
    if (!snap.exists()) {
      await setDoc(ref, {
        uid: user.uid,
        displayName,
        targetBand: prefs.targetBand,
        preferredVoice: prefs.preferredVoice,
        strictness: prefs.strictness,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      await updateDoc(ref, {
        displayName,
        targetBand: prefs.targetBand,
        preferredVoice: prefs.preferredVoice,
        strictness: prefs.strictness,
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function loadUserTopicBanksAndTopics(uid: string): Promise<{
  banks: TopicBank[];
  topics: IeltsTopic[];
}> {
  const banksPath = `users/${uid}/topicBanks`;
  try {
    const banksQuery = query(
      collection(db, 'users', uid, 'topicBanks'),
      where('ownerId', '==', uid),
      limit(50)
    );
    const bankSnaps = await getDocs(banksQuery);

    const banks: TopicBank[] = [];
    const allTopics: IeltsTopic[] = [];

    for (const bankDoc of bankSnaps.docs) {
      const data = bankDoc.data();
      const bank: TopicBank = {
        id: String(data.id || bankDoc.id),
        name: String(data.name || 'Custom Topic Bank'),
        seasonLabel: String(data.seasonLabel || '2026'),
        sourceType: data.sourceType || 'imported_json',
        description: String(data.description || ''),
        createdAt: toIsoString(data.createdAt),
      };
      banks.push(bank);

      const topicsPath = `users/${uid}/topicBanks/${bank.id}/topics`;
      try {
        const topicsQuery = query(
          collection(db, 'users', uid, 'topicBanks', bank.id, 'topics'),
          where('ownerId', '==', uid),
          where('bankId', '==', bank.id),
          limit(100)
        );
        const topicSnaps = await getDocs(topicsQuery);
        for (const topicDoc of topicSnaps.docs) {
          const td = topicDoc.data();
          allTopics.push({
            id: String(td.id || topicDoc.id),
            bankId: bank.id,
            part: td.part || 'part1',
            category: String(td.category || 'General'),
            title: String(td.title || ''),
            titleZh: String(td.titleZh || ''),
            difficulty: td.difficulty || 'Band 7.0+',
            questions: Array.isArray(td.questions) ? td.questions : [],
            cueCard: td.cueCard,
            part3Questions: Array.isArray(td.part3Questions)
              ? td.part3Questions
              : undefined,
            lexicalHints: Array.isArray(td.lexicalHints) ? td.lexicalHints : [],
            createdAt: toIsoString(td.createdAt),
          });
        }
      } catch (topicErr) {
        handleFirestoreError(topicErr, OperationType.LIST, topicsPath);
      }
    }

    banks.sort(
      (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );
    return { banks, topics: allTopics };
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, banksPath);
  }
}

export async function saveTopicBankAtomic(
  uid: string,
  bank: TopicBank,
  topics: IeltsTopic[]
): Promise<{ bank: TopicBank; topics: IeltsTopic[] }> {
  const safeBankId = sanitizeId(bank.id, 'bank');
  const bankPath = `users/${uid}/topicBanks/${safeBankId}`;

  try {
    const batch = writeBatch(db);
    const bankRef = doc(db, 'users', uid, 'topicBanks', safeBankId);
    const sanitizedBank = sanitizeTopicBankForFirestore(
      { ...bank, id: safeBankId },
      uid,
      topics.length,
      serverTimestamp()
    );
    batch.set(bankRef, sanitizedBank);

    const normalizedTopics: IeltsTopic[] = [];
    for (let i = 0; i < topics.length; i += 1) {
      const safeTopicId = sanitizeId(topics[i].id || `${safeBankId}-t${i + 1}`, 'topic');
      const topicRef = doc(
        db,
        'users',
        uid,
        'topicBanks',
        safeBankId,
        'topics',
        safeTopicId
      );
      const sanitizedTopic = sanitizeTopicForFirestore(
        { ...topics[i], id: safeTopicId, bankId: safeBankId },
        uid,
        safeBankId,
        serverTimestamp()
      );
      batch.set(topicRef, sanitizedTopic);
      normalizedTopics.push({
        ...topics[i],
        id: safeTopicId,
        bankId: safeBankId,
      });
    }

    await batch.commit();
    return {
      bank: { ...bank, id: safeBankId },
      topics: normalizedTopics,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, bankPath);
  }
}

export async function deleteTopicBankAtomic(
  uid: string,
  bankId: string
): Promise<void> {
  const bankPath = `users/${uid}/topicBanks/${bankId}`;
  try {
    const topicsQuery = query(
      collection(db, 'users', uid, 'topicBanks', bankId, 'topics'),
      where('ownerId', '==', uid),
      where('bankId', '==', bankId),
      limit(200)
    );
    const topicSnaps = await getDocs(topicsQuery);
    const batch = writeBatch(db);
    for (const td of topicSnaps.docs) {
      batch.delete(td.ref);
    }
    batch.delete(doc(db, 'users', uid, 'topicBanks', bankId));
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, bankPath);
  }
}

export async function loadUserSubmissions(
  uid: string
): Promise<PracticeSessionRecord[]> {
  const path = `users/${uid}/submissions`;
  try {
    const q = query(
      collection(db, 'users', uid, 'submissions'),
      where('ownerId', '==', uid),
      limit(40)
    );
    const snaps = await getDocs(q);
    const records: PracticeSessionRecord[] = snaps.docs.map((snap) => {
      const d = snap.data();
      return {
        id: String(d.id || snap.id),
        createdAt: toIsoString(d.createdAt),
        bankId: String(d.bankId || 'bank-2026-official'),
        bankName: String(d.bankName || '2026 当季核心官方题库'),
        topicId: String(d.topicId || ''),
        topicTitle: String(d.topicTitle || ''),
        topicTitleZh: String(d.topicTitleZh || ''),
        part: d.part || 'part2',
        examinerVoice: d.examinerVoice || 'Zephyr',
        targetBand: String(d.targetBand || 'Band 7.5'),
        durationSeconds: Number(d.durationSeconds || 0),
        turnCount: Number(d.turnCount || 0),
        storageOrigin: 'firestore',
        transcript: [],
        turnDetails: [],
        speechMetrics: d.speechMetrics,
        report: d.report,
      };
    });

    records.sort(
      (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );
    return records;
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function loadSubmissionTurns(
  uid: string,
  submissionId: string
): Promise<TranscriptTurnLineItem[]> {
  const path = `users/${uid}/submissions/${submissionId}/turns`;
  try {
    const q = query(
      collection(db, 'users', uid, 'submissions', submissionId, 'turns'),
      where('ownerId', '==', uid),
      where('submissionId', '==', submissionId),
      limit(200)
    );
    const snaps = await getDocs(q);
    const turns: TranscriptTurnLineItem[] = snaps.docs.map((snap) => {
      const d = snap.data();
      return {
        id: String(d.id || snap.id),
        submissionId: String(d.submissionId || submissionId),
        turnIndex: Number(d.turnIndex || 1),
        role: d.role === 'examiner' ? 'examiner' : 'candidate',
        text: String(d.text || ''),
        timestamp: Number(d.timestamp || Date.now()),
        part: d.part || 'part2',
        wordCount: Number(d.wordCount || 0),
        fillerCount: Number(d.fillerCount || 0),
        detectedFillers: Array.isArray(d.detectedFillers)
          ? d.detectedFillers
          : [],
      };
    });
    turns.sort((a, b) => a.turnIndex - b.turnIndex);
    return turns;
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function saveSubmissionAtomic(
  uid: string,
  record: PracticeSessionRecord
): Promise<PracticeSessionRecord> {
  const safeSubId = sanitizeId(record.id, 'sub');
  const subPath = `users/${uid}/submissions/${safeSubId}`;

  try {
    const batch = writeBatch(db);
    const subRef = doc(db, 'users', uid, 'submissions', safeSubId);
    const turns = record.turnDetails || [];

    const sanitizedSub = sanitizeSubmissionForFirestore(
      { ...record, id: safeSubId },
      uid,
      turns.length,
      serverTimestamp()
    );
    batch.set(subRef, sanitizedSub);

    const normalizedTurns: TranscriptTurnLineItem[] = [];
    for (let i = 0; i < turns.length; i += 1) {
      const turn = turns[i];
      const safeTurnId = sanitizeId(
        turn.id || `${safeSubId}-turn-${i + 1}`,
        'turn'
      );
      const turnRef = doc(
        db,
        'users',
        uid,
        'submissions',
        safeSubId,
        'turns',
        safeTurnId
      );
      const sanitizedTurn = sanitizeTurnForFirestore(
        {
          ...turn,
          id: safeTurnId,
          submissionId: safeSubId,
          turnIndex: i + 1,
        },
        uid,
        safeSubId,
        record.part,
        serverTimestamp()
      );
      batch.set(turnRef, sanitizedTurn);
      normalizedTurns.push({
        ...turn,
        id: safeTurnId,
        submissionId: safeSubId,
        turnIndex: i + 1,
      });
    }

    await batch.commit();
    return {
      ...record,
      id: safeSubId,
      turnCount: normalizedTurns.length,
      turnDetails: normalizedTurns,
      storageOrigin: 'firestore',
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, subPath);
  }
}

export async function deleteSubmissionAtomic(
  uid: string,
  submissionId: string
): Promise<void> {
  const path = `users/${uid}/submissions/${submissionId}`;
  try {
    const turnsQuery = query(
      collection(db, 'users', uid, 'submissions', submissionId, 'turns'),
      where('ownerId', '==', uid),
      where('submissionId', '==', submissionId),
      limit(200)
    );
    const turnSnaps = await getDocs(turnsQuery);
    const batch = writeBatch(db);
    for (const t of turnSnaps.docs) {
      batch.delete(t.ref);
    }
    batch.delete(doc(db, 'users', uid, 'submissions', submissionId));
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}
