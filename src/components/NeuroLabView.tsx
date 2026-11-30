import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  ArrowLeft,
  ArrowRight,
  Brain,
  CheckCircle2,
  Cpu,
  FlaskConical,
  Flame,
  Play,
  RefreshCw,
  ShieldAlert,
  Shuffle,
  Sparkles,
  Zap,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import {
  NEURO_DRILL_META,
  applyNeuroComboXp,
  calculateNeuroRank,
  generateBreachPuzzle,
  generateNBackSession,
  generateNeuroExercise,
  getNeuroComboMultiplier,
  isNBackMatch,
  pickNextAutoNeuroMode,
  type BreachPuzzle,
  type NBackSession,
  type NeuroDifficulty,
  type NeuroExercise,
  type NeuroLabMode,
} from '../game/rules';
import neuroLabBannerImg from '../assets/images/photo_neurolab_banner_1795941601942.jpg';
import type { CapacityMode } from '../types/recovery';

interface NeuroLabViewProps {
  capacityMode: CapacityMode;
  neuroXp: number;
  todaySprints: number;
  onCompleteSprint: (xpEarned: number, modeLabel?: string) => void;
}

const MODE_ORDER: NeuroLabMode[] = [
  'breach',
  'nback',
  'stroop',
  'switch',
  'argument',
  'pattern',
  'arithmetic',
];

const DIFFICULTY_LABELS: Array<{ id: NeuroDifficulty; label: string; desc: string }> = [
  { id: 'gentle', label: 'Gentle', desc: 'Low cognitive load · 1-Back & warm steps' },
  { id: 'steady', label: 'Steady', desc: 'Balanced pace · 2-Back & 4x4 matrix' },
  { id: 'deep', label: 'Deep', desc: 'High clarity · multi-step & rule flips' },
];

const MODE_ACCENTS: Record<NeuroLabMode, { border: string; badge: string; tag: string }> = {
  breach: {
    border: 'hover:border-[#FCEE0A]/75',
    badge: 'text-[#FCEE0A]',
    tag: 'Matrix Grid',
  },
  nback: {
    border: 'hover:border-cyan-400/75',
    badge: 'text-cyan-300',
    tag: 'Signal Stream',
  },
  stroop: {
    border: 'hover:border-emerald-400/75',
    badge: 'text-emerald-300',
    tag: 'Color Conflict',
  },
  switch: {
    border: 'hover:border-amber-400/75',
    badge: 'text-amber-300',
    tag: 'Rule Flip',
  },
  argument: {
    border: 'hover:border-cyan-400/75',
    badge: 'text-cyan-300',
    tag: 'Reading Bridge',
  },
  pattern: {
    border: 'hover:border-[#FCEE0A]/75',
    badge: 'text-[#FCEE0A]',
    tag: 'Sequence Lock',
  },
  arithmetic: {
    border: 'hover:border-emerald-400/75',
    badge: 'text-emerald-300',
    tag: 'Fast Scratchpad',
  },
};

const NEUROLAB_BANNER_SRC = neuroLabBannerImg;

