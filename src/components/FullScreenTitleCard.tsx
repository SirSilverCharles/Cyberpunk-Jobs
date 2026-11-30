import { useEffect } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import emblemCoreImg from '../assets/images/photo_emblem_core_1795941599338.jpg';

export type TitleCardAccent = 'yellow' | 'cyan' | 'crimson' | 'emerald';

export interface FullScreenCardEvent {
  id: number;
  kicker: string;
  title: string;
  subtitle: string;
  xpText?: string;
  accent: TitleCardAccent;
  sticky?: boolean;
  actionLabel?: string;
  durationMs?: number;
}

interface FullScreenTitleCardProps {
  event: FullScreenCardEvent | null;
  onDismiss: () => void;
}

const EMBLEM_ART = emblemCoreImg;

const ACCENT_STYLE: Record<
  TitleCardAccent,
  { main: string; shadow: string; bar: string; border: string; glow: string }
> = {
  yellow: {
    main: 'text-[#FCEE0A]',
    shadow: '3px 3px 0px #FF003C, 0 0 36px rgba(252,238,10,0.42)',
    bar: 'bg-[#FCEE0A]',
    border: 'border-[#FCEE0A]/65',
    glow: 'from-[#FCEE0A]/20 via-[#FF003C]/10 to-transparent',
  },
  cyan: {
    main: 'text-cyan-300',
    shadow: '3px 3px 0px #0E7490, 0 0 36px rgba(0,240,255,0.42)',
    bar: 'bg-cyan-400',
    border: 'border-cyan-400/65',
    glow: 'from-cyan-400/20 via-[#FCEE0A]/10 to-transparent',
  },
  crimson: {
    main: 'text-[#FF2A5F]',
    shadow: '3px 3px 0px #FCEE0A, 0 0 36px rgba(255,0,60,0.45)',
    bar: 'bg-[#FF003C]',
    border: 'border-[#FF003C]/65',
    glow: 'from-[#FF003C]/22 via-[#FCEE0A]/12 to-transparent',
  },
  emerald: {
    main: 'text-emerald-300',
    shadow: '3px 3px 0px #047857, 0 0 36px rgba(16,185,129,0.42)',
    bar: 'bg-emerald-400',
    border: 'border-emerald-400/65',
    glow: 'from-emerald-400/22 via-cyan-400/10 to-transparent',
  },
};

