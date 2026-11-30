import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  type Unsubscribe,
} from 'firebase/firestore';
import {
  createStarterProfile,
  createStarterQuests,
  createStarterSystems,
} from '../game/seedData';
import {
  createEmptyAreaCycleXp,
  createEmptyCycleHand,
  getLocalDateString,
  resetExpiredDailyQuests,
  type AreaCycleXpMap,
  type CycleHandMap,
} from '../game/rules';
import {
  BLUEPRINT_LIMITS,
  type CapacityMode,
  type DailyLog,
  type RecoveryQuest,
  type SystemBlueprint,
  type UserProfile,
} from '../types/recovery';
import { db, handleFirestoreError, OperationType } from './firebase';

const LOCAL_STORAGE_KEY = 'neurogrid_recovery_sanctuary_v1';

export interface LocalSanctuaryState {
  profile: UserProfile;
  quests: RecoveryQuest[];
  dailyLogs: Record<string, DailyLog>;
  systems: SystemBlueprint[];
}

export function createEmptyDailyLog(ownerId: string, date: string, fogLevel: CapacityMode): DailyLog {
  return {
    id: date,
    ownerId,
    date,
    clarityRating: 3,
    fogLevel,
    foundations: [],
    reflection: '',
    neuroSprintsCompleted: 0,
  };
}

export function loadGuestState(): LocalSanctuaryState {
  const today = getLocalDateString();
  if (typeof window !== 'undefined') {
    try {
      const raw = window.localStorage.getItem(LOCAL_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as LocalSanctuaryState;
        if (parsed && parsed.profile && Array.isArray(parsed.quests)) {
          return {
            profile: parsed.profile,
            quests: resetExpiredDailyQuests(parsed.quests, today),
            dailyLogs: parsed.dailyLogs || {},
            systems: Array.isArray(parsed.systems)
              ? parsed.systems
              : createStarterSystems('guest-operator'),
          };
        }
      }
    } catch {
      // Fall back to fresh guest sanctuary state
    }
  }

  return {
    profile: createStarterProfile('guest-operator', 'Guest Operator'),
    quests: createStarterQuests('guest-operator'),
    dailyLogs: {
      [today]: createEmptyDailyLog('guest-operator', today, 'steady'),
    },
    systems: createStarterSystems('guest-operator'),
  };
}

export function saveGuestState(state: LocalSanctuaryState): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota errors cleanly
  }
}

export interface CycleRewardState {
  rewardText: string;
  cyclesCompleted: number;
  lastCycleDate: string;
  cyclesCompletedToday: number;
  pendingRewardClaim: boolean;
  areaCycleXp: AreaCycleXpMap;
  cycleHandIds: CycleHandMap;
  pinnedQuestIds: string[];
}

export const DEFAULT_CYCLE_REWARD = 'Eat a piece of chocolate';

export function createFactoryCycleState(
  cycleHandIds: CycleHandMap = createEmptyCycleHand()
): CycleRewardState {
  return {
    rewardText: DEFAULT_CYCLE_REWARD,
    cyclesCompleted: 0,
    lastCycleDate: getLocalDateString(),
    cyclesCompletedToday: 0,
    pendingRewardClaim: false,
    areaCycleXp: createEmptyAreaCycleXp(),
    cycleHandIds,
    pinnedQuestIds: [],
  };
}

function sanitizeAreaXp(raw: Partial<AreaCycleXpMap> | undefined): AreaCycleXpMap {
  const empty = createEmptyAreaCycleXp();
  if (!raw || typeof raw !== 'object') return empty;
  return {
    recovery: typeof raw.recovery === 'number' && raw.recovery >= 0 ? Math.floor(raw.recovery) : 0,
    organize: typeof raw.organize === 'number' && raw.organize >= 0 ? Math.floor(raw.organize) : 0,
    clean: typeof raw.clean === 'number' && raw.clean >= 0 ? Math.floor(raw.clean) : 0,
    systems: typeof raw.systems === 'number' && raw.systems >= 0 ? Math.floor(raw.systems) : 0,
  };
}

function sanitizeCycleHand(raw: Partial<CycleHandMap> | undefined): CycleHandMap {
  const empty = createEmptyCycleHand();
  if (!raw || typeof raw !== 'object') return empty;
  const filterStrings = (v: unknown): string[] =>
    Array.isArray(v) ? v.filter((item): item is string => typeof item === 'string') : [];
  return {
    recovery: filterStrings(raw.recovery),
    organize: filterStrings(raw.organize),
    clean: filterStrings(raw.clean),
    systems: filterStrings(raw.systems),
  };
}

