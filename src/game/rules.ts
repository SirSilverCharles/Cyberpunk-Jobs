import {
  BLUEPRINT_LIMITS,
  type CapacityMode,
  type DailyLog,
  type EnergyCost,
  type RecoveryQuest,
  type SectorId,
  type SystemBlueprint,
  type UserProfile,
} from '../types/recovery';

export interface LevelInfo {
  level: number;
  title: string;
  currentLevelXp: number;
  nextLevelXp: number;
  progressPercent: number;
}

const LEVEL_TITLES = [
  'Rookie Runner',
  'Street Stabilizer',
  'Net-Tuner',
  'Kiroshi Specialist',
  'Chrome Architect',
  'Night City Pathfinder',
  'Legend of Afterlife',
];

export function xpRequiredForLevel(level: number): number {
  if (level <= 1) return 0;
  let total = 0;
  for (let l = 1; l < level; l++) {
    total += 100 + (l - 1) * 50;
  }
  return total;
}

export function calculateLevel(xp: number): LevelInfo {
  const safeXp = Math.max(0, Math.floor(xp));
  let level = 1;
  while (xpRequiredForLevel(level + 1) <= safeXp) {
    level++;
  }
  const floorXp = xpRequiredForLevel(level);
  const ceilXp = xpRequiredForLevel(level + 1);
  const span = Math.max(1, ceilXp - floorXp);
  const progressPercent = Math.min(100, Math.round(((safeXp - floorXp) / span) * 100));
  const title = LEVEL_TITLES[Math.min(level - 1, LEVEL_TITLES.length - 1)];

  return {
    level,
    title,
    currentLevelXp: safeXp - floorXp,
    nextLevelXp: span,
    progressPercent,
  };
}

