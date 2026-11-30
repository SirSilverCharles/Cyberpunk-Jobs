let audioCtx: AudioContext | null = null;

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const Ctx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Ctx) return null;
  if (!audioCtx) {
    audioCtx = new Ctx();
  }
  if (audioCtx.state === 'suspended') {
    void audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

function playTone(
  frequency: number,
  durationSec: number,
  type: OscillatorType = 'sine',
  gainPeak = 0.06,
  delaySec = 0
): void {
  const ctx = getAudioContext();
  if (!ctx) return;

  const now = ctx.currentTime + delaySec;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();

  osc.type = type;
  osc.frequency.setValueAtTime(frequency, now);

  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.exponentialRampToValueAtTime(gainPeak, now + 0.015);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + durationSec);

  osc.connect(gain);
  gain.connect(ctx.destination);

  osc.start(now);
  osc.stop(now + durationSec + 0.02);
}

export function playStepCheckSound(enabled: boolean, combo = 1): void {
  if (!enabled) return;
  const pitchBoost = Math.min(1.35, 1 + (Math.max(1, combo) - 1) * 0.07);
  playTone(523.25 * pitchBoost, 0.11, 'triangle', 0.045, 0);
  playTone(659.25 * pitchBoost, 0.14, 'sine', 0.04, 0.05);
}

export function playQuestCompleteSound(enabled: boolean): void {
  if (!enabled) return;
  playTone(440, 0.14, 'triangle', 0.05, 0);
  playTone(554.37, 0.16, 'triangle', 0.05, 0.07);
  playTone(659.25, 0.24, 'sine', 0.055, 0.14);
  playTone(880, 0.3, 'sine', 0.045, 0.22);
}

export function playIgnitionDoneSound(enabled: boolean): void {
  if (!enabled) return;
  playTone(392, 0.22, 'sine', 0.055, 0);
  playTone(523.25, 0.28, 'sine', 0.055, 0.18);
  playTone(783.99, 0.4, 'triangle', 0.05, 0.36);
}

export function playHoldPulseSound(enabled: boolean, step: number): void {
  if (!enabled) return;
  const freq = 320 + step * 95;
  playTone(freq, 0.07, 'triangle', 0.035, 0);
}

export function playConfirmLockSound(enabled: boolean): void {
  if (!enabled) return;
  playTone(587.33, 0.1, 'triangle', 0.05, 0);
  playTone(880, 0.22, 'sine', 0.06, 0.07);
}