export function loadCycleState(uid: string): CycleRewardState {
  const today = getLocalDateString();
  const fallback = createFactoryCycleState();
  if (typeof window === 'undefined') return fallback;
  try {
    const raw = window.localStorage.getItem(`neurogrid_cycle_state_v1_${uid}`);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw) as Partial<CycleRewardState>;
    const sameDay = parsed.lastCycleDate === today;
    return {
      rewardText:
        typeof parsed.rewardText === 'string' && parsed.rewardText.trim()
          ? parsed.rewardText.trim().slice(0, 80)
          : DEFAULT_CYCLE_REWARD,
      cyclesCompleted:
        typeof parsed.cyclesCompleted === 'number' && parsed.cyclesCompleted >= 0
          ? Math.floor(parsed.cyclesCompleted)
          : 0,
      lastCycleDate: today,
      cyclesCompletedToday:
        sameDay && typeof parsed.cyclesCompletedToday === 'number' && parsed.cyclesCompletedToday >= 0
          ? Math.floor(parsed.cyclesCompletedToday)
          : 0,
      pendingRewardClaim: Boolean(parsed.pendingRewardClaim),
      areaCycleXp: sanitizeAreaXp(parsed.areaCycleXp),
      cycleHandIds: sanitizeCycleHand(parsed.cycleHandIds),
      pinnedQuestIds: Array.isArray(parsed.pinnedQuestIds)
        ? parsed.pinnedQuestIds.filter((item): item is string => typeof item === 'string')
        : [],
    };
  } catch {
    return fallback;
  }
}

export function saveCycleState(uid: string, state: CycleRewardState): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(`neurogrid_cycle_state_v1_${uid}`, JSON.stringify(state));
  } catch {
    // Ignore storage quota errors cleanly
  }
}

export function loadHiddenQuestIds(uid: string): string[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(`neurogrid_hidden_quests_v1_${uid}`);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((item): item is string => typeof item === 'string') : [];
  } catch {
    return [];
  }
}

export function saveHiddenQuestIds(uid: string, hiddenIds: string[]): void {
  if (typeof window === 'undefined') return;
  try {
    const unique = Array.from(new Set(hiddenIds));
    window.localStorage.setItem(`neurogrid_hidden_quests_v1_${uid}`, JSON.stringify(unique));
  } catch {
    // Ignore storage quota errors cleanly
  }
}

export async function ensureCloudUserInitialized(
  uid: string,
  displayName: string
): Promise<void> {
  const profilePath = `users/${uid}`;
  const userRef = doc(db, 'users', uid);

  let exists = false;
  try {
    const snap = await getDoc(userRef);
    exists = snap.exists();
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, profilePath);
  }

  if (exists) return;

  const cleanName = (displayName || 'Operator').trim().slice(0, BLUEPRINT_LIMITS.DISPLAY_NAME_MAX) || 'Operator';
  const starterProfile = createStarterProfile(uid, cleanName);

  try {
    await setDoc(userRef, {
      ...starterProfile,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, profilePath);
  }

  const starterQuests = createStarterQuests(uid);
  for (const q of starterQuests) {
    const questPath = `users/${uid}/quests/${q.id}`;
    try {
      await setDoc(doc(db, 'users', uid, 'quests', q.id), {
        ownerId: uid,
        title: q.title,
        sector: q.sector,
        energyCost: q.energyCost,
        xpReward: q.xpReward,
        estimatedMinutes: q.estimatedMinutes,
        steps: q.steps,
        completedStepIndices: q.completedStepIndices,
        completed: q.completed,
        isDaily: q.isDaily,
        lastCompletedDate: q.lastCompletedDate,
        notes: q.notes,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, questPath);
    }
  }

  const starterSystems = createStarterSystems(uid);
  for (const sys of starterSystems) {
    const sysPath = `users/${uid}/systems/${sys.id}`;
    try {
      await setDoc(doc(db, 'users', uid, 'systems', sys.id), {
        ownerId: uid,
        title: sys.title,
        sector: sys.sector,
        triggerCue: sys.triggerCue,
        checklist: sys.checklist,
        timesUsed: sys.timesUsed,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, sysPath);
    }
  }
}

export function subscribeCloudProfile(
  uid: string,
  onData: (profile: UserProfile | null) => void,
  onError: (err: Error) => void
): Unsubscribe {
  const path = `users/${uid}`;
  return onSnapshot(
    doc(db, 'users', uid),
    (snap) => {
      if (!snap.exists()) {
        onData(null);
        return;
      }
      onData(snap.data() as UserProfile);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.GET, path);
      } catch (wrapped) {
        onError(wrapped as Error);
      }
    }
  );
}