export function NeuroLabView({
  capacityMode,
  neuroXp,
  todaySprints,
  onCompleteSprint,
}: NeuroLabViewProps) {
  const defaultDiff: NeuroDifficulty =
    capacityMode === 'heavy_fog' ? 'gentle' : capacityMode === 'steady' ? 'steady' : 'deep';

  const [mode, setMode] = useState<NeuroLabMode>('breach');
  const [difficulty, setDifficulty] = useState<NeuroDifficulty>(defaultDiff);
  const [arenaOpen, setArenaOpen] = useState(false);
  const [autoMix, setAutoMix] = useState(true);
  const [seed, setSeed] = useState<number>(101);
  const [bannerError, setBannerError] = useState(false);

  // Gamification HUD state
  const [labCombo, setLabCombo] = useState(0);
  const [sessionSolved, setSessionSolved] = useState(0);
  const [sessionAttempts, setSessionAttempts] = useState(0);
  const [lastEarnedXp, setLastEarnedXp] = useState<number | null>(null);

  // Multiple-choice / Visual drills state
  const [exercise, setExercise] = useState<NeuroExercise>(() =>
    generateNeuroExercise('stroop', defaultDiff, 101)
  );
  const [selectedIdx, setSelectedIdx] = useState<number | null>(null);
  const [awardedForCurrent, setAwardedForCurrent] = useState(false);

  // Breach Protocol Matrix state
  const [breach, setBreach] = useState<BreachPuzzle>(() =>
    generateBreachPuzzle(defaultDiff, 101)
  );
  const [breachPicks, setBreachPicks] = useState<Array<{ row: number; col: number }>>([]);
  const [breachStatus, setBreachStatus] = useState<'active' | 'success' | 'mismatch'>('active');

  // N-Back Memory Stream state
  const [nback, setNback] = useState<NBackSession>(() =>
    generateNBackSession(defaultDiff, 101)
  );
  const [nbackIndex, setNbackIndex] = useState(0);
  const [nbackCorrectTrials, setNbackCorrectTrials] = useState(0);
  const [nbackFeedback, setNbackFeedback] = useState<'idle' | 'hit' | 'miss'>('idle');
  const [nbackFinished, setNbackFinished] = useState(false);

  const neuroRank = calculateNeuroRank(neuroXp);
  const comboMultiplier = getNeuroComboMultiplier(labCombo);
  const accuracyPct =
    sessionAttempts > 0 ? Math.round((sessionSolved / sessionAttempts) * 100) : null;
  const activeMeta = NEURO_DRILL_META[mode];

  useEffect(() => {
    if (!arenaOpen) return;
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') {
        setArenaOpen(false);
      }
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [arenaOpen]);

  function loadNewPrompt(nextMode: NeuroLabMode, nextDiff: NeuroDifficulty) {
    const nextSeed = seed + 17;
    setSeed(nextSeed);
    setSelectedIdx(null);
    setAwardedForCurrent(false);
    setLastEarnedXp(null);
    setBreachPicks([]);
    setBreachStatus('active');
    setNbackIndex(0);
    setNbackCorrectTrials(0);
    setNbackFeedback('idle');
    setNbackFinished(false);

    if (nextMode === 'breach') {
      setBreach(generateBreachPuzzle(nextDiff, nextSeed));
    } else if (nextMode === 'nback') {
      setNback(generateNBackSession(nextDiff, nextSeed));
    } else {
      setExercise(generateNeuroExercise(nextMode, nextDiff, nextSeed));
    }
  }

  function launchDrillArena(targetMode: NeuroLabMode, enableAutoMix: boolean) {
    setAutoMix(enableAutoMix);
    setMode(targetMode);
    loadNewPrompt(targetMode, difficulty);
    setArenaOpen(true);
  }

  function advanceArenaDrill() {
    const nextMode = autoMix ? pickNextAutoNeuroMode(mode, seed + 29) : mode;
    setMode(nextMode);
    loadNewPrompt(nextMode, difficulty);
  }

  function recordDrillSuccess(baseXp: number, label: string): number {
    const nextCombo = labCombo + 1;
    setLabCombo(nextCombo);
    setSessionSolved((prev) => prev + 1);
    setSessionAttempts((prev) => prev + 1);
    const earned = applyNeuroComboXp(baseXp, nextCombo);
    setLastEarnedXp(earned);
    onCompleteSprint(earned, label);
    return earned;
  }

  function recordDrillMiss() {
    setLabCombo(0);
    setSessionAttempts((prev) => prev + 1);
  }

  function handleSelectOption(idx: number) {
    if (selectedIdx !== null) return;
    setSelectedIdx(idx);
    if (idx === exercise.correctIndex && !awardedForCurrent) {
      setAwardedForCurrent(true);
      recordDrillSuccess(exercise.xpReward, NEURO_DRILL_META[exercise.kind].label);
    } else if (idx !== exercise.correctIndex) {
      recordDrillMiss();
    }
  }

  function handleBreachCellClick(row: number, col: number) {
    if (breachStatus !== 'active') return;
    const stepIdx = breachPicks.length;
    const alreadyUsed = breachPicks.some((p) => p.row === row && p.col === col);
    if (alreadyUsed) return;

    const expectingRowAxis = stepIdx % 2 === 0;
    const requiredAxisVal =
      stepIdx === 0
        ? 0
        : expectingRowAxis
          ? breachPicks[stepIdx - 1].row
          : breachPicks[stepIdx - 1].col;

    if (expectingRowAxis && row !== requiredAxisVal) return;
    if (!expectingRowAxis && col !== requiredAxisVal) return;

    const pickedCode = breach.grid[row][col];
    const expectedCode = breach.targetSequence[stepIdx];
    const nextPicks = [...breachPicks, { row, col }];
    setBreachPicks(nextPicks);

    if (pickedCode !== expectedCode) {
      setBreachStatus('mismatch');
      recordDrillMiss();
      return;
    }

    if (nextPicks.length === breach.targetSequence.length) {
      setBreachStatus('success');
      if (!awardedForCurrent) {
        setAwardedForCurrent(true);
        recordDrillSuccess(breach.xpReward, 'Breach Matrix');
      }
    }
  }

  function handleNBackAdvance(userSaysMatch?: boolean) {
    if (nbackFinished) return;
    const isWarmupStep = nbackIndex < nback.n;

    if (!isWarmupStep && typeof userSaysMatch === 'boolean') {
      const truth = isNBackMatch(nback.sequence, nbackIndex, nback.n);
      const hit = truth === userSaysMatch;
      setNbackFeedback(hit ? 'hit' : 'miss');
      if (hit) {
        setNbackCorrectTrials((prev) => prev + 1);
      }
    } else {
      setNbackFeedback('idle');
    }

    const nextIdx = nbackIndex + 1;
    if (nextIdx >= nback.sequence.length) {
      setNbackFinished(true);
      if (!awardedForCurrent) {
        setAwardedForCurrent(true);
        recordDrillSuccess(nback.xpReward, 'N-Back Memory');
      }
      return;
    }
    setNbackIndex(nextIdx);
  }

  const answered = selectedIdx !== null;
  const isCorrect = selectedIdx === exercise.correctIndex;

  const breachStep = breachPicks.length;
  const breachRowTurn = breachStep % 2 === 0;
  const activeAxisIndex =
    breachStep === 0
      ? 0
      : breachRowTurn
        ? breachPicks[breachStep - 1].row
        : breachPicks[breachStep - 1].col;

  const nbackActiveToken = nback.sequence[nbackIndex];
  const nbackScoredTotal = Math.max(1, nback.sequence.length - nback.n);
  const currentDiffMeta = DIFFICULTY_LABELS.find((d) => d.id === difficulty) ?? DIFFICULTY_LABELS[1];

  return (
    <section aria-label="Neuroplasticity Warmup Lab" className="space-y-5">
      {/* Header Banner + Neuro Mastery Gamification Telemetry */}
      <div className="cyber-hud-panel cyber-chamfer relative overflow-hidden p-5 sm:p-6 space-y-5">
        {!bannerError && (
          <div aria-hidden="true" className="pointer-events-none absolute inset-0 z-0">
            <img
              src={NEUROLAB_BANNER_SRC}
              alt=""
              referrerPolicy="no-referrer"
              onError={() => setBannerError(true)}
              className="w-full h-full object-cover opacity-50"
            />
            <div className="absolute inset-0 bg-gradient-to-r from-[#06070B]/95 via-[#06070B]/88 to-[#06070B]/70" />
          </div>
        )}

        <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-1.5">
            <div className="flex items-center gap-2">
              <Brain className="w-5 h-5 text-[#FCEE0A]" />
              <span className="font-mono text-[11px] uppercase tracking-[0.16em] text-cyan-300">
                Dedicated Full-Screen Arcade · Zero Countdown Timers
              </span>
            </div>
            <h2 className="text-xl sm:text-2xl font-bold text-slate-50">
              Neuroplasticity Lab
            </h2>
            <p className="text-sm text-slate-200 max-w-2xl leading-relaxed">
              Seven science-backed drills for working memory, inhibitory focus, flexibility, and
              planning. Launch Auto-Mix for an effortless rotating run or pick any drill card below.
            </p>
          </div>

          {/* Gamified Telemetry Grid */}
          <div className="grid grid-cols-3 gap-3 sm:gap-4 pt-3 lg:pt-0 border-t lg:border-t-0 border-cyan-500/25 shrink-0 tabular-nums">
            <div className="bg-[#080B13]/85 border border-cyan-500/25 cyber-chamfer-sm px-3 py-2">
              <p className="text-[11px] text-slate-400">Today</p>
              <p className="font-mono text-lg sm:text-xl font-bold text-[#FCEE0A]">{todaySprints}</p>
            </div>
            <div className="bg-[#080B13]/85 border border-cyan-500/25 cyber-chamfer-sm px-3 py-2">
              <p className="text-[11px] text-slate-400">Combo</p>
              <p className="font-mono text-lg sm:text-xl font-bold text-cyan-300 flex items-center gap-1">
                <Zap className="w-3.5 h-3.5 text-[#FCEE0A]" />
                x{comboMultiplier}
              </p>
            </div>
            <div className="bg-[#080B13]/85 border border-cyan-500/25 cyber-chamfer-sm px-3 py-2">
              <p className="text-[11px] text-slate-400">Accuracy</p>
              <p className="font-mono text-lg sm:text-xl font-bold text-emerald-300">
                {accuracyPct !== null ? `${accuracyPct}%` : '—'}
              </p>
            </div>
          </div>
        </div>

        {/* Synaptic Rank Bar */}
        <div className="relative z-10 pt-3 border-t border-cyan-500/20 space-y-1.5">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-mono tabular-nums">
            <span className="text-[#FCEE0A] font-bold flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5" />
              Neural Tier {neuroRank.tier} · {neuroRank.title}
            </span>
            <span className="text-cyan-300">
              {neuroRank.currentXp} Neuro XP
              {neuroRank.nextTierXp > neuroRank.currentXp
                ? ` · Next tier at ${neuroRank.nextTierXp} XP`
                : ' · Max Neural Tier'}
            </span>
          </div>
          <div className="h-2 w-full bg-[#06070B] border border-cyan-500/25 overflow-hidden">
            <div
              className="h-full bg-gradient-to-r from-cyan-400 via-[#FCEE0A] to-emerald-400 transition-all duration-300"
              style={{ width: `${neuroRank.progressPercent}%` }}
            />
          </div>
        </div>
      </div>

      {/* Single Unified Intensity Selector + Auto-Mix Launcher */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
        <div className="lg:col-span-7 cyber-hud-panel cyber-chamfer-tr border-[#FCEE0A]/45 p-5 flex flex-col justify-between gap-4 bg-gradient-to-br from-[#FCEE0A]/10 via-[#090D16] to-cyan-500/8">
          <div className="space-y-1.5">
            <p className="font-mono text-xs uppercase tracking-[0.16em] text-[#FCEE0A] flex items-center gap-1.5 font-bold">
              <Shuffle className="w-4 h-4" />
              Automatic Mode · Zero Decision Fatigue
            </p>
            <h3 className="font-display text-xl sm:text-2xl font-bold text-slate-50">
              Auto-Mix Neural Gauntlet
            </h3>
            <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
              Automatically rotates across Breach Matrix, N-Back, Focus Filter, Task Switch,
              Reading Bridge, Sequences, and Math inside a full-screen game arena.
            </p>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
            <span className="font-mono text-xs text-cyan-300">
              Intensity: {currentDiffMeta.label} · Streak Bonus Ready
            </span>
            <button
              type="button"
              data-testid="launch-automix-arena"
              onClick={() => launchDrillArena(mode, true)}
              className="w-full sm:w-auto px-6 py-3 text-sm font-bold bg-[#FCEE0A] text-slate-950 cyber-chamfer-sm hover:bg-yellow-300 active:scale-[0.97] transition-all flex items-center justify-center gap-2 min-h-[46px] shadow-[0_0_20px_rgba(252,238,10,0.28)]"
            >
              <Play className="w-4 h-4 fill-current" />
              Play Auto-Mix Arena
            </button>
          </div>
        </div>

        {/* Single Clean Gentle / Steady / Deep Difficulty Card */}
        <div className="lg:col-span-5 cyber-hud-panel cyber-chamfer p-5 flex flex-col justify-between gap-3">
          <div className="space-y-1">
            <p className="font-mono text-xs uppercase tracking-wider text-cyan-300">
              Drill Intensity
            </p>
            <h3 className="text-base font-bold text-slate-50">
              {currentDiffMeta.label} Mode
            </h3>
            <p className="text-xs text-slate-400 leading-relaxed">{currentDiffMeta.desc}</p>
          </div>

          <div
            role="group"
            aria-label="Neuro drill difficulty"
            className="grid grid-cols-3 gap-2"
          >
            {DIFFICULTY_LABELS.map((item) => {
              const selected = difficulty === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  aria-pressed={selected}
                  onClick={() => {
                    setDifficulty(item.id);
                    loadNewPrompt(mode, item.id);
                  }}
                  className={`px-3 py-2.5 text-xs sm:text-sm font-bold cyber-chamfer-sm transition-all whitespace-nowrap min-h-[42px] ${
                    selected
                      ? 'bg-[#FCEE0A] text-slate-950 shadow-[0_0_12px_rgba(252,238,10,0.22)]'
                      : 'bg-[#080B13] text-slate-300 border border-slate-800 hover:border-cyan-400/50 hover:text-white'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Responsive Drill Selection Grid (Zero Horizontal Scrollbar) */}
      <div className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="font-mono text-xs uppercase tracking-[0.16em] text-cyan-300">
            Or Pick Any Dedicated Drill Module ({MODE_ORDER.length})
          </h3>
          <span className="text-xs text-slate-400">Opens full-screen game stage</span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
          {MODE_ORDER.map((id) => {
            const item = NEURO_DRILL_META[id];
            const accent = MODE_ACCENTS[id];
            const isSelected = mode === id;

            return (
              <div
                key={id}
                data-testid={`drill-card-${id}`}
                className={`cyber-hud-panel cyber-chamfer-tr p-4 flex flex-col justify-between gap-4 border transition-colors ${
                  accent.border
                } ${isSelected ? 'border-cyan-400/60' : 'border-cyan-500/20'}`}
              >
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2 text-[11px] font-mono">
                    <span className={`font-bold uppercase tracking-wider ${accent.badge}`}>
                      {accent.tag}
                    </span>
                    <span className="text-slate-400">{item.domain}</span>
                  </div>
                  <h4 className="text-base sm:text-lg font-bold text-slate-50">{item.label}</h4>
                  <p className="text-xs text-slate-300 leading-relaxed">{item.scienceNote}</p>
                </div>

                <button
                  type="button"
                  data-testid={`play-drill-${id}`}
                  onClick={() => launchDrillArena(id, false)}
                  className="w-full px-4 py-2.5 text-xs font-bold bg-[#0B101B] border border-cyan-500/40 text-cyan-200 hover:bg-[#FCEE0A] hover:text-slate-950 hover:border-[#FCEE0A] cyber-chamfer-sm transition-colors flex items-center justify-center gap-2 min-h-[42px]"
                >
                  <Play className="w-3.5 h-3.5" />
                  Play {item.label}
                </button>
              </div>
            );
          })}
        </div>
      </div>

      {/* Dedicated Full-Screen Cyber-Arcade Game Arena (portaled to document.body above HeaderNav & Mobile Bottom Bar) */}
      {typeof document !== 'undefined' &&
        createPortal(
          <AnimatePresence>
            {arenaOpen && (
              <motion.div
                key="neurolab-fullscreen-arena"
                role="dialog"
                aria-modal="true"
                aria-label={`Neuro Lab Arena: ${activeMeta.label}`}
                data-testid="neurolab-arena"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.22 }}
                className="fixed inset-0 z-50 bg-[#06070B] cyber-grid-bg overflow-y-auto flex flex-col"
              >
                {!bannerError && (
                  <div aria-hidden="true" className="pointer-events-none fixed inset-0 z-0 overflow-hidden">
                    <img
                      src={NEUROLAB_BANNER_SRC}
                      alt=""
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover opacity-20"
                    />
                    <div className="absolute inset-0 bg-gradient-to-b from-[#06070B]/92 via-[#06070B]/82 to-[#06070B]/96" />
                  </div>
                )}
                <div aria-hidden="true" className="pointer-events-none fixed inset-0 cyber-scanlines z-0" />

                {/* Game Shell Top HUD */}
                <header className="relative z-10 border-b border-cyan-500/30 bg-[#06070B]/92 backdrop-blur-md px-3.5 sm:px-6 py-3">
                  <div className="max-w-4xl mx-auto flex flex-wrap items-center justify-between gap-2.5">
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        data-testid="exit-neurolab-arena"
                        onClick={() => setArenaOpen(false)}
                        className="px-3.5 py-2 text-xs sm:text-sm font-semibold bg-[#0B0F19] border border-cyan-500/35 cyber-chamfer-sm text-slate-200 hover:text-[#FCEE0A] hover:border-[#FCEE0A]/60 transition-colors flex items-center gap-1.5 min-h-[42px]"
                      >
                        <ArrowLeft className="w-4 h-4" />
                        Exit Arena
                      </button>

                      <button
                        type="button"
                        onClick={() => setAutoMix((prev) => !prev)}
                        aria-pressed={autoMix}
                        className={`px-3 py-2 text-xs font-bold cyber-chamfer-sm border transition-colors flex items-center gap-1.5 min-h-[42px] ${
                          autoMix
                            ? 'bg-[#FCEE0A]/15 border-[#FCEE0A]/65 text-[#FCEE0A]'
                            : 'bg-[#0B0F19] border-slate-700 text-slate-400 hover:text-slate-100'
                        }`}
                      >
                        <Shuffle className="w-3.5 h-3.5" />
                        Auto-Mix {autoMix ? 'On' : 'Off'}
                      </button>
                    </div>

                    {/* Live Arcade Scoreboard */}
                    <div className="flex flex-wrap items-center gap-2 sm:gap-3 text-xs font-mono tabular-nums">
                      <span className="px-2.5 py-1.5 bg-[#0B101B] border border-cyan-500/30 cyber-chamfer-sm text-cyan-300 flex items-center gap-1.5">
                        <Cpu className="w-3.5 h-3.5 text-[#FCEE0A]" />
                        Tier {neuroRank.tier} · {neuroXp} XP
                      </span>
                      <span
                        className={`px-2.5 py-1.5 border cyber-chamfer-sm flex items-center gap-1 font-bold ${
                          labCombo >= 2
                            ? 'bg-[#FCEE0A] text-slate-950 border-[#FCEE0A]'
                            : 'bg-[#0B101B] text-[#FCEE0A] border-[#FCEE0A]/35'
                        }`}
                      >
                        <Flame className="w-3.5 h-3.5" />
                        {labCombo} Streak · x{comboMultiplier}
                      </span>
                      {accuracyPct !== null && (
                        <span className="hidden sm:inline-block px-2.5 py-1.5 bg-[#0B101B] border border-emerald-500/35 cyber-chamfer-sm text-emerald-300">
                          {accuracyPct}% Acc
                        </span>
                      )}
                    </div>
                  </div>
                </header>

                {/* Centered Dedicated Full-Screen Game Playfield */}
                <main className="relative z-10 flex-1 flex items-center justify-center px-4 sm:px-6 py-6 sm:py-10">
                  <div className="max-w-3xl w-full space-y-5">
                    {/* Arena Mode & Intensity Header Strip */}
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div className="space-y-0.5">
                        <p className="font-mono text-xs uppercase tracking-[0.18em] text-cyan-300">
                          {activeMeta.domain}
                        </p>
                        <h2
                          className="font-display text-2xl sm:text-3xl font-bold uppercase tracking-wide text-[#FCEE0A]"
                          style={{ textShadow: '2px 2px 0px rgba(255, 0, 60, 0.65)' }}
                        >
                          {activeMeta.label}
                        </h2>
                      </div>

                      {/* In-Arena Difficulty Switcher */}
                      <div
                        role="group"
                        aria-label="Arena difficulty"
                        className="flex items-center gap-1.5 bg-[#080B13] border border-cyan-500/25 p-1 cyber-chamfer-sm"
                      >
                        {DIFFICULTY_LABELS.map((item) => (
                          <button
                            key={item.id}
                            type="button"
                            onClick={() => {
                              setDifficulty(item.id);
                              loadNewPrompt(mode, item.id);
                            }}
                            className={`px-3 py-1.5 text-xs font-bold cyber-chamfer-sm transition-colors min-h-[36px] ${
                              difficulty === item.id
                                ? 'bg-[#FCEE0A] text-slate-950'
                                : 'text-slate-400 hover:text-slate-100'
                            }`}
                          >
                            {item.label}
                          </button>
                        ))}
                      </div>
                    </div>

                    {/* 1. Breach Protocol Matrix Arena */}
                    {mode === 'breach' && (
                      <div className="cyber-hud-panel cyber-chamfer p-5 sm:p-8 space-y-6">
                        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-400 tabular-nums">
                          <span className="font-mono text-cyan-300">
                            Breach Matrix · {currentDiffMeta.label} · +
                            {applyNeuroComboXp(breach.xpReward, labCombo + 1)} XP
                          </span>
                          <button
                            type="button"
                            onClick={() => loadNewPrompt('breach', difficulty)}
                            className="text-cyan-300 hover:text-[#FCEE0A] flex items-center gap-1.5 font-semibold min-h-[36px]"
                          >
                            <RefreshCw className="w-3.5 h-3.5" />
                            New Matrix
                          </button>
                        </div>

                        <div className="space-y-3">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <p className="text-xs sm:text-sm text-slate-200">
                              Match the target daemon sequence in order by alternating{' '}
                              <span className="text-[#FCEE0A] font-semibold">Row</span> then{' '}
                              <span className="text-cyan-300 font-semibold">Column</span> (starts on Row 1):
                            </p>
                            {breachStatus === 'active' && (
                              <span className="px-2.5 py-1 bg-[#FCEE0A]/15 border border-[#FCEE0A]/50 cyber-chamfer-sm text-xs font-mono font-bold text-[#FCEE0A] tabular-nums">
                                Active: {breachRowTurn ? `Row ${activeAxisIndex + 1}` : `Col ${activeAxisIndex + 1}`}
                              </span>
                            )}
                          </div>
                          <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2.5">
                            {breach.targetSequence.map((code, idx) => {
                              const matched = idx < breachPicks.length && breachStatus !== 'mismatch';
                              const current = idx === breachPicks.length && breachStatus === 'active';
                              return (
                                <div
                                  key={idx}
                                  className={`px-4 py-2.5 font-mono text-base font-bold cyber-chamfer-sm border tabular-nums transition-colors ${
                                    matched
                                      ? 'bg-emerald-500/20 border-emerald-400 text-emerald-300'
                                      : current
                                        ? 'bg-[#FCEE0A]/15 border-[#FCEE0A] text-[#FCEE0A] ring-1 ring-[#FCEE0A]/50'
                                        : 'bg-[#06070B] border-slate-800 text-slate-400'
                                  }`}
                                >
                                  {code}
                                </div>
                              );
                            })}
                          </div>
                        </div>

                        <div
                          className="grid gap-2 sm:gap-3 max-w-md mx-auto p-2.5 sm:p-4 bg-[#06070B]/80 border border-cyan-500/25 cyber-chamfer-sm"
                          style={{ gridTemplateColumns: `repeat(${breach.size}, minmax(0, 1fr))` }}
                        >
                          {breach.grid.map((rowArr, r) =>
                            rowArr.map((code, c) => {
                              const pickedIndex = breachPicks.findIndex((p) => p.row === r && p.col === c);
                              const isPicked = pickedIndex !== -1;
                              const isActiveAxis =
                                breachStatus === 'active' &&
                                (breachRowTurn ? r === activeAxisIndex : c === activeAxisIndex);
                              const isValidLine = isActiveAxis && !isPicked;

                              return (
                                <motion.button
                                  key={`${r}-${c}`}
                                  type="button"
                                  whileHover={isValidLine ? { scale: 1.05 } : undefined}
                                  whileTap={isValidLine ? { scale: 0.93 } : undefined}
                                  disabled={!isValidLine}
                                  onClick={() => handleBreachCellClick(r, c)}
                                  aria-label={`Row ${r + 1} Column ${c + 1} code ${code}`}
                                  className={`h-12 sm:h-16 md:h-20 cyber-chamfer-sm font-mono text-base sm:text-xl font-bold border transition-all flex items-center justify-center ${
                                    isPicked
                                      ? 'bg-emerald-500/20 border-emerald-400 text-emerald-200'
                                      : isValidLine
                                        ? 'bg-[#0C1222] border-[#FCEE0A]/80 text-[#FCEE0A] hover:bg-[#FCEE0A]/20 shadow-[0_0_16px_rgba(252,238,10,0.18)]'
                                        : isActiveAxis
                                          ? 'bg-cyan-500/10 border-cyan-400/35 text-slate-400 cursor-not-allowed'
                                          : 'bg-[#06070B]/45 border-slate-800/70 text-slate-500 cursor-not-allowed'
                                  }`}
                                >
                                  {code}
                                </motion.button>
                              );
                            })
                          )}
                        </div>

                        {breachStatus !== 'active' && (
                          <motion.div
                            initial={{ opacity: 0, y: 6 }}
                            animate={{ opacity: 1, y: 0 }}
                            className="pt-4 border-t border-cyan-500/25 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                          >
                            {breachStatus === 'success' ? (
                              <p className="text-sm sm:text-base font-bold text-emerald-400 flex items-center gap-2">
                                <CheckCircle2 className="w-5 h-5 shrink-0" />
                                Breach uploaded! +{lastEarnedXp ?? applyNeuroComboXp(breach.xpReward, labCombo)} Neuro XP
                              </p>
                            ) : (
                              <p className="text-sm font-medium text-[#FF2A5F] flex items-center gap-2">
                                <ShieldAlert className="w-5 h-5 shrink-0" />
                                Code mismatch — retry this matrix or skip to the next drill.
                              </p>
                            )}

                            <div className="flex flex-wrap items-center gap-2">
                              {breachStatus === 'mismatch' && (
                                <button
                                  type="button"
                                  onClick={() => {
                                    setBreachPicks([]);
                                    setBreachStatus('active');
                                  }}
                                  className="px-4 py-2.5 text-xs font-semibold bg-[#161D2E] text-slate-200 border border-slate-700 cyber-chamfer-sm hover:bg-slate-800 min-h-[44px]"
                                >
                                  Retry Same Matrix
                                </button>
                              )}
                              <button
                                type="button"
                                data-testid="arena-next-drill"
                                onClick={advanceArenaDrill}
                                className="w-full sm:w-auto px-5 py-2.5 text-xs sm:text-sm font-bold bg-[#FCEE0A] text-slate-950 cyber-chamfer-sm hover:bg-yellow-300 min-h-[44px] flex items-center justify-center gap-1.5"
                              >
                                <span>{autoMix ? 'Next Auto-Mix Drill' : 'Next Matrix'}</span>
                                <ArrowRight className="w-4 h-4" />
                              </button>
                            </div>
                          </motion.div>
                        )}
                      </div>
                    )}

                    {/* 2. Unhurried N-Back Working Memory Stream Arena */}
                    {mode === 'nback' && (
                      <div className="cyber-hud-panel cyber-chamfer p-5 sm:p-8 space-y-6">
                        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-400 tabular-nums">
                          <span className="font-mono text-cyan-300">
                            {nback.n}-Back Memory Stream · +{applyNeuroComboXp(nback.xpReward, labCombo + 1)} XP
                          </span>
                          <button
                            type="button"
                            onClick={() => loadNewPrompt('nback', difficulty)}
                            className="text-cyan-300 hover:text-[#FCEE0A] flex items-center gap-1.5 font-semibold min-h-[36px]"
                          >
                            <RefreshCw className="w-3.5 h-3.5" />
                            New Stream
                          </button>
                        </div>

                        {!nbackFinished ? (
                          <div className="space-y-6 text-center max-w-lg mx-auto">
                            <div className="flex items-center justify-center gap-2">
                              {nback.sequence.map((_, idx) => (
                                <span
                                  key={idx}
                                  className={`h-2.5 w-8 transition-colors ${
                                    idx < nbackIndex
                                      ? 'bg-emerald-400'
                                      : idx === nbackIndex
                                        ? 'bg-[#FCEE0A]'
                                        : 'bg-slate-800'
                                  }`}
                                />
                              ))}
                            </div>

                            <div className="p-8 bg-[#06070B] border border-cyan-500/35 cyber-chamfer-sm space-y-2">
                              <p className="font-mono text-xs text-slate-400 uppercase tracking-wider tabular-nums">
                                Signal {nbackIndex + 1} of {nback.sequence.length}
                              </p>
                              <div className="text-6xl sm:text-7xl font-bold text-[#FCEE0A] py-3 select-none">
                                {nbackActiveToken.symbol}
                              </div>
                              <p className="font-mono text-base text-cyan-300">{nbackActiveToken.label}</p>
                            </div>

                            {nbackFeedback !== 'idle' && (
                              <p
                                className={`text-xs sm:text-sm font-mono font-bold ${
                                  nbackFeedback === 'hit' ? 'text-emerald-400' : 'text-amber-300'
                                }`}
                              >
                                {nbackFeedback === 'hit'
                                  ? 'Previous signal tracked accurately.'
                                  : 'Close — keep holding the last few signals gently.'}
                              </p>
                            )}

                            {nbackIndex < nback.n ? (
                              <div className="space-y-3">
                                <p className="text-sm text-slate-300">
                                  Remember this signal. Comparisons begin once {nback.n}{' '}
                                  {nback.n === 1 ? 'step has' : 'steps have'} passed.
                                </p>
                                <button
                                  type="button"
                                  onClick={() => handleNBackAdvance()}
                                  className="w-full px-5 py-3.5 text-sm font-bold bg-[#FCEE0A] text-slate-950 cyber-chamfer-sm hover:bg-yellow-300 transition-colors flex items-center justify-center gap-2 min-h-[48px]"
                                >
                                  <span>Next Signal</span>
                                  <ArrowRight className="w-4 h-4" />
                                </button>
                              </div>
                            ) : (
                              <div className="space-y-3">
                                <p className="text-base font-medium text-slate-100">
                                  Does this match the signal from{' '}
                                  <span className="text-[#FCEE0A] font-bold">
                                    {nback.n} {nback.n === 1 ? 'step' : 'steps'} ago
                                  </span>
                                  ?
                                </p>
                                <div className="grid grid-cols-2 gap-3">
                                  <button
                                    type="button"
                                    onClick={() => handleNBackAdvance(true)}
                                    className="px-4 py-3.5 text-sm font-bold bg-[#0B101B] border border-emerald-400/50 text-emerald-300 hover:bg-emerald-500/20 cyber-chamfer-sm transition-colors min-h-[52px]"
                                  >
                                    Match ({nback.n}-Back)
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => handleNBackAdvance(false)}
                                    className="px-4 py-3.5 text-sm font-bold bg-[#0B101B] border border-cyan-500/45 text-cyan-200 hover:bg-cyan-500/20 cyber-chamfer-sm transition-colors min-h-[52px]"
                                  >
                                    No Match
                                  </button>
                                </div>
                              </div>
                            )}
                          </div>
                        ) : (
                          <motion.div
                            initial={{ opacity: 0, y: 6 }}
                            animate={{ opacity: 1, y: 0 }}
                            className="p-6 bg-[#06070B] border border-emerald-400/50 cyber-chamfer-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                          >
                            <div className="space-y-1">
                              <p className="text-base font-bold text-emerald-300 flex items-center gap-2">
                                <CheckCircle2 className="w-5 h-5" />
                                Memory stream complete · {nbackCorrectTrials}/{nbackScoredTotal} accurate · +
                                {lastEarnedXp ?? applyNeuroComboXp(nback.xpReward, labCombo)} Neuro XP
                              </p>
                              <p className="text-xs sm:text-sm text-slate-300">
                                Holding and updating items across steps strengthens prefrontal working-memory control.
                              </p>
                            </div>
                            <button
                              type="button"
                              data-testid="arena-next-drill"
                              onClick={advanceArenaDrill}
                              className="w-full sm:w-auto px-5 py-3 text-xs sm:text-sm font-bold bg-[#FCEE0A] text-slate-950 cyber-chamfer-sm hover:bg-yellow-300 whitespace-nowrap min-h-[46px] flex items-center justify-center gap-1.5"
                            >
                              <span>{autoMix ? 'Next Auto-Mix Drill' : 'Next Stream'}</span>
                              <ArrowRight className="w-4 h-4" />
                            </button>
                          </motion.div>
                        )}
                      </div>
                    )}

                    {/* 3–7. Focus Filter (Stroop), Task Switch, Argument Bridge, Pattern & Arithmetic */}
                    {mode !== 'breach' && mode !== 'nback' && (
                      <div className="cyber-hud-panel cyber-chamfer p-5 sm:p-8 space-y-6">
                        <div className="flex items-center justify-between text-xs text-slate-400 tabular-nums">
                          <span className="font-mono text-cyan-300">
                            {NEURO_DRILL_META[exercise.kind].label} ·{' '}
                            {currentDiffMeta.label} · +
                            {applyNeuroComboXp(exercise.xpReward, labCombo + 1)} XP
                          </span>
                          <button
                            type="button"
                            onClick={() => loadNewPrompt(mode, difficulty)}
                            className="text-cyan-300 hover:text-[#FCEE0A] flex items-center gap-1.5 font-semibold min-h-[36px]"
                          >
                            <RefreshCw className="w-3.5 h-3.5" />
                            New Prompt
                          </button>
                        </div>

                        {exercise.contextPassage && (
                          <blockquote className="p-5 bg-[#06070B] border border-cyan-500/25 cyber-chamfer-sm text-sm sm:text-base text-slate-100 leading-relaxed">
                            {exercise.contextPassage}
                          </blockquote>
                        )}

                        {exercise.visualCue && (
                          <div className="p-7 bg-[#06070B] border border-cyan-500/35 cyber-chamfer-sm text-center space-y-2.5">
                            <p className="font-mono text-xs uppercase tracking-widest text-cyan-300">
                              {exercise.visualCue.ruleLabel}
                            </p>
                            <p
                              className="font-display text-5xl sm:text-6xl font-bold tracking-wider py-2"
                              style={
                                exercise.visualCue.inkHex
                                  ? { color: exercise.visualCue.inkHex }
                                  : { color: '#FCEE0A' }
                              }
                            >
                              {exercise.visualCue.primaryText}
                            </p>
                            {exercise.visualCue.secondaryHint && (
                              <p className="text-xs sm:text-sm text-slate-400">
                                {exercise.visualCue.secondaryHint}
                              </p>
                            )}
                          </div>
                        )}

                        <h3 className="text-lg sm:text-2xl font-semibold text-slate-50">
                          {exercise.prompt}
                        </h3>

                        <div
                          className={`grid gap-3 ${
                            exercise.options.length === 2 ? 'grid-cols-1 sm:grid-cols-2' : 'grid-cols-1'
                          }`}
                        >
                          {exercise.options.map((optionText, idx) => {
                            const isPicked = selectedIdx === idx;
                            const isAnswer = idx === exercise.correctIndex;
                            let stateStyle =
                              'bg-[#06070B] border-slate-700 text-slate-100 hover:border-[#FCEE0A]/75';
                            if (answered) {
                              if (isAnswer) {
                                stateStyle = 'bg-emerald-500/18 border-emerald-400/70 text-emerald-200';
                              } else if (isPicked) {
                                stateStyle = 'bg-rose-500/18 border-[#FF003C]/70 text-rose-200';
                              } else {
                                stateStyle = 'bg-[#06070B] border-slate-800/60 text-slate-500';
                              }
                            }

                            return (
                              <button
                                key={idx}
                                type="button"
                                disabled={answered}
                                onClick={() => handleSelectOption(idx)}
                                className={`w-full text-left px-5 py-4 cyber-chamfer-sm border text-sm sm:text-base font-medium transition-colors min-h-[54px] flex items-center justify-between gap-3 active:scale-[0.99] ${stateStyle}`}
                              >
                                <span>{optionText}</span>
                                {answered && isAnswer && (
                                  <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0" />
                                )}
                              </button>
                            );
                          })}
                        </div>

                        {answered && (
                          <motion.div
                            initial={{ opacity: 0, y: 4 }}
                            animate={{ opacity: 1, y: 0 }}
                            className="pt-4 border-t border-cyan-500/20 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                          >
                            <div className="space-y-1">
                              <p
                                className={`text-sm sm:text-base font-bold ${
                                  isCorrect ? 'text-emerald-400' : 'text-amber-300'
                                }`}
                              >
                                {isCorrect
                                  ? `Circuit reinforced! +${lastEarnedXp ?? applyNeuroComboXp(exercise.xpReward, labCombo)} Neuro XP`
                                  : 'Good effort — spotting the cue builds neural flexibility:'}
                              </p>
                              <p className="text-sm text-slate-300">{exercise.explanation}</p>
                            </div>

                            <button
                              type="button"
                              data-testid="arena-next-drill"
                              onClick={advanceArenaDrill}
                              className="w-full sm:w-auto px-5 py-3 text-xs sm:text-sm font-bold bg-[#FCEE0A] text-slate-950 cyber-chamfer-sm hover:bg-yellow-300 transition-colors whitespace-nowrap shrink-0 min-h-[46px] flex items-center justify-center gap-1.5"
                            >
                              <span>{autoMix ? 'Next Auto-Mix Drill' : 'Next Prompt'}</span>
                              <ArrowRight className="w-4 h-4" />
                            </button>
                          </motion.div>
                        )}
                      </div>
                    )}

                    {/* Concise Science Insight Footer */}
                    <div className="px-4 py-3 bg-[#090D16]/90 border border-cyan-500/20 cyber-chamfer-sm flex items-start gap-2.5">
                      <FlaskConical className="w-4 h-4 text-cyan-300 shrink-0 mt-0.5" />
                      <p className="text-xs text-slate-300 leading-relaxed">
                        <span className="font-mono font-bold text-cyan-300 uppercase mr-1.5">
                          {activeMeta.domain}:
                        </span>
                        {activeMeta.scienceNote}
                      </p>
                    </div>
                  </div>
                </main>
              </motion.div>
            )}
          </AnimatePresence>,
          document.body
        )}
    </section>
  );
}
