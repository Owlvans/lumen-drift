// Lumen Drift — tuning and palette. One matching palette across the whole game:
// deep indigo night, warm amber for the player, cyan for what you collect, crimson for
// what kills you, warm cream for text. Threats are the brightest warm colour on the
// darkest field, so the eye always lands on the nearest danger first.
export const FIELD = { width: 960, height: 540 };

export const PALETTE = {
  skyTop: '#0b0e2a',
  skyBottom: '#1c1448',
  nebulaA: 'rgba(88, 60, 180, 0.20)',
  nebulaB: 'rgba(20, 120, 160, 0.14)',
  star: '#dfe6ff',
  playerCore: '#fff6d8',
  playerGlow: '#ffc53d',
  playerTrail: 'rgba(255, 197, 61, 0.55)',
  mote: '#4de8e8',
  moteGlow: 'rgba(77, 232, 232, 0.55)',
  shardEdge: '#ff4d6d',
  shardCore: '#5c0a1e',
  shardGlow: 'rgba(255, 77, 109, 0.5)',
  text: '#fff3d6',
  textDim: '#b9b3e6',
  banner: '#ffc53d',
  danger: '#ff4d6d',
};

export const STEP = 1 / 60;

export const PLAYER = {
  radius: 13,
  accel: 2600, // px/s^2 toward the pointer or keys
  maxSpeed: 430,
  damping: 4.2, // per second, how fast velocity bleeds off
  trailLength: 26,
  invulnerableSeconds: 2,
};

export const MOTE = {
  radius: 9,
  baseValue: 10,
  targetOnField: 7,
  respawnDelaySeconds: 0.4,
};

export const SHARD = {
  baseRadius: 15,
  baseSpeed: 62,
  speedPerWave: 11,
  maxSpeed: 210,
  baseCount: 5,
  countPerWave: 3,
  maxCount: 34,
};

// Skim: flying close to a shard without touching it charges the multiplier.
export const SKIM = {
  band: 56, // px beyond the shard's edge where a skim counts
  chargePerSecond: 55,
  chargePerLevel: 100,
  maxMultiplier: 8,
  decayPerSecond: 0.55, // multiplier levels lost per second idle
};

export const WAVE = {
  motesToClear: (wave) => Math.min(8 + wave, 16),
  clearBonus: 250,
  bannerSeconds: 2.2,
};

export const LIVES_START = 3;