export function getLocalDateString(now: Date = new Date()): string {
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function computeUpdatedStreak(
  lastActiveDate: string,
  currentStreak: number,
  todayDate: string
): number {
  if (!lastActiveDate) return 1;
  if (lastActiveDate === todayDate) return Math.max(1, currentStreak);

  const prev = new Date(`${lastActiveDate}T00:00:00Z`).getTime();
  const curr = new Date(`${todayDate}T00:00:00Z`).getTime();
  if (Number.isNaN(prev) || Number.isNaN(curr)) return 1;

  const diffDays = Math.round((curr - prev) / 86_400_000);
  if (diffDays === 1) {
    return Math.max(1, currentStreak) + 1;
  }
  return 1;
}

const ENERGY_RANK: Record<EnergyCost, number> = {
  low: 1,
  medium: 2,
  high: 3,
};

const CAPACITY_MAX_RANK: Record<CapacityMode, number> = {
  heavy_fog: 1,
  steady: 2,
  clear: 3,
};

export function isQuestRecommendedForCapacity(
  quest: Pick<RecoveryQuest, 'energyCost'>,
  capacityMode: CapacityMode
): boolean {
  return ENERGY_RANK[quest.energyCost] <= CAPACITY_MAX_RANK[capacityMode];
}

export function filterAndSortQuests(
  quests: RecoveryQuest[],
  sectorFilter: SectorId | 'all',
  capacityMode: CapacityMode,
  onlyRecommended: boolean
): RecoveryQuest[] {
  const filtered = quests.filter((q) => {
    if (sectorFilter !== 'all' && q.sector !== sectorFilter) return false;
    if (onlyRecommended && !isQuestRecommendedForCapacity(q, capacityMode)) return false;
    return true;
  });

  return [...filtered].sort((a, b) => {
    if (a.completed !== b.completed) return a.completed ? 1 : -1;
    const aRec = isQuestRecommendedForCapacity(a, capacityMode) ? 0 : 1;
    const bRec = isQuestRecommendedForCapacity(b, capacityMode) ? 0 : 1;
    if (aRec !== bRec) return aRec - bRec;
    if (ENERGY_RANK[a.energyCost] !== ENERGY_RANK[b.energyCost]) {
      return ENERGY_RANK[a.energyCost] - ENERGY_RANK[b.energyCost];
    }
    return a.title.localeCompare(b.title);
  });
}

export interface QuestToggleResult {
  updatedQuest: RecoveryQuest;
  xpDelta: number;
  justCompleted: boolean;
}

export function toggleQuestStep(
  quest: RecoveryQuest,
  stepIndex: number,
  _todayDate?: string
): QuestToggleResult {
  if (stepIndex < 0 || stepIndex >= quest.steps.length) {
    return { updatedQuest: quest, xpDelta: 0, justCompleted: false };
  }

  const currentIndices = new Set(quest.completedStepIndices);

  if (currentIndices.has(stepIndex)) {
    currentIndices.delete(stepIndex);
  } else {
    currentIndices.add(stepIndex);
  }

  const nextIndices = Array.from(currentIndices).sort((a, b) => a - b);

  return {
    updatedQuest: {
      ...quest,
      completedStepIndices: nextIndices,
    },
    xpDelta: 0,
    justCompleted: false,
  };
}

export function toggleWholeQuest(quest: RecoveryQuest, todayDate: string): QuestToggleResult {
  const willComplete = !quest.completed;
  const completedStepIndices = willComplete ? quest.steps.map((_, idx) => idx) : [];
  const xpDelta = willComplete ? quest.xpReward : -quest.xpReward;

  return {
    updatedQuest: {
      ...quest,
      completed: willComplete,
      completedStepIndices,
      lastCompletedDate: willComplete ? todayDate : quest.lastCompletedDate,
    },
    xpDelta,
    justCompleted: willComplete,
  };
}

export function applyXpDelta(
  profile: UserProfile,
  sector: SectorId | 'neuro',
  xpDelta: number,
  todayDate: string
): UserProfile {
  const nextXp = Math.max(0, profile.xp + xpDelta);
  const nextStreak =
    xpDelta > 0
      ? computeUpdatedStreak(profile.lastActiveDate, profile.streakDays, todayDate)
      : profile.streakDays;

  const updated = {
    ...profile,
    xp: nextXp,
    streakDays: nextStreak,
    lastActiveDate: xpDelta > 0 ? todayDate : profile.lastActiveDate,
  };

  if (sector === 'recovery') updated.recoveryXp = Math.max(0, profile.recoveryXp + xpDelta);
  if (sector === 'organize') updated.organizeXp = Math.max(0, profile.organizeXp + xpDelta);
  if (sector === 'clean') updated.cleanXp = Math.max(0, profile.cleanXp + xpDelta);
  if (sector === 'systems') updated.systemsXp = Math.max(0, profile.systemsXp + xpDelta);
  if (sector === 'neuro') updated.neuroXp = Math.max(0, profile.neuroXp + xpDelta);

  return updated;
}

export function resetExpiredDailyQuests(
  quests: RecoveryQuest[],
  todayDate: string
): RecoveryQuest[] {
  return quests.map((quest) => {
    if (quest.isDaily && quest.completed && quest.lastCompletedDate !== todayDate) {
      return {
        ...quest,
        completed: false,
        completedStepIndices: [],
      };
    }
    return quest;
  });
}

// -------------------------------------------------------------------------
// Cyberware Loadout & Daily Fixer Gig Contract
// -------------------------------------------------------------------------
export interface CyberwareImplant {
  id: string;
  name: string;
  slot: string;
  sector: SectorId | 'neuro';
  xp: number;
  tier: 0 | 1 | 2 | 3;
  tierLabel: string;
  nextTierXp: number;
  progressPercent: number;
  perk: string;
}

const TIER_THRESHOLDS = [0, 30, 100, 220] as const;
const TIER_NAMES = ['Dormant', 'Mk.I Active', 'Mk.II Tuned', 'Iconic Chrome'] as const;

export function getCyberwareLoadout(profile: UserProfile): CyberwareImplant[] {
  const specs: Array<{
    id: string;
    name: string;
    slot: string;
    sector: SectorId | 'neuro';
    xp: number;
    perk: string;
  }> = [
    {
      id: 'cw-biomonitor',
      name: 'Biomonitor Core',
      slot: 'Circulatory',
      sector: 'recovery',
      xp: profile.recoveryXp,
      perk: 'Stabilizes sleep anchors, daylight pacing, and clinician symptom tracking.',
    },
    {
      id: 'cw-ramcache',
      name: 'RAM-Cache Deck',
      slot: 'Frontal Cortex',
      sector: 'organize',
      xp: profile.organizeXp,
      perk: 'Offloads working memory loops onto crisp external queues.',
    },
    {
      id: 'cw-kiroshi',
      name: 'Kiroshi Sweep',
      slot: 'Ocular',
      sector: 'clean',
      xp: profile.cleanXp,
      perk: 'Clears visual clutter horizons in 2-minute low-friction sweeps.',
    },
    {
      id: 'cw-daemon',
      name: 'Auto-Daemon Rig',
      slot: 'Operating System',
      sector: 'systems',
      xp: profile.systemsXp,
      perk: 'Turns fragile habits into reusable cue-triggered blueprints.',
    },
    {
      id: 'cw-synapse',
      name: 'Synaptic Co-Processor',
      slot: 'Neural Bridge',
      sector: 'neuro',
      xp: profile.neuroXp,
      perk: 'Rebuilds processing speed, pattern tracking, and reading stamina.',
    },
  ];

  return specs.map((spec) => {
    let tier: 0 | 1 | 2 | 3 = 0;
    if (spec.xp >= TIER_THRESHOLDS[3]) tier = 3;
    else if (spec.xp >= TIER_THRESHOLDS[2]) tier = 2;
    else if (spec.xp >= TIER_THRESHOLDS[1]) tier = 1;

    const floor = TIER_THRESHOLDS[tier];
    const nextTierXp = tier === 3 ? TIER_THRESHOLDS[3] : TIER_THRESHOLDS[tier + 1];
    const span = Math.max(1, nextTierXp - floor);
    const progressPercent =
      tier === 3 ? 100 : Math.min(100, Math.round(((spec.xp - floor) / span) * 100));

    return {
      ...spec,
      tier,
      tierLabel: TIER_NAMES[tier],
      nextTierXp,
      progressPercent,
    };
  });
}

export interface DailyContractStatus {
  actionsDone: number;
  targetActions: number;
  completed: boolean;
  progressPercent: number;
  summary: string;
}

export const AREA_CYCLE_TARGET_XP = 60;
export const CYCLE_HAND_SIZE = 3;
export const CYCLE_REWARD_CARD_ID = '__cycle_reward__';
export const CYCLE_REWARD_BONUS_XP = 50;

export function createCycleRewardQuest(
  ownerId: string,
  rewardText: string,
  cyclesCompleted: number,
  checkedSteps: number[] = []
): RecoveryQuest {
  const cleanReward = rewardText.trim() || 'Eat a piece of chocolate';
  return {
    id: CYCLE_REWARD_CARD_ID,
    ownerId,
    title: cleanReward,
    sector: 'recovery',
    energyCost: 'low',
    xpReward: CYCLE_REWARD_BONUS_XP,
    estimatedMinutes: 5,
    steps: [
      'Step away from your task deck for a quick pause',
      `Enjoy your reward: ${cleanReward}`,
      'Confirm below to bank +50 Bonus XP and deal the next cycle',
    ],
    completedStepIndices: checkedSteps,
    completed: false,
    isDaily: false,
    lastCompletedDate: '',
    notes: `Cycle #${cyclesCompleted + 1} complete! Complete this reward card to unlock and deal your next cycle.`,
  };
}

export type AreaCycleXpMap = Record<SectorId, number>;
export type CycleHandMap = Record<SectorId, string[]>;

const ALL_SECTORS: SectorId[] = ['recovery', 'organize', 'clean', 'systems'];

export function createEmptyAreaCycleXp(): AreaCycleXpMap {
  return { recovery: 0, organize: 0, clean: 0, systems: 0 };
}

export function createEmptyCycleHand(): CycleHandMap {
  return { recovery: [], organize: [], clean: [], systems: [] };
}

export interface SectorCycleStatus {
  xp: number;
  targetXp: number;
  filled: boolean;
  hasCards: boolean;
  percent: number;
}

export interface CycleProgress {
  cycleQuestIds: string[];
  total: number;
  completed: number;
  remaining: number;
  percent: number;
  isComplete: boolean;
  areaTargetXp: number;
  activeSectors: SectorId[];
  areaProgress: Record<SectorId, SectorCycleStatus>;
}

export function getVisibleDeckQuests(
  quests: RecoveryQuest[],
  hiddenQuestIds: string[] = []
): RecoveryQuest[] {
  if (hiddenQuestIds.length === 0) return quests;
  const hiddenSet = new Set(hiddenQuestIds);
  return quests.filter((q) => !hiddenSet.has(q.id));
}

export function findMissingStarterQuests(
  quests: RecoveryQuest[],
  starterQuests: RecoveryQuest[]
): RecoveryQuest[] {
  const existingIds = new Set(quests.map((q) => q.id));
  return starterQuests.filter((q) => !existingIds.has(q.id));
}

export interface DeckStatsSummary {
  totalLibraryCards: number;
  activeDeckCards: number;
  hiddenDeckCards: number;
  completedCards: number;
  totalNeuroWarmups: number;
  loggedDays: number;
  averageClarity: number | null;
  sectorCounts: Record<SectorId, { total: number; completed: number }>;
}

export function computeDeckStats(
  quests: RecoveryQuest[],
  dailyLogs: DailyLog[],
  hiddenQuestIds: string[] = []
): DeckStatsSummary {
  const visible = getVisibleDeckQuests(quests, hiddenQuestIds);
  const sectorCounts: Record<SectorId, { total: number; completed: number }> = {
    recovery: { total: 0, completed: 0 },
    organize: { total: 0, completed: 0 },
    clean: { total: 0, completed: 0 },
    systems: { total: 0, completed: 0 },
  };

  for (const q of visible) {
    sectorCounts[q.sector].total += 1;
    if (q.completed) {
      sectorCounts[q.sector].completed += 1;
    }
  }

  const totalNeuroWarmups = dailyLogs.reduce(
    (sum, log) => sum + Math.max(0, log.neuroSprintsCompleted || 0),
    0
  );
  const loggedDays = dailyLogs.length;
  const averageClarity =
    loggedDays > 0
      ? Number(
          (
            dailyLogs.reduce((sum, log) => sum + (log.clarityRating || 0), 0) / loggedDays
          ).toFixed(1)
        )
      : null;

  return {
    totalLibraryCards: quests.length,
    activeDeckCards: visible.length,
    hiddenDeckCards: Math.max(0, quests.length - visible.length),
    completedCards: visible.filter((q) => q.completed).length,
    totalNeuroWarmups,
    loggedDays,
    averageClarity,
    sectorCounts,
  };
}

function hashSeed(seed: number, salt: number): number {
  let x = Math.abs(Math.floor(seed)) + salt * 2654435761;
  x = ((x >>> 16) ^ x) * 0x45d9f3b;
  x = ((x >>> 16) ^ x) * 0x45d9f3b;
  x = (x >>> 16) ^ x;
  return Math.abs(x);
}

function pickSeededCard(
  candidates: RecoveryQuest[],
  seed: number,
  salt: number
): RecoveryQuest | null {
  if (candidates.length === 0) return null;
  const idx = hashSeed(seed, salt) % candidates.length;
  return candidates[idx];
}

function drawSectorHand(
  sectorPool: RecoveryQuest[],
  options: {
    keepIds: string[];
    pinnedIds: string[];
    avoidIds: string[];
    capacityMode: CapacityMode;
    limit: number;
    seed: number;
    sectorSalt: number;
  }
): string[] {
  if (sectorPool.length === 0) return [];
  if (sectorPool.length <= options.limit) {
    return sectorPool.map((q) => q.id);
  }

  const poolById = new Map(sectorPool.map((q) => [q.id, q]));
  const pinnedSet = new Set(options.pinnedIds);
  const avoidSet = new Set(options.avoidIds);
  const chosen: string[] = [];
  const chosenSet = new Set<string>();

  const addIfMissing = (id: string) => {
    if (chosen.length >= options.limit) return;
    if (chosenSet.has(id) || !poolById.has(id)) return;
    chosen.push(id);
    chosenSet.add(id);
  };

  // 1. Preserve locked/kept IDs (e.g. completed in current cycle or active existing hand)
  for (const id of options.keepIds) {
    addIfMissing(id);
  }

  // 2. Always include pinned essentials
  for (const q of sectorPool) {
    if (pinnedSet.has(q.id)) {
      addIfMissing(q.id);
    }
  }

  // 3. Guarantee at least one low-energy option if available in this sector
  const hasLowInHand = chosen.some((id) => poolById.get(id)?.energyCost === 'low');
  if (!hasLowInHand && chosen.length < options.limit) {
    const lowPool = sectorPool.filter((q) => !chosenSet.has(q.id) && q.energyCost === 'low');
    const freshLow = lowPool.filter((q) => !avoidSet.has(q.id));
    const pick = pickSeededCard(
      freshLow.length > 0 ? freshLow : lowPool,
      options.seed,
      options.sectorSalt * 31 + 1
    );
    if (pick) addIfMissing(pick.id);
  }

  // 4. Fill remaining slots up to limit, preferring fresh & capacity-matched cards
  let stepSalt = 2;
  while (chosen.length < options.limit) {
    const remaining = sectorPool.filter((q) => !chosenSet.has(q.id));
    if (remaining.length === 0) break;

    const freshRemaining = remaining.filter((q) => !avoidSet.has(q.id));
    const basePool = freshRemaining.length > 0 ? freshRemaining : remaining;
    const capMatched = basePool.filter((q) =>
      isQuestRecommendedForCapacity(q, options.capacityMode)
    );
    const pickFrom =
      options.capacityMode === 'heavy_fog' && capMatched.length > 0
        ? capMatched
        : capMatched.length > 0 && hashSeed(options.seed, options.sectorSalt * 31 + stepSalt) % 4 !== 0
          ? capMatched
          : basePool;

    const pick = pickSeededCard(
      pickFrom,
      options.seed,
      options.sectorSalt * 31 + stepSalt
    );
    if (!pick) break;
    addIfMissing(pick.id);
    stepSalt += 1;
  }

  return chosen;
}

export function reconcileCycleHand(
  quests: RecoveryQuest[],
  capacityMode: CapacityMode,
  hiddenQuestIds: string[],
  pinnedQuestIds: string[],
  existingHand: CycleHandMap,
  seed: number = Date.now()
): CycleHandMap {
  const visible = getVisibleDeckQuests(quests, hiddenQuestIds);
  const nextHand = createEmptyCycleHand();

  ALL_SECTORS.forEach((sector, idx) => {
    const sectorPool = visible.filter((q) => q.sector === sector);
    const poolIds = new Set(sectorPool.map((q) => q.id));
    const validExisting = (existingHand[sector] || []).filter((id) => poolIds.has(id));
    // Ensure pinned items are always present by putting completed + existing up to limit
    const completedKeep = validExisting.filter(
      (id) => sectorPool.find((q) => q.id === id)?.completed
    );
    const pinnedInPool = sectorPool
      .filter((q) => pinnedQuestIds.includes(q.id))
      .map((q) => q.id);
    const combinedKeep = Array.from(
      new Set([...completedKeep, ...pinnedInPool, ...validExisting])
    ).slice(0, CYCLE_HAND_SIZE);

    nextHand[sector] = drawSectorHand(sectorPool, {
      keepIds: combinedKeep,
      pinnedIds: pinnedQuestIds,
      avoidIds: [],
      capacityMode,
      limit: CYCLE_HAND_SIZE,
      seed,
      sectorSalt: idx + 1,
    });
  });

  return nextHand;
}

export function redrawCycleHand(
  quests: RecoveryQuest[],
  capacityMode: CapacityMode,
  hiddenQuestIds: string[],
  pinnedQuestIds: string[],
  currentHand: CycleHandMap,
  options: { preserveCompleted: boolean; sector?: SectorId; seed?: number } = {
    preserveCompleted: true,
  }
): CycleHandMap {
  const visible = getVisibleDeckQuests(quests, hiddenQuestIds);
  const seed = options.seed ?? Date.now();
  const nextHand: CycleHandMap = { ...currentHand };

  ALL_SECTORS.forEach((sector, idx) => {
    if (options.sector && options.sector !== sector) return;
    const sectorPool = visible.filter((q) => q.sector === sector);
    const prevIds = currentHand[sector] || [];
    const completedIds = options.preserveCompleted
      ? prevIds.filter((id) => sectorPool.find((q) => q.id === id)?.completed)
      : [];

    nextHand[sector] = drawSectorHand(sectorPool, {
      keepIds: completedIds,
      pinnedIds: pinnedQuestIds,
      avoidIds: prevIds,
      capacityMode,
      limit: CYCLE_HAND_SIZE,
      seed,
      sectorSalt: idx + 1,
    });
  });

  return nextHand;
}

export function slotQuestIntoCycleHand(
  hand: CycleHandMap,
  quest: RecoveryQuest,
  pinnedQuestIds: string[] = []
): CycleHandMap {
  const current = hand[quest.sector] || [];
  if (current.includes(quest.id)) return hand;
  if (current.length < CYCLE_HAND_SIZE) {
    return { ...hand, [quest.sector]: [...current, quest.id] };
  }
  const pinnedSet = new Set(pinnedQuestIds);
  const replaceIdx = current.findIndex((id) => !pinnedSet.has(id));
  if (replaceIdx === -1) return hand;
  const nextSector = [...current];
  nextSector[replaceIdx] = quest.id;
  return { ...hand, [quest.sector]: nextSector };
}

export function getCycleHandQuests(
  quests: RecoveryQuest[],
  cycleHand: CycleHandMap,
  hiddenQuestIds: string[] = []
): RecoveryQuest[] {
  const visible = getVisibleDeckQuests(quests, hiddenQuestIds);
  const handIdSet = new Set(ALL_SECTORS.flatMap((s) => cycleHand[s] || []));
  return visible.filter((q) => handIdSet.has(q.id));
}

export function getCycleQuests(
  quests: RecoveryQuest[],
  capacityMode: CapacityMode,
  hiddenQuestIds: string[] = []
): RecoveryQuest[] {
  const activePool = getVisibleDeckQuests(quests, hiddenQuestIds);
  const matching = activePool.filter((q) => isQuestRecommendedForCapacity(q, capacityMode));
  return matching.length > 0 ? matching : activePool;
}

export function getCycleProgress(
  quests: RecoveryQuest[],
  _capacityMode: CapacityMode,
  hiddenQuestIds: string[] = [],
  areaCycleXp?: AreaCycleXpMap,
  cycleHand?: CycleHandMap
): CycleProgress {
  const visiblePool = getVisibleDeckQuests(quests, hiddenQuestIds);

  const resolvedAreaXp: AreaCycleXpMap = areaCycleXp
    ? {
        recovery: Math.max(0, areaCycleXp.recovery || 0),
        organize: Math.max(0, areaCycleXp.organize || 0),
        clean: Math.max(0, areaCycleXp.clean || 0),
        systems: Math.max(0, areaCycleXp.systems || 0),
      }
    : ALL_SECTORS.reduce((acc, s) => {
        acc[s] = visiblePool
          .filter((q) => q.sector === s && q.completed)
          .reduce((sum, q) => sum + q.xpReward, 0);
        return acc;
      }, createEmptyAreaCycleXp());

  const activeSectors: SectorId[] = [];
  const areaProgress = {} as Record<SectorId, SectorCycleStatus>;

  for (const s of ALL_SECTORS) {
    const hasCards = visiblePool.some((q) => q.sector === s);
    if (hasCards) activeSectors.push(s);
    const xp = resolvedAreaXp[s];
    const filled = hasCards && xp >= AREA_CYCLE_TARGET_XP;
    areaProgress[s] = {
      xp,
      targetXp: AREA_CYCLE_TARGET_XP,
      filled,
      hasCards,
      percent: hasCards
        ? Math.min(100, Math.round((xp / AREA_CYCLE_TARGET_XP) * 100))
        : 0,
    };
  }

  const total = activeSectors.length;
  const completed = activeSectors.filter((s) => areaProgress[s].filled).length;
  const remaining = Math.max(0, total - completed);
  const cappedSum = activeSectors.reduce(
    (sum, s) => sum + Math.min(AREA_CYCLE_TARGET_XP, areaProgress[s].xp),
    0
  );
  const totalTarget = total * AREA_CYCLE_TARGET_XP;
  const percent = totalTarget > 0 ? Math.min(100, Math.round((cappedSum / totalTarget) * 100)) : 0;

  const cycleQuestIds = cycleHand
    ? ALL_SECTORS.flatMap((s) => cycleHand[s] || [])
    : visiblePool.map((q) => q.id);

  return {
    cycleQuestIds,
    total,
    completed,
    remaining,
    percent,
    isComplete: total > 0 && completed === total,
    areaTargetXp: AREA_CYCLE_TARGET_XP,
    activeSectors,
    areaProgress,
  };
}

export function restartCycleQuests(
  quests: RecoveryQuest[],
  cycleQuestIds: string[]
): RecoveryQuest[] {
  const targetSet = new Set(cycleQuestIds);
  return quests.map((q) =>
    targetSet.has(q.id) || q.completed
      ? {
          ...q,
          completed: false,
          completedStepIndices: [],
        }
      : q
  );
}

export function computeDailyContractStatus(
  quests: RecoveryQuest[],
  todayLog: DailyLog,
  todayDate: string,
  capacityMode: CapacityMode,
  cyclesCompletedToday = 0
): DailyContractStatus {
  const targetActions = capacityMode === 'heavy_fog' ? 2 : 3;
  const completedTodayQuests = quests.filter(
    (q) => q.completed && q.lastCompletedDate === todayDate
  ).length;
  const checkedStepsCount = quests.reduce(
    (acc, q) => acc + (q.completed ? 0 : q.completedStepIndices.length),
    0
  );
  const foundationsDone = todayLog.foundations.length > 0 ? 1 : 0;
  const neuroDone = todayLog.neuroSprintsCompleted > 0 ? 1 : 0;
  const cycleBonusActions = Math.max(0, cyclesCompletedToday) * targetActions;

  const actionsDone = Math.min(
    targetActions,
    completedTodayQuests +
      (checkedStepsCount > 0 ? 1 : 0) +
      foundationsDone +
      neuroDone +
      cycleBonusActions
  );
  const completed = actionsDone >= targetActions;
  const progressPercent = Math.min(100, Math.round((actionsDone / targetActions) * 100));

  return {
    actionsDone,
    targetActions,
    completed,
    progressPercent,
    summary: completed
      ? 'Daily Fixer Contract cleared. Rest without guilt.'
      : `Complete ${targetActions - actionsDone} more recovery action${targetActions - actionsDone === 1 ? '' : 's'} today.`,
  };
}

export interface QuestDraftInput {
  title: string;
  sector: SectorId;
  energyCost: EnergyCost;
  estimatedMinutes: number;
  steps: string[];
  isDaily: boolean;
  notes: string;
}

export function validateQuestInput(input: QuestDraftInput): {
  valid: boolean;
  error?: string;
  sanitized?: QuestDraftInput & { xpReward: number };
} {
  const title = input.title.trim().slice(0, BLUEPRINT_LIMITS.QUEST_TITLE_MAX);
  if (!title) {
    return { valid: false, error: 'Please enter a short, clear job title.' };
  }

  const cleanedSteps = input.steps
    .map((s) => s.trim().slice(0, BLUEPRINT_LIMITS.QUEST_STEP_TEXT_MAX))
    .filter((s) => s.length > 0)
    .slice(0, BLUEPRINT_LIMITS.QUEST_STEPS_MAX);

  const finalSteps = cleanedSteps;

  const estimatedMinutes = Math.max(
    BLUEPRINT_LIMITS.QUEST_MINUTES_MIN,
    Math.min(BLUEPRINT_LIMITS.QUEST_MINUTES_MAX, Math.round(input.estimatedMinutes || 5))
  );

  const baseXp = input.energyCost === 'low' ? 30 : input.energyCost === 'medium' ? 60 : 75;
  const stepBonus = Math.min(15, finalSteps.length * 5);
  const xpReward = Math.max(
    BLUEPRINT_LIMITS.QUEST_XP_MIN,
    Math.min(BLUEPRINT_LIMITS.QUEST_XP_MAX, baseXp + stepBonus)
  );

  return {
    valid: true,
    sanitized: {
      title,
      sector: input.sector,
      energyCost: input.energyCost,
      estimatedMinutes,
      steps: finalSteps,
      isDaily: Boolean(input.isDaily),
      notes: input.notes.trim().slice(0, BLUEPRINT_LIMITS.QUEST_NOTES_MAX),
      xpReward,
    },
  };
}

export function applyQuestEdit(
  existing: RecoveryQuest,
  edited: QuestDraftInput & { xpReward: number }
): RecoveryQuest {
  const validIndices = existing.completedStepIndices.filter(
    (idx) => idx >= 0 && idx < edited.steps.length
  );
  return {
    ...existing,
    title: edited.title,
    sector: edited.sector,
    energyCost: edited.energyCost,
    xpReward: edited.xpReward,
    estimatedMinutes: edited.estimatedMinutes,
    steps: edited.steps,
    completedStepIndices: validIndices,
    isDaily: edited.isDaily,
    notes: edited.notes,
  };
}

export interface SystemDraftInput {
  title: string;
  sector: SectorId;
  triggerCue: string;
  checklist: string[];
}

export function validateSystemInput(input: SystemDraftInput): {
  valid: boolean;
  error?: string;
  sanitized?: SystemDraftInput;
} {
  const title = input.title.trim().slice(0, BLUEPRINT_LIMITS.SYSTEM_TITLE_MAX);
  if (!title) {
    return { valid: false, error: 'Please enter a name for this job template.' };
  }

  const checklist = input.checklist
    .map((item) => item.trim().slice(0, BLUEPRINT_LIMITS.QUEST_STEP_TEXT_MAX))
    .filter((item) => item.length > 0)
    .slice(0, BLUEPRINT_LIMITS.SYSTEM_CHECKLIST_MAX);

  if (checklist.length === 0) {
    return { valid: false, error: 'Add at least one checklist step.' };
  }

  return {
    valid: true,
    sanitized: {
      title,
      sector: input.sector,
      triggerCue: input.triggerCue.trim().slice(0, BLUEPRINT_LIMITS.SYSTEM_TRIGGER_MAX),
      checklist,
    },
  };
}

export function createQuestFromBlueprint(
  blueprint: SystemBlueprint,
  ownerId: string,
  questId: string
): RecoveryQuest {
  const stepCount = Math.min(blueprint.checklist.length, BLUEPRINT_LIMITS.QUEST_STEPS_MAX);
  const steps = blueprint.checklist.slice(0, stepCount);
  const energyCost: EnergyCost = stepCount <= 3 ? 'low' : stepCount <= 5 ? 'medium' : 'high';
  const xpReward = energyCost === 'low' ? 30 : energyCost === 'medium' ? 50 : 75;

  return {
    id: questId,
    ownerId,
    title: blueprint.title.slice(0, BLUEPRINT_LIMITS.QUEST_TITLE_MAX),
    sector: blueprint.sector,
    energyCost,
    xpReward,
    estimatedMinutes: Math.max(2, stepCount * 3),
    steps,
    completedStepIndices: [],
    completed: false,
    isDaily: false,
    lastCompletedDate: '',
    notes: blueprint.triggerCue
      ? `Trigger cue: ${blueprint.triggerCue}`.slice(0, BLUEPRINT_LIMITS.QUEST_NOTES_MAX)
      : '',
  };
}

// -------------------------------------------------------------------------
// Evidence-Based Neuroplasticity Drill Engine + Gamification Ranks
// -------------------------------------------------------------------------
export type NeuroDrillKind = 'arithmetic' | 'pattern' | 'argument' | 'stroop' | 'switch';
export type NeuroLabMode = NeuroDrillKind | 'breach' | 'nback';
export type NeuroDifficulty = 'gentle' | 'steady' | 'deep';

export interface NeuroDrillMeta {
  id: NeuroLabMode;
  label: string;
  domain: string;
  scienceNote: string;
}

export const NEURO_DRILL_META: Record<NeuroLabMode, NeuroDrillMeta> = {
  breach: {
    id: 'breach',
    label: 'Breach Matrix',
    domain: 'Visuospatial Planning',
    scienceNote:
      'Alternating row/column look-ahead trains prefrontal sequencing and multi-step planning without time pressure.',
  },
  nback: {
    id: 'nback',
    label: 'N-Back Memory',
    domain: 'Working Memory Updating',
    scienceNote:
      'Comparing each incoming signal against 1 or 2 steps back strengthens active working-memory gating.',
  },
  stroop: {
    id: 'stroop',
    label: 'Focus Filter',
    domain: 'Inhibitory Control',
    scienceNote:
      'Ignoring automatic word habits to select ink color exercises anterior cingulate conflict resolution.',
  },
  switch: {
    id: 'switch',
    label: 'Task Switch',
    domain: 'Cognitive Flexibility',
    scienceNote:
      'Cue-guided shifting between rules helps unstick mental gears and lower ADHD set-switching friction.',
  },
  argument: {
    id: 'argument',
    label: 'Argument Bridge',
    domain: 'Verbal Retention',
    scienceNote:
      'Holding a short premise while matching its takeaway rebuilds reading stamina during post-fog recovery.',
  },
  pattern: {
    id: 'pattern',
    label: 'Pattern Sequence',
    domain: 'Inductive Reasoning',
    scienceNote:
      'Spotting numerical interval shifts gently engages fluid reasoning without rushing.',
  },
  arithmetic: {
    id: 'arithmetic',
    label: 'Mental Arithmetic',
    domain: 'Chunked Fluency',
    scienceNote:
      'Holding small two-part sums in mind exercises mental scratchpad capacity at a calm pace.',
  },
};

export interface NeuroRankInfo {
  tier: number;
  title: string;
  currentXp: number;
  nextTierXp: number;
  progressPercent: number;
}

const NEURO_RANKS: Array<{ minXp: number; title: string }> = [
  { minXp: 0, title: 'Baseline Link' },
  { minXp: 45, title: 'Synapse Mk.I' },
  { minXp: 120, title: 'Cortex Tuned' },
  { minXp: 240, title: 'Kiroshi Focus' },
  { minXp: 420, title: 'Netrunner Savant' },
];

export function calculateNeuroRank(neuroXp: number): NeuroRankInfo {
  const safeXp = Math.max(0, Math.floor(neuroXp));
  let idx = 0;
  for (let i = 0; i < NEURO_RANKS.length; i++) {
    if (safeXp >= NEURO_RANKS[i].minXp) idx = i;
  }
  const currentFloor = NEURO_RANKS[idx].minXp;
  const nextFloor =
    idx < NEURO_RANKS.length - 1 ? NEURO_RANKS[idx + 1].minXp : NEURO_RANKS[idx].minXp;
  const progressPercent =
    idx === NEURO_RANKS.length - 1
      ? 100
      : Math.min(100, Math.round(((safeXp - currentFloor) / Math.max(1, nextFloor - currentFloor)) * 100));

  return {
    tier: idx + 1,
    title: NEURO_RANKS[idx].title,
    currentXp: safeXp,
    nextTierXp: nextFloor,
    progressPercent,
  };
}

export function getNeuroComboMultiplier(streak: number): number {
  if (streak >= 4) return 1.5;
  if (streak >= 2) return 1.25;
  return 1;
}

export function applyNeuroComboXp(baseXp: number, streakAfterWin: number): number {
  const mult = getNeuroComboMultiplier(streakAfterWin);
  return Math.round(baseXp * mult);
}

export interface NeuroVisualCue {
  kind: 'stroop' | 'switch';
  ruleLabel: string;
  primaryText: string;
  inkHex?: string;
  secondaryHint?: string;
}

export interface NeuroExercise {
  id: string;
  kind: NeuroDrillKind;
  difficulty: NeuroDifficulty;
  prompt: string;
  contextPassage?: string;
  visualCue?: NeuroVisualCue;
  options: string[];
  correctIndex: number;
  explanation: string;
  xpReward: number;
}

const STROOP_COLORS = [
  { name: 'Cyan', hex: '#22D3EE' },
  { name: 'Amber', hex: '#FCEE0A' },
  { name: 'Crimson', hex: '#FF2A5F' },
  { name: 'Emerald', hex: '#34D399' },
] as const;

const ARGUMENT_BANK: Record<
  NeuroDifficulty,
  Array<{ passage: string; prompt: string; options: string[]; correctIndex: number; explanation: string }>
> = {
  gentle: [
    {
      passage:
        'A habit sticks best when it attaches to something you already do every day, such as putting a water bottle beside your morning coffee.',
      prompt: 'What is the main point of this note?',
      options: [
        'Anchor new habits to existing daily routines.',
        'Drink coffee instead of water in the morning.',
        'Avoid building any new habits during recovery.',
      ],
      correctIndex: 0,
      explanation: 'Attaching a new cue to an existing routine removes the burden of remembering from scratch.',
    },
    {
      passage:
        'When working memory feels overloaded, writing tasks on paper frees your brain from trying to hold every step in active awareness.',
      prompt: 'Why does writing steps down reduce mental fatigue?',
      options: [
        'It guarantees every task finishes faster.',
        'It offloads active holding demand from working memory.',
        'It eliminates the need for sleep.',
      ],
      correctIndex: 1,
      explanation: 'Externalizing steps lets your brain focus on one micro-action instead of juggling the entire list.',
    },
    {
      passage:
        'Outdoor daylight in the first hour after waking sends a clear timing signal to brain alertness centers, helping energy stabilize earlier.',
      prompt: 'What does early daylight help anchor?',
      options: [
        'Circadian alertness timing.',
        'Overnight inbox zero.',
        'Skipping hydration completely.',
      ],
      correctIndex: 0,
      explanation: 'Natural morning light calibrates circadian rhythm and daytime alertness.',
    },
  ],
  steady: [
    {
      passage:
        'Prolonged burnout and certain medications can temporarily slow processing speed. Because the deficit is often bottlenecked at initiation rather than permanent loss, reducing sensory clutter and starting with two-minute intervals lets circuits re-engage gradually.',
      prompt: 'Which strategy best matches the mechanism described?',
      options: [
        'Force 4-hour uninterrupted study blocks immediately.',
        'Lower initiation friction with small clutter-free intervals.',
        'Switch between six rapid social feeds to stay alert.',
      ],
      correctIndex: 1,
      explanation: 'Small, low-clutter intervals respect current processing speed while steadily rebuilding stamina.',
    },
    {
      passage:
        'Coordinated movement—such as brisk walking, catching, or balance drills—recruits cerebellar and prefrontal networks together, supporting executive control more reliably than passive rest alone.',
      prompt: 'Why does coordinated physical movement support cognitive clarity?',
      options: [
        'It co-activates motor and executive brain networks.',
        'It replaces the need for medical guidance.',
        'It only works if done at maximum exhaustion.',
      ],
      correctIndex: 0,
      explanation: 'Coordinated movement engages both motor planning and prefrontal attention systems.',
    },
    {
      passage:
        'Changing the physical order of a frustrating chore—like chopping vegetables before turning on the burner or keeping a spare charger by the bed—eliminates repeated micro-decisions that drain executive energy.',
      prompt: 'Why do workflow and tool tweaks help ADHD execution?',
      options: [
        'They remove repeated micro-decisions and friction points.',
        'They force higher willpower every single day.',
        'They require buying dozens of gadgets.',
      ],
      correctIndex: 0,
      explanation: 'Improving environment design cuts decision load before willpower even needs to engage.',
    },
  ],
  deep: [
    {
      passage:
        'If an argument appears hard to follow during brain fog, the bottleneck is frequently holding premise A while reading premise B. Summarizing each premise in five words on a scratchpad restores the logical bridge without requiring raw mental retention.',
      prompt: 'What bottleneck does the five-word scratchpad method solve?',
      options: [
        'Vocabulary knowledge gaps.',
        'Holding an earlier premise in working memory while parsing the next.',
        'Eye strain from bright screens.',
      ],
      correctIndex: 1,
      explanation: 'Externalizing premise A in five words bridges the working-memory span needed to evaluate premise B.',
    },
    {
      passage:
        'Rapidly switching between unrelated browser tabs leaves "attention residue"—part of your working memory stays stuck on the previous tab, making the next task feel twice as heavy.',
      prompt: 'What causes tasks to feel heavier after rapid tab-switching?',
      options: [
        'Lingering attention residue occupying working memory.',
        'Too much quiet focus time.',
        'Finishing one checklist step at a time.',
      ],
      correctIndex: 0,
      explanation: 'Single-tasking in a calm workspace prevents working-memory fragmentation.',
    },
  ],
};

export function generateNeuroExercise(
  kind: NeuroDrillKind,
  difficulty: NeuroDifficulty,
  seed: number = Date.now()
): NeuroExercise {
  const n = Math.abs(Math.floor(seed));
  const xpReward = difficulty === 'gentle' ? 20 : difficulty === 'steady' ? 35 : 50;

  if (kind === 'stroop') {
    const wordIdx = n % STROOP_COLORS.length;
    const inkIdx = (wordIdx + 1 + ((n >> 2) % (STROOP_COLORS.length - 1))) % STROOP_COLORS.length;
    const wordColor = STROOP_COLORS[wordIdx];
    const inkColor = STROOP_COLORS[inkIdx];
    const askWordOnDeep = difficulty === 'deep' && (n >> 3) % 2 === 1;

    const targetName = askWordOnDeep ? wordColor.name : inkColor.name;
    const wrongPool = STROOP_COLORS.filter((c) => c.name !== targetName).map((c) => c.name);
    const otherChoices = askWordOnDeep
      ? [inkColor.name, wrongPool.find((name) => name !== inkColor.name) || wrongPool[0]]
      : [wordColor.name, wrongPool.find((name) => name !== wordColor.name) || wrongPool[0]];

    const insertAt = n % 3;
    const options = [...otherChoices];
    options.splice(insertAt, 0, targetName);

    return {
      id: `stroop_${difficulty}_${n}`,
      kind,
      difficulty,
      prompt: askWordOnDeep
        ? 'Select the WRITTEN WORD (ignore its ink color):'
        : 'Select the INK COLOR (ignore what the word spells):',
      visualCue: {
        kind: 'stroop',
        ruleLabel: askWordOnDeep ? 'RULE: WORD MEANING' : 'RULE: INK COLOR',
        primaryText: wordColor.name.toUpperCase(),
        inkHex: inkColor.hex,
        secondaryHint: 'Pause for one beat before tapping so impulse does not hijack your pick.',
      },
      options,
      correctIndex: insertAt,
      explanation: askWordOnDeep
        ? `The word spells "${wordColor.name}" even though the ink is ${inkColor.name}.`
        : `The ink color is ${inkColor.name} while the distractor word spells "${wordColor.name}".`,
      xpReward: xpReward + 5,
    };
  }

  if (kind === 'switch') {
    const rules =
      difficulty === 'gentle'
        ? ['parity', 'magnitude'] as const
        : ['parity', 'magnitude', 'multiple3'] as const;
    const ruleKind = rules[n % rules.length];
    const targetNum =
      difficulty === 'gentle' ? 12 + (n % 78) : difficulty === 'steady' ? 15 + (n % 84) : 18 + (n % 81);

    if (ruleKind === 'parity') {
      const isEven = targetNum % 2 === 0;
      const options = ['Even', 'Odd'];
      return {
        id: `switch_${difficulty}_${n}`,
        kind,
        difficulty,
        prompt: `Apply the active rule to ${targetNum}:`,
        visualCue: {
          kind: 'switch',
          ruleLabel: 'ACTIVE RULE · PARITY (EVEN / ODD)',
          primaryText: String(targetNum),
          secondaryHint: 'Ignore size—only check whether the last digit divides evenly by 2.',
        },
        options,
        correctIndex: isEven ? 0 : 1,
        explanation: `${targetNum} ends in ${targetNum % 10}, so it is ${isEven ? 'Even' : 'Odd'}.`,
        xpReward: xpReward + 5,
      };
    }

    if (ruleKind === 'magnitude') {
      const threshold = 50;
      const safeNum = targetNum === threshold ? 53 : targetNum;
      const isAbove = safeNum > threshold;
      const options = ['Above 50', 'Below 50'];
      return {
        id: `switch_${difficulty}_${n}`,
        kind,
        difficulty,
        prompt: `Apply the active rule to ${safeNum}:`,
        visualCue: {
          kind: 'switch',
          ruleLabel: 'ACTIVE RULE · MAGNITUDE (> 50 / < 50)',
          primaryText: String(safeNum),
          secondaryHint: 'Shift gears away from Even/Odd—only compare against 50.',
        },
        options,
        correctIndex: isAbove ? 0 : 1,
        explanation: `${safeNum} is ${isAbove ? 'greater' : 'less'} than 50.`,
        xpReward: xpReward + 5,
      };
    }

    const divisibleBy3 = targetNum % 3 === 0;
    const options = ['Multiple of 3', 'Not a Multiple of 3'];
    return {
      id: `switch_${difficulty}_${n}`,
      kind,
      difficulty,
      prompt: `Apply the active rule to ${targetNum}:`,
      visualCue: {
        kind: 'switch',
        ruleLabel: 'ACTIVE RULE · DIVISIBLE BY 3',
        primaryText: String(targetNum),
        secondaryHint: 'Sum the digits mentally—if the sum divides by 3, the number does too.',
      },
      options,
      correctIndex: divisibleBy3 ? 0 : 1,
      explanation: `Digits of ${targetNum} sum to ${Math.floor(targetNum / 10) + (targetNum % 10)}, which is ${
        divisibleBy3 ? 'divisible' : 'not divisible'
      } by 3.`,
      xpReward: xpReward + 5,
    };
  }

  if (kind === 'arithmetic') {
    const a = difficulty === 'gentle' ? 4 + (n % 9) : difficulty === 'steady' ? 14 + (n % 19) : 27 + (n % 35);
    const b = difficulty === 'gentle' ? 3 + ((n >> 2) % 8) : difficulty === 'steady' ? 9 + ((n >> 2) % 16) : 18 + ((n >> 2) % 24);
    const isSub = difficulty !== 'gentle' && n % 2 === 1;
    const answer = isSub ? a + b - 5 : a + b;
    const prompt = isSub ? `Compute gently: (${a} + ${b}) - 5` : `Compute gently: ${a} + ${b}`;
    const distractors = [answer + 2, answer - 3, answer + 10].map(String);
    const insertAt = n % 3;
    const options = [...distractors.slice(0, 2)];
    options.splice(insertAt, 0, String(answer));

    return {
      id: `arith_${difficulty}_${n}`,
      kind,
      difficulty,
      prompt,
      options,
      correctIndex: insertAt,
      explanation: isSub
        ? `Break it into chunks: ${a} + ${b} = ${a + b}, then subtract 5 to reach ${answer}.`
        : `Split into tens and ones: ${a} + ${b} = ${answer}.`,
      xpReward,
    };
  }

  if (kind === 'pattern') {
    const start = 2 + (n % 6);
    const step = difficulty === 'gentle' ? 2 + (n % 3) : difficulty === 'steady' ? 4 + (n % 5) : 6 + (n % 7);
    const seq =
      difficulty === 'deep'
        ? [start, start + step, start + step * 2 + 1, start + step * 3 + 3]
        : [start, start + step, start + step * 2, start + step * 3];
    const nextVal =
      difficulty === 'deep' ? start + step * 4 + 6 : start + step * 4;

    const wrongA = nextVal + step;
    const wrongB = Math.max(1, nextVal - 2);
    const insertAt = n % 3;
    const options = [String(wrongA), String(wrongB)];
    options.splice(insertAt, 0, String(nextVal));

    return {
      id: `pattern_${difficulty}_${n}`,
      kind,
      difficulty,
      prompt: `What comes next in the sequence? ${seq.join(' · ')} · ?`,
      options,
      correctIndex: insertAt,
      explanation:
        difficulty === 'deep'
          ? `Notice the increasing gap (+${step}, +${step + 1}, +${step + 2}, +${step + 3}), giving ${nextVal}.`
          : `Each step adds +${step}, so ${seq[3]} + ${step} = ${nextVal}.`,
      xpReward,
    };
  }

  const bank = ARGUMENT_BANK[difficulty];
  const item = bank[n % bank.length];
  return {
    id: `arg_${difficulty}_${n}`,
    kind,
    difficulty,
    contextPassage: item.passage,
    prompt: item.prompt,
    options: item.options,
    correctIndex: item.correctIndex,
    explanation: item.explanation,
    xpReward,
  };
}

// -------------------------------------------------------------------------
// Unhurried N-Back Working Memory Updating Engine
// -------------------------------------------------------------------------
export interface NBackToken {
  symbol: string;
  label: string;
}

export interface NBackSession {
  id: string;
  n: 1 | 2;
  difficulty: NeuroDifficulty;
  sequence: NBackToken[];
  xpReward: number;
}

const NBACK_TOKENS: NBackToken[] = [
  { symbol: '◆', label: 'Diamond' },
  { symbol: '▲', label: 'Delta' },
  { symbol: '●', label: 'Pulse' },
  { symbol: '■', label: 'Block' },
];

export function isNBackMatch(sequence: NBackToken[], index: number, n: number): boolean {
  if (index < n || index >= sequence.length) return false;
  return sequence[index].symbol === sequence[index - n].symbol;
}

export function generateNBackSession(
  difficulty: NeuroDifficulty,
  seed: number = Date.now()
): NBackSession {
  const s = Math.abs(Math.floor(seed));
  const n: 1 | 2 = difficulty === 'gentle' ? 1 : 2;
  const totalLen = difficulty === 'gentle' ? 6 : difficulty === 'steady' ? 7 : 8;
  const xpReward = difficulty === 'gentle' ? 25 : difficulty === 'steady' ? 40 : 60;

  const sequence: NBackToken[] = [];
  for (let i = 0; i < totalLen; i++) {
    const shouldForceMatch = i >= n && (i === n + 1 || i === totalLen - 2 || (s + i) % 3 === 0);
    if (shouldForceMatch) {
      sequence.push(sequence[i - n]);
    } else {
      const idx = (s + i * 3 + (i >> 1)) % NBACK_TOKENS.length;
      const candidate = NBACK_TOKENS[idx];
      if (i >= n && candidate.symbol === sequence[i - n].symbol) {
        sequence.push(NBACK_TOKENS[(idx + 1) % NBACK_TOKENS.length]);
      } else {
        sequence.push(candidate);
      }
    }
  }

  return {
    id: `nback_${difficulty}_${s}`,
    n,
    difficulty,
    sequence,
    xpReward,
  };
}

// -------------------------------------------------------------------------
// Cyberpunk 2077-Inspired Breach Protocol Matrix Puzzle
// -------------------------------------------------------------------------
const BREACH_CODES = ['1C', '55', 'BD', 'E9', '7A'] as const;

export interface BreachPuzzle {
  id: string;
  size: number;
  grid: string[][];
  targetSequence: string[];
  solutionPath: Array<{ row: number; col: number }>;
  xpReward: number;
}

export function generateBreachPuzzle(
  difficulty: NeuroDifficulty,
  seed: number = Date.now()
): BreachPuzzle {
  const n = Math.abs(Math.floor(seed));
  const size = difficulty === 'gentle' ? 3 : 4;
  const seqLen = difficulty === 'gentle' ? 2 : difficulty === 'steady' ? 3 : 4;
  const xpReward = difficulty === 'gentle' ? 25 : difficulty === 'steady' ? 40 : 60;

  const grid: string[][] = Array.from({ length: size }, (_, r) =>
    Array.from({ length: size }, (_, c) => {
      const idx = (n + r * 3 + c * 5 + r * c) % BREACH_CODES.length;
      return BREACH_CODES[idx];
    })
  );

  // Build a guaranteed alternating row/col path starting on row 0
  const solutionPath: Array<{ row: number; col: number }> = [];
  const used = new Set<string>();
  let curRow = 0;
  let curCol = n % size;

  for (let step = 0; step < seqLen; step++) {
    if (step % 2 === 0) {
      // Pick unused column in curRow
      for (let offset = 0; offset < size; offset++) {
        const candidateCol = (curCol + offset) % size;
        const key = `${curRow},${candidateCol}`;
        if (!used.has(key)) {
          curCol = candidateCol;
          used.add(key);
          solutionPath.push({ row: curRow, col: curCol });
          break;
        }
      }
    } else {
      // Pick unused row in curCol
      for (let offset = 1; offset <= size; offset++) {
        const candidateRow = (curRow + offset) % size;
        const key = `${candidateRow},${curCol}`;
        if (!used.has(key)) {
          curRow = candidateRow;
          used.add(key);
          solutionPath.push({ row: curRow, col: curCol });
          break;
        }
      }
    }
  }

  const targetSequence = solutionPath.map((pos) => grid[pos.row][pos.col]);

  return {
    id: `breach_${difficulty}_${n}`,
    size,
    grid,
    targetSequence,
    solutionPath,
    xpReward,
  };
}

export const AUTO_NEURO_SEQUENCE: NeuroLabMode[] = [
  'breach',
  'nback',
  'stroop',
  'switch',
  'argument',
  'pattern',
  'arithmetic',
];

export function pickNextAutoNeuroMode(
  currentMode: NeuroLabMode,
  seed: number = Date.now()
): NeuroLabMode {
  const idx = AUTO_NEURO_SEQUENCE.indexOf(currentMode);
  const stepOffset = 1 + (Math.abs(Math.floor(seed)) % (AUTO_NEURO_SEQUENCE.length - 1));
  const nextIdx = ((idx === -1 ? 0 : idx) + stepOffset) % AUTO_NEURO_SEQUENCE.length;
  return AUTO_NEURO_SEQUENCE[nextIdx];
}