export function subscribeCloudQuests(
  uid: string,
  onData: (quests: RecoveryQuest[]) => void,
  onError: (err: Error) => void
): Unsubscribe {
  const path = `users/${uid}/quests`;
  const q = query(collection(db, 'users', uid, 'quests'), where('ownerId', '==', uid));
  return onSnapshot(
    q,
    (snap) => {
      const today = getLocalDateString();
      const items = snap.docs.map((d) => ({
        ...(d.data() as Omit<RecoveryQuest, 'id'>),
        id: d.id,
      }));
      onData(resetExpiredDailyQuests(items, today));
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, path);
      } catch (wrapped) {
        onError(wrapped as Error);
      }
    }
  );
}

export function subscribeCloudDailyLogs(
  uid: string,
  onData: (logs: Record<string, DailyLog>) => void,
  onError: (err: Error) => void
): Unsubscribe {
  const path = `users/${uid}/dailyLogs`;
  const q = query(collection(db, 'users', uid, 'dailyLogs'), where('ownerId', '==', uid));
  return onSnapshot(
    q,
    (snap) => {
      const map: Record<string, DailyLog> = {};
      for (const d of snap.docs) {
        const data = d.data() as Omit<DailyLog, 'id'>;
        map[d.id] = { ...data, id: d.id };
      }
      onData(map);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, path);
      } catch (wrapped) {
        onError(wrapped as Error);
      }
    }
  );
}

export function subscribeCloudSystems(
  uid: string,
  onData: (systems: SystemBlueprint[]) => void,
  onError: (err: Error) => void
): Unsubscribe {
  const path = `users/${uid}/systems`;
  const q = query(collection(db, 'users', uid, 'systems'), where('ownerId', '==', uid));
  return onSnapshot(
    q,
    (snap) => {
      const items = snap.docs.map((d) => ({
        ...(d.data() as Omit<SystemBlueprint, 'id'>),
        id: d.id,
      }));
      onData(items);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, path);
      } catch (wrapped) {
        onError(wrapped as Error);
      }
    }
  );
}

