import { useState } from 'react';
import { Check, Film, ShieldCheck, Volume2, VolumeX, Zap } from 'lucide-react';
import { motion } from 'motion/react';
import {
  calculateLevel,
  computeDailyContractStatus,
  type CycleProgress,
} from '../game/rules';
import emblemCoreImg from '../assets/images/photo_emblem_core_1795941599338.jpg';
import modeClearImg from '../assets/images/photo_mode_clear_1795941601428.jpg';
import modeHeavyFogImg from '../assets/images/photo_mode_heavy_fog_1795941600977.jpg';
import modeSteadyImg from '../assets/images/photo_mode_steady_1795941600952.jpg';
import {
  CAPACITY_MODES,
  SECTORS,
  type CapacityMode,
  type DailyLog,
  type RecoveryQuest,
  type SectorId,
  type UserProfile,
} from '../types/recovery';

interface HeroStatusDeckProps {
  profile: UserProfile;
  quests: RecoveryQuest[];
  todayLog: DailyLog;
  todayDate: string;
  cyclesCompletedToday: number;
  cycleProgress: CycleProgress;
  sessionCombo: number;
  isAuthenticated: boolean;
  onChangeCapacity: (mode: CapacityMode) => void;
  onToggleSound: () => void;
  onOpenTitleScreen: () => void;
}

const EMBLEM_SRC = emblemCoreImg;

const MODE_PHOTO_MAP: Record<CapacityMode, { src: string; alt: string }> = {
  heavy_fog: {
    src: modeHeavyFogImg,
    alt: 'Quiet low-light bedroom sanctuary with warm lamp and rain mist on the window',
  },
  steady: {
    src: modeSteadyImg,
    alt: 'Focused tactile mechanical keyboard and warm brass lamp on a clean dark oak desk',
  },
  clear: {
    src: modeClearImg,
    alt: 'Bright modern night studio loft with crisp illuminated skyline and organized workbench',
  },
};

const SECTOR_ORDER: SectorId[] = ['recovery', 'organize', 'clean', 'systems'];

