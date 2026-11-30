import { useEffect, useState } from 'react';
import { Pause, Play, RotateCcw, Timer } from 'lucide-react';
import { motion } from 'motion/react';
import { playIgnitionDoneSound } from '../services/soundFx';

interface IgnitionTimerProps {
  activeQuestTitle: string | null;
  soundEnabled: boolean;
  onClearTarget: () => void;
  onEngageTimer?: (durationSeconds: number, questTitle: string | null) => void;
}

const PRESETS = [
  { label: '2 Min Start', seconds: 120 },
  { label: '5 Min Steady', seconds: 300 },
  { label: '10 Min Focus', seconds: 600 },
];

export function IgnitionTimer({
  activeQuestTitle,
  soundEnabled,
  onClearTarget,
  onEngageTimer,
}: IgnitionTimerProps) {
  const [durationSec, setDurationSec] = useState(120);
  const [remainingSec, setRemainingSec] = useState(120);
  const [running, setRunning] = useState(false);
  const [finished, setFinished] = useState(false);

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

  const mins = String(Math.floor(remainingSec / 60)).padStart(2, '0');
  const secs = String(remainingSec % 60).padStart(2, '0');

  const progressRatio = durationSec > 0 ? remainingSec / durationSec : 0;
  const radius = 20;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference * (1 - progressRatio);

  return (
    <section
      aria-label="Low-Friction Ignition Timer"
      className="cyber-hud-panel cyber-chamfer p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4"
    >
      <div className="space-y-1 min-w-0">
        <div className="flex items-center gap-2 text-sm font-semibold text-slate-100">
          <Timer className="w-4 h-4 text-[#FCEE0A] shrink-0" />
          <span>Low-Friction Start Timer</span>
        </div>
        <p className="text-xs text-slate-400">
          {activeQuestTitle ? (
            <>
              Target: <span className="text-[#FCEE0A] font-medium">{activeQuestTitle}</span>{' '}
              <button
                type="button"
                onClick={onClearTarget}
                className="underline text-slate-400 hover:text-slate-200 ml-1"
              >
                Clear
              </button>
            </>
          ) : (
            'When starting feels impossible, commit to just 2 minutes. You are allowed to stop after.'
          )}
        </p>
        {finished && (
          <p className="text-xs font-medium text-emerald-400">
            Interval complete. Keep going only if your energy feels steady.
          </p>
        )}
      </div>

      <div className="flex flex-wrap items-center justify-between sm:justify-end gap-3 shrink-0">
        <div className="flex items-center gap-1.5">
          {PRESETS.map((preset) => (
            <button
              key={preset.seconds}
              type="button"
              onClick={() => selectPreset(preset.seconds)}
              className={`px-2.5 py-2 text-xs font-semibold cyber-chamfer-sm transition-colors whitespace-nowrap min-h-[38px] ${
                durationSec === preset.seconds
                  ? 'bg-cyan-400/20 text-[#FCEE0A] border border-cyan-400/50'
                  : 'bg-[#080B13] text-slate-400 border border-slate-800 hover:text-slate-200'
              }`}
            >
              {preset.label}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-3">
          <motion.div
            animate={running ? { scale: [1, 1.05, 1] } : { scale: 1 }}
            transition={running ? { repeat: Infinity, duration: 2 } : undefined}
            className="relative w-12 h-12 flex items-center justify-center shrink-0"
          >
            <svg className="w-12 h-12 -rotate-90" viewBox="0 0 48 48" aria-hidden="true">
              <circle
                cx="24"
                cy="24"
                r={radius}
                fill="none"
                stroke="rgba(148, 163, 184, 0.16)"
                strokeWidth="3"
              />
              <circle
                cx="24"
                cy="24"
                r={radius}
                fill="none"
                stroke={finished ? '#10B981' : running ? '#FCEE0A' : '#00F0FF'}
                strokeWidth="3"
                strokeLinecap="round"
                strokeDasharray={circumference}
                strokeDashoffset={dashOffset}
                className="transition-all duration-300"
              />
            </svg>
            <span
              aria-live="polite"
              className="absolute font-mono text-xs font-bold text-slate-100 tabular-nums"
            >
              {mins}:{secs}
            </span>
          </motion.div>

          <button
            type="button"
            onClick={() => {
              const startingFresh = !running;
              if (remainingSec === 0) {
                setRemainingSec(durationSec);
              }
              setFinished(false);
              setRunning((prev) => !prev);
              if (startingFresh && onEngageTimer) {
                onEngageTimer(durationSec, activeQuestTitle);
              }
            }}
            className="px-4 py-2.5 text-xs font-bold bg-[#FCEE0A] text-slate-950 cyber-chamfer-sm hover:bg-yellow-300 active:scale-[0.97] transition-all flex items-center gap-1.5 whitespace-nowrap min-h-[44px]"
          >
            {running ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
            {running ? 'Pause' : 'Start Timer'}
          </button>

          <button
            type="button"
            onClick={resetTimer}
            aria-label="Reset ignition timer"
            className="p-2.5 bg-[#080B13] border border-cyan-500/30 cyber-chamfer-sm text-slate-300 hover:text-[#FCEE0A] transition-colors min-h-[44px] min-w-[44px] flex items-center justify-center"
          >
            <RotateCcw className="w-4 h-4" />
          </button>
        </div>
      </div>
    </section>
  );
}