export async function updateCloudProfileSettings(
  uid: string,
  patch: Partial<Pick<UserProfile, 'capacityMode' | 'soundEnabled'>>
): Promise<void> {
  const path = `users/${uid}`;
  try {
    await updateDoc(doc(db, 'users', uid), {
      ...patch,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function updateCloudProfileXp(uid: string, profile: UserProfile): Promise<void> {
  const path = `users/${uid}`;
  try {
    await updateDoc(doc(db, 'users', uid), {
      xp: profile.xp,
      recoveryXp: profile.recoveryXp,
      organizeXp: profile.organizeXp,
      cleanXp: profile.cleanXp,
      systemsXp: profile.systemsXp,
      neuroXp: profile.neuroXp,
      streakDays: profile.streakDays,
      lastActiveDate: profile.lastActiveDate,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function createCloudQuest(uid: string, quest: RecoveryQuest): Promise<void> {
  const path = `users/${uid}/quests/${quest.id}`;
  try {
    await setDoc(doc(db, 'users', uid, 'quests', quest.id), {
      ownerId: uid,
      title: quest.title,
      sector: quest.sector,
      energyCost: quest.energyCost,
      xpReward: quest.xpReward,
      estimatedMinutes: quest.estimatedMinutes,
      steps: quest.steps,
      completedStepIndices: quest.completedStepIndices,
      completed: quest.completed,
      isDaily: quest.isDaily,
      lastCompletedDate: quest.lastCompletedDate,
      notes: quest.notes,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateCloudQuestProgress(
  uid: string,
  quest: RecoveryQuest
): Promise<void> {
  const path = `users/${uid}/quests/${quest.id}`;
  try {
    await updateDoc(doc(db, 'users', uid, 'quests', quest.id), {
      completedStepIndices: quest.completedStepIndices,
      completed: quest.completed,
      lastCompletedDate: quest.lastCompletedDate,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function updateCloudQuestDetails(
  uid: string,
  quest: RecoveryQuest
): Promise<void> {
  const path = `users/${uid}/quests/${quest.id}`;
  try {
    await updateDoc(doc(db, 'users', uid, 'quests', quest.id), {
      title: quest.title,
      sector: quest.sector,
      energyCost: quest.energyCost,
      xpReward: quest.xpReward,
      estimatedMinutes: quest.estimatedMinutes,
      steps: quest.steps,
      isDaily: quest.isDaily,
      notes: quest.notes,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteCloudQuest(uid: string, questId: string): Promise<void> {
  const path = `users/${uid}/quests/${questId}`;
  try {
    await deleteDoc(doc(db, 'users', uid, 'quests', questId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function upsertCloudDailyLog(
  uid: string,
  log: DailyLog,
  existsInCloud: boolean
): Promise<void> {
  const path = `users/${uid}/dailyLogs/${log.date}`;
  const ref = doc(db, 'users', uid, 'dailyLogs', log.date);
  try {
    if (!existsInCloud) {
      await setDoc(ref, {
        ownerId: uid,
        date: log.date,
        clarityRating: log.clarityRating,
        fogLevel: log.fogLevel,
        foundations: log.foundations.slice(0, BLUEPRINT_LIMITS.DAILY_FOUNDATIONS_MAX),
        reflection: log.reflection.slice(0, BLUEPRINT_LIMITS.DAILY_REFLECTION_MAX),
        neuroSprintsCompleted: log.neuroSprintsCompleted,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      await updateDoc(ref, {
        clarityRating: log.clarityRating,
        fogLevel: log.fogLevel,
        foundations: log.foundations.slice(0, BLUEPRINT_LIMITS.DAILY_FOUNDATIONS_MAX),
        reflection: log.reflection.slice(0, BLUEPRINT_LIMITS.DAILY_REFLECTION_MAX),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function incrementCloudDailyNeuroCount(
  uid: string,
  log: DailyLog,
  existsInCloud: boolean
): Promise<void> {
  const path = `users/${uid}/dailyLogs/${log.date}`;
  const ref = doc(db, 'users', uid, 'dailyLogs', log.date);
  try {
    if (!existsInCloud) {
      await setDoc(ref, {
        ownerId: uid,
        date: log.date,
        clarityRating: log.clarityRating,
        fogLevel: log.fogLevel,
        foundations: log.foundations,
        reflection: log.reflection,
        neuroSprintsCompleted: log.neuroSprintsCompleted,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      await updateDoc(ref, {
        neuroSprintsCompleted: log.neuroSprintsCompleted,
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function createCloudSystem(uid: string, system: SystemBlueprint): Promise<void> {
  const path = `users/${uid}/systems/${system.id}`;
  try {
    await setDoc(doc(db, 'users', uid, 'systems', system.id), {
      ownerId: uid,
      title: system.title,
      sector: system.sector,
      triggerCue: system.triggerCue,
      checklist: system.checklist,
      timesUsed: system.timesUsed,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function incrementCloudSystemUsed(
  uid: string,
  systemId: string,
  timesUsed: number
): Promise<void> {
  const path = `users/${uid}/systems/${systemId}`;
  try {
    await updateDoc(doc(db, 'users', uid, 'systems', systemId), {
      timesUsed,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteCloudSystem(uid: string, systemId: string): Promise<void> {
  const path = `users/${uid}/systems/${systemId}`;
  try {
    await deleteDoc(doc(db, 'users', uid, 'systems', systemId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function resetCloudSanctuaryToFactory(
  uid: string,
  displayName: string,
  existingQuestIds: string[],
  todayDate: string,
  todayLogExists: boolean
): Promise<void> {
  const starterProfile = createStarterProfile(uid, displayName || 'Operator');
  await updateCloudProfileSettings(uid, {
    capacityMode: starterProfile.capacityMode,
    soundEnabled: starterProfile.soundEnabled,
  });
  await updateCloudProfileXp(uid, starterProfile);

  await Promise.all(existingQuestIds.map((questId) => deleteCloudQuest(uid, questId)));

  const starterQuests = createStarterQuests(uid);
  await Promise.all(starterQuests.map((quest) => createCloudQuest(uid, quest)));

  if (todayLogExists) {
    const emptyLog = createEmptyDailyLog(uid, todayDate, 'steady');
    await upsertCloudDailyLog(uid, emptyLog, true);
    await incrementCloudDailyNeuroCount(uid, emptyLog, true);
  }
}
