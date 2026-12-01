import { useCallback, useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  Check,
  Crosshair,
  Gift,
  Pause,
  Play,
  RotateCcw,
  ShieldCheck,
  Timer,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { CYCLE_REWARD_CARD_ID, type CycleProgress } from '../game/rules';
import {
  playConfirmLockSound,
  playHoldPulseSound,
  playIgnitionDoneSound,
} from '../services/soundFx';
import fixerPortraitImg from '../assets/images/photo_fixer_portrait_1795941599976.jpg';
import focusBackdropImg from '../assets/images/photo_focus_backdrop_1795941601586.jpg';
import { JobCardGraphic } from './JobGraphic';
import { SECTORS, type RecoveryQuest } from '../types/recovery';

interface MissionFocusOverlayProps {
  quest: RecoveryQuest;
  soundEnabled: boolean;
  cycleProgress: CycleProgress;
  rewardText: string;
  onClose: () => void;
  onToggleStep: (quest: RecoveryQuest, stepIndex: number) => void;
  onCompleteQuest: (quest: RecoveryQuest) => void;
}

const PRESETS = [
  { label: '2 Min', seconds: 120 },
  { label: '5 Min', seconds: 300 },
  { label: '10 Min', seconds: 600 },
];

const HOLD_DURATION_MS = 950;
const FOCUS_BACKDROP_SRC = focusBackdropImg;
const FIXER_PORTRAIT_SRC = fixerPortraitImg;

export function MissionFocusOverlay({
  quest,
  soundEnabled,
  cycleProgress,
  rewardText,
  onClose,
  onToggleStep,
  onCompleteQuest,
}: MissionFocusOverlayProps) {
  const [showTimer, setShowTimer] = useState(false);
  const [durationSec, setDurationSec] = useState(120);
  const [remainingSec, setRemainingSec] = useState(120);
  const [running, setRunning] = useState(false);
  const [finished, setFinished] = useState(false);
  const [backdropError, setBackdropError] = useState(false);

  const [confirmStage, setConfirmStage] = useState(false);
  const [holdProgress, setHoldProgress] = useState(0);
  const [isHolding, setIsHolding] = useState(false);
  const [earlyReleaseHint, setEarlyReleaseHint] = useState(false);

  const holdRafRef = useRef<number | null>(null);
  const holdStartRef = useRef<number>(0);
  const lastPulseStepRef = useRef<number>(0);
  const completedLockRef = useRef<boolean>(false);

  const stopHoldLoop = useCallback(
    (releasedEarly: boolean) => {
      if (holdRafRef.current !== null) {
        window.cancelAnimationFrame(holdRafRef.current);
        holdRafRef.current = null;
      }
      setIsHolding(false);
      if (releasedEarly && !completedLockRef.current) {
        setHoldProgress(0);
        setEarlyReleaseHint(true);
      }
    },
    []
  );

  const startHold = useCallback(() => {
    if (completedLockRef.current || holdRafRef.current !== null) return;
    setEarlyReleaseHint(false);
    setIsHolding(true);
    holdStartRef.current = performance.now();
    lastPulseStepRef.current = 0;
    playHoldPulseSound(soundEnabled, 0);

    const tick = (now: number) => {
      const elapsed = now - holdStartRef.current;
      const ratio = Math.min(1, elapsed / HOLD_DURATION_MS);
      setHoldProgress(ratio);

      const pulseStep = Math.floor(ratio * 4);
      if (pulseStep > lastPulseStepRef.current && ratio < 1) {
        lastPulseStepRef.current = pulseStep;
        playHoldPulseSound(soundEnabled, pulseStep);
      }

      if (ratio >= 1) {
        holdRafRef.current = null;
        completedLockRef.current = true;
        setIsHolding(false);
        playConfirmLockSound(soundEnabled);
        onCompleteQuest(quest);
        return;
      }

      holdRafRef.current = window.requestAnimationFrame(tick);
    };

    holdRafRef.current = window.requestAnimationFrame(tick);
  }, [onCompleteQuest, quest, soundEnabled]);

  useEffect(() => {
    return () => {
      if (holdRafRef.current !== null) {
        window.cancelAnimationFrame(holdRafRef.current);
      }
    };
  }, []);

  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') {
        if (confirmStage) {
          stopHoldLoop(false);
          setHoldProgress(0);
          setConfirmStage(false);
        } else {
          onClose();
        }
      }
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [confirmStage, onClose, stopHoldLoop]);

  useEffect(() => {
    if (!running) return;
    const id = window.setInterval(() => {
      setRemainingSec((prev) => {
        if (prev <= 1) {
          setRunning(false);
          setFinished(true);
          playIgnitionDoneSound(soundEnabled);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [running, soundEnabled]);

  function handleActivateTwoMinStart() {
    setShowTimer(true);
    setDurationSec(120);
    setRemainingSec(120);
    setFinished(false);
    setRunning(true);
  }

  function selectPreset(seconds: number) {
    setRunning(false);
    setFinished(false);
    setDurationSec(seconds);
    setRemainingSec(seconds);
  }

  function resetTimer() {
    setRunning(false);
    setFinished(false);
    setRemainingSec(durationSec);
  }

  const isRewardCard = quest.id === CYCLE_REWARD_CARD_ID;
  const sectorMeta = SECTORS[quest.sector];
  const mins = String(Math.floor(remainingSec / 60)).padStart(2, '0');
  const secs = String(remainingSec % 60).padStart(2, '0');

  const progressRatio = durationSec > 0 ? remainingSec / durationSec : 0;
  const radius = 50;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference * (1 - progressRatio);
  const stepsDone = quest.completedStepIndices.length;
  const holdPercent = Math.round(holdProgress * 100);

  return (
    <motion.div
      role="dialog"
      aria-modal="true"
      aria-label={`Job Focus: ${quest.title}`}
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.25 }}
      className="fixed inset-0 z-50 bg-[#06070B] cyber-grid-bg overflow-y-auto flex flex-col"
    >
      {/* Atmospheric Rainy Night City Safehouse Backdrop */}
      {!backdropError && (
        <div aria-hidden="true" className="pointer-events-none fixed inset-0 z-0 overflow-hidden">
          <img
            src={FOCUS_BACKDROP_SRC}
            alt=""
            referrerPolicy="no-referrer"
            onError={() => setBackdropError(true)}
            className="w-full h-full object-cover opacity-35"
          />
          <div className="absolute inset-0 bg-gradient-to-b from-[#06070B]/90 via-[#06070B]/70 to-[#06070B]/95" />
        </div>
      )}
      <div aria-hidden="true" className="pointer-events-none fixed inset-0 cyber-scanlines z-0" />

      {/* Top Navigation Bar */}
      <header className="relative z-10 border-b border-cyan-500/25 bg-[#06070B]/90 backdrop-blur-md px-4 sm:px-6 py-3">
        <div className="max-w-3xl mx-auto flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={onClose}
            className="px-3.5 py-2 text-xs sm:text-sm font-semibold bg-[#0B0F19] border border-cyan-500/35 cyber-chamfer-sm text-slate-200 hover:text-[#FCEE0A] hover:border-[#FCEE0A]/60 transition-colors flex items-center gap-1.5 min-h-[44px] shrink-0"
          >
            <ArrowLeft className="w-4 h-4" />
            Back to Deck
          </button>

          <div className="flex items-center gap-2 text-xs font-mono text-slate-300 tabular-nums leading-snug">
            <Gift className="w-3.5 h-3.5 text-[#FCEE0A] shrink-0" />
            <span>
              {isRewardCard
                ? `All ${cycleProgress.total} Areas Filled · Cycle Reward Ready`
                : `${sectorMeta.label} ${cycleProgress.areaProgress[quest.sector].xp}/${cycleProgress.areaTargetXp} · ${cycleProgress.completed}/${cycleProgress.total} Areas · ${rewardText}`}
            </span>
          </div>
        </div>
      </header>

      {/* Single-Job Expanded Focal Surface (enters from right) */}
      <main className="relative z-10 flex-1 flex items-center justify-center px-3.5 sm:px-6 py-5 sm:py-10">
        <motion.div
          initial={{ opacity: 0, x: '28%', scale: 0.9 }}
          animate={{ opacity: 1, x: 0, scale: 1 }}
          exit={{ opacity: 0, x: '28%', scale: 0.92 }}
          transition={{ duration: 0.36, ease: [0.16, 1, 0.3, 1] }}
          className="max-w-2xl w-full cyber-hud-panel cyber-chamfer overflow-hidden"
        >
          <JobCardGraphic quest={quest} variant="focus" />

          <div className="p-5 sm:p-8 space-y-6">
          {/* Active Job Header & Fixer Briefing Tag */}
          <div className="space-y-2.5 text-center">
            <div className="flex flex-wrap items-center justify-center gap-2 text-xs font-mono uppercase tracking-wider">
              <img
                src={FIXER_PORTRAIT_SRC}
                alt=""
                referrerPolicy="no-referrer"
                className="w-6 h-6 rounded-full object-cover border border-[#FCEE0A]/60"
              />
              {isRewardCard ? (
                <Gift className="w-3.5 h-3.5 text-[#FCEE0A]" />
              ) : (
                <Crosshair className="w-3.5 h-3.5 text-[#FCEE0A]" />
              )}
              <span className={isRewardCard ? 'text-emerald-300' : sectorMeta.accentText}>
                {isRewardCard ? 'Cycle Reward' : `${sectorMeta.label} Job`}
              </span>
              <span className="text-slate-600">·</span>
              <span className="text-[#FCEE0A] font-bold">
                +{quest.xpReward} {isRewardCard ? 'Bonus XP' : 'XP'}
              </span>
              <span className="text-slate-600">·</span>
              <span className="text-cyan-300">{quest.estimatedMinutes} min est.</span>
            </div>
            <h1 className="font-display text-2xl sm:text-3xl font-bold text-slate-50 leading-tight text-balance">
              {quest.title}
            </h1>
            {quest.notes && (
              <p className="text-xs sm:text-sm text-slate-300 max-w-lg mx-auto leading-relaxed">
                {quest.notes}
              </p>
            )}
          </div>

          {/* 2-Min Start Button OR Revealed Countdown Timer (omitted on Cycle Reward card) */}
          {!isRewardCard && (
          <div className="py-4 border-y border-cyan-500/20">
            <AnimatePresence mode="wait">
              {!showTimer ? (
                <motion.div
                  key="two-min-prompt"
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -6 }}
                  transition={{ duration: 0.2 }}
                  className="flex justify-center"
                >
                  <button
                    type="button"
                    onClick={handleActivateTwoMinStart}
                    className="w-full sm:w-auto px-6 py-2.5 text-xs sm:text-sm font-bold bg-[#080B13] border border-[#FCEE0A]/65 text-[#FCEE0A] cyber-chamfer-sm hover:bg-[#FCEE0A]/12 active:scale-[0.97] transition-all flex items-center justify-center gap-2 whitespace-nowrap min-h-[44px]"
                  >
                    <Timer className="w-4 h-4" />
                    2-Min Start
                  </button>
                </motion.div>
              ) : (
                <motion.div
                  key="active-timer"
                  initial={{ opacity: 0, scale: 0.96 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
                  className="flex flex-col items-center gap-4"
                >
                  <div className="relative w-28 h-28 flex items-center justify-center">
                    <svg className="w-28 h-28 -rotate-90" viewBox="0 0 116 116" aria-hidden="true">
                      <circle
                        cx="58"
                        cy="58"
                        r={radius}
                        fill="none"
                        stroke="rgba(148, 163, 184, 0.16)"
                        strokeWidth="6"
                      />
                      <circle
                        cx="58"
                        cy="58"
                        r={radius}
                        fill="none"
                        stroke={finished ? '#10B981' : running ? '#FCEE0A' : '#00F0FF'}
                        strokeWidth="6"
                        strokeLinecap="round"
                        strokeDasharray={circumference}
                        strokeDashoffset={dashOffset}
                        className="transition-all duration-300"
                      />
                    </svg>
                    <div className="absolute inset-0 flex flex-col items-center justify-center">
                      <span
                        data-testid="focus-timer-readout"
                        aria-live="polite"
                        className="font-mono text-2xl font-bold text-slate-50 tabular-nums"
                      >
                        {mins}:{secs}
                      </span>
                      <span className="text-[11px] font-mono uppercase tracking-wider text-cyan-300 mt-0.5">
                        {finished ? 'Block Done' : running ? 'Focusing' : 'Paused'}
                      </span>
                    </div>
                  </div>

                  <p className="text-xs text-slate-300 text-center max-w-md leading-relaxed">
                    {finished
                      ? 'Two-minute block complete. Keep going if steady, or confirm completion below.'
                      : '2-minute rule: commit to just 2 minutes to beat initiation friction — stop guilt-free or keep going when the ring completes.'}
                  </p>

                  <div className="flex flex-col sm:flex-row items-center justify-center gap-2 w-full">
                    <div className="flex items-center justify-center gap-1.5">
                      {PRESETS.map((preset) => (
                        <button
                          key={preset.seconds}
                          type="button"
                          onClick={() => selectPreset(preset.seconds)}
                          className={`px-3 py-2 text-xs font-semibold cyber-chamfer-sm transition-colors min-h-[40px] whitespace-nowrap ${
                            durationSec === preset.seconds
                              ? 'bg-cyan-400/20 text-[#FCEE0A] border border-cyan-400/50'
                              : 'bg-[#080B13] text-slate-400 border border-slate-800 hover:text-slate-100'
                          }`}
                        >
                          {preset.label}
                        </button>
                      ))}
                    </div>

                    <div className="flex items-center justify-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => {
                          if (remainingSec === 0) setRemainingSec(durationSec);
                          setFinished(false);
                          setRunning((prev) => !prev);
                        }}
                        className="px-4 py-2 text-xs font-bold bg-[#080B13] border border-[#FCEE0A]/60 text-[#FCEE0A] cyber-chamfer-sm hover:bg-[#FCEE0A]/10 transition-colors flex items-center gap-1.5 min-h-[40px] whitespace-nowrap"
                      >
                        {running ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                        {running ? 'Pause' : 'Start Timer'}
                      </button>

                      <button
                        type="button"
                        onClick={resetTimer}
                        aria-label="Reset focus timer"
                        className="p-2 bg-[#080B13] border border-slate-700 text-slate-300 hover:text-[#FCEE0A] cyber-chamfer-sm min-h-[40px] min-w-[40px] flex items-center justify-center"
                      >
                        <RotateCcw className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
          )}

          {/* Isolated Micro-Steps Checklist */}
          {quest.steps.length > 0 && (
            <div className="space-y-2">
              <p className="text-xs font-mono text-slate-400 tabular-nums">
                {isRewardCard ? 'Reward Ritual' : 'Job Steps'} ({stepsDone}/{quest.steps.length})
              </p>
              <ul className="divide-y divide-slate-800/70">
                {quest.steps.map((stepText, idx) => {
                  const checked = quest.completedStepIndices.includes(idx);
                  return (
                    <li key={idx}>
                      <button
                        type="button"
                        onClick={() => onToggleStep(quest, idx)}
                        aria-pressed={checked}
                        className="w-full py-3 text-left flex items-start gap-3 text-sm sm:text-base hover:text-cyan-200 transition-colors min-h-[48px]"
                      >
                        <span
                          aria-hidden="true"
                          className={`mt-0.5 w-5 h-5 border flex items-center justify-center shrink-0 transition-colors ${
                            checked
                              ? 'bg-emerald-400 border-emerald-300 text-slate-950'
                              : 'border-cyan-500/50 bg-[#06070B]'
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
          )}

          {/* Single Complete Action */}
          <div className="pt-2">
            {quest.completed ? (
              <button
                type="button"
                onClick={() => onCompleteQuest(quest)}
                className="w-full px-6 py-3.5 text-sm font-bold bg-emerald-500/20 text-emerald-300 border border-emerald-400/50 cyber-chamfer-sm hover:bg-emerald-500/30 transition-all flex items-center justify-center gap-2 min-h-[50px]"
              >
                <RotateCcw className="w-4 h-4" />
                Job Completed · Undo
              </button>
            ) : (
              <button
                type="button"
                onClick={() => {
                  completedLockRef.current = false;
                  setHoldProgress(0);
                  setEarlyReleaseHint(false);
                  setConfirmStage(true);
                }}
                className="w-full px-6 py-3.5 text-sm font-bold bg-[#FCEE0A] text-slate-950 cyber-chamfer-sm hover:bg-yellow-300 active:scale-[0.98] transition-all flex items-center justify-center gap-2 min-h-[50px] shadow-[0_0_20px_rgba(252,238,10,0.22)]"
              >
                <Check className="w-4 h-4 stroke-[2.5]" />
                {isRewardCard
                  ? `Claim Reward & Start Next Cycle (+${quest.xpReward} XP)`
                  : `Complete Job (+${quest.xpReward} XP)`}
              </button>
            )}
          </div>
          </div>
        </motion.div>
      </main>

      {/* Full-Screen Tactile Hold-to-Confirm Overlay */}
      <AnimatePresence>
        {confirmStage && (
          <motion.div
            key="tactile-fullscreen-confirm"
            role="region"
            aria-label="Full-screen tactile job confirmation"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.22 }}
            className="fixed inset-0 z-50 bg-[#06070B] cyber-grid-bg flex flex-col justify-between select-none overflow-hidden"
          >
            <div aria-hidden="true" className="pointer-events-none fixed inset-0 cyber-scanlines z-0" />

            {/* Full-viewport rising energy wash as user holds */}
            <div
              aria-hidden="true"
              style={{ transform: `scaleY(${holdProgress})` }}
              className="pointer-events-none absolute inset-0 origin-bottom bg-gradient-to-t from-emerald-500/25 via-[#FCEE0A]/15 to-cyan-400/10 transition-none z-0"
            />

            {/* Top bar */}
            <div className="relative z-10 border-b border-cyan-500/25 bg-[#06070B]/90 px-4 sm:px-6 py-3">
              <div className="max-w-3xl mx-auto flex items-center justify-between gap-3">
                <button
                  type="button"
                  onClick={() => {
                    stopHoldLoop(false);
                    setHoldProgress(0);
                    setConfirmStage(false);
                  }}
                  className="px-3.5 py-2 text-xs sm:text-sm font-semibold bg-[#0B0F19] border border-cyan-500/35 cyber-chamfer-sm text-slate-200 hover:text-[#FCEE0A] hover:border-[#FCEE0A]/60 transition-colors flex items-center gap-1.5 min-h-[44px]"
                >
                  <ArrowLeft className="w-4 h-4" />
                  Back to Job
                </button>
                <span className="font-mono text-xs text-[#FCEE0A] font-bold tabular-nums">
                  +{quest.xpReward} Cred XP
                </span>
              </div>
            </div>

            {/* Central Full-Screen Tactile Ritual */}
            <motion.div
              initial={{ opacity: 0, scale: 0.94, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96 }}
              transition={{ duration: 0.26, ease: [0.16, 1, 0.3, 1] }}
              className="relative z-10 flex-1 flex flex-col items-center justify-center px-5 py-8 text-center max-w-xl w-full mx-auto space-y-6"
            >
              <div className="space-y-2">
                <p className="font-mono text-xs uppercase tracking-[0.2em] text-cyan-300 flex items-center justify-center gap-1.5">
                  <ShieldCheck className="w-4 h-4 text-[#FCEE0A]" />
                  {isRewardCard ? 'Cycle Reward Verification' : 'Fixer Payout Verification'}
                </p>
                <h2
                  className="font-display text-2xl sm:text-4xl font-bold uppercase tracking-wide text-[#FCEE0A] text-balance"
                  style={{ textShadow: '2px 2px 0px rgba(255, 0, 60, 0.7)' }}
                >
                  {isRewardCard ? 'Claim Reward & Deal Next Cycle' : 'Lock In Job Win'}
                </h2>
                <p className="text-sm sm:text-base text-slate-200 font-medium">
                  {quest.title}
                </p>
              </div>

              {/* Large Kinetic Circular Charge Gauge */}
              <div className="relative w-40 h-40 sm:w-44 sm:h-44 flex items-center justify-center">
                <svg className="w-full h-full -rotate-90" viewBox="0 0 160 160" aria-hidden="true">
                  <circle
                    cx="80"
                    cy="80"
                    r="68"
                    fill="none"
                    stroke="rgba(148, 163, 184, 0.18)"
                    strokeWidth="8"
                  />
                  <circle
                    cx="80"
                    cy="80"
                    r="68"
                    fill="none"
                    stroke={holdProgress > 0.8 ? '#10B981' : '#FCEE0A'}
                    strokeWidth="8"
                    strokeLinecap="round"
                    strokeDasharray={2 * Math.PI * 68}
                    strokeDashoffset={2 * Math.PI * 68 * (1 - holdProgress)}
                  />
                </svg>
                <div className="absolute inset-0 flex flex-col items-center justify-center">
                  <span className="font-mono text-3xl sm:text-4xl font-bold text-slate-50 tabular-nums">
                    {holdPercent}%
                  </span>
                  <span className="font-mono text-[11px] uppercase tracking-widest text-cyan-300 mt-1">
                    {isHolding ? 'Uploading' : 'Ready'}
                  </span>
                </div>
              </div>

              <p className="text-xs sm:text-sm text-slate-300 max-w-md leading-relaxed">
                {earlyReleaseHint
                  ? 'Released early — keep holding until the ring hits 100% to confirm completion.'
                  : 'Press and hold the pad below (or hold Space / Enter) until the bar reaches 100%.'}
              </p>

              <button
                type="button"
                data-testid="hold-confirm-mission"
                onPointerDown={(e) => {
                  e.currentTarget.setPointerCapture?.(e.pointerId);
                  startHold();
                }}
                onPointerUp={() => stopHoldLoop(true)}
                onPointerCancel={() => stopHoldLoop(true)}
                onKeyDown={(e) => {
                  if ((e.key === 'Enter' || e.key === ' ') && !e.repeat) {
                    e.preventDefault();
                    startHold();
                  }
                }}
                onKeyUp={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    stopHoldLoop(true);
                  }
                }}
                className={`relative w-full max-w-md overflow-hidden border-2 cyber-chamfer-sm min-h-[64px] px-6 py-4 font-bold text-base select-none touch-none transition-transform flex items-center justify-center gap-2.5 ${
                  isHolding
                    ? 'border-[#FCEE0A] scale-[0.985] shadow-[0_0_32px_rgba(252,238,10,0.35)]'
                    : 'border-[#FCEE0A]/80 bg-[#0B0F19] hover:border-[#FCEE0A]'
                }`}
              >
                <span
                  aria-hidden="true"
                  style={{ transform: `scaleX(${holdProgress})` }}
                  className="absolute inset-0 origin-left bg-gradient-to-r from-[#FCEE0A] via-amber-300 to-emerald-400"
                />
                <span
                  className={`relative z-10 flex items-center gap-2 ${
                    holdProgress > 0.45 ? 'text-slate-950' : 'text-[#FCEE0A]'
                  }`}
                >
                  <Check className="w-5 h-5 stroke-[2.5]" />
                  {isHolding
                    ? `${isRewardCard ? 'Claiming Reward' : 'Uploading Payout'}... ${holdPercent}%`
                    : isRewardCard
                      ? `Hold to Claim Reward (+${quest.xpReward} XP)`
                      : `Hold to Confirm Job (+${quest.xpReward} XP)`}
                </span>
              </button>
            </motion.div>

            <div className="relative z-10 pb-6 text-center text-[11px] font-mono text-slate-500 px-4">
              {isRewardCard
                ? 'Confirming your real-world reward logs +50 Bonus XP and deals a fresh cycle hand'
                : 'Deliberate confirmation seals your job payout and advances your cycle'}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}
