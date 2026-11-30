/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useEffect, useMemo, useRef, useState } from 'react';
import { onAuthStateChanged, signInWithPopup, signOut, type User } from 'firebase/auth';
import { AnimatePresence, MotionConfig, motion } from 'motion/react';
import { ErrorBoundary } from './components/ErrorBoundary';
import {
  FullScreenTitleCard,
  ScreenWipeOverlay,
  type FullScreenCardEvent,
} from './components/FullScreenTitleCard';
import { HeaderNav } from './components/HeaderNav';
import { HeroStatusDeck } from './components/HeroStatusDeck';
import { MissionFocusOverlay } from './components/MissionFocusOverlay';
import { NeuroLabView } from './components/NeuroLabView';
import { NewQuestModal } from './components/NewQuestModal';
import { QuestBoard } from './components/QuestBoard';
import { StatsView } from './components/StatsView';
import { SystemView } from './components/SystemView';
import { TitleScreen } from './components/TitleScreen';
import {
  AREA_CYCLE_TARGET_XP,
  CYCLE_REWARD_BONUS_XP,
  CYCLE_REWARD_CARD_ID,
  applyQuestEdit,
  applyXpDelta,
  calculateLevel,
  computeDailyContractStatus,
  createCycleRewardQuest,
  createEmptyAreaCycleXp,
  createEmptyCycleHand,
  getCycleHandQuests,
  getCycleProgress,
  getLocalDateString,
  reconcileCycleHand,
  redrawCycleHand,
  restartCycleQuests,
  slotQuestIntoCycleHand,
  toggleQuestStep,
  toggleWholeQuest,
} from './game/rules';
import {
  createStarterProfile,
  createStarterQuests,
  createStarterSystems,
} from './game/seedData';
import { auth, googleProvider } from './services/firebase';
import { playQuestCompleteSound, playStepCheckSound } from './services/soundFx';
import {
  createCloudQuest,
  createEmptyDailyLog,
  createFactoryCycleState,
  deleteCloudQuest,
  ensureCloudUserInitialized,
  incrementCloudDailyNeuroCount,
  loadCycleState,
  loadGuestState,
  loadHiddenQuestIds,
  resetCloudSanctuaryToFactory,
  saveCycleState,
  saveGuestState,
  saveHiddenQuestIds,
  subscribeCloudDailyLogs,
  subscribeCloudProfile,
  subscribeCloudQuests,
  updateCloudProfileSettings,
  updateCloudProfileXp,
  updateCloudQuestDetails,
  updateCloudQuestProgress,
  type CycleRewardState,
  type LocalSanctuaryState,
} from './services/storage';
import {
  SECTORS,
  type AppView,
  type CapacityMode,
  type DailyLog,
  type EnergyCost,
  type RecoveryQuest,
  type SectorId,
  type UserProfile,
} from './types/recovery';

function makeSafeId(prefix: string): string {
  const rand = Math.random().toString(36).slice(2, 8);
  return `${prefix}-${Date.now()}-${rand}`;
}

interface XpBurst {
  id: number;
  label: string;
}

const VIEW_WIPE_LABELS: Record<AppView, string> = {
  deck: 'Command Deck',
  neurolab: 'Neuro Lab',
  stats: 'Stats',
  system: 'System',
};

