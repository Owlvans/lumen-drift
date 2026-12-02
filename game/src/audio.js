// audio.js — small WebAudio bleeps made in code: pickup, skim, hit, wave clear. No audio files.

export function createAudio() {
  let ctx = null;
  let muted = false;

  function ensureContext() {
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (AC) ctx = new AC();
    }
    if (ctx && ctx.state === "suspended") ctx.resume();
    return ctx;
  }

  function tone(freqStart, freqEnd, seconds, type, volume) {
    if (muted) return;
    const ac = ensureContext();
    if (!ac) return;
    const osc = ac.createOscillator();
    const gain = ac.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freqStart, ac.currentTime);
    osc.frequency.exponentialRampToValueAtTime(Math.max(30, freqEnd), ac.currentTime + seconds);
    gain.gain.setValueAtTime(volume, ac.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ac.currentTime + seconds);
    osc.connect(gain).connect(ac.destination);
    osc.start();
    osc.stop(ac.currentTime + seconds);
  }

  return {
    unlock() { ensureContext(); },
    toggleMute() { muted = !muted; return muted; },
    isMuted() { return muted; },
    pickup() { tone(880, 1320, 0.09, "sine", 0.12); },
    prism() { tone(660, 1760, 0.18, "triangle", 0.14); },
    skim() { tone(1200, 1900, 0.07, "sine", 0.08); },
    hit() { tone(220, 55, 0.32, "sawtooth", 0.18); },
    waveClear() { tone(523, 1046, 0.22, "triangle", 0.13); },
    gameOver() { tone(392, 98, 0.6, "triangle", 0.15); },
  };
}
