export type SectorId = 'recovery' | 'organize' | 'clean' | 'systems';

export type CapacityMode = 'heavy_fog' | 'steady' | 'clear';

export type EnergyCost = 'low' | 'medium' | 'high';

export type AppView = 'deck' | 'neurolab' | 'stats' | 'system';

export const BLUEPRINT_LIMITS = {
  DISPLAY_NAME_MAX: 80,
  QUEST_TITLE_MAX: 120,
  QUEST_NOTES_MAX: 400,
  QUEST_STEPS_MAX: 8,
  QUEST_STEP_TEXT_MAX: 160,
  QUEST_XP_MIN: 5,
  QUEST_XP_MAX: 200,
  QUEST_MINUTES_MIN: 1,
  QUEST_MINUTES_MAX: 120,
  DAILY_REFLECTION_MAX: 600,
  DAILY_FOUNDATIONS_MAX: 10,
  SYSTEM_TITLE_MAX: 120,
  SYSTEM_TRIGGER_MAX: 160,
  SYSTEM_CHECKLIST_MAX: 10,
} as const;

export interface UserProfile {
  uid: string;
  displayName: string;
  capacityMode: CapacityMode;
  xp: number;
  recoveryXp: number;
  organizeXp: number;
  cleanXp: number;
  systemsXp: number;
  neuroXp: number;
  streakDays: number;
  lastActiveDate: string;
  soundEnabled: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface RecoveryQuest {
  id: string;
  ownerId: string;
  title: string;
  sector: SectorId;
  energyCost: EnergyCost;
  xpReward: number;
  estimatedMinutes: number;
  steps: string[];
  completedStepIndices: number[];
  completed: boolean;
  isDaily: boolean;
  lastCompletedDate: string;
  notes: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface DailyLog {
  id: string;
  ownerId: string;
  date: string;
  clarityRating: number;
  fogLevel: CapacityMode;
  foundations: string[];
  reflection: string;
  neuroSprintsCompleted: number;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface SystemBlueprint {
  id: string;
  ownerId: string;
  title: string;
  sector: SectorId;
  triggerCue: string;
  checklist: string[];
  timesUsed: number;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface SectorMeta {
  id: SectorId;
  label: string;
  shortDesc: string;
  accentText: string;
  accentBg: string;
  accentBorder: string;
  barFill: string;
}

export const SECTORS: Record<SectorId, SectorMeta> = {
  recovery: {
    id: 'recovery',
    label: 'Recovery',
    shortDesc: 'Sleep, gentle stimulation, pacing, and medical check-ins',
    accentText: 'text-emerald-400',
    accentBg: 'bg-emerald-500/12',
    accentBorder: 'border-emerald-500/35',
    barFill: 'bg-emerald-400',
  },
  organize: {
    id: 'organize',
    label: 'Organize',
    shortDesc: 'Externalize working memory and reduce mental clutter',
    accentText: 'text-cyan-400',
    accentBg: 'bg-cyan-500/12',
    accentBorder: 'border-cyan-500/35',
    barFill: 'bg-cyan-400',
  },
  clean: {
    id: 'clean',
    label: 'Clean',
    shortDesc: 'Low-friction environment resets with tiny boundaries',
    accentText: 'text-amber-400',
    accentBg: 'bg-amber-500/12',
    accentBorder: 'border-amber-500/35',
    barFill: 'bg-amber-400',
  },
  systems: {
    id: 'systems',
    label: 'Build Systems',
    shortDesc: 'Reusable routines, cues, home repairs, and smoother workflows',
    accentText: 'text-violet-400',
    accentBg: 'bg-violet-500/12',
    accentBorder: 'border-violet-500/35',
    barFill: 'bg-violet-400',
  },
};

export const CAPACITY_MODES: Record<
  CapacityMode,
  { label: string; summary: string; guidance: string; maxRecommendedCost: EnergyCost }
> = {
  heavy_fog: {
    label: 'Heavy Fog',
    summary: 'Low working memory · 2-minute micro-steps only',
    guidance: 'Prioritizing zero-friction wins. Even one tiny step protects recovery momentum.',
    maxRecommendedCost: 'low',
  },
  steady: {
    label: 'Steady',
    summary: 'Moderate bandwidth · Short 5–15 min jobs',
    guidance: 'Balanced pacing. Combine one foundational recovery habit with one small reset.',
    maxRecommendedCost: 'medium',
  },
  clear: {
    label: 'Clear',
    summary: 'Higher clarity · Deep systems & reading unlocked',
    guidance: 'Good window to build lasting scaffolding and stretch neuroplasticity gently.',
    maxRecommendedCost: 'high',
  },
};

export interface FoundationOption {
  id: string;
  label: string;
  detail: string;
}

export const FOUNDATION_OPTIONS: FoundationOption[] = [
  {
    id: 'sleep_anchor',
    label: 'Consistent Sleep Anchor',
    detail: 'Steady wake/sleep window; note any apnea or restless nights.',
  },
  {
    id: 'movement_coord',
    label: 'Coordinated Movement',
    detail: 'Walk, stretching, balance, or sport to stimulate motor-cognitive circuits.',
  },
  {
    id: 'outside_light',
    label: 'Daylight & Fresh Air',
    detail: '10+ minutes outside to anchor circadian alertness and mood.',
  },
  {
    id: 'med_review',
    label: 'Medication & Symptom Log',
    detail: 'Track dulling, timing, or side effects to review with your clinician.',
  },
  {
    id: 'low_scroll',
    label: 'Reduced Short-Form Feeds',
    detail: 'Protected attention from rapid doomscrolling and fragmented video loops.',
  },
  {
    id: 'hydration_protein',
    label: 'Hydration & Steady Fuel',
    detail: 'Water, electrolytes, and balanced protein or clinician-approved nutrition.',
  },
];
