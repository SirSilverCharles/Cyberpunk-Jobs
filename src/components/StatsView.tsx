import { useState } from 'react';
import { Award, BarChart3, Cpu, Flame, Gift, Layers } from 'lucide-react';
import { motion } from 'motion/react';
import {
  calculateLevel,
  computeDeckStats,
  getCyberwareLoadout,
  type CycleProgress,
} from '../game/rules';
import statsCyberwareImg from '../assets/images/photo_stats_cyberware_1795941602119.jpg';
import {
  CAPACITY_MODES,
  SECTORS,
  type DailyLog,
  type RecoveryQuest,
  type SectorId,
  type UserProfile,
} from '../types/recovery';

interface StatsViewProps {
  profile: UserProfile;
  quests: RecoveryQuest[];
  hiddenQuestIds: string[];
  allLogs: DailyLog[];
  cyclesCompleted: number;
  cyclesCompletedToday: number;
  cycleProgress: CycleProgress;
  rewardText: string;
}

const SECTOR_ORDER: SectorId[] = ['recovery', 'organize', 'clean', 'systems'];
const CYBERWARE_ART_SRC = statsCyberwareImg;

const SOURCE_LABELS: Record<SectorId | 'neuro', string> = {
  recovery: 'Recovery XP',
  organize: 'Organize XP',
  clean: 'Clean XP',
  systems: 'Build Systems XP',
  neuro: 'Neuro Lab XP',
};

