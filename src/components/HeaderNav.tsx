import { useEffect, useRef, useState, type FormEvent } from 'react';
import {
  BarChart3,
  Check,
  Cpu,
  Gift,
  LayoutGrid,
  RotateCcw,
  SlidersHorizontal,
  X,
} from 'lucide-react';
import type { CycleProgress } from '../game/rules';
import { SECTORS, type AppView, type SectorId } from '../types/recovery';

interface HeaderNavProps {
  activeView: AppView;
  onSelectView: (view: AppView) => void;
  cycleProgress: CycleProgress;
  cyclesCompleted: number;
  pendingRewardClaim: boolean;
  rewardText: string;
  onUpdateReward: (nextReward: string) => void;
  onManualResetCycle: () => void;
}

const NAV_ITEMS: Array<{
  id: AppView;
  label: string;
  mobileLabel: string;
  Icon: typeof LayoutGrid;
}> = [
  { id: 'deck', label: 'Deck', mobileLabel: 'Deck', Icon: LayoutGrid },
  { id: 'neurolab', label: 'Neuro Lab', mobileLabel: 'Neuro Lab', Icon: Cpu },
  { id: 'stats', label: 'Stats', mobileLabel: 'Stats', Icon: BarChart3 },
  { id: 'system', label: 'System', mobileLabel: 'System', Icon: SlidersHorizontal },
];

const REWARD_PRESETS = [
  'Eat a piece of chocolate',
  'Warm tea or coffee',
  '15-min guilt-free break',
  'Short walk outside',
];

const SECTOR_ORDER: SectorId[] = ['recovery', 'organize', 'clean', 'systems'];

