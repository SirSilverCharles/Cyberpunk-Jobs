import { useEffect, useState } from 'react';
import { ArrowRight, Sparkles } from 'lucide-react';
import { motion } from 'motion/react';
import emblemCoreImg from '../assets/images/photo_emblem_core_1795941599338.jpg';
import titleDesktopImg from '../assets/images/photo_title_desktop_1795941599199.jpg';
import titleMobileImg from '../assets/images/photo_title_mobile_1795941599449.jpg';
import { calculateLevel } from '../game/rules';

interface TitleScreenProps {
  xp: number;
  streakDays: number;
  isAuthenticated: boolean;
  displayName: string;
  onStart: () => void;
}

const DESKTOP_KEY_ART = titleDesktopImg;
const MOBILE_KEY_ART = titleMobileImg;
const EMBLEM_ART = emblemCoreImg;

export function TitleScreen({
  xp,
  streakDays,
  isAuthenticated,
  displayName,
  onStart,
}: TitleScreenProps) {
  const [desktopImgError, setDesktopImgError] = useState(false);
  const [mobileImgError, setMobileImgError] = useState(false);
  const levelInfo = calculateLevel(xp);

  useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        onStart();
      }
    }
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onStart]);

  return (
    <motion.div
      role="dialog"
      aria-modal="true"
      aria-label="NeuroGrid Recovery Title Screen"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0, scale: 1.03, filter: 'brightness(1.25)' }}
      transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
      className="fixed inset-0 z-50 bg-[#06070B] text-slate-100 overflow-hidden flex flex-col justify-between select-none"
    >
      {/* Full-bleed responsive key art backdrop */}
      <div aria-hidden="true" className="absolute inset-0 overflow-hidden">
        {!desktopImgError ? (
          <img
            src={DESKTOP_KEY_ART}
            alt="Night City skyline with neon yellow and cyan light shafts"
            referrerPolicy="no-referrer"
            onError={() => setDesktopImgError(true)}
            className="hidden md:block w-full h-full object-cover animate-cyber-kenburns"
          />
        ) : (
          <div className="hidden md:block w-full h-full bg-gradient-to-br from-[#0B1224] via-[#06070B] to-[#1A0814]" />
        )}

        {!mobileImgError ? (
          <img
            src={MOBILE_KEY_ART}
            alt="Vertical Night City skyline with glowing neon towers"
            referrerPolicy="no-referrer"
            onError={() => setMobileImgError(true)}
            className="block md:hidden w-full h-full object-cover animate-cyber-kenburns"
          />
        ) : (
          <div className="block md:hidden w-full h-full bg-gradient-to-b from-[#0B1224] via-[#06070B] to-[#1A0814]" />
        )}

        {/* Measured directional scrim for high contrast text legibility */}
        <div className="absolute inset-0 bg-gradient-to-r from-[#06070B]/95 via-[#06070B]/70 to-[#06070B]/30 hidden md:block" />
        <div className="absolute inset-0 bg-gradient-to-t from-[#06070B] via-[#06070B]/75 to-[#06070B]/50 md:hidden" />
        <div className="absolute inset-0 cyber-scanlines opacity-75" />

        {/* Animated sweeping scanner beam */}
        <div className="absolute inset-x-0 h-24 bg-gradient-to-b from-transparent via-cyan-400/12 to-transparent animate-cyber-sweep" />
      </div>

      {/* Top accent stripe */}
      <div className="relative z-10 w-full flex items-center justify-between px-6 sm:px-10 pt-6 sm:pt-8">
        <div className="flex items-center gap-3">
          <img
            src={EMBLEM_ART}
            alt="NeuroGrid Neural Emblem"
            referrerPolicy="no-referrer"
            className="w-10 h-10 sm:w-12 sm:h-12 cyber-chamfer-sm object-cover border border-[#FCEE0A]/60"
          />
          <span className="font-mono text-xs tracking-wider text-cyan-300 tabular-nums">
            {isAuthenticated ? `${displayName} · Cloud Synced` : 'Local Sanctuary'}
          </span>
        </div>

        <span className="font-mono text-xs text-[#FCEE0A] tabular-nums">
          Cred {levelInfo.level} · {xp} XP
        </span>
      </div>

      {/* Main Title Lockup in calm negative space */}
      <div className="relative z-10 max-w-[1200px] w-full mx-auto px-6 sm:px-10 my-auto py-8">
        <div className="max-w-xl space-y-6">
          <motion.div
            initial={{ opacity: 0, x: -24 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.45, delay: 0.08, ease: [0.16, 1, 0.3, 1] }}
            className="space-y-3"
          >
            {/* Bespoke SVG Cyberpunk Slash Emblem + Wordmark */}
            <div className="flex items-center gap-3">
              <svg
                viewBox="0 0 44 14"
                className="w-11 h-3.5 shrink-0"
                aria-hidden="true"
              >
                <polygon points="0,14 10,0 24,0 14,14" fill="#FCEE0A" />
                <polygon points="20,14 30,0 38,0 28,14" fill="#FF003C" />
                <polygon points="34,14 40,6 44,6 38,14" fill="#00F0FF" />
              </svg>
              <span className="text-xs sm:text-sm font-mono text-cyan-300 tracking-wide">
                {levelInfo.title} · {streakDays}d Streak
              </span>
            </div>

            <h1
              className="font-display font-bold tracking-tight text-balance leading-[0.95] text-[#FCEE0A]"
              style={{
                fontSize: 'clamp(2.75rem, 8vw, 5.5rem)',
                textShadow: '3px 3px 0px #FF003C, 0 0 28px rgba(252, 238, 10, 0.25)',
              }}
            >
              NEUROGRID
            </h1>
            <p className="font-display text-lg sm:text-2xl font-semibold text-slate-100 tracking-wide">
              Cognitive Restoration Deck
            </p>
          </motion.div>

          <motion.p
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4, delay: 0.2, ease: [0.16, 1, 0.3, 1] }}
            className="text-sm sm:text-base text-slate-200/95 leading-relaxed max-w-md"
          >
            Gentle momentum for ADHD and post-episode brain fog across Recovery, Organize, Clean,
            and Build Systems.
          </motion.p>

          <motion.div
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4, delay: 0.32, ease: [0.16, 1, 0.3, 1] }}
            className="flex flex-wrap items-center gap-4 pt-2"
          >
            <button
              type="button"
              data-start="true"
              onClick={onStart}
              className="group relative px-7 py-4 bg-[#FCEE0A] text-slate-950 font-display font-bold text-base sm:text-lg tracking-wide cyber-chamfer hover:bg-yellow-300 active:scale-[0.97] transition-all flex items-center gap-3 min-h-[52px] shadow-[0_0_25px_rgba(252,238,10,0.35)]"
            >
              <span>Enter Grid</span>
              <ArrowRight className="w-5 h-5 transition-transform group-hover:translate-x-1" />
            </button>

            <div className="flex items-center gap-2 text-xs text-cyan-200 font-mono">
              <Sparkles className="w-4 h-4 text-[#FCEE0A]" />
              <span>Fixer Jobs, Cycle Rewards, Breach Matrix & 2-Min Focus Ready</span>
            </div>
          </motion.div>
        </div>
      </div>

      {/* Clean single-line bottom control hint */}
      <div className="relative z-10 w-full px-6 sm:px-10 pb-6 sm:pb-8 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs text-slate-300/85">
        <span className="font-mono">
          Press Enter / Tap Enter Grid · 4 Recovery Sectors · Unhurried Pace
        </span>
        <span className="text-slate-400">
          Supportive behavioral deck · Not medical advice
        </span>
      </div>
    </motion.div>
  );
}