export function StatsView({
  profile,
  quests,
  hiddenQuestIds,
  allLogs,
  cyclesCompleted,
  cyclesCompletedToday,
  cycleProgress,
  rewardText,
}: StatsViewProps) {
  const [rigImgError, setRigImgError] = useState(false);

  const levelInfo = calculateLevel(profile.xp);
  const deckStats = computeDeckStats(quests, allLogs, hiddenQuestIds);
  const milestones = getCyberwareLoadout(profile);

  const sectorXpMap: Record<SectorId, number> = {
    recovery: profile.recoveryXp,
    organize: profile.organizeXp,
    clean: profile.cleanXp,
    systems: profile.systemsXp,
  };

  const recentLogs = [...allLogs]
    .sort((a, b) => b.date.localeCompare(a.date))
    .slice(0, 7);

  return (
    <section aria-label="Recovery Stats and Progression" className="space-y-6">
      {/* Header */}
      <div className="cyber-hud-panel cyber-chamfer p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <BarChart3 className="w-5 h-5 text-[#FCEE0A]" />
            <h2 className="text-xl sm:text-2xl font-bold text-slate-50">
              Runner Stats & Progression
            </h2>
          </div>
          <p className="text-sm text-slate-300">
            Track your Street Cred rank, completed cycles, active job deck coverage, and sector growth.
          </p>
        </div>

        <div className="text-left sm:text-right font-mono tabular-nums shrink-0">
          <p className="text-xs text-cyan-300">Street Cred {levelInfo.level}</p>
          <p className="text-lg font-bold text-[#FCEE0A]">{levelInfo.title}</p>
        </div>
      </div>

      {/* Primary KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <div className="cyber-hud-panel cyber-chamfer-sm p-4 flex flex-col justify-between gap-2">
          <div className="flex items-center gap-1.5 text-xs text-slate-400">
            <Award className="w-3.5 h-3.5 text-[#FCEE0A] shrink-0" />
            <span>Total Cred XP</span>
          </div>
          <p className="text-2xl font-mono font-bold text-[#FCEE0A] tabular-nums">
            {profile.xp}
          </p>
          <p className="text-xs text-slate-400 tabular-nums">
            {levelInfo.currentLevelXp}/{levelInfo.nextLevelXp} XP to Rank {levelInfo.level + 1}
          </p>
        </div>

        <div className="cyber-hud-panel cyber-chamfer-sm p-4 flex flex-col justify-between gap-2">
          <div className="flex items-center gap-1.5 text-xs text-slate-400">
            <Flame className="w-3.5 h-3.5 text-amber-400 shrink-0" />
            <span>Active Streak</span>
          </div>
          <p className="text-2xl font-mono font-bold text-slate-50 tabular-nums">
            {profile.streakDays}d
          </p>
          <p className="text-xs text-slate-400">
            {profile.lastActiveDate ? `Last active ${profile.lastActiveDate}` : 'Ready for day 1'}
          </p>
        </div>

        <div className="cyber-hud-panel cyber-chamfer-sm p-4 flex flex-col justify-between gap-2">
          <div className="flex items-center gap-1.5 text-xs text-slate-400">
            <Gift className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
            <span>Cycles Cleared</span>
          </div>
          <p className="text-2xl font-mono font-bold text-emerald-300 tabular-nums">
            {cyclesCompleted}
          </p>
          <p className="text-xs text-slate-400 tabular-nums" title={rewardText}>
            {cyclesCompletedToday} today · {cycleProgress.completed}/{cycleProgress.total} areas
          </p>
        </div>

        <div className="cyber-hud-panel cyber-chamfer-sm p-4 flex flex-col justify-between gap-2">
          <div className="flex items-center gap-1.5 text-xs text-slate-400">
            <Layers className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
            <span>Deck & Neuro Lab</span>
          </div>
          <p className="text-2xl font-mono font-bold text-cyan-300 tabular-nums">
            {deckStats.activeDeckCards}
            <span className="text-sm text-slate-400 font-normal"> jobs</span>
          </p>
          <p className="text-xs text-slate-400 tabular-nums">
            {deckStats.hiddenDeckCards} hidden · {profile.neuroXp} Neuro XP
          </p>
        </div>
      </div>

      {/* Sector Breakdown */}
      <div className="cyber-hud-panel cyber-chamfer p-5 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-cyan-500/20 pb-3">
          <h3 className="text-base sm:text-lg font-bold text-slate-50">Sector Breakdown</h3>
          <span className="text-xs font-mono text-slate-400 tabular-nums">
            {deckStats.completedCards}/{deckStats.activeDeckCards} active job cards cleared
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {SECTOR_ORDER.map((sectorId) => {
            const meta = SECTORS[sectorId];
            const xpVal = sectorXpMap[sectorId];
            const rank = Math.floor(xpVal / 100) + 1;
            const pct = xpVal % 100;
            const counts = deckStats.sectorCounts[sectorId];

            return (
              <div
                key={sectorId}
                className="p-4 bg-[#070A12] border border-slate-800 cyber-chamfer-sm space-y-2.5"
              >
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <span className={`text-sm font-bold ${meta.accentText}`}>{meta.label}</span>
                  <span className="text-xs font-mono text-slate-300 tabular-nums">
                    Rank {rank} · {xpVal} XP · {counts.completed}/{counts.total} done
                  </span>
                </div>
                <div className="h-2 w-full bg-[#06070B] border border-slate-800 overflow-hidden">
                  <motion.div
                    className={`h-full ${meta.barFill}`}
                    initial={false}
                    animate={{ width: `${pct}%` }}
                    transition={{ duration: 0.3 }}
                  />
                </div>
                <p className="text-xs text-slate-400 leading-relaxed">{meta.shortDesc}</p>
              </div>
            );
          })}
        </div>
      </div>

      {/* Progression Milestones Showcase with Ripperdoc Cyberware Key Art */}
      <div className="cyber-hud-panel cyber-chamfer overflow-hidden">
        <div className="relative p-5 sm:p-6 border-b border-cyan-500/20">
          {!rigImgError && (
            <div aria-hidden="true" className="pointer-events-none absolute inset-0 z-0">
              <img
                src={CYBERWARE_ART_SRC}
                alt=""
                referrerPolicy="no-referrer"
                onError={() => setRigImgError(true)}
                className="w-full h-full object-cover opacity-55"
              />
              <div className="absolute inset-0 bg-gradient-to-r from-[#06070B]/95 via-[#06070B]/85 to-[#06070B]/60" />
            </div>
          )}
          <div className="relative z-10 space-y-1 max-w-2xl">
            <div className="flex items-center gap-2">
              <Cpu className="w-4 h-4 text-[#FCEE0A]" />
              <span className="font-mono text-[11px] uppercase tracking-[0.16em] text-cyan-300">
                Ripperdoc Neural Rig
              </span>
            </div>
            <h3 className="text-lg sm:text-xl font-bold text-slate-50">
              Progression Milestones (Cyberware Upgrades)
            </h3>
            <p className="text-xs sm:text-sm text-slate-200 leading-relaxed">
              Cosmetic neural implants that automatically upgrade as you earn XP in each sector
              (30 XP → Mk.I, 100 XP → Mk.II, 220 XP → Iconic Chrome).
            </p>
          </div>
        </div>

        <div className="p-5 sm:p-6 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {milestones.map((item) => (
            <div
              key={item.id}
              className="p-4 bg-[#070A12] border border-cyan-500/20 cyber-chamfer-sm space-y-2"
            >
              <div className="flex items-center justify-between gap-2 text-xs font-mono tabular-nums">
                <span className={item.tier > 0 ? 'font-bold text-[#FCEE0A]' : 'text-slate-500'}>
                  {item.tierLabel}
                </span>
                <span className="text-cyan-300">{SOURCE_LABELS[item.sector]}</span>
              </div>
              <p className="text-sm font-bold text-slate-100">{item.name}</p>
              <p className="text-xs text-slate-400 leading-relaxed">{item.perk}</p>
              <div className="h-1.5 w-full bg-[#06070B] overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-cyan-400 to-[#FCEE0A] transition-all duration-300"
                  style={{ width: `${item.progressPercent}%` }}
                />
              </div>
              <p className="text-[11px] font-mono text-slate-400 tabular-nums">
                {item.tier === 3
                  ? `Max tier reached (${item.xp} XP)`
                  : `${item.xp} / ${item.nextTierXp} XP to next tier`}
              </p>
            </div>
          ))}
        </div>
      </div>

      {/* Neuro Lab & Activity History */}
      {recentLogs.length > 0 && (
        <div className="cyber-hud-panel cyber-chamfer p-5 sm:p-6 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-base font-bold text-slate-50">Recent Neuro Lab Activity</h3>
            <span className="text-xs font-mono text-cyan-300 tabular-nums">
              {deckStats.totalNeuroWarmups} total Neuro Lab drills completed
            </span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead>
                <tr className="border-b border-cyan-500/20 text-slate-400">
                  <th className="py-2 font-medium">Date</th>
                  <th className="py-2 font-medium">Capacity Mode</th>
                  <th className="py-2 font-medium text-right">Neuro Drills</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60 tabular-nums">
                {recentLogs.map((row) => (
                  <tr key={row.date} className="text-slate-200">
                    <td className="py-2.5 font-mono">{row.date}</td>
                    <td className="py-2.5">
                      {CAPACITY_MODES[row.fogLevel]?.label ?? row.fogLevel}
                    </td>
                    <td className="py-2.5 text-right font-mono text-[#FCEE0A]">
                      {row.neuroSprintsCompleted}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </section>
  );
}
