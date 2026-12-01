import { useState } from 'react';
import {
  ArrowRight,
  Check,
  ChevronDown,
  ChevronUp,
  Gift,
  Pin,
  Radio,
  Shuffle,
  SlidersHorizontal,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import {
  CYCLE_HAND_SIZE,
  filterAndSortQuests,
  isQuestRecommendedForCapacity,
  type CycleProgress,
} from '../game/rules';
import fixerPortraitImg from '../assets/images/photo_fixer_portrait_1795941599976.jpg';
import { JobEmblemThumb } from './JobGraphic';
import {
  SECTORS,
  type CapacityMode,
  type RecoveryQuest,
  type SectorId,
} from '../types/recovery';

interface QuestBoardProps {
  quests: RecoveryQuest[];
  pinnedQuestIds: string[];
  capacityMode: CapacityMode;
  cycleProgress: CycleProgress;
  pendingRewardClaim: boolean;
  rewardQuest: RecoveryQuest | null;
  cyclesCompleted: number;
  loading: boolean;
  onToggleStep: (quest: RecoveryQuest, stepIndex: number) => void;
  onAcceptMission: (quest: RecoveryQuest) => void;
  onRedrawHand: (sector?: SectorId) => void;
  onOpenSystem: () => void;
}

const FIXER_PORTRAIT_SRC = fixerPortraitImg;

const FIXER_BRIEFINGS: Record<CapacityMode, { handler: string; line: string }> = {
  heavy_fog: {
    handler: 'Fixer Mara · Low-Fog Channel',
    line: 'Up to 3 gigs drawn per sector. Two quick Low-Energy jobs fill an area, or hit Redraw for fresh choices.',
  },
  steady: {
    handler: 'Fixer Mara · Night City Dispatch',
    line: 'Three curated options per sector are on your board. Pick what fits your energy—60 XP fills any area for the cycle.',
  },
  clear: {
    handler: 'Fixer Mara · High-Clarity Window',
    line: 'Optics are sharp, choom. Knock out a Steady or Clear gig to fill an area in one shot, or mix two lighter wins.',
  },
};

const FILTER_TABS: Array<{ id: SectorId | 'all'; label: string }> = [
  { id: 'all', label: 'All' },
  { id: 'recovery', label: 'Recovery' },
  { id: 'organize', label: 'Organize' },
  { id: 'clean', label: 'Clean' },
  { id: 'systems', label: 'Systems' },
];

const ENERGY_LABELS: Record<RecoveryQuest['energyCost'], string> = {
  low: 'Low Energy',
  medium: 'Steady Energy',
  high: 'Clear Focus',
};

export function QuestBoard({
  quests,
  pinnedQuestIds,
  capacityMode,
  cycleProgress,
  pendingRewardClaim,
  rewardQuest,
  cyclesCompleted,
  loading,
  onToggleStep,
  onAcceptMission,
  onRedrawHand,
  onOpenSystem,
}: QuestBoardProps) {
  const [sectorFilter, setSectorFilter] = useState<SectorId | 'all'>('all');
  const [onlyRecommended, setOnlyRecommended] = useState(false);
  const [expandedIds, setExpandedIds] = useState<Record<string, boolean>>({});
  const [fixerImgError, setFixerImgError] = useState(false);

  const pinnedSet = new Set(pinnedQuestIds);
  const visibleQuests = filterAndSortQuests(
    quests,
    sectorFilter,
    capacityMode,
    onlyRecommended
  );

  const briefing = FIXER_BRIEFINGS[capacityMode];
  const selectedSectorStatus =
    sectorFilter !== 'all' ? cycleProgress.areaProgress[sectorFilter] : null;

  function toggleExpand(id: string) {
    setExpandedIds((prev) => ({ ...prev, [id]: !prev[id] }));
  }

  return (
    <section aria-label="Recovery Jobs" className="space-y-4">
      {/* Cyberpunk Fixer Dispatch & Select Job Header */}
      <div className="cyber-hud-panel cyber-chamfer-tr p-4 sm:p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="space-y-1 shrink-0">
          <p className="font-mono text-xs uppercase tracking-[0.18em] text-cyan-300 flex items-center gap-1.5">
            <Radio className="w-3.5 h-3.5 text-[#FCEE0A]" />
            Fixer Dispatch · {CYCLE_HAND_SIZE} Options Per Area
          </p>
          <h2
            className="font-display text-2xl sm:text-3xl font-bold uppercase tracking-wide text-[#FCEE0A]"
            style={{ textShadow: '2px 2px 0px rgba(255, 0, 60, 0.7)' }}
          >
            Select Job
          </h2>
        </div>

        {/* Fixer Handler Roleplay Comms */}
        <div className="flex items-center gap-3.5 md:max-w-xl bg-[#070A12]/90 border border-cyan-500/25 cyber-chamfer-sm p-3">
          {!fixerImgError ? (
            <img
              src={FIXER_PORTRAIT_SRC}
              alt="Fixer Mara Night City job handler"
              referrerPolicy="no-referrer"
              onError={() => setFixerImgError(true)}
              className="w-12 h-12 sm:w-14 sm:h-14 cyber-chamfer-sm object-cover cyber-fixer-ring shrink-0"
            />
          ) : (
            <div
              aria-hidden="true"
              className="w-12 h-12 sm:w-14 sm:h-14 cyber-chamfer-sm bg-gradient-to-br from-cyan-500/25 to-[#FCEE0A]/20 border border-[#FCEE0A]/50 flex items-center justify-center font-display text-sm font-bold text-[#FCEE0A] shrink-0"
            >
              FM
            </div>
          )}
          <div className="min-w-0 space-y-0.5">
            <p className="font-mono text-[11px] font-semibold uppercase tracking-wider text-cyan-300 sm:truncate">
              {briefing.handler}
            </p>
            <p className="text-xs sm:text-sm text-slate-200 leading-snug">
              “{briefing.line}”
            </p>
          </div>
        </div>
      </div>

      {/* Post-Cycle Reward Gate: ONLY Card Active Until Claimed */}
      {!loading && pendingRewardClaim && rewardQuest ? (
        <div className="space-y-4">
          <div className="cyber-hud-panel cyber-chamfer border-emerald-400/60 p-5 sm:p-6 space-y-2 bg-gradient-to-br from-emerald-500/12 via-[#090D16] to-[#FCEE0A]/10">
            <p className="font-mono text-xs uppercase tracking-[0.18em] text-emerald-300 flex items-center gap-2 font-bold">
              <Gift className="w-4 h-4 text-[#FCEE0A]" />
              Cycle #{cyclesCompleted + 1} Complete · Reward Unlocked
            </p>
            <h3 className="font-display text-xl sm:text-2xl font-bold text-[#FCEE0A]">
              Claim Your Reward to Deal the Next Cycle
            </h3>
            <p className="text-sm text-slate-200 max-w-2xl leading-relaxed">
              All {cycleProgress.total} recovery areas are filled. Step away, enjoy your real-world
              reward below, then accept and confirm this card to bank +50 Bonus XP and deal Cycle #
              {cyclesCompleted + 2}.
            </p>
          </div>

          <motion.article
            key={rewardQuest.id}
            data-testid="cycle-reward-quest-card"
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            className="cyber-hud-panel cyber-chamfer-tr border-[#FCEE0A]/75 p-5 sm:p-7 flex flex-col justify-between gap-5 relative overflow-hidden max-w-2xl mx-auto shadow-[0_0_30px_rgba(252,238,10,0.14)]"
          >
            <div
              aria-hidden="true"
              className="absolute top-0 inset-x-0 h-[3px] bg-gradient-to-r from-emerald-400 via-[#FCEE0A] to-cyan-400"
            />

            <div className="space-y-3">
              <div className="flex flex-wrap items-center gap-2 text-xs text-slate-300 tabular-nums">
                <span className="font-semibold text-[#FCEE0A] flex items-center gap-1.5">
                  <Gift className="w-3.5 h-3.5" />
                  Cycle Reward Card
                </span>
                <span aria-hidden="true">·</span>
                <span>{rewardQuest.estimatedMinutes} min pause</span>
                <span aria-hidden="true">·</span>
                <span className="font-mono font-bold text-emerald-300">
                  +{rewardQuest.xpReward} Bonus XP
                </span>
              </div>

              <div className="flex items-start gap-3.5">
                <JobEmblemThumb quest={rewardQuest} size="md" />
                <div className="space-y-1 min-w-0">
                  <h3 className="text-xl sm:text-2xl font-bold text-slate-50 leading-snug">
                    {rewardQuest.title}
                  </h3>
                  {rewardQuest.notes && (
                    <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
                      {rewardQuest.notes}
                    </p>
                  )}
                </div>
              </div>

              <div className="pt-3 border-t border-cyan-500/20 space-y-1">
                <p className="text-xs font-mono text-slate-400 tabular-nums pb-1">
                  Reward Ritual ({rewardQuest.completedStepIndices.length}/{rewardQuest.steps.length})
                </p>
                <ul className="divide-y divide-slate-800/60">
                  {rewardQuest.steps.map((stepText, stepIdx) => {
                    const checked = rewardQuest.completedStepIndices.includes(stepIdx);
                    return (
                      <li key={stepIdx}>
                        <button
                          type="button"
                          onClick={() => onToggleStep(rewardQuest, stepIdx)}
                          aria-pressed={checked}
                          className="w-full py-2.5 text-left flex items-start gap-3 text-sm hover:text-cyan-200 transition-colors min-h-[46px]"
                        >
                          <span
                            aria-hidden="true"
                            className={`mt-0.5 w-5 h-5 border flex items-center justify-center shrink-0 transition-colors ${
                              checked
                                ? 'bg-emerald-400 border-emerald-300 text-slate-950'
                                : 'border-[#FCEE0A]/60 bg-[#06070B]'
                            }`}
                          >
                            {checked && <Check className="w-3.5 h-3.5 stroke-[2.5]" />}
                          </span>
                          <span className={checked ? 'line-through text-slate-500' : 'text-slate-100'}>
                            {stepText}
                          </span>
                        </button>
                      </li>
                    );
                  })}
                </ul>
              </div>
            </div>

            <div className="pt-3 border-t border-cyan-500/20 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <span className="text-xs font-mono text-emerald-300">
                Only active card until claimed
              </span>
              <button
                type="button"
                data-testid="accept-cycle-reward-btn"
                onClick={() => onAcceptMission(rewardQuest)}
                className="px-6 py-3 text-sm font-bold bg-[#FCEE0A] text-slate-950 cyber-chamfer-sm hover:bg-yellow-300 active:scale-[0.97] transition-all flex items-center justify-center gap-2 whitespace-nowrap min-h-[46px] shadow-[0_0_20px_rgba(252,238,10,0.28)]"
              >
                <Gift className="w-4 h-4" />
                <span>Accept Reward (+{rewardQuest.xpReward} XP)</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </motion.article>
        </div>
      ) : (
        <>
          {/* Clean Wrapping Filter Toolbar (Zero Horizontal Scrollbars) */}
          <div className="cyber-hud-panel cyber-chamfer-sm p-2.5 flex flex-col lg:flex-row lg:items-center justify-between gap-2.5">
            <div
              role="tablist"
              aria-label="Job sector filter tabs"
              className="grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-1.5"
            >
              {FILTER_TABS.map((tab) => {
                const active = sectorFilter === tab.id;
                const areaFilled =
                  tab.id !== 'all' && cycleProgress.areaProgress[tab.id]?.filled;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => setSectorFilter(tab.id)}
                    className={`px-3 py-2 text-xs sm:text-sm font-semibold cyber-chamfer-sm transition-all whitespace-nowrap min-h-[40px] flex items-center justify-center gap-1.5 active:scale-[0.97] ${
                      tab.id === 'all' ? 'col-span-2 sm:col-span-1' : ''
                    } ${
                      active
                        ? 'bg-[#FCEE0A] text-slate-950 shadow-[0_0_12px_rgba(252,238,10,0.2)]'
                        : 'bg-[#080B13] border border-slate-800/80 text-slate-300 hover:text-slate-100 hover:border-cyan-500/40'
                    }`}
                  >
                    <span>{tab.label}</span>
                    {areaFilled && (
                      <Check
                        className={`w-3.5 h-3.5 stroke-[2.5] ${
                          active ? 'text-slate-950' : 'text-emerald-400'
                        }`}
                      />
                    )}
                  </button>
                );
              })}
            </div>

        <div className="grid grid-cols-2 sm:flex items-center justify-between lg:justify-end gap-2 pt-2 lg:pt-0 border-t lg:border-t-0 lg:border-l border-cyan-500/20 lg:pl-3 shrink-0">
          <button
            type="button"
            onClick={() => onRedrawHand(sectorFilter === 'all' ? undefined : sectorFilter)}
            className="px-3 py-2 text-xs font-semibold bg-[#080B13] border border-cyan-500/35 text-cyan-200 hover:border-[#FCEE0A]/60 hover:text-[#FCEE0A] cyber-chamfer-sm transition-colors whitespace-nowrap min-h-[40px] flex items-center justify-center gap-1.5"
          >
            <Shuffle className="w-3.5 h-3.5 shrink-0" />
            {sectorFilter === 'all' ? 'Redraw Hand' : `Redraw ${SECTORS[sectorFilter].label}`}
          </button>

          <button
            type="button"
            aria-pressed={onlyRecommended}
            onClick={() => setOnlyRecommended((prev) => !prev)}
            className={`px-3 py-2 text-xs font-semibold cyber-chamfer-sm border transition-colors whitespace-nowrap min-h-[40px] flex items-center justify-center gap-2 ${
              onlyRecommended
                ? 'bg-emerald-500/20 text-emerald-300 border-emerald-400/60'
                : 'bg-[#080B13] text-slate-300 border-slate-800 hover:border-cyan-500/45'
            }`}
          >
            <span
              aria-hidden="true"
              className={`w-2 h-2 rounded-full shrink-0 ${
                onlyRecommended ? 'bg-emerald-400' : 'bg-slate-600'
              }`}
            />
            {onlyRecommended ? 'Capacity Matched' : 'Match My Capacity'}
          </button>
        </div>
      </div>

      {/* Focused Sector Cycle Filled Notice */}
      {selectedSectorStatus?.filled && (
        <div className="px-4 py-3 bg-emerald-500/12 border border-emerald-400/45 cyber-chamfer-sm flex flex-wrap items-center justify-between gap-2 text-xs text-emerald-200">
          <span className="flex items-center gap-2 font-medium">
            <Check className="w-4 h-4 text-emerald-400 shrink-0" />
            <span>
              <strong>{SECTORS[sectorFilter as SectorId].label}</strong> cycle target reached (
              {selectedSectorStatus.xp}/{selectedSectorStatus.targetXp} XP). Move on to another
              area or keep running bonus gigs here.
            </span>
          </span>
          <button
            type="button"
            onClick={() => setSectorFilter('all')}
            className="font-mono text-[11px] font-bold text-[#FCEE0A] hover:underline shrink-0"
          >
            View All Areas
          </button>
        </div>
      )}

      {/* Loading skeleton */}
      {loading && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {[1, 2, 3, 4].map((n) => (
            <div
              key={n}
              className="h-40 cyber-hud-panel cyber-chamfer-tr animate-pulse"
            />
          ))}
        </div>
      )}

      {/* Empty state */}
      {!loading && visibleQuests.length === 0 && (
        <div className="cyber-hud-panel cyber-chamfer p-8 text-center space-y-3">
          <h3 className="text-lg font-semibold text-slate-100">
            No jobs match this filter
          </h3>
          <p className="text-sm text-slate-400 max-w-md mx-auto">
            Show all capacity levels, redraw fresh options, or manage your job cards inside System.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
            {onlyRecommended && (
              <button
                type="button"
                onClick={() => setOnlyRecommended(false)}
                className="px-4 py-2.5 text-xs font-medium bg-[#161D2E] text-slate-200 border border-slate-700 cyber-chamfer-sm hover:bg-slate-800 transition-colors min-h-[44px]"
              >
                Show All Jobs
              </button>
            )}
            <button
              type="button"
              onClick={onOpenSystem}
              className="px-4 py-2.5 text-xs font-bold bg-[#FCEE0A] text-slate-950 cyber-chamfer-sm hover:bg-yellow-300 transition-colors flex items-center gap-1.5 min-h-[44px]"
            >
              <SlidersHorizontal className="w-3.5 h-3.5" />
              Manage Deck in System
            </button>
          </div>
        </div>
      )}

      {/* Job Cards Grid */}
      {!loading && visibleQuests.length > 0 && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <AnimatePresence initial={false}>
            {visibleQuests.map((quest, idx) => {
              const sectorMeta = SECTORS[quest.sector];
              const recommended = isQuestRecommendedForCapacity(quest, capacityMode);
              const stepsDone = quest.completedStepIndices.length;
              const totalSteps = quest.steps.length;
              const isExpanded = expandedIds[quest.id] ?? !quest.completed;
              const isPinned = pinnedSet.has(quest.id);
              const sectorFilled = cycleProgress.areaProgress[quest.sector]?.filled;

              return (
                <motion.article
                  layout
                  key={quest.id}
                  data-testid={`quest-card-${quest.id}`}
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.96 }}
                  transition={{
                    duration: 0.22,
                    delay: Math.min(idx * 0.03, 0.2),
                    ease: [0.16, 1, 0.3, 1],
                  }}
                  className={`cyber-hud-panel cyber-card-hover cyber-chamfer-tr p-5 flex flex-col justify-between gap-4 relative overflow-hidden ${
                    quest.completed
                      ? 'opacity-75 border-emerald-500/35'
                      : recommended
                        ? 'hover:border-[#FCEE0A]/65'
                        : 'opacity-90'
                  }`}
                >
                  {/* Subtle sector color top energy trace */}
                  <div
                    aria-hidden="true"
                    className={`absolute top-0 inset-x-0 h-[2px] opacity-75 ${sectorMeta.barFill}`}
                  />

                  <div className="space-y-3">
                    {/* Unboxed typographic metadata (no trash button on Deck) */}
                    <div className="flex flex-wrap items-center gap-2 text-xs text-slate-400 tabular-nums">
                      <span className={`font-semibold ${sectorMeta.accentText}`}>
                        {sectorMeta.label}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>{ENERGY_LABELS[quest.energyCost]}</span>
                      <span aria-hidden="true">·</span>
                      <span>{quest.estimatedMinutes} min</span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono font-semibold text-[#FCEE0A]">
                        +{quest.xpReward} XP
                      </span>
                      {isPinned && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="text-cyan-300 flex items-center gap-1">
                            <Pin className="w-3 h-3" />
                            Pinned
                          </span>
                        </>
                      )}
                      {sectorFilled && !quest.completed && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="text-emerald-300">Area Done (Bonus)</span>
                        </>
                      )}
                    </div>

                    {/* Task Icon, Title & Notes */}
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-start gap-3.5 min-w-0">
                        <JobEmblemThumb quest={quest} size="md" />
                        <div className="space-y-1 min-w-0">
                          <h3
                            className={`text-lg font-bold leading-snug ${
                              quest.completed ? 'line-through text-slate-400' : 'text-slate-50'
                            }`}
                          >
                            {quest.title}
                          </h3>
                          {quest.notes && (
                            <p className="text-xs text-slate-400 leading-relaxed">{quest.notes}</p>
                          )}
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() => toggleExpand(quest.id)}
                        aria-expanded={isExpanded}
                        aria-label={`${isExpanded ? 'Collapse' : 'Expand'} steps for '${quest.title}'`}
                        className="p-2 text-slate-400 hover:text-[#FCEE0A] hover:bg-[#161D2E] shrink-0 min-h-[40px] min-w-[40px] flex items-center justify-center"
                      >
                        {isExpanded ? (
                          <ChevronUp className="w-4 h-4" />
                        ) : (
                          <ChevronDown className="w-4 h-4" />
                        )}
                      </button>
                    </div>

                    {/* Micro-steps */}
                    {isExpanded && totalSteps > 0 && (
                      <div className="pt-2.5 border-t border-cyan-500/15 space-y-1">
                        <p className="text-xs font-mono text-slate-400 tabular-nums pb-1">
                          Job Steps ({stepsDone}/{totalSteps})
                        </p>
                        <ul className="divide-y divide-slate-800/60">
                          {quest.steps.map((stepText, stepIdx) => {
                            const checked = quest.completedStepIndices.includes(stepIdx);
                            return (
                              <li key={stepIdx}>
                                <button
                                  type="button"
                                  onClick={() => onToggleStep(quest, stepIdx)}
                                  aria-pressed={checked}
                                  className="w-full py-2.5 text-left flex items-start gap-3 text-sm hover:text-cyan-200 transition-colors min-h-[46px] active:scale-[0.99]"
                                >
                                  <motion.span
                                    aria-hidden="true"
                                    animate={{ scale: checked ? [1, 1.2, 1] : 1 }}
                                    transition={{ duration: 0.18 }}
                                    className={`mt-0.5 w-5 h-5 border flex items-center justify-center shrink-0 transition-colors ${
                                      checked
                                        ? 'bg-emerald-400 border-emerald-300 text-slate-950'
                                        : 'border-cyan-500/45 bg-[#06070B]'
                                    }`}
                                  >
                                    {checked && <Check className="w-3.5 h-3.5 stroke-[2.5]" />}
                                  </motion.span>
                                  <span
                                    className={
                                      checked ? 'line-through text-slate-500' : 'text-slate-200'
                                    }
                                  >
                                    {stepText}
                                  </span>
                                </button>
                              </li>
                            );
                          })}
                        </ul>
                      </div>
                    )}
                  </div>

                  {/* Single Primary Card Action */}
                  <div className="pt-3 border-t border-cyan-500/15 flex items-center justify-between gap-3">
                    <span className="text-[11px] font-mono text-slate-500">
                      {quest.completed ? 'Verified in cycle' : 'Checkboxes track only'}
                    </span>
                    <button
                      type="button"
                      onClick={() => onAcceptMission(quest)}
                      className={`px-5 py-2.5 text-xs sm:text-sm font-bold cyber-chamfer-sm transition-all flex items-center justify-center gap-2 whitespace-nowrap min-h-[44px] active:scale-[0.97] ${
                        quest.completed
                          ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-400/50 hover:bg-emerald-500/30'
                          : 'bg-[#FCEE0A] text-slate-950 hover:bg-yellow-300 shadow-[0_0_16px_rgba(252,238,10,0.2)]'
                      }`}
                    >
                      <span>{quest.completed ? 'Reopen Job' : 'Accept Job'}</span>
                      <ArrowRight className="w-4 h-4" />
                    </button>
                  </div>
                </motion.article>
              );
            })}
          </AnimatePresence>
        </div>
      )}
        </>
      )}
    </section>
  );
}
