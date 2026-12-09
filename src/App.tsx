import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  onAuthStateChanged,
  signInWithPopup,
  signOut,
  type User,
} from 'firebase/auth';
import { TopBar } from './components/TopBar';
import { LandingPage } from './components/LandingPage';
import { SpeakingStudio } from './components/SpeakingStudio';
import { RubricSkillView } from './components/RubricSkillView';
import { EvaluationReportView } from './components/EvaluationReportView';
import { TopicBankView } from './components/TopicBankView';
import { HistoryView } from './components/HistoryView';
import { useGeminiLiveSession } from './hooks/useGeminiLiveSession';
import { auth, googleProvider } from './firebase';
import {
  deleteSubmissionAtomic,
  deleteTopicBankAtomic,
  loadSubmissionTurns,
  loadUserSubmissions,
  loadUserTopicBanksAndTopics,
  saveSubmissionAtomic,
  saveTopicBankAtomic,
  upsertUserProfile,
} from './services/firestoreRepository';
import {
  BUILTIN_BANK_ID,
  BUILTIN_TOPIC_BANK,
  IELTS_TOPICS,
  SEEDED_SESSIONS,
} from './data/ieltsTopics';
import { analyzeSpeechMetrics } from './utils/ieltsScoring';
import { enrichTranscriptTurns } from './utils/topicImporter';
import type {
  AppView,
  ExamPart,
  ExaminerVoice,
  IeltsTopic,
  PracticeSessionRecord,
  StrictnessMode,
  TopicBank,
} from './types/ielts';

const STORAGE_KEY_HISTORY = 'bandcraft_ielts_history_v2';
const STORAGE_KEY_BANKS = 'bandcraft_ielts_banks_v1';
const STORAGE_KEY_CUSTOM_TOPICS = 'bandcraft_ielts_custom_topics_v1';

function loadStoredHistory(): PracticeSessionRecord[] {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY_HISTORY);
    if (!raw) return SEEDED_SESSIONS;
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : SEEDED_SESSIONS;
  } catch {
    return SEEDED_SESSIONS;
  }
}

function loadStoredCustomBanks(): TopicBank[] {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY_BANKS);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function loadStoredCustomTopics(): IeltsTopic[] {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY_CUSTOM_TOPICS);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function getInitialView(): AppView {
  try {
    const params = new URLSearchParams(window.location.search);
    if (params.get('autostart') === '1') return 'studio';
  } catch {
    // Ignore SSR/URL errors
  }
  return 'intro';
}