export function HeroStatusDeck({
  profile,
  quests,
  todayLog,
  todayDate,
  cyclesCompletedToday,
  cycleProgress,
  sessionCombo,
  isAuthenticated,
  onChangeCapacity,
  onToggleSound,
  onOpenTitleScreen,
}: HeroStatusDeckProps) {
  const [failedModePhoto, setFailedModePhoto] = useState<Partial<Record<CapacityMode, boolean>>>({});
  const [emblemError, setEmblemError] = useState(false);

  const levelInfo = calculateLevel(profile.xp);
  const capacityInfo = CAPACITY_MODES[profile.capacityMode];
  const modePhoto = MODE_PHOTO_MAP[profile.capacityMode];
  const bannerError = Boolean(failedModePhoto[profile.capacityMode]);
  const contract = computeDailyContractStatus(
    quests,
    todayLog,
    todayDate,
    profile.capacityMode,
    cyclesCompletedToday
  );

  const sectorXpMap: Record<SectorId, number> = {
    recovery: profile.recoveryXp,
    organize: profile.organizeXp,
    clean: profile.cleanXp,
    systems: profile.systemsXp,
  };

  return (
    <section aria-label="Recovery Status Overview" className="space-y-4 sm:space-y-5">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 sm:gap-5 items-stretch">
        {/* Left: Operator Identity, Street Cred XP & Daily Contract */}
        <div className="lg:col-span-6 cyber-hud-panel cyber-chamfer p-4 sm:p-6 flex flex-col justify-between gap-4 sm:gap-5">
          <div className="space-y-2.5">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                {!emblemError ? (
                  <img
                    src={EMBLEM_SRC}
                    alt="NeuroGrid Neural Core emblem"
                    referrerPolicy="no-referrer"
                    onError={() => setEmblemError(true)}
                    className="w-10 h-10 sm:w-12 sm:h-12 cyber-chamfer-sm object-cover border border-[#FCEE0A]/50 shrink-0"
                  />
                ) : (
                  <div
                    aria-hidden="true"
                    className="w-10 h-10 sm:w-12 sm:h-12 cyber-chamfer-sm bg-gradient-to-br from-cyan-500/20 to-yellow-400/20 border border-[#FCEE0A]/50 shrink-0 flex items-center justify-center font-display text-sm font-bold text-[#FCEE0A]"
                  >
                    NG
                  </div>
                )}
                <div className="min-w-0">
                  <p className="text-xs font-mono text-cyan-300 truncate">
                    {isAuthenticated ? `Synced · ${profile.displayName}` : 'Local · Guest Mode'}
                  </p>
                  <p className="text-xs text-slate-300 tabular-nums truncate">
                    Cred {levelInfo.level}
                    <span className="hidden sm:inline"> · {levelInfo.title}</span> ·{' '}
                    {profile.streakDays}d streak
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-1.5 shrink-0">
                {sessionCombo > 1 && (
                  <motion.span
                    key={sessionCombo}
                    initial={{ scale: 0.75, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    className="px-2 py-1 text-xs font-mono font-bold text-slate-950 bg-[#FCEE0A] cyber-chamfer-sm tabular-nums flex items-center gap-1"
                  >
                    <Zap className="w-3 h-3" />
                    x{sessionCombo}
                  </motion.span>
                )}

                <button
                  type="button"
                  onClick={onOpenTitleScreen}
                  aria-label="Replay full-screen title card"
                  title="Title Screen"
                  className="p-2 bg-[#090D16] border border-cyan-500/30 cyber-chamfer-sm text-cyan-300 hover:text-[#FCEE0A] hover:border-[#FCEE0A]/50 transition-colors shrink-0 min-h-[40px] min-w-[40px] flex items-center justify-center"
                >
                  <Film className="w-4 h-4" />
                </button>

                <button
                  type="button"
                  onClick={onToggleSound}
                  aria-label={profile.soundEnabled ? 'Mute sound chimes' : 'Enable sound chimes'}
                  className="p-2 bg-[#090D16] border border-cyan-500/30 cyber-chamfer-sm text-slate-300 hover:text-[#FCEE0A] hover:border-[#FCEE0A]/50 transition-colors shrink-0 min-h-[40px] min-w-[40px] flex items-center justify-center"
                >
                  {profile.soundEnabled ? (
                    <Volume2 className="w-4 h-4" />
                  ) : (
                    <VolumeX className="w-4 h-4" />
                  )}
                </button>
              </div>
            </div>

            <h1 className="text-xl sm:text-3xl font-bold text-slate-50 tracking-tight">
              Neural Restoration Deck
            </h1>
          </div>

          {/* Trailing Ghost XP Bar */}
          <div className="space-y-2">
            <div className="flex items-center justify-between gap-2 text-xs text-slate-300 tabular-nums">
              <span className="font-mono font-semibold text-[#FCEE0A]">
                {profile.xp} Cred XP
              </span>
              <span className="text-slate-400 font-mono">
                {levelInfo.currentLevelXp} / {levelInfo.nextLevelXp} XP to Rank {levelInfo.level + 1}
              </span>
            </div>
            <div
              role="progressbar"
              aria-valuenow={levelInfo.progressPercent}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-label="Level progress"
              className="relative h-2.5 w-full bg-[#06070B] overflow-hidden border border-cyan-500/25"
            >
              <motion.div
                className="absolute inset-y-0 left-0 bg-[#FF003C]/50"
                initial={false}
                animate={{ width: `${levelInfo.progressPercent}%` }}
                transition={{ duration: 0.65, ease: [0.16, 1, 0.3, 1], delay: 0.08 }}
              />
              <motion.div
                className="relative h-full bg-gradient-to-r from-[#FCEE0A] via-amber-300 to-cyan-300"
                initial={false}
                animate={{ width: `${levelInfo.progressPercent}%` }}
                transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
              />
            </div>
          </div>

          {/* Daily Fixer Gig Contract */}
          <div className="pt-3.5 border-t border-cyan-500/20 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div className="flex items-center gap-2.5 min-w-0">
              <ShieldCheck
                className={`w-4 h-4 shrink-0 ${
                  contract.completed ? 'text-emerald-400' : 'text-[#FCEE0A]'
                }`}
              />
              <div className="min-w-0">
                <p className="text-xs font-semibold text-slate-100">
                  Daily Contract ·{' '}
                  <span className="font-mono tabular-nums text-cyan-300">
                    {contract.actionsDone}/{contract.targetActions}
                  </span>
                </p>
                <p className="text-xs text-slate-400 leading-snug">{contract.summary}</p>
              </div>
            </div>
            <div className="h-2 sm:w-32 w-full bg-[#06070B] border border-slate-800 overflow-hidden shrink-0">
              <motion.div
                className={`h-full ${contract.completed ? 'bg-emerald-400' : 'bg-[#FCEE0A]'}`}
                initial={false}
                animate={{ width: `${contract.progressPercent}%` }}
                transition={{ duration: 0.3 }}
              />
            </div>
          </div>
        </div>

        {/* Right: Unified Cognitive Capacity & Pacing Showcase Card */}
        <div className="lg:col-span-6 relative overflow-hidden border border-cyan-400/35 cyber-chamfer bg-[#06070B] min-h-[250px] flex flex-col justify-between group">
          {!bannerError ? (
            <img
              key={profile.capacityMode}
              src={modePhoto.src}
              alt={modePhoto.alt}
              referrerPolicy="no-referrer"
              onError={() =>
                setFailedModePhoto((prev) => ({ ...prev, [profile.capacityMode]: true }))
              }
              className="absolute inset-0 w-full h-full object-cover transition-transform duration-700 group-hover:scale-105"
            />
          ) : (
            <div
              aria-hidden="true"
              className="absolute inset-0 bg-gradient-to-br from-[#131B2E] via-[#0E1420] to-[#07090F]"
            />
          )}
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-gradient-to-t from-[#06070B] via-[#06070B]/82 to-[#06070B]/45"
          />

          {/* Top Integrated Capacity Selector */}
          <div className="relative z-10 p-4 sm:p-5 space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="font-mono text-xs font-bold uppercase tracking-wider text-[#FCEE0A]">
                Cognitive Capacity Mode
              </span>
              <span className="text-[11px] font-mono text-cyan-200">
                Neuro XP: {profile.neuroXp}
              </span>
            </div>

            <div
              role="group"
              aria-label="Cognitive capacity mode"
              className="grid grid-cols-3 gap-2"
            >
              {(['heavy_fog', 'steady', 'clear'] as CapacityMode[]).map((mode) => {
                const selected = profile.capacityMode === mode;
                return (
                  <button
                    key={mode}
                    type="button"
                    onClick={() => onChangeCapacity(mode)}
                    aria-pressed={selected}
                    className={`px-2 sm:px-3 py-2 text-xs sm:text-sm font-semibold cyber-chamfer-sm transition-all whitespace-nowrap min-h-[42px] active:scale-[0.97] ${
                      selected
                        ? 'bg-[#FCEE0A] text-slate-950 shadow-[0_0_16px_rgba(252,238,10,0.3)]'
                        : 'bg-[#080B13]/85 text-slate-200 border border-slate-700/80 hover:border-cyan-400/60 hover:text-white backdrop-blur-sm'
                    }`}
                  >
                    {CAPACITY_MODES[mode].label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Bottom Mode-Matched Pacing Guidance */}
          <div className="relative z-10 p-4 sm:p-5 pt-2 space-y-1">
            <p className="font-mono text-xs font-semibold text-cyan-300 tracking-wide">
              Pacing Mode · {capacityInfo.label} · {capacityInfo.summary}
            </p>
            <p className="text-xs sm:text-sm text-slate-100 leading-relaxed">
              {capacityInfo.guidance}
            </p>
          </div>
        </div>
      </div>

      {/* 4-Sector Cycle Progress Strip (60 XP per sector fills the area for the cycle) */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5 sm:gap-4">
        {SECTOR_ORDER.map((sectorId, idx) => {
          const meta = SECTORS[sectorId];
          const totalSectorXp = sectorXpMap[sectorId];
          const sectorLevel = Math.floor(totalSectorXp / 100) + 1;
          const areaStatus = cycleProgress.areaProgress[sectorId];
          const displayXp = Math.min(areaStatus.targetXp, areaStatus.xp);

          return (
            <motion.div
              key={sectorId}
              data-testid={`sector-cycle-card-${sectorId}`}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.22, delay: idx * 0.04 }}
              className={`cyber-hud-panel cyber-chamfer-sm relative overflow-hidden p-3.5 sm:p-4 space-y-2 ${
                areaStatus.filled ? 'border-emerald-400/55' : ''
              }`}
            >
              <div
                aria-hidden="true"
                className={`absolute top-0 inset-x-0 h-[2px] opacity-80 ${
                  areaStatus.filled ? 'bg-emerald-400' : meta.barFill
                }`}
              />
              <div className="flex flex-wrap items-baseline justify-between gap-1">
                <h2 className={`text-sm font-bold whitespace-nowrap ${meta.accentText}`}>
                  {meta.label}
                </h2>
                <span className="text-[11px] font-mono text-slate-400 tabular-nums whitespace-nowrap">
                  Rank {sectorLevel}
                </span>
              </div>

              <div className="space-y-1">
                <div className="flex items-center justify-between gap-1 text-[11px] font-mono tabular-nums">
                  {areaStatus.filled ? (
                    <span className="text-emerald-300 font-bold flex items-center gap-1">
                      <Check className="w-3 h-3 stroke-[2.5]" />
                      Area Filled
                    </span>
                  ) : !areaStatus.hasCards ? (
                    <span className="text-slate-500">No active cards</span>
                  ) : (
                    <span className="text-slate-200">
                      Cycle {displayXp}/{areaStatus.targetXp} XP
                    </span>
                  )}
                  <span className="text-slate-500">{areaStatus.percent}%</span>
                </div>
                <div className="h-1.5 w-full bg-[#06070B] overflow-hidden">
                  <motion.div
                    className={`h-full ${areaStatus.filled ? 'bg-emerald-400' : meta.barFill}`}
                    initial={false}
                    animate={{ width: `${areaStatus.percent}%` }}
                    transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
                  />
                </div>
              </div>

              <p className="text-xs text-slate-400 leading-relaxed">{meta.shortDesc}</p>
            </motion.div>
          );
        })}
      </div>
    </section>
  );
}