export function FullScreenTitleCard({ event, onDismiss }: FullScreenTitleCardProps) {
  useEffect(() => {
    if (!event) return;
    function onKey(e: KeyboardEvent) {
      if (e.key === 'Escape' || e.key === ' ' || e.key === 'Enter') {
        onDismiss();
      }
    }
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [event, onDismiss]);

  const durationSec = ((event?.durationMs ?? 3500) / 1000);

  return (
    <AnimatePresence>
      {event && (
        <motion.div
          key={event.id}
          role="status"
          aria-live="assertive"
          onClick={() => {
            if (!event.sticky) onDismiss();
          }}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.3 }}
          className={`fixed inset-0 z-50 bg-[#06070B]/92 backdrop-blur-sm flex items-center justify-center p-6 select-none overflow-hidden ${
            event.sticky ? 'cursor-default' : 'cursor-pointer'
          }`}
        >
          {/* Ambient radial celebration glow */}
          <motion.div
            aria-hidden="true"
            initial={{ opacity: 0, scale: 0.7 }}
            animate={{ opacity: [0, 1, 0.85], scale: [0.75, 1.08, 1] }}
            transition={{ duration: 0.9, ease: [0.16, 1, 0.3, 1] }}
            className={`pointer-events-none absolute w-[680px] h-[340px] rounded-full blur-3xl bg-gradient-to-r ${ACCENT_STYLE[event.accent].glow}`}
          />

          {/* Diagonal animated Cyberpunk slash sweeps */}
          <motion.div
            aria-hidden="true"
            initial={{ x: '-115%', skewX: -18 }}
            animate={{ x: '115%', skewX: -18 }}
            transition={{ duration: 0.95, ease: [0.16, 1, 0.3, 1] }}
            className="absolute inset-y-0 w-52 bg-gradient-to-r from-transparent via-[#FCEE0A]/25 to-transparent pointer-events-none"
          />
          <motion.div
            aria-hidden="true"
            initial={{ x: '-125%', skewX: -18 }}
            animate={{ x: '120%', skewX: -18 }}
            transition={{ duration: 1.15, delay: 0.14, ease: [0.16, 1, 0.3, 1] }}
            className="absolute inset-y-0 w-24 bg-gradient-to-r from-transparent via-cyan-400/20 to-transparent pointer-events-none"
          />

          {/* Horizontal Hazard Band Wrapping the Central Title Lockup */}
          <motion.div
            initial={{ scaleX: 0, opacity: 0.7 }}
            animate={{ scaleX: 1, opacity: 1 }}
            exit={{ scaleX: 0, opacity: 0 }}
            transition={{ duration: 0.42, ease: [0.16, 1, 0.3, 1] }}
            className={`relative z-10 w-full py-8 sm:py-10 px-6 border-y ${ACCENT_STYLE[event.accent].border} bg-[#0B0F19]/95 cyber-hazard-stripe overflow-hidden`}
          >
            {!event.sticky && (
              <motion.div
                aria-hidden="true"
                initial={{ scaleX: 1 }}
                animate={{ scaleX: 0 }}
                transition={{ duration: durationSec, ease: 'linear' }}
                className={`absolute bottom-0 inset-x-0 h-[3px] origin-left ${ACCENT_STYLE[event.accent].bar} opacity-90`}
              />
            )}

            <motion.div
              initial={{ opacity: 0, scale: 0.88, y: 18 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 1.04, y: -12 }}
              transition={{ duration: 0.38, ease: [0.16, 1, 0.3, 1] }}
              className="relative z-10 max-w-3xl mx-auto text-center space-y-3"
            >
              <div className="flex items-center justify-center gap-3">
                <motion.img
                  src={EMBLEM_ART}
                  alt=""
                  referrerPolicy="no-referrer"
                  initial={{ rotate: -22, scale: 0.65 }}
                  animate={{ rotate: 0, scale: 1 }}
                  transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
                  className="w-12 h-12 sm:w-14 sm:h-14 cyber-chamfer-sm object-cover border border-[#FCEE0A]/75 shadow-[0_0_20px_rgba(252,238,10,0.28)]"
                />
              </div>

              <motion.p
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.08, duration: 0.3 }}
                className="font-mono text-xs sm:text-sm tracking-widest uppercase text-cyan-300"
              >
                {event.kicker}
              </motion.p>

              <motion.h2
                initial={{ opacity: 0, scale: 0.94 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ delay: 0.14, duration: 0.36, ease: [0.16, 1, 0.3, 1] }}
                className={`font-display font-bold tracking-tight uppercase leading-none text-balance ${ACCENT_STYLE[event.accent].main}`}
                style={{
                  fontSize: 'clamp(2.1rem, 7vw, 4.75rem)',
                  textShadow: ACCENT_STYLE[event.accent].shadow,
                }}
              >
                {event.title}
              </motion.h2>

              <motion.p
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.22, duration: 0.3 }}
                className="text-sm sm:text-base text-slate-200 max-w-xl mx-auto"
              >
                {event.subtitle}
              </motion.p>

              {event.xpText && (
                <motion.p
                  initial={{ opacity: 0, scale: 0.9, y: 8 }}
                  animate={{ opacity: 1, scale: [0.9, 1.08, 1], y: 0 }}
                  transition={{ delay: 0.28, duration: 0.42 }}
                  className="font-mono text-base sm:text-xl font-bold text-[#FCEE0A] tabular-nums pt-1"
                >
                  {event.xpText}
                </motion.p>
              )}

              {event.actionLabel ? (
                <div className="pt-3 flex justify-center">
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onDismiss();
                    }}
                    className="px-6 py-3 text-sm font-bold bg-[#FCEE0A] text-slate-950 cyber-chamfer-sm hover:bg-yellow-300 active:scale-[0.98] transition-all min-h-[48px] shadow-[0_0_24px_rgba(252,238,10,0.4)]"
                  >
                    {event.actionLabel}
                  </button>
                </div>
              ) : (
                <motion.p
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  transition={{ delay: 0.45 }}
                  className="text-[11px] font-mono text-slate-400 pt-1"
                >
                  Tap anywhere to continue
                </motion.p>
              )}
            </motion.div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

interface ScreenWipeOverlayProps {
  wipeKey: number;
  label: string;
}

export function ScreenWipeOverlay({ wipeKey, label }: ScreenWipeOverlayProps) {
  return (
    <AnimatePresence>
      {wipeKey > 0 && (
        <motion.div
          key={wipeKey}
          aria-hidden="true"
          initial={{ opacity: 1 }}
          animate={{ opacity: 0 }}
          transition={{ duration: 0.44, delay: 0.14 }}
          className="fixed inset-0 z-40 pointer-events-none overflow-hidden flex items-center justify-center"
        >
          {/* Full-screen kinetic diagonal yellow & obsidian wipe */}
          <motion.div
            initial={{ x: '-120%', skewX: -14 }}
            animate={{ x: '125%', skewX: -14 }}
            transition={{ duration: 0.48, ease: [0.22, 1, 0.36, 1] }}
            className="absolute inset-y-0 w-[130%] bg-gradient-to-r from-[#FF003C] via-[#FCEE0A] to-[#00F0FF] opacity-90"
          />
          <motion.div
            initial={{ x: '-125%', skewX: -14 }}
            animate={{ x: '125%', skewX: -14 }}
            transition={{ duration: 0.44, delay: 0.04, ease: [0.22, 1, 0.36, 1] }}
            className="absolute inset-y-0 w-[115%] bg-[#06070B]"
          />
          <motion.span
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: [0, 1, 0], scale: [0.92, 1, 1.04] }}
            transition={{ duration: 0.44 }}
            className="relative z-10 font-display font-bold text-2xl sm:text-4xl tracking-widest uppercase text-[#FCEE0A]"
            style={{ textShadow: '2px 2px 0px #FF003C' }}
          >
            {label}
          </motion.span>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