export default function App() {
  const [activeView, setActiveView] = useState<AppView>(() => getInitialView());

  // Firebase Auth readiness gate
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [isSyncingCloud, setIsSyncingCloud] = useState(false);
  const [cloudNotice, setCloudNotice] = useState<string | null>(null);

  // Local state (acts as guest mode & offline fallback)
  const [localBanks, setLocalBanks] = useState<TopicBank[]>(() =>
    loadStoredCustomBanks()
  );
  const [localTopics, setLocalTopics] = useState<IeltsTopic[]>(() =>
    loadStoredCustomTopics()
  );
  const [localHistory, setLocalHistory] = useState<PracticeSessionRecord[]>(() =>
    loadStoredHistory()
  );

  // Cloud Firestore state (active when authenticated)
  const [cloudBanks, setCloudBanks] = useState<TopicBank[]>([]);
  const [cloudTopics, setCloudTopics] = useState<IeltsTopic[]>([]);
  const [cloudHistory, setCloudHistory] = useState<PracticeSessionRecord[]>([]);

  const customBanks = user ? cloudBanks : localBanks;
  const customTopics = user ? cloudTopics : localTopics;
  const history = user ? cloudHistory : localHistory;

  const allBanks = useMemo(
    () => [BUILTIN_TOPIC_BANK, ...customBanks],
    [customBanks]
  );
  const allTopics = useMemo(
    () => [...customTopics, ...IELTS_TOPICS],
    [customTopics]
  );

  const [part, setPart] = useState<ExamPart>('part2');
  const [selectedTopic, setSelectedTopic] = useState<IeltsTopic>(
    () => IELTS_TOPICS.find((t) => t.part === 'part2') ?? IELTS_TOPICS[0]
  );
  const [voiceName, setVoiceName] = useState<ExaminerVoice>('Zephyr');
  const [targetBand, setTargetBand] = useState<string>('Band 7.5');
  const [strictness, setStrictness] = useState<StrictnessMode>('standard');
  const [activeReport, setActiveReport] =
    useState<PracticeSessionRecord | null>(null);
  const [isLoadingTurns, setIsLoadingTurns] = useState(false);
  const [isEvaluating, setIsEvaluating] = useState(false);
  const [evalError, setEvalError] = useState<string | null>(null);

  const live = useGeminiLiveSession();

  // Persist local guest records
  useEffect(() => {
    try {
      window.localStorage.setItem(
        STORAGE_KEY_HISTORY,
        JSON.stringify(localHistory)
      );
    } catch {
      // Ignore quota errors
    }
  }, [localHistory]);

  useEffect(() => {
    try {
      window.localStorage.setItem(
        STORAGE_KEY_BANKS,
        JSON.stringify(localBanks)
      );
      window.localStorage.setItem(
        STORAGE_KEY_CUSTOM_TOPICS,
        JSON.stringify(localTopics)
      );
    } catch {
      // Ignore quota errors
    }
  }, [localBanks, localTopics]);

  // Subscribe to Firebase Auth state
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (nextUser) => {
      setUser(nextUser);
      setAuthReady(true);
    });
    return unsub;
  }, []);

  // Load cloud Firestore collections ONLY once auth is ready and user is authenticated
  const userUid = user?.uid ?? null;
  useEffect(() => {
    if (!authReady || !userUid) {
      setCloudBanks([]);
      setCloudTopics([]);
      setCloudHistory([]);
      return;
    }

    let cancelled = false;
    setIsSyncingCloud(true);

    void (async () => {
      try {
        const [{ banks, topics }, submissions] = await Promise.all([
          loadUserTopicBanksAndTopics(userUid),
          loadUserSubmissions(userUid),
        ]);
        if (!cancelled) {
          setCloudBanks(banks);
          setCloudTopics(topics);
          setCloudHistory(submissions);
          setCloudNotice(null);
        }
      } catch (err) {
        if (!cancelled) {
          setCloudNotice(
            err instanceof Error ? err.message : '云端数据库加载失败，请稍后重试。'
          );
        }
      } finally {
        if (!cancelled) {
          setIsSyncingCloud(false);
        }
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [authReady, userUid]);

  const handleSignIn = useCallback(async () => {
    setCloudNotice(null);
    try {
      const result = await signInWithPopup(auth, googleProvider);
      if (result.user) {
        await upsertUserProfile(result.user, {
          targetBand,
          preferredVoice: voiceName,
          strictness,
        });
      }
    } catch (err) {
      setCloudNotice(
        err instanceof Error
          ? `Google 登录未完成：${err.message}`
          : 'Google 登录未完成，请重试。'
      );
    }
  }, [strictness, targetBand, voiceName]);

  const handleSignOut = useCallback(async () => {
    await signOut(auth);
    setActiveReport(null);
    setCloudNotice(null);
  }, []);

  const localPendingCount = useMemo(() => {
    if (!user) return 0;
    const cloudBankIds = new Set(cloudBanks.map((b) => b.id));
    const cloudSubIds = new Set(cloudHistory.map((s) => s.id));
    const pendingBanks = localBanks.filter((b) => !cloudBankIds.has(b.id)).length;
    const pendingSubs = localHistory.filter(
      (s) => !cloudSubIds.has(s.id) && !s.id.startsWith('sub-2026120')
    ).length;
    return pendingBanks + pendingSubs;
  }, [cloudBanks, cloudHistory, localBanks, localHistory, user]);

  const handleSyncLocalToCloud = useCallback(async () => {
    if (!user) return;
    setIsSyncingCloud(true);
    setCloudNotice(null);
    try {
      const cloudBankIds = new Set(cloudBanks.map((b) => b.id));
      const newCloudBanks: TopicBank[] = [];
      const newCloudTopics: IeltsTopic[] = [];

      for (const bank of localBanks) {
        if (cloudBankIds.has(bank.id)) continue;
        const bankTopics = localTopics.filter((t) => t.bankId === bank.id);
        const saved = await saveTopicBankAtomic(user.uid, bank, bankTopics);
        newCloudBanks.push(saved.bank);
        newCloudTopics.push(...saved.topics);
        cloudBankIds.add(saved.bank.id);
      }

      const cloudSubIds = new Set(cloudHistory.map((s) => s.id));
      const newCloudSubs: PracticeSessionRecord[] = [];
      for (const sub of localHistory) {
        if (cloudSubIds.has(sub.id) || sub.id.startsWith('sub-2026120')) continue;
        const validBankId =
          sub.bankId === BUILTIN_BANK_ID || cloudBankIds.has(sub.bankId)
            ? sub.bankId
            : BUILTIN_BANK_ID;
        const turnDetails =
          sub.turnDetails?.length > 0
            ? sub.turnDetails
            : enrichTranscriptTurns(sub.id, sub.transcript);
        const saved = await saveSubmissionAtomic(user.uid, {
          ...sub,
          bankId: validBankId,
          turnDetails,
        });
        newCloudSubs.push(saved);
      }

      if (newCloudBanks.length > 0) {
        setCloudBanks((prev) => [...newCloudBanks, ...prev]);
        setCloudTopics((prev) => [...newCloudTopics, ...prev]);
      }
      if (newCloudSubs.length > 0) {
        setCloudHistory((prev) => [...newCloudSubs, ...prev]);
      }
    } catch (err) {
      setCloudNotice(
        err instanceof Error ? err.message : '迁移本地记录至云端失败。'
      );
    } finally {
      setIsSyncingCloud(false);
    }
  }, [cloudBanks, cloudHistory, localBanks, localHistory, localTopics, user]);

  const isLiveConnected =
    live.connectionState === 'listening' ||
    live.connectionState === 'examiner_speaking' ||
    live.connectionState === 'connecting';

  const totalTurnLineItems = useMemo(
    () =>
      history.reduce(
        (sum, s) =>
          sum + (s.turnCount ?? (s.turnDetails?.length || s.transcript.length)),
        0
      ),
    [history]
  );

  const handlePartChange = useCallback(
    (nextPart: ExamPart) => {
      setPart(nextPart);
      if (selectedTopic.part !== nextPart) {
        const matching = allTopics.find((t) => t.part === nextPart);
        if (matching) {
          setSelectedTopic(matching);
        }
      }
      setEvalError(null);
    },
    [allTopics, selectedTopic.part]
  );

  const handleSelectTopic = useCallback(
    (topic: IeltsTopic) => {
      if (isLiveConnected) {
        live.disconnect();
      }
      setSelectedTopic(topic);
      setPart(topic.part);
      live.resetTranscript();
      setEvalError(null);
      setActiveView('studio');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    },
    [isLiveConnected, live]
  );

  const handleImportBank = useCallback(
    (bank: TopicBank, importedTopics: IeltsTopic[]) => {
      if (user) {
        setIsSyncingCloud(true);
        void saveTopicBankAtomic(user.uid, bank, importedTopics)
          .then((saved) => {
            setCloudBanks((prev) => [saved.bank, ...prev]);
            setCloudTopics((prev) => [...saved.topics, ...prev]);
          })
          .catch((err) => {
            setCloudNotice(
              err instanceof Error ? err.message : '保存题库至云端失败。'
            );
          })
          .finally(() => setIsSyncingCloud(false));
      } else {
        setLocalBanks((prev) => [bank, ...prev]);
        setLocalTopics((prev) => [...importedTopics, ...prev]);
      }
    },
    [user]
  );

  const handleDeleteBank = useCallback(
    (bankId: string) => {
      if (user) {
        setIsSyncingCloud(true);
        void deleteTopicBankAtomic(user.uid, bankId)
          .then(() => {
            setCloudBanks((prev) => prev.filter((b) => b.id !== bankId));
            setCloudTopics((prev) => prev.filter((t) => t.bankId !== bankId));
          })
          .catch((err) => {
            setCloudNotice(
              err instanceof Error ? err.message : '删除云端题库失败。'
            );
          })
          .finally(() => setIsSyncingCloud(false));
      } else {
        setLocalBanks((prev) => prev.filter((b) => b.id !== bankId));
        setLocalTopics((prev) => prev.filter((t) => t.bankId !== bankId));
      }

      if (selectedTopic.bankId === bankId) {
        setSelectedTopic(IELTS_TOPICS[0]);
        setPart(IELTS_TOPICS[0].part);
      }
    },
    [selectedTopic.bankId, user]
  );

  const handleStartLive = useCallback(() => {
    setEvalError(null);
    void live.startSession({
      part,
      topic: selectedTopic,
      voiceName,
      targetBand,
      strictness,
    });
  }, [live, part, selectedTopic, strictness, targetBand, voiceName]);

  const handleStartPrimary = useCallback(() => {
    setActiveView('studio');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const handleLoadSampleAnswer = useCallback(() => {
    const sampleExaminerPrompt = selectedTopic.cueCard
      ? `Now let us move on to Part 2. ${selectedTopic.cueCard.prompt}`
      : selectedTopic.questions[0];

    const sampleCandidateResponse =
      selectedTopic.part === 'part2'
        ? 'Well, a practical skill I learned recently is building interactive charts with Python. Actually, I decided to learn it six months ago during my internship because, um, regular spreadsheets were not persuasive enough in team meetings. There was definitely a steep learning curve at first, especially cleaning inconsistent tables, so I practised every evening after work. Although I made plenty of formatting mistakes in the beginning, once I got the hang of it, it really paid off and saved my team hours every week.'
        : 'Honestly, I rely on digital calendars and note-taking apps quite heavily to streamline my daily routine. For example, I plan my morning deep-work blocks the night before so I do not waste energy deciding what to tackle first. However, I also try to unplug from screens for an hour before bed to maintain a healthy work-life balance.';

    live.setTranscript([
      {
        id: `sample-ex-${Date.now()}`,
        role: 'examiner',
        text: sampleExaminerPrompt,
        timestamp: Date.now() - 40000,
        part,
      },
      {
        id: `sample-ca-${Date.now()}`,
        role: 'candidate',
        text: sampleCandidateResponse,
        timestamp: Date.now() - 5000,
        part,
      },
    ]);
    setEvalError(null);
  }, [live, part, selectedTopic]);

  const handleEvaluate = useCallback(async () => {
    if (isLiveConnected) {
      live.disconnect();
    }
    setIsEvaluating(true);
    setEvalError(null);

    const effectiveDuration = Math.max(live.elapsedSeconds, 55);
    const speechMetrics = analyzeSpeechMetrics(
      live.transcript,
      effectiveDuration
    );

    try {
      const response = await fetch('/api/evaluate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          part,
          topic: selectedTopic,
          transcript: live.transcript,
          speechMetrics,
          durationSeconds: effectiveDuration,
          strictness,
        }),
      });

      const payload = await response.json();
      if (!response.ok || !payload.report) {
        throw new Error(payload.error || '生成雅思评分报告失败，请稍后重试。');
      }

      const submissionId = `sub-${Date.now()}`;
      const parentBank = allBanks.find((b) => b.id === selectedTopic.bankId);
      const turnDetails = enrichTranscriptTurns(submissionId, live.transcript);

      let newRecord: PracticeSessionRecord = {
        id: submissionId,
        createdAt: new Date().toISOString(),
        bankId: selectedTopic.bankId || BUILTIN_BANK_ID,
        bankName: parentBank?.name || BUILTIN_TOPIC_BANK.name,
        topicId: selectedTopic.id,
        topicTitle: selectedTopic.title,
        topicTitleZh: selectedTopic.titleZh,
        part,
        examinerVoice: voiceName,
        targetBand,
        durationSeconds: effectiveDuration,
        turnCount: turnDetails.length,
        storageOrigin: user ? 'firestore' : 'local',
        transcript: live.transcript,
        turnDetails,
        speechMetrics,
        report: payload.report,
      };

      if (user) {
        newRecord = await saveSubmissionAtomic(user.uid, newRecord);
        setCloudHistory((prev) => [newRecord, ...prev]);
      } else {
        setLocalHistory((prev) => [newRecord, ...prev]);
      }

      setActiveReport(newRecord);
      setActiveView('report');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (err) {
      setEvalError(
        err instanceof Error ? err.message : '评分请求失败，请稍后重试。'
      );
    } finally {
      setIsEvaluating(false);
    }
  }, [
    allBanks,
    isLiveConnected,
    live,
    part,
    selectedTopic,
    strictness,
    targetBand,
    user,
    voiceName,
  ]);

  const handleOpenReport = useCallback(
    (record: PracticeSessionRecord) => {
      setActiveReport(record);
      setActiveView('report');
      window.scrollTo({ top: 0, behavior: 'smooth' });

      if (
        user &&
        record.storageOrigin === 'firestore' &&
        record.turnDetails.length === 0 &&
        (record.turnCount ?? 0) > 0
      ) {
        setIsLoadingTurns(true);
        void loadSubmissionTurns(user.uid, record.id)
          .then((turns) => {
            const hydrated: PracticeSessionRecord = {
              ...record,
              turnDetails: turns,
              transcript: turns,
              turnCount: turns.length,
            };
            setCloudHistory((prev) =>
              prev.map((item) => (item.id === record.id ? hydrated : item))
            );
            setActiveReport((curr) =>
              curr?.id === record.id ? hydrated : curr
            );
          })
          .catch((err) => {
            setCloudNotice(
              err instanceof Error ? err.message : '读取逐轮明细失败。'
            );
          })
          .finally(() => setIsLoadingTurns(false));
      }
    },
    [user]
  );

  const handleDeleteSession = useCallback(
    (id: string) => {
      if (user) {
        setIsSyncingCloud(true);
        void deleteSubmissionAtomic(user.uid, id)
          .then(() => {
            setCloudHistory((prev) => prev.filter((item) => item.id !== id));
          })
          .catch((err) => {
            setCloudNotice(
              err instanceof Error ? err.message : '删除云端提交记录失败。'
            );
          })
          .finally(() => setIsSyncingCloud(false));
      } else {
        setLocalHistory((prev) => prev.filter((item) => item.id !== id));
      }

      if (activeReport?.id === id) {
        setActiveReport(null);
        setActiveView('history');
      }
    },
    [activeReport?.id, user]
  );

  const handlePracticeAgain = useCallback(
    (topicId: string) => {
      const found = allTopics.find((t) => t.id === topicId) ?? allTopics[0];
      handleSelectTopic(found);
    },
    [allTopics, handleSelectTopic]
  );

  if (activeView === 'intro') {
    return (
      <LandingPage
        bankCount={allBanks.length}
        topicCount={allTopics.length}
        submissionCount={history.length}
        turnLineItemCount={totalTurnLineItems}
        user={user}
        authReady={authReady}
        onSignIn={() => void handleSignIn()}
        onEnterApp={(targetView = 'studio') => {
          setActiveView(targetView);
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
      />
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-[#FAF9F6] text-[#0F172A]">
      <TopBar
        activeView={activeView}
        onNavigate={(view) => {
          setActiveView(view);
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
        onStartPrimary={handleStartPrimary}
        isLiveConnected={isLiveConnected}
        user={user}
        authReady={authReady}
        onSignIn={() => void handleSignIn()}
        onSignOut={() => void handleSignOut()}
      />

      {cloudNotice && (
        <div
          role="alert"
          className="max-w-[1280px] w-full mx-auto px-4 sm:px-6 pt-3"
        >
          <div className="bg-[#FEF2F2] border border-[#FECACA] text-[#9F1239] text-xs rounded-lg px-4 py-2.5 flex items-center justify-between gap-3">
            <span className="break-words">{cloudNotice}</span>
            <button
              type="button"
              onClick={() => setCloudNotice(null)}
              className="underline shrink-0"
            >
              关闭
            </button>
          </div>
        </div>
      )}

      <main className="flex-1">
        {activeView === 'studio' && (
          <SpeakingStudio
            part={part}
            onPartChange={handlePartChange}
            topic={selectedTopic}
            onOpenTopicBank={() => setActiveView('topics')}
            voiceName={voiceName}
            onVoiceChange={setVoiceName}
            targetBand={targetBand}
            onTargetBandChange={setTargetBand}
            strictness={strictness}
            onOpenSkillView={() => setActiveView('skill')}
            connectionState={live.connectionState}
            errorMessage={live.errorMessage}
            isMuted={live.isMuted}
            micAvailable={live.micAvailable}
            transcript={live.transcript}
            elapsedSeconds={live.elapsedSeconds}
            micLevelRef={live.micLevelRef}
            examinerLevelRef={live.examinerLevelRef}
            onStartLive={handleStartLive}
            onDisconnect={live.disconnect}
            onToggleMute={live.toggleMute}
            onSendTextTurn={live.sendTextTurn}
            onResetTranscript={live.resetTranscript}
            onLoadSampleAnswer={handleLoadSampleAnswer}
            onEvaluate={handleEvaluate}
            isEvaluating={isEvaluating}
            evalError={evalError}
          />
        )}

        {activeView === 'skill' && (
          <RubricSkillView
            strictness={strictness}
            onStrictnessChange={setStrictness}
            onReturnToStudio={() => setActiveView('studio')}
          />
        )}

        {activeView === 'topics' && (
          <TopicBankView
            topicBanks={allBanks}
            topics={allTopics}
            activeTopicId={selectedTopic.id}
            onSelectTopic={handleSelectTopic}
            onImportBank={handleImportBank}
            onDeleteBank={handleDeleteBank}
          />
        )}

        {activeView === 'history' && (
          <HistoryView
            sessions={history}
            user={user}
            isSyncingCloud={isSyncingCloud}
            localPendingCount={localPendingCount}
            onSignIn={() => void handleSignIn()}
            onSyncLocalToCloud={() => void handleSyncLocalToCloud()}
            onOpenReport={handleOpenReport}
            onDeleteSession={handleDeleteSession}
            onStartNewPractice={() => setActiveView('studio')}
          />
        )}

        {activeView === 'report' && activeReport && (
          <EvaluationReportView
            session={activeReport}
            ownerUid={user?.uid}
            isLoadingTurns={isLoadingTurns}
            onPracticeAgain={handlePracticeAgain}
            onBackToHistory={() => setActiveView('history')}
          />
        )}
      </main>

      <footer className="border-t border-[#E5E7EB] bg-white mt-12">
        <div className="max-w-[1280px] mx-auto px-4 sm:px-6 py-4 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-[#64748B]">
          <span>BandCraft 雅思口语模考室</span>
          <span>
            四维评分标准参考 GitHub 开源项目 kevin0818-lxd/ielts-speaking-coach 及官方 IELTS Speaking Band Descriptors
          </span>
        </div>
      </footer>
    </div>
  );
}
