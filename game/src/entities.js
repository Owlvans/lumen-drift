// entities.js — the world: pilot, motes, prisms, and the three threat kinds with their wave patterns.
// Threats: SHARD drifts and spins. SPLITTER is big and breaks into shards. CHASER steers at the pilot.
// Waves escalate in readable patterns: streams, rings, crosses and chaser packs, announced by name.

import { PALETTE, TUNING, VIEW } from "./config.js";
import { range } from "./random.js";

export function createWorld(random) {
  return {
    random,
    pilot: { x: VIEW.width / 2, y: VIEW.height - 150, vx: 0, vy: 0, trail: [], shieldUntil: 0 },
    motes: [],
    threats: [],
    popups: [],
    particles: [],
    stars: makeStars(random),
    wave: 0,
    motesNeeded: 0,
    motesEaten: 0,
    waveName: "",
    bannerUntil: 0,
    time: 0,
  };
}

function makeStars(random) {
  const stars = [];
  for (let i = 0; i < 150; i++) {
    stars.push({ x: random() * VIEW.width, y: random() * VIEW.height, r: range(random, 0.7, 2.1), bright: random() > 0.72 });
  }
  return stars;
}

export function addPopup(world, x, y, text, color) {
  world.popups.push({ x, y, text, color: color || PALETTE.accent, born: world.time, life: 0.9 });
}

export function burst(world, x, y, color, count) {
  for (let i = 0; i < count; i++) {
    const a = world.random() * Math.PI * 2;
    const s = range(world.random, 40, 260);
    world.particles.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, color, born: world.time, life: range(world.random, 0.3, 0.7), r: range(world.random, 2, 4.5) });
  }
}

function mote(world, x, y, kind) {
  world.motes.push({ x, y, kind: kind || "mote", r: kind === "prism" ? 13 : 11, pulse: world.random() * Math.PI * 2 });
}

function threat(world, kind, x, y, vx, vy) {
  const sizes = { shard: 16, splitter: 27, chaser: 18 };
  world.threats.push({ kind, x, y, vx, vy, r: sizes[kind], spin: range(world.random, -2.4, 2.4), angle: world.random() * Math.PI * 2, skimmed: false });
}

function spawnAtEdge(world, kind) {
  const side = Math.floor(world.random() * 4);
  let x, y;
  if (side === 0) { x = world.random() * VIEW.width; y = -30; }
  else if (side === 1) { x = VIEW.width + 30; y = world.random() * VIEW.height * 0.7; }
  else if (side === 2) { x = -30; y = world.random() * VIEW.height * 0.7; }
  else { x = world.random() * VIEW.width; y = -30; }
  const tx = VIEW.width / 2 + range(world.random, -260, 260);
  const ty = VIEW.height / 2 + range(world.random, -160, 160);
  const speed = range(world.random, 55, 105) + world.wave * 7;
  const dx = tx - x, dy = ty - y, len = Math.hypot(dx, dy) || 1;
  threat(world, kind, x, y, (dx / len) * speed, (dy / len) * speed);
}

// Wave patterns: each wave is one named, readable pattern so deaths always have a clear reason.
const PATTERNS = [
  { name: "FIRST CURRENT", motes: 8, shards: 5, splitters: 0, chasers: 0 },
  { name: "CROSS DRIFT", motes: 9, shards: 8, splitters: 0, chasers: 0 },
  { name: "THE SPLIT", motes: 10, shards: 7, splitters: 2, chasers: 0 },
  { name: "RING OF SHARDS", motes: 11, shards: 12, splitters: 1, chasers: 0 },
  { name: "FIRST HUNTER", motes: 11, shards: 9, splitters: 1, chasers: 2 },
  { name: "DOUBLE STREAM", motes: 12, shards: 14, splitters: 2, chasers: 1 },
  { name: "PRISM RUSH", motes: 12, shards: 13, splitters: 2, chasers: 3 },
  { name: "THE STORM", motes: 14, shards: 17, splitters: 3, chasers: 3 },
];

export function startWave(world, waveNumber) {
  const pattern = PATTERNS[Math.min(waveNumber - 1, PATTERNS.length - 1)];
  const extra = Math.max(0, waveNumber - PATTERNS.length);
  world.wave = waveNumber;
  world.waveName = pattern.name;
  world.motesNeeded = pattern.motes + extra;
  world.motesEaten = 0;
  world.bannerUntil = world.time + 1.8;
  world.motes.length = 0;
  world.threats.length = 0;

  for (let i = 0; i < world.motesNeeded; i++) {
    mote(world, range(world.random, 70, VIEW.width - 70), range(world.random, 130, VIEW.height - 70));
  }
  if (waveNumber % 3 === 0) mote(world, range(world.random, 150, VIEW.width - 150), range(world.random, 180, 420), "prism");
  if (waveNumber === 4) {
    // Ring pattern: a circle of shards around the centre with gaps to fly through.
    for (let i = 0; i < 12; i++) {
      if (i === 2 || i === 7) continue;
      const a = (i / 12) * Math.PI * 2;
      threat(world, "shard", VIEW.width / 2 + Math.cos(a) * 300, VIEW.height / 2 + Math.sin(a) * 190, -Math.cos(a) * 26, -Math.sin(a) * 26);
    }
  }
  const shardCount = pattern.shards + extra * 2;
  for (let i = 0; i < shardCount; i++) spawnAtEdge(world, "shard");
  for (let i = 0; i < pattern.splitters; i++) spawnAtEdge(world, "splitter");
  for (let i = 0; i < pattern.chasers + Math.floor(extra / 2); i++) spawnAtEdge(world, "chaser");
}

export function splitThreat(world, t) {
  for (let i = 0; i < 3; i++) {
    const a = world.random() * Math.PI * 2;
    threat(world, "shard", t.x, t.y, Math.cos(a) * 120, Math.sin(a) * 120);
  }
}

export function stepWorld(world, dt) {
  world.time += dt;
  const p = world.pilot;
  p.trail.push({ x: p.x, y: p.y, born: world.time });
  p.trail = p.trail.filter((s) => world.time - s.born < 0.28);
  p.x = Math.max(24, Math.min(VIEW.width - 24, p.x));
  p.y = Math.max(96, Math.min(VIEW.height - 24, p.y));

  for (const t of world.threats) {
    if (t.kind === "chaser") {
      const dx = p.x - t.x, dy = p.y - t.y, len = Math.hypot(dx, dy) || 1;
      const steer = 130 * dt;
      t.vx += (dx / len) * steer;
      t.vy += (dy / len) * steer;
      const sp = Math.hypot(t.vx, t.vy), max = 148 + world.wave * 6;
      if (sp > max) { t.vx = (t.vx / sp) * max; t.vy = (t.vy / sp) * max; }
    }
    t.x += t.vx * dt;
    t.y += t.vy * dt;
    t.angle += t.spin * dt;
    // Wrap threats that drift far away back in from the opposite side, keeping pressure on.
    if (t.x < -70) t.x = VIEW.width + 60; if (t.x > VIEW.width + 70) t.x = -60;
    if (t.y < -70) t.y = VIEW.height * 0.6; if (t.y > VIEW.height + 70) t.y = -60;
  }
  world.popups = world.popups.filter((s) => world.time - s.born < s.life);
  world.particles = world.particles.filter((s) => world.time - s.born < s.life);
  for (const s of world.particles) { s.x += s.vx * dt; s.y += s.vy * dt; }
}

export function pilotShielded(world) {
  return world.time < world.pilot.shieldUntil;
}

export { TUNING };