function RecoveryWorkspace() {
  const [showTitleScreen, setShowTitleScreen] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    const params = new URLSearchParams(window.location.search);
    return params.get('autostart') !== '1';
  });

  const [activeView, setActiveView] = useState<AppView>('deck');
  const [wipeState, setWipeState] = useState<{ key: number; label: string }>({
    key: 0,
    label: '',
  });
  const [titleCardEvent, setTitleCardEvent] = useState<FullScreenCardEvent | null>(null);

  const [authUser, setAuthUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [authBusy, setAuthBusy] = useState(false);
  const [authNotice, setAuthNotice] = useState<string | null>(null);

  const [guestState, setGuestState] = useState<LocalSanctuaryState>(() => loadGuestState());

  const [cloudProfile, setCloudProfile] = useState<UserProfile | null>(null);
  const [cloudQuests, setCloudQuests] = useState<RecoveryQuest[]>([]);
  const [cloudDailyLogs, setCloudDailyLogs] = useState<Record<string, DailyLog>>({});
  const [cloudLoading, setCloudLoading] = useState(false);
  const [syncError, setSyncError] = useState<Error | null>(null);

  const [focusState, setFocusState] = useState<{
    questId: string;
    launchKey: number;
  } | null>(null);
  const [cycleState, setCycleState] = useState<CycleRewardState>(() =>
    loadCycleState('guest-operator')
  );
  const [hiddenQuestIds, setHiddenQuestIds] = useState<string[]>(() =>
    loadHiddenQuestIds('guest-operator')
  );
  const [newQuestOpen, setNewQuestOpen] = useState(false);
  const [editingQuest, setEditingQuest] = useState<RecoveryQuest | null>(null);
  const [rewardCheckedSteps, setRewardCheckedSteps] = useState<number[]>([]);
  const [resetBusy, setResetBusy] = useState(false);
  const [sessionCombo, setSessionCombo] = useState(0);
  const [xpBurst, setXpBurst] = useState<XpBurst | null>(null);
  const burstTimerRef = useRef<number | null>(null);
  const cardTimerRef = useRef<number | null>(null);

  if (syncError) {
    throw syncError;
  }

  useEffect(() => {
    document.body.dataset.state = showTitleScreen ? 'title' : 'playing';
  }, [showTitleScreen]);

  function triggerXpBurst(label: string) {
    if (burstTimerRef.current) {
      window.clearTimeout(burstTimerRef.current);
    }
    setXpBurst({ id: Date.now(), label });
    burstTimerRef.current = window.setTimeout(() => {
      setXpBurst(null);
    }, 2400);
  }

  function triggerFullScreenCard(
    payload: Omit<FullScreenCardEvent, 'id'>,
    durationMs = 3500
  ) {
    if (cardTimerRef.current) {
      window.clearTimeout(cardTimerRef.current);
    }
    setTitleCardEvent({ id: Date.now(), durationMs, ...payload });
    if (!payload.sticky) {
      cardTimerRef.current = window.setTimeout(() => {
        setTitleCardEvent(null);
      }, durationMs);
    }
  }

  function handleSelectView(view: AppView) {
    if (view === activeView) return;
    setWipeState({ key: Date.now(), label: VIEW_WIPE_LABELS[view] });
    setActiveView(view);
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
  }

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (user) => {
      setAuthUser(user);
      setAuthReady(true);
      if (user) {
        setCloudLoading(true);
        try {
          await ensureCloudUserInitialized(user.uid, user.displayName || 'Operator');
        } catch (err) {
          setSyncError(err instanceof Error ? err : new Error(String(err)));
        }
      } else {
        setCloudProfile(null);
        setCloudQuests([]);
        setCloudDailyLogs({});
        setCloudLoading(false);
      }
    });
    return () => unsub();
  }, []);

  useEffect(() => {
    if (!authReady || !authUser) return;
    const uid = authUser.uid;
    let unsubProfile = () => {};
    let unsubQuests = () => {};
    let unsubLogs = () => {};

    unsubProfile = subscribeCloudProfile(
      uid,
      (p) => {
        if (p) {
          setCloudProfile(p);
          setCloudLoading(false);
        }
      },
      (err) => setSyncError(err)
    );
    unsubQuests = subscribeCloudQuests(uid, setCloudQuests, (err) => setSyncError(err));
    unsubLogs = subscribeCloudDailyLogs(uid, setCloudDailyLogs, (err) => setSyncError(err));

    return () => {
      unsubProfile();
      unsubQuests();
      unsubLogs();
    };
  }, [authReady, authUser]);

  useEffect(() => {
    if (!authUser) {
      saveGuestState(guestState);
    }
  }, [authUser, guestState]);

  const isAuthenticated = Boolean(authUser);
  const todayDate = getLocalDateString();

  const profile: UserProfile = isAuthenticated
    ? cloudProfile || createStarterProfile(authUser!.uid, authUser!.displayName || 'Operator')
    : guestState.profile;

  const quests: RecoveryQuest[] = isAuthenticated ? cloudQuests : guestState.quests;
  const dailyLogsMap: Record<string, DailyLog> = isAuthenticated
    ? cloudDailyLogs
    : guestState.dailyLogs;

  const todayLogExistsInCloud = Boolean(dailyLogsMap[todayDate]);
  const todayLog: DailyLog =
    dailyLogsMap[todayDate] ||
    createEmptyDailyLog(profile.uid, todayDate, profile.capacityMode);

  const reconciledHand = useMemo(
    () =>
      reconcileCycleHand(
        quests,
        profile.capacityMode,
        hiddenQuestIds,
        cycleState.pinnedQuestIds,
        cycleState.cycleHandIds,
        1732840000 + cycleState.cyclesCompleted * 97
      ),
    [
      quests,
      profile.capacityMode,
      hiddenQuestIds,
      cycleState.pinnedQuestIds,
      cycleState.cycleHandIds,
      cycleState.cyclesCompleted,
    ]
  );

  const cycleHandQuests = useMemo(
    () => getCycleHandQuests(quests, reconciledHand, hiddenQuestIds),
    [quests, reconciledHand, hiddenQuestIds]
  );

  const cycleProgress = useMemo(
    () =>
      getCycleProgress(
        quests,
        profile.capacityMode,
        hiddenQuestIds,
        cycleState.areaCycleXp,
        reconciledHand
      ),
    [quests, profile.capacityMode, hiddenQuestIds, cycleState.areaCycleXp, reconciledHand]
  );

  const rewardQuest = useMemo(
    () =>
      cycleState.pendingRewardClaim
        ? createCycleRewardQuest(
            profile.uid,
            cycleState.rewardText,
            cycleState.cyclesCompleted,
            rewardCheckedSteps
          )
        : null,
    [
      cycleState.pendingRewardClaim,
      cycleState.rewardText,
      cycleState.cyclesCompleted,
      profile.uid,
      rewardCheckedSteps,
    ]
  );

  const activeFocusQuest = focusState
    ? focusState.questId === CYCLE_REWARD_CARD_ID
      ? rewardQuest
      : quests.find((q) => q.id === focusState.questId) ?? null
    : null;

  useEffect(() => {
    setCycleState(loadCycleState(profile.uid));
    setHiddenQuestIds(loadHiddenQuestIds(profile.uid));
    setRewardCheckedSteps([]);
  }, [profile.uid]);

  useEffect(() => {
    if (JSON.stringify(reconciledHand) !== JSON.stringify(cycleState.cycleHandIds)) {
      setCycleState((prev) => {
        const next = { ...prev, cycleHandIds: reconciledHand };
        saveCycleState(profile.uid, next);
        return next;
      });
    }
  }, [reconciledHand, cycleState.cycleHandIds, profile.uid]);

  function updateCycleState(updater: (prev: CycleRewardState) => CycleRewardState) {
    setCycleState((prev) => {
      const next = updater(prev);
      saveCycleState(profile.uid, next);
      return next;
    });
  }

  function updateHiddenQuestIds(updater: (prev: string[]) => string[]) {
    setHiddenQuestIds((prev) => {
      const next = Array.from(new Set(updater(prev)));
      saveHiddenQuestIds(profile.uid, next);
      return next;
    });
  }

  async function handleSignIn() {
    setAuthBusy(true);
    setAuthNotice(null);
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Sign-in was cancelled.';
      setAuthNotice(msg);
    } finally {
      setAuthBusy(false);
    }
  }

  async function handleSignOut() {
    setAuthBusy(true);
    setAuthNotice(null);
    try {
      await signOut(auth);
    } finally {
      setAuthBusy(false);
    }
  }

  function handleChangeCapacity(mode: CapacityMode) {
    if (isAuthenticated && authUser) {
      void updateCloudProfileSettings(authUser.uid, { capacityMode: mode }).catch(setSyncError);
    } else {
      setGuestState((prev) => ({
        ...prev,
        profile: { ...prev.profile, capacityMode: mode },
      }));
    }
  }

  function handleToggleSound() {
    const nextSound = !profile.soundEnabled;
    if (nextSound) {
      playStepCheckSound(true, 1);
    }
    if (isAuthenticated && authUser) {
      void updateCloudProfileSettings(authUser.uid, { soundEnabled: nextSound }).catch(setSyncError);
    } else {
      setGuestState((prev) => ({
        ...prev,
        profile: { ...prev.profile, soundEnabled: nextSound },
      }));
    }
  }

  function announceCompletionCard(
    questTitle: string,
    xpDelta: number,
    nextQuests: RecoveryQuest[],
    nextProfile: UserProfile
  ) {
    const prevLevel = calculateLevel(profile.xp);
    const nextLevel = calculateLevel(nextProfile.xp);
    const prevContract = computeDailyContractStatus(
      quests,
      todayLog,
      todayDate,
      profile.capacityMode,
      cycleState.cyclesCompletedToday
    );
    const nextContract = computeDailyContractStatus(
      nextQuests,
      todayLog,
      todayDate,
      profile.capacityMode,
      cycleState.cyclesCompletedToday
    );

    if (nextLevel.level > prevLevel.level) {
      triggerFullScreenCard({
        kicker: 'Neural Progression Milestone',
        title: `Street Cred ${nextLevel.level}`,
        subtitle: `Rank unlocked: ${nextLevel.title}`,
        xpText: `+${xpDelta} Cred XP`,
        accent: 'crimson',
      });
    } else if (!prevContract.completed && nextContract.completed) {
      triggerFullScreenCard({
        kicker: 'Daily Fixer Contract',
        title: 'Contract Fulfilled',
        subtitle: `Completed ${nextContract.targetActions}/${nextContract.targetActions} recovery jobs today.`,
        xpText: `+${xpDelta} Cred XP`,
        accent: 'emerald',
      });
    } else {
      triggerFullScreenCard({
        kicker: 'Fixer Dispatch · Job Cleared',
        title: 'Job Complete',
        subtitle: questTitle,
        xpText: `+${xpDelta} Cred XP`,
        accent: 'yellow',
      });
    }
  }

  function applyQuestCompletionAndCycleCheck(
    quest: RecoveryQuest,
    updatedQuest: RecoveryQuest,
    xpDelta: number,
    justCompleted: boolean,
    nextQuests: RecoveryQuest[],
    nextProfile: UserProfile
  ) {
    if (!justCompleted) {
      if (xpDelta < 0) {
        updateCycleState((prev) => ({
          ...prev,
          areaCycleXp: {
            ...prev.areaCycleXp,
            [quest.sector]: Math.max(0, (prev.areaCycleXp[quest.sector] || 0) + xpDelta),
          },
        }));
      }
      if (isAuthenticated && authUser) {
        void updateCloudQuestProgress(authUser.uid, updatedQuest).catch(setSyncError);
        if (xpDelta !== 0) {
          void updateCloudProfileXp(authUser.uid, nextProfile).catch(setSyncError);
        }
      } else {
        setGuestState((prev) => ({
          ...prev,
          profile: nextProfile,
          quests: nextQuests,
        }));
      }
      return;
    }

    const prevAreaXp = cycleState.areaCycleXp[quest.sector] || 0;
    const nextAreaXpMap = {
      ...cycleState.areaCycleXp,
      [quest.sector]: prevAreaXp + quest.xpReward,
    };
    const cycleAfter = getCycleProgress(
      nextQuests,
      profile.capacityMode,
      hiddenQuestIds,
      nextAreaXpMap,
      reconciledHand
    );

    if (cycleAfter.isComplete) {
      setRewardCheckedSteps([]);
      updateCycleState((prev) => ({
        ...prev,
        areaCycleXp: nextAreaXpMap,
        pendingRewardClaim: true,
      }));

      setFocusState(null);
      playQuestCompleteSound(profile.soundEnabled);
      triggerXpBurst(`+${xpDelta} Cred XP · Reward Card Ready!`);
      triggerFullScreenCard({
        kicker: `Cycle #${cycleState.cyclesCompleted + 1} Complete · Reward Unlocked`,
        title: 'Reward Card Active',
        subtitle: `All ${cycleAfter.total} areas filled! Complete "${cycleState.rewardText}" on your Deck to claim +${CYCLE_REWARD_BONUS_XP} Bonus XP and deal Cycle #${cycleState.cyclesCompleted + 2}.`,
        xpText: `+${xpDelta} Job XP`,
        accent: 'emerald',
        actionLabel: 'Go to Reward Card',
      });

      if (isAuthenticated && authUser) {
        void updateCloudQuestProgress(authUser.uid, updatedQuest).catch(setSyncError);
        if (xpDelta !== 0) {
          void updateCloudProfileXp(authUser.uid, nextProfile).catch(setSyncError);
        }
      } else {
        setGuestState((prev) => ({
          ...prev,
          profile: nextProfile,
          quests: nextQuests,
        }));
      }
      return;
    }

    updateCycleState((prev) => ({
      ...prev,
      areaCycleXp: nextAreaXpMap,
    }));

    setFocusState(null);
    playQuestCompleteSound(profile.soundEnabled);
    const sectorJustFilled =
      prevAreaXp < AREA_CYCLE_TARGET_XP && nextAreaXpMap[quest.sector] >= AREA_CYCLE_TARGET_XP;

    if (sectorJustFilled) {
      triggerXpBurst(`+${xpDelta} Cred XP · ${SECTORS[quest.sector].label} Filled!`);
      triggerFullScreenCard({
        kicker: `${SECTORS[quest.sector].label} Sector Complete`,
        title: 'Area Filled',
        subtitle: `${cycleAfter.completed}/${cycleAfter.total} areas filled · ${cycleAfter.remaining} left for: ${cycleState.rewardText}`,
        xpText: `+${xpDelta} Cred XP`,
        accent: 'emerald',
      });
    } else {
      triggerXpBurst(`+${xpDelta} Cred XP · Job Complete`);
      announceCompletionCard(quest.title, xpDelta, nextQuests, nextProfile);
    }

    if (isAuthenticated && authUser) {
      void updateCloudQuestProgress(authUser.uid, updatedQuest).catch(setSyncError);
      if (xpDelta !== 0) {
        void updateCloudProfileXp(authUser.uid, nextProfile).catch(setSyncError);
      }
    } else {
      setGuestState((prev) => ({
        ...prev,
        profile: nextProfile,
        quests: nextQuests,
      }));
    }
  }

  function handleRedrawHand(sector?: SectorId) {
    playStepCheckSound(profile.soundEnabled, 1);
    const nextHand = redrawCycleHand(
      quests,
      profile.capacityMode,
      hiddenQuestIds,
      cycleState.pinnedQuestIds,
      reconciledHand,
      { preserveCompleted: true, sector, seed: Date.now() }
    );
    updateCycleState((prev) => ({
      ...prev,
      cycleHandIds: nextHand,
    }));
  }

  function handleManualResetCycle() {
    if (cycleProgress.percent === 0 && !cycleState.pendingRewardClaim) return;
    playStepCheckSound(profile.soundEnabled, 1);
    setRewardCheckedSteps([]);
    const restartedQuests = restartCycleQuests(quests, cycleProgress.cycleQuestIds);
    const nextHand = redrawCycleHand(
      restartedQuests,
      profile.capacityMode,
      hiddenQuestIds,
      cycleState.pinnedQuestIds,
      reconciledHand,
      { preserveCompleted: false, seed: Date.now() }
    );
    updateCycleState((prev) => ({
      ...prev,
      pendingRewardClaim: false,
      areaCycleXp: createEmptyAreaCycleXp(),
      cycleHandIds: nextHand,
    }));

    if (isAuthenticated && authUser) {
      for (const q of restartedQuests) {
        if (quests.find((orig) => orig.id === q.id)?.completed) {
          void updateCloudQuestProgress(authUser.uid, q).catch(setSyncError);
        }
      }
    } else {
      setGuestState((prev) => ({
        ...prev,
        quests: restartedQuests,
      }));
    }
  }

  function handleClaimCycleReward() {
    const rewardedProfile = applyXpDelta(profile, 'recovery', CYCLE_REWARD_BONUS_XP, todayDate);
    const restartedQuests = restartCycleQuests(quests, cycleProgress.cycleQuestIds);
    const nextCyclesCompleted = cycleState.cyclesCompleted + 1;
    const sameDay = cycleState.lastCycleDate === todayDate;
    const nextCyclesToday = (sameDay ? cycleState.cyclesCompletedToday : 0) + 1;
    const freshNextHand = redrawCycleHand(
      restartedQuests,
      profile.capacityMode,
      hiddenQuestIds,
      cycleState.pinnedQuestIds,
      reconciledHand,
      { preserveCompleted: false, seed: Date.now() }
    );

    setRewardCheckedSteps([]);
    setSessionCombo((prev) => prev + 1);
    updateCycleState((prev) => ({
      ...prev,
      cyclesCompleted: nextCyclesCompleted,
      lastCycleDate: todayDate,
      cyclesCompletedToday: nextCyclesToday,
      pendingRewardClaim: false,
      areaCycleXp: createEmptyAreaCycleXp(),
      cycleHandIds: freshNextHand,
    }));

    setFocusState(null);
    playQuestCompleteSound(profile.soundEnabled);
    triggerXpBurst(`+${CYCLE_REWARD_BONUS_XP} Bonus XP · Cycle #${nextCyclesCompleted + 1} Dealt!`);
    triggerFullScreenCard({
      kicker: `Reward Claimed · Cycle #${nextCyclesCompleted} Archived`,
      title: `Cycle #${nextCyclesCompleted + 1} Ready`,
      subtitle: `Fresh job options have been dealt across all active areas.`,
      xpText: `+${CYCLE_REWARD_BONUS_XP} Cycle Bonus XP`,
      accent: 'emerald',
    });

    if (isAuthenticated && authUser) {
      for (const q of restartedQuests) {
        if (quests.find((orig) => orig.id === q.id)?.completed) {
          void updateCloudQuestProgress(authUser.uid, q).catch(setSyncError);
        }
      }
      void updateCloudProfileXp(authUser.uid, rewardedProfile).catch(setSyncError);
    } else {
      setGuestState((prev) => ({
        ...prev,
        profile: rewardedProfile,
        quests: restartedQuests,
      }));
    }
  }

  async function handleFactoryResetEverything() {
    setResetBusy(true);
    try {
      const targetUid = profile.uid;
      const targetName = isAuthenticated
        ? authUser?.displayName || profile.displayName || 'Operator'
        : 'Guest Operator';
      const starterProfile = createStarterProfile(targetUid, targetName);
      const starterQuests = createStarterQuests(targetUid);
      const freshHand = reconcileCycleHand(
        starterQuests,
        starterProfile.capacityMode,
        [],
        [],
        createEmptyCycleHand(),
        Date.now()
      );
      const factoryCycle = createFactoryCycleState(freshHand);

      setFocusState(null);
      setEditingQuest(null);
      setNewQuestOpen(false);
      setTitleCardEvent(null);
      setRewardCheckedSteps([]);
      setSessionCombo(0);

      saveHiddenQuestIds(targetUid, []);
      setHiddenQuestIds([]);
      saveCycleState(targetUid, factoryCycle);
      setCycleState(factoryCycle);

      if (isAuthenticated && authUser) {
        await resetCloudSanctuaryToFactory(
          authUser.uid,
          targetName,
          quests.map((q) => q.id),
          todayDate,
          todayLogExistsInCloud
        );
      } else {
        setGuestState({
          profile: starterProfile,
          quests: starterQuests,
          dailyLogs: {
            [todayDate]: createEmptyDailyLog(targetUid, todayDate, starterProfile.capacityMode),
          },
          systems: createStarterSystems(targetUid),
        });
      }

      playStepCheckSound(true, 1);
      triggerXpBurst(`Factory Reset Complete · ${starterQuests.length} Base Cards Active`);
      setActiveView('deck');
    } catch (err) {
      setSyncError(err instanceof Error ? err : new Error(String(err)));
    } finally {
      setResetBusy(false);
    }
  }

  function handleToggleStep(quest: RecoveryQuest, stepIndex: number) {
    if (quest.id === CYCLE_REWARD_CARD_ID) {
      setRewardCheckedSteps((prev) => {
        const has = prev.includes(stepIndex);
        const next = has ? prev.filter((i) => i !== stepIndex) : [...prev, stepIndex].sort((a, b) => a - b);
        playStepCheckSound(profile.soundEnabled, has ? 1 : next.length);
        return next;
      });
      return;
    }

    const { updatedQuest, xpDelta, justCompleted } = toggleQuestStep(quest, stepIndex, todayDate);
    const wasChecked = quest.completedStepIndices.includes(stepIndex);
    const nextCombo = wasChecked ? Math.max(0, sessionCombo - 1) : sessionCombo + 1;
    setSessionCombo(nextCombo);

    const nextProfile =
      xpDelta !== 0 ? applyXpDelta(profile, quest.sector, xpDelta, todayDate) : profile;
    const nextQuests = quests.map((q) => (q.id === quest.id ? updatedQuest : q));

    if (!justCompleted) {
      playStepCheckSound(profile.soundEnabled, nextCombo);
    }

    applyQuestCompletionAndCycleCheck(
      quest,
      updatedQuest,
      xpDelta,
      justCompleted,
      nextQuests,
      nextProfile
    );
  }

  function handleToggleWholeQuest(quest: RecoveryQuest) {
    if (quest.id === CYCLE_REWARD_CARD_ID) {
      handleClaimCycleReward();
      return;
    }

    const { updatedQuest, xpDelta, justCompleted } = toggleWholeQuest(quest, todayDate);
    const nextProfile = applyXpDelta(profile, quest.sector, xpDelta, todayDate);
    const nextQuests = quests.map((q) => (q.id === quest.id ? updatedQuest : q));

    if (justCompleted) {
      setSessionCombo((prev) => prev + 1);
    } else {
      setSessionCombo(0);
      playStepCheckSound(profile.soundEnabled, 1);
    }

    applyQuestCompletionAndCycleCheck(
      quest,
      updatedQuest,
      xpDelta,
      justCompleted,
      nextQuests,
      nextProfile
    );
  }

  function handleSaveQuest(
    data: {
      title: string;
      sector: SectorId;
      energyCost: EnergyCost;
      estimatedMinutes: number;
      steps: string[];
      isDaily: boolean;
      notes: string;
      xpReward: number;
    },
    editQuestId?: string
  ) {
    if (editQuestId) {
      const existing = quests.find((q) => q.id === editQuestId);
      if (!existing) return;
      const updated = applyQuestEdit(existing, data);
      const stepIndicesChanged =
        updated.completedStepIndices.length !== existing.completedStepIndices.length;

      if (isAuthenticated && authUser) {
        void updateCloudQuestDetails(authUser.uid, updated).catch(setSyncError);
        if (stepIndicesChanged) {
          void updateCloudQuestProgress(authUser.uid, updated).catch(setSyncError);
        }
      } else {
        setGuestState((prev) => ({
          ...prev,
          quests: prev.quests.map((q) => (q.id === editQuestId ? updated : q)),
        }));
      }
      return;
    }

    const newQuest: RecoveryQuest = {
      id: makeSafeId('quest'),
      ownerId: profile.uid,
      title: data.title,
      sector: data.sector,
      energyCost: data.energyCost,
      xpReward: data.xpReward,
      estimatedMinutes: data.estimatedMinutes,
      steps: data.steps,
      completedStepIndices: [],
      completed: false,
      isDaily: data.isDaily,
      lastCompletedDate: '',
      notes: data.notes,
    };

    updateCycleState((prev) => ({
      ...prev,
      cycleHandIds: slotQuestIntoCycleHand(prev.cycleHandIds, newQuest, prev.pinnedQuestIds),
    }));

    if (isAuthenticated && authUser) {
      void createCloudQuest(authUser.uid, newQuest).catch(setSyncError);
    } else {
      setGuestState((prev) => ({
        ...prev,
        quests: [newQuest, ...prev.quests],
      }));
    }
  }

  function handleDeleteQuest(questId: string) {
    updateHiddenQuestIds((prev) => prev.filter((id) => id !== questId));
    updateCycleState((prev) => ({
      ...prev,
      pinnedQuestIds: prev.pinnedQuestIds.filter((id) => id !== questId),
    }));
    if (isAuthenticated && authUser) {
      void deleteCloudQuest(authUser.uid, questId).catch(setSyncError);
    } else {
      setGuestState((prev) => ({
        ...prev,
        quests: prev.quests.filter((q) => q.id !== questId),
      }));
    }
  }

  function handleToggleHideQuest(questId: string) {
    updateHiddenQuestIds((prev) =>
      prev.includes(questId) ? prev.filter((id) => id !== questId) : [...prev, questId]
    );
  }

  function handleTogglePinQuest(questId: string) {
    playStepCheckSound(profile.soundEnabled, 1);
    updateCycleState((prev) => ({
      ...prev,
      pinnedQuestIds: prev.pinnedQuestIds.includes(questId)
        ? prev.pinnedQuestIds.filter((id) => id !== questId)
        : [...prev.pinnedQuestIds, questId],
    }));
  }

  function handleRestoreStarterQuest(starterQuest: RecoveryQuest) {
    const hydrated: RecoveryQuest = {
      ...starterQuest,
      ownerId: profile.uid,
      completed: false,
      completedStepIndices: [],
      lastCompletedDate: '',
    };
    updateHiddenQuestIds((prev) => prev.filter((id) => id !== hydrated.id));
    if (isAuthenticated && authUser) {
      void createCloudQuest(authUser.uid, hydrated).catch(setSyncError);
    } else {
      setGuestState((prev) => {
        if (prev.quests.some((q) => q.id === hydrated.id)) return prev;
        return { ...prev, quests: [...prev.quests, hydrated] };
      });
    }
  }

  function handleRestoreAllBaseCards(missingQuests: RecoveryQuest[]) {
    if (missingQuests.length === 0) return;
    const restoredIds = new Set(missingQuests.map((q) => q.id));
    updateHiddenQuestIds((prev) => prev.filter((id) => !restoredIds.has(id)));
    for (const q of missingQuests) {
      const hydrated: RecoveryQuest = {
        ...q,
        ownerId: profile.uid,
        completed: false,
        completedStepIndices: [],
        lastCompletedDate: '',
      };
      if (isAuthenticated && authUser) {
        void createCloudQuest(authUser.uid, hydrated).catch(setSyncError);
      }
    }
    if (!isAuthenticated) {
      setGuestState((prev) => {
        const existingIds = new Set(prev.quests.map((q) => q.id));
        const additions = missingQuests
          .filter((q) => !existingIds.has(q.id))
          .map((q) => ({
            ...q,
            ownerId: profile.uid,
            completed: false,
            completedStepIndices: [],
            lastCompletedDate: '',
          }));
        return { ...prev, quests: [...prev.quests, ...additions] };
      });
    }
  }

  function handleCompleteNeuroSprint(xpEarned: number, _modeLabel = 'Neuro Lab') {
    const nextCombo = sessionCombo + 1;
    setSessionCombo(nextCombo);
    playQuestCompleteSound(profile.soundEnabled);
    triggerXpBurst(`+${xpEarned} Neuro XP · Circuit Synced`);

    const nextProfile = applyXpDelta(profile, 'neuro', xpEarned, todayDate);
    const nextLog: DailyLog = {
      ...todayLog,
      neuroSprintsCompleted: todayLog.neuroSprintsCompleted + 1,
    };

    const prevLevel = calculateLevel(profile.xp);
    const nextLevel = calculateLevel(nextProfile.xp);

    if (nextLevel.level > prevLevel.level) {
      triggerFullScreenCard({
        kicker: 'Neural Progression Milestone',
        title: `Street Cred ${nextLevel.level}`,
        subtitle: `Rank unlocked: ${nextLevel.title}`,
        xpText: `+${xpEarned} Neuro XP`,
        accent: 'crimson',
      });
    }

    if (isAuthenticated && authUser) {
      void updateCloudProfileXp(authUser.uid, nextProfile).catch(setSyncError);
      void incrementCloudDailyNeuroCount(
        authUser.uid,
        nextLog,
        todayLogExistsInCloud
      ).catch(setSyncError);
    } else {
      setGuestState((prev) => ({
        ...prev,
        profile: nextProfile,
        dailyLogs: {
          ...prev.dailyLogs,
          [todayDate]: nextLog,
        },
      }));
    }
  }

  return (
    <MotionConfig reducedMotion="user">
      <div
        id="top"
        className="min-h-screen bg-[#06070B] cyber-grid-bg text-slate-100 flex flex-col relative overflow-x-clip"
      >
        <div aria-hidden="true" className="pointer-events-none fixed inset-0 cyber-scanlines z-0" />

        {/* Full-Screen Entry Title Card */}
        <AnimatePresence>
          {showTitleScreen && (
            <TitleScreen
              xp={profile.xp}
              streakDays={profile.streakDays}
              isAuthenticated={isAuthenticated}
              displayName={profile.displayName}
              onStart={() => {
                setShowTitleScreen(false);
                setWipeState({ key: Date.now(), label: 'Command Deck' });
              }}
            />
          )}
        </AnimatePresence>

        {/* Full-Screen Kinetic Screen Wipe on View Navigation */}
        <ScreenWipeOverlay wipeKey={wipeState.key} label={wipeState.label} />

        {/* Full-Screen Milestone / Event Title Cards */}
        <FullScreenTitleCard
          event={titleCardEvent}
          onDismiss={() => setTitleCardEvent(null)}
        />

        <HeaderNav
          activeView={activeView}
          onSelectView={handleSelectView}
          cycleProgress={cycleProgress}
          cyclesCompleted={cycleState.cyclesCompleted}
          pendingRewardClaim={cycleState.pendingRewardClaim}
          rewardText={cycleState.rewardText}
          onUpdateReward={(rewardText) =>
            updateCycleState((prev) => ({ ...prev, rewardText }))
          }
          onManualResetCycle={handleManualResetCycle}
        />

        <motion.div
          animate={
            activeFocusQuest
              ? { x: -110, opacity: 0.12, scale: 0.96 }
              : { x: 0, opacity: 1, scale: 1 }
          }
          transition={{ duration: 0.36, ease: [0.16, 1, 0.3, 1] }}
          className="flex-1 flex flex-col"
        >

          <main className="relative z-10 flex-1 max-w-[1200px] w-full mx-auto px-4 sm:px-6 pt-5 pb-24 md:py-8 space-y-6">
            {authNotice && (
              <div
                role="status"
                className="px-4 py-3 cyber-chamfer-sm bg-amber-500/15 border border-amber-500/40 text-xs text-amber-200 flex items-center justify-between gap-4"
              >
                <span>{authNotice}</span>
                <button
                  type="button"
                  onClick={() => setAuthNotice(null)}
                  className="underline text-amber-300"
                >
                  Dismiss
                </button>
              </div>
            )}

            {activeView === 'deck' && (
              <HeroStatusDeck
                profile={profile}
                quests={quests}
                todayLog={todayLog}
                todayDate={todayDate}
                cyclesCompletedToday={cycleState.cyclesCompletedToday}
                cycleProgress={cycleProgress}
                sessionCombo={sessionCombo}
                isAuthenticated={isAuthenticated}
                onChangeCapacity={handleChangeCapacity}
                onToggleSound={handleToggleSound}
                onOpenTitleScreen={() => setShowTitleScreen(true)}
              />
            )}

            <AnimatePresence mode="wait">
              <motion.div
                key={activeView}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
              >
                {activeView === 'deck' && (
                  <QuestBoard
                    quests={cycleHandQuests}
                    pinnedQuestIds={cycleState.pinnedQuestIds}
                    capacityMode={profile.capacityMode}
                    cycleProgress={cycleProgress}
                    pendingRewardClaim={cycleState.pendingRewardClaim}
                    rewardQuest={rewardQuest}
                    cyclesCompleted={cycleState.cyclesCompleted}
                    loading={isAuthenticated && cloudLoading}
                    onToggleStep={handleToggleStep}
                    onAcceptMission={(quest) =>
                      setFocusState({
                        questId: quest.id,
                        launchKey: Date.now(),
                      })
                    }
                    onRedrawHand={handleRedrawHand}
                    onOpenSystem={() => handleSelectView('system')}
                  />
                )}

                {activeView === 'neurolab' && (
                  <NeuroLabView
                    capacityMode={profile.capacityMode}
                    neuroXp={profile.neuroXp}
                    todaySprints={todayLog.neuroSprintsCompleted}
                    onCompleteSprint={handleCompleteNeuroSprint}
                  />
                )}

                {activeView === 'stats' && (
                  <StatsView
                    profile={profile}
                    quests={quests}
                    hiddenQuestIds={hiddenQuestIds}
                    allLogs={Object.values(dailyLogsMap)}
                    cyclesCompleted={cycleState.cyclesCompleted}
                    cyclesCompletedToday={cycleState.cyclesCompletedToday}
                    cycleProgress={cycleProgress}
                    rewardText={cycleState.rewardText}
                  />
                )}

                {activeView === 'system' && (
                  <SystemView
                    uid={profile.uid}
                    displayName={profile.displayName}
                    isAuthenticated={isAuthenticated}
                    authBusy={authBusy}
                    onSignIn={handleSignIn}
                    onSignOut={handleSignOut}
                    quests={quests}
                    hiddenQuestIds={hiddenQuestIds}
                    pinnedQuestIds={cycleState.pinnedQuestIds}
                    onToggleHideQuest={handleToggleHideQuest}
                    onTogglePinQuest={handleTogglePinQuest}
                    onEditQuest={(quest) => {
                      setEditingQuest(quest);
                      setNewQuestOpen(true);
                    }}
                    onDeleteQuestPermanently={handleDeleteQuest}
                    onRestoreStarterQuest={handleRestoreStarterQuest}
                    onRestoreAllBaseCards={handleRestoreAllBaseCards}
                    onOpenNewQuest={() => {
                      setEditingQuest(null);
                      setNewQuestOpen(true);
                    }}
                    soundEnabled={profile.soundEnabled}
                    onToggleSound={handleToggleSound}
                    onOpenTitleScreen={() => setShowTitleScreen(true)}
                    onFactoryReset={handleFactoryResetEverything}
                    resetBusy={resetBusy}
                  />
                )}
              </motion.div>
            </AnimatePresence>
          </main>

          <footer className="relative z-10 border-t border-cyan-500/20 py-5 px-4 sm:px-6 mb-16 md:mb-0">
            <div className="max-w-[1200px] mx-auto flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 text-xs text-slate-400">
              <span>NeuroGrid Recovery · Supportive pacing for ADHD and cognitive restoration</span>
              <span>Not medical advice · Consult a qualified clinician for medication or symptom changes</span>
            </div>
          </footer>
        </motion.div>

        {/* Floating XP Surge Toast */}
        <AnimatePresence>
          {xpBurst && (
            <motion.div
              key={xpBurst.id}
              role="status"
              initial={{ opacity: 0, y: 18, scale: 0.94 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 10, scale: 0.96 }}
              transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
              className="fixed bottom-20 md:bottom-6 right-4 sm:right-6 z-40 px-4 py-2.5 bg-[#FCEE0A] text-slate-950 font-mono text-xs font-bold cyber-chamfer-sm shadow-[0_0_20px_rgba(252,238,10,0.4)]"
            >
              {xpBurst.label}
            </motion.div>
          )}
        </AnimatePresence>

        <AnimatePresence>
          {focusState && activeFocusQuest && (
            <MissionFocusOverlay
              key={`${focusState.questId}-${focusState.launchKey}`}
              quest={activeFocusQuest}
              soundEnabled={profile.soundEnabled}
              cycleProgress={cycleProgress}
              rewardText={cycleState.rewardText}
              onClose={() => setFocusState(null)}
              onToggleStep={handleToggleStep}
              onCompleteQuest={handleToggleWholeQuest}
            />
          )}
        </AnimatePresence>

        <NewQuestModal
          open={newQuestOpen}
          editingQuest={editingQuest}
          onClose={() => {
            setNewQuestOpen(false);
            setEditingQuest(null);
          }}
          onSaveQuest={handleSaveQuest}
        />
      </div>
    </MotionConfig>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <RecoveryWorkspace />
    </ErrorBoundary>
  );
}
