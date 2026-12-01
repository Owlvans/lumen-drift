// Lumen Drift — synthesised sound effects. No audio files: every sound is an oscillator
// through a gain envelope on a lazily created AudioContext (created on the first input, so
// autoplay rules never block it). M toggles mute.
let ctx = null;
let muted = false;

export function ensureAudio() {
  if (ctx === null) {
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      ctx = new AC();
    } catch {
      ctx = null;
    }
  }
  if (ctx !== null && ctx.state === 'suspended') void ctx.resume();
}

export function toggleMute() {
  muted = !muted;
  return muted;
}

function tone(freqStart, freqEnd, seconds, type, volume) {
  if (ctx === null || muted) return;
  const now = ctx.currentTime;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freqStart, now);
  osc.frequency.exponentialRampToValueAtTime(Math.max(1, freqEnd), now + seconds);
  gain.gain.setValueAtTime(volume, now);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + seconds);
  osc.connect(gain).connect(ctx.destination);
  osc.start(now);
  osc.stop(now + seconds + 0.02);
}

/** Mote collected: pitch rises with the multiplier, so a hot streak sounds hot. */
export function playCollect(multiplier) {
  const base = 520 + multiplier * 60;
  tone(base, base * 1.6, 0.12, 'sine', 0.16);
}

/** Skim level gained: a bright shimmer. */
export function playSkim(multiplier) {
  tone(880 + multiplier * 90, 1760, 0.18, 'triangle', 0.1);
}

/** Shard hit: a low thud. */
export function playDeath() {
  tone(220, 55, 0.35, 'sawtooth', 0.2);
  tone(110, 40, 0.4, 'square', 0.12);
}

/** Wave cleared: a short rising arpeggio. */
export function playWaveClear() {
  tone(523, 523, 0.1, 'sine', 0.14);
  setTimeout(() => tone(659, 659, 0.1, 'sine', 0.14), 90);
  setTimeout(() => tone(784, 1046, 0.22, 'sine', 0.16), 180);
}

/** Game over: a falling two-note sigh. */
export function playGameOver() {
  tone(392, 392, 0.25, 'triangle', 0.16);
  setTimeout(() => tone(311, 233, 0.5, 'triangle', 0.16), 240);
}