export function HeaderNav({
  activeView,
  onSelectView,
  cycleProgress,
  cyclesCompleted,
  pendingRewardClaim,
  rewardText,
  onUpdateReward,
  onManualResetCycle,
}: HeaderNavProps) {
  const [rewardOpen, setRewardOpen] = useState(false);
  const [draft, setDraft] = useState(rewardText);
  const popoverRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    setDraft(rewardText);
  }, [rewardText]);

  useEffect(() => {
    if (!rewardOpen) return;
    function handleKey(e: KeyboardEvent) {
      if (e.key === 'Escape') setRewardOpen(false);
    }
    function handleClickOutside(e: MouseEvent) {
      if (popoverRef.current && !popoverRef.current.contains(e.target as Node)) {
        setRewardOpen(false);
      }
    }
    window.addEventListener('keydown', handleKey);
    window.addEventListener('mousedown', handleClickOutside);
    return () => {
      window.removeEventListener('keydown', handleKey);
      window.removeEventListener('mousedown', handleClickOutside);
    };
  }, [rewardOpen]);

  function handleSaveReward(e: FormEvent) {
    e.preventDefault();
    const cleaned = draft.trim().slice(0, 80);
    if (cleaned) {
      onUpdateReward(cleaned);
    }
    setRewardOpen(false);
  }

  return (
    <>
      <header className="sticky top-0 z-30 border-b border-cyan-500/25 bg-[#06070B]/94 backdrop-blur-md">
        <div className="max-w-[1200px] mx-auto px-3.5 sm:px-6 h-14 md:h-16 flex items-center justify-between gap-3 md:gap-8">
          <a
            href="#top"
            onClick={(e) => {
              e.preventDefault();
              onSelectView('deck');
            }}
            className="font-display text-lg md:text-xl font-bold tracking-wider text-[#FCEE0A] whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-[#FCEE0A] rounded"
            style={{ textShadow: '2px 2px 0px rgba(255, 0, 60, 0.7)' }}
          >
            NeuroGrid
          </a>

          <nav aria-label="Primary sections" className="hidden md:flex items-center gap-7">
            {NAV_ITEMS.map((item) => {
              const isActive = activeView === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onSelectView(item.id)}
                  aria-current={isActive ? 'page' : undefined}
                  className={`py-2 text-sm font-semibold whitespace-nowrap shrink-0 transition-colors border-b-2 focus-visible:outline-2 focus-visible:outline-cyan-400 ${
                    isActive
                      ? 'text-[#FCEE0A] border-[#FCEE0A]'
                      : 'text-slate-400 border-transparent hover:text-slate-100'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </nav>

          {/* Self-Contained Always-Visible Cycle Reward HUD with Embedded Area Progress Bar */}
          <div ref={popoverRef} className="relative flex items-center justify-end flex-1 md:flex-none min-w-0">
            <button
              type="button"
              onClick={() => setRewardOpen((prev) => !prev)}
              aria-expanded={rewardOpen}
              aria-label={`Cycle Reward: ${rewardText} (${cycleProgress.completed} of ${cycleProgress.total} areas filled)`}
              className={`relative overflow-hidden flex flex-col justify-center px-3 pt-1.5 pb-2 min-h-[44px] w-full max-w-[215px] min-w-0 sm:w-[290px] sm:max-w-none bg-[#0B101B] border cyber-chamfer-sm transition-colors text-left ${
                pendingRewardClaim
                  ? 'border-emerald-400 shadow-[0_0_16px_rgba(16,185,129,0.28)]'
                  : 'border-[#FCEE0A]/50 hover:border-[#FCEE0A]'
              }`}
            >
              <div className="flex items-center justify-between gap-2 w-full">
                <span className="flex items-center gap-1.5 text-[10px] font-mono font-bold uppercase tracking-wider text-[#FCEE0A]">
                  <Gift className="w-3 h-3 shrink-0" />
                  {pendingRewardClaim ? 'Reward Ready!' : 'Cycle Reward'}
                </span>
                <span
                  className={`font-mono text-[11px] font-bold tabular-nums shrink-0 ${
                    pendingRewardClaim ? 'text-emerald-300' : 'text-cyan-300'
                  }`}
                >
                  {cycleProgress.completed}/{cycleProgress.total}
                  <span className="hidden sm:inline"> Areas</span>
                </span>
              </div>
              <span className="text-xs font-medium text-slate-100 truncate w-full mt-0.5 leading-tight">
                {rewardText}
              </span>

              {/* Progress bar directly inside the Cycle Reward widget */}
              <div
                role="progressbar"
                aria-valuenow={cycleProgress.percent}
                aria-valuemin={0}
                aria-valuemax={100}
                aria-label="Cycle reward progress"
                className="absolute bottom-0 inset-x-0 h-[3px] bg-[#06070B] overflow-hidden"
              >
                <div
                  className="h-full bg-gradient-to-r from-cyan-400 via-[#FCEE0A] to-emerald-400 transition-all duration-300"
                  style={{ width: `${cycleProgress.percent}%` }}
                />
              </div>
            </button>

            {rewardOpen && (
              <div
                role="dialog"
                aria-label="Cycle reward editor"
                className="absolute right-0 top-[calc(100%+8px)] w-[min(340px,calc(100vw-1.5rem))] sm:w-[360px] bg-[#0B101B] border border-cyan-500/40 shadow-[0_20px_50px_rgba(0,0,0,0.92)] cyber-chamfer p-4 space-y-3 z-50"
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-[#FCEE0A] tabular-nums">
                      Cycle #{cyclesCompleted + 1} · {cycleProgress.completed}/{cycleProgress.total} areas filled
                    </p>
                    <p className="text-[11px] text-slate-400">
                      {pendingRewardClaim
                        ? 'Cycle complete! Accept and confirm the Reward Card on your Deck to deal the next cycle.'
                        : `Fill ${cycleProgress.remaining} more area${cycleProgress.remaining === 1 ? '' : 's'} (${cycleProgress.areaTargetXp} XP each) to unlock your reward`}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setRewardOpen(false)}
                    aria-label="Close reward editor"
                    className="p-1.5 text-slate-400 hover:text-slate-100 min-h-[36px] min-w-[36px] flex items-center justify-center"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                {/* Mini 4-Sector Cycle Breakdown */}
                <div className="grid grid-cols-2 gap-1.5">
                  {SECTOR_ORDER.map((sectorId) => {
                    const meta = SECTORS[sectorId];
                    const status = cycleProgress.areaProgress[sectorId];
                    if (!status.hasCards) return null;
                    return (
                      <div
                        key={sectorId}
                        className="px-2.5 py-2 bg-[#070A12] border border-slate-800 cyber-chamfer-sm space-y-1"
                      >
                        <div className="flex items-center justify-between gap-1 text-[11px] tabular-nums">
                          <span className={`font-semibold ${meta.accentText}`}>{meta.label}</span>
                          {status.filled ? (
                            <span className="text-emerald-300 font-mono flex items-center gap-0.5">
                              <Check className="w-3 h-3" />
                              Done
                            </span>
                          ) : (
                            <span className="font-mono text-slate-400">
                              {status.xp}/{status.targetXp}
                            </span>
                          )}
                        </div>
                        <div className="h-1 w-full bg-[#06070B] overflow-hidden">
                          <div
                            className={`h-full ${status.filled ? 'bg-emerald-400' : meta.barFill}`}
                            style={{ width: `${status.percent}%` }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>

                <div className="flex flex-wrap gap-1.5">
                  {REWARD_PRESETS.map((preset) => (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => {
                        setDraft(preset);
                        onUpdateReward(preset);
                        setRewardOpen(false);
                      }}
                      className="px-2.5 py-1.5 text-[11px] bg-[#080B13] border border-slate-700 text-slate-200 hover:border-[#FCEE0A]/60 hover:text-[#FCEE0A] cyber-chamfer-sm transition-colors"
                    >
                      {preset}
                    </button>
                  ))}
                </div>

                <form onSubmit={handleSaveReward} className="flex gap-2">
                  <label htmlFor="topbar-reward-input" className="sr-only">
                    Cycle reward
                  </label>
                  <input
                    id="topbar-reward-input"
                    type="text"
                    maxLength={80}
                    value={draft}
                    onChange={(e) => setDraft(e.target.value)}
                    placeholder="Custom reward"
                    className="flex-1 min-w-0 px-3 py-2 text-xs bg-[#06070B] border border-cyan-500/35 cyber-chamfer-sm text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-[#FCEE0A] min-h-[40px]"
                  />
                  <button
                    type="submit"
                    className="px-3 py-2 text-xs font-bold bg-[#FCEE0A] text-slate-950 cyber-chamfer-sm hover:bg-yellow-300 transition-colors min-h-[40px] shrink-0"
                  >
                    Save
                  </button>
                </form>

                {cycleProgress.percent > 0 && (
                  <button
                    type="button"
                    onClick={() => {
                      onManualResetCycle();
                      setRewardOpen(false);
                    }}
                    className="w-full py-2 text-xs font-semibold bg-[#080B13] border border-slate-700 text-slate-300 hover:text-[#FCEE0A] hover:border-[#FCEE0A]/50 cyber-chamfer-sm transition-colors flex items-center justify-center gap-1.5 min-h-[38px]"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    Reset Cycle & Draw Fresh Hand
                  </button>
                )}
              </div>
            )}
          </div>
        </div>
      </header>

      {/* Mobile Fixed Thumb-Zone Bottom Tab Bar */}
      <nav
        aria-label="Mobile sections"
        className="md:hidden fixed bottom-0 left-0 right-0 z-40 h-16 border-t border-cyan-500/25 bg-[#06070B]/95 backdrop-blur-md grid grid-cols-4 items-center px-1"
      >
        {NAV_ITEMS.map(({ id, mobileLabel, Icon }) => {
          const isActive = activeView === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => onSelectView(id)}
              aria-current={isActive ? 'page' : undefined}
              className={`h-full flex flex-col items-center justify-center gap-1 text-[11px] font-semibold transition-colors min-h-[44px] ${
                isActive ? 'text-[#FCEE0A]' : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <Icon className="w-5 h-5" />
              <span className="whitespace-nowrap">{mobileLabel}</span>
            </button>
          );
        })}
      </nav>
    </>
  );
}
