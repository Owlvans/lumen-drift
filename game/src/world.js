// Lumen Drift — the whole game state: the wisp, the motes, the shards, the waves, the
// score and the skim. One rule: eat the cyan motes, dodge the crimson shards, and fly
// close to a shard without touching it to charge the multiplier — risk pays.
import { FIELD, PLAYER, MOTE, SHARD, SKIM, WAVE, LIVES_START } from './config.js';
import { makeRng, range, rangeInt, pick } from './random.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_OVER = 'over';

/** Make a fresh world. `seed` fixes every random choice (screenshot scenes use it). */
export function createWorld(seed) {
  const world = {
    seed,
    rng: makeRng(seed),
    time: 0,
    screen: SCREEN_TITLE,
    player: { x: FIELD.width / 2, y: FIELD.height / 2, vx: 0, vy: 0, trail: [] },
    motes: [],
    shards: [],
    particles: [],
    stars: [],
    nebulae: [],
    score: 0,
    best: 0,
    lives: LIVES_START,
    wave: 1,
    multiplier: 1,
    skimCharge: 0,
    skimIdle: 0,
    waveMotes: 0,
    waveMotesNeeded: WAVE.motesToClear(1),
    invulnerableUntil: 0,
    banner: null, // { text, sub, until }
    moteTimer: 0,
    shardTimer: 0,
    events: [],
  };
  resetScenery(world);
  resetField(world);
  return world;
}

/** Stars and nebula blobs: fixed per seed, so the backdrop never jumps. */
function resetScenery(world) {
  const rng = world.rng;
  world.stars = [];
  for (let i = 0; i < 110; i += 1) {
    world.stars.push({
      x: range(rng, 0, FIELD.width),
      y: range(rng, 0, FIELD.height),
      r: range(rng, 0.6, 2.1),
      phase: range(rng, 0, Math.PI * 2),
      speed: range(rng, 0.4, 1.6),
    });
  }
  world.nebulae = [];
  for (let i = 0; i < 5; i += 1) {
    world.nebulae.push({
      x: range(rng, 0, FIELD.width),
      y: range(rng, 0, FIELD.height),
      r: range(rng, 130, 260),
      hue: pick(rng, ['violet', 'teal']),
      drift: range(rng, 2, 7) * (rng() < 0.5 ? -1 : 1),
    });
  }
}

/** Clear the field to a fresh wave 1 (motes + one opening formation). */
function resetField(world) {
  world.player.x = FIELD.width / 2;
  world.player.y = FIELD.height / 2;
  world.player.vx = 0;
  world.player.vy = 0;
  world.player.trail = [];
  world.motes = [];
  world.shards = [];
  world.particles = [];
  world.score = 0;
  world.lives = LIVES_START;
  world.wave = 1;
  world.multiplier = 1;
  world.skimCharge = 0;
  world.skimIdle = 0;
  world.waveMotes = 0;
  world.waveMotesNeeded = WAVE.motesToClear(1);
  world.invulnerableUntil = 0;
  world.banner = null;
  world.moteTimer = 0;
  world.shardTimer = 0;
  for (let i = 0; i < MOTE.targetOnField; i += 1) spawnMote(world);
  spawnFormation(world, 'stream');
}

/** Title screen back to a live game: reset the field and open wave 1. */
export function startGame(world) {
  resetField(world);
  world.screen = SCREEN_PLAY;
  showBanner(world, 'WAVE 1', 'Eat the motes — skim the shards');
}

function showBanner(world, text, sub) {
  world.banner = { text, sub, until: world.time + WAVE.bannerSeconds };
}

/** A mote somewhere open: away from the player and clear of shards. */
function spawnMote(world) {
  const rng = world.rng;
  for (let tries = 0; tries < 24; tries += 1) {
    const x = range(rng, 36, FIELD.width - 36);
    const y = range(rng, 60, FIELD.height - 36);
    if (Math.hypot(x - world.player.x, y - world.player.y) < 90) continue;
    let clear = true;
    for (const shard of world.shards) {
      if (Math.hypot(x - shard.x, y - shard.y) < shard.r + 42) { clear = false; break; }
    }
    if (!clear) continue;
    world.motes.push({ x, y, r: MOTE.radius, phase: range(rng, 0, Math.PI * 2) });
    return;
  }
}

function shardSpeed(world) {
  return Math.min(SHARD.baseSpeed + SHARD.speedPerWave * (world.wave - 1), SHARD.maxSpeed);
}

function shardTarget(world) {
  return Math.min(SHARD.baseCount + SHARD.countPerWave * (world.wave - 1), SHARD.maxCount);
}

function addShard(world, shard) {
  shard.r = shard.r ?? range(world.rng, SHARD.baseRadius - 3, SHARD.baseRadius + 5);
  shard.angle = range(world.rng, 0, Math.PI * 2);
  shard.spin = range(world.rng, -1.4, 1.4);
  shard.skimCooldown = 0;
  world.shards.push(shard);
}

/**
 * One wave formation. Streams sweep across, rings converge, walls slide with a gap to
 * thread, spirals orbit the centre — each wave reads differently at a glance.
 */
export function spawnFormation(world, kind) {
  const rng = world.rng;
  const speed = shardSpeed(world);
  const waveKind = kind ?? pick(rng, ['stream', 'scatter', 'ring', 'wall', 'spiral']);
  if (waveKind === 'stream') {
    const count = rangeInt(rng, 3, 5);
    const y = -30;
    const x0 = range(rng, 90, FIELD.width - 90 - count * 58);
    const vx = range(rng, -24, 24);
    for (let i = 0; i < count; i += 1) {
      addShard(world, { x: x0 + i * 58, y, vx, vy: speed * range(rng, 0.9, 1.15), kind: 'drift' });
    }
  } else if (waveKind === 'scatter') {
    const count = rangeInt(rng, 3, 4);
    for (let i = 0; i < count; i += 1) {
      const edge = rangeInt(rng, 0, 3);
      const x = edge === 0 ? -30 : edge === 1 ? FIELD.width + 30 : range(rng, 0, FIELD.width);
      const y = edge === 2 ? -30 : edge === 3 ? FIELD.height + 30 : range(rng, 0, FIELD.height);
      const tx = range(rng, 120, FIELD.width - 120);
      const ty = range(rng, 90, FIELD.height - 90);
      const len = Math.hypot(tx - x, ty - y) || 1;
      addShard(world, {
        x, y,
        vx: ((tx - x) / len) * speed,
        vy: ((ty - y) / len) * speed,
        kind: rng() < 0.4 ? 'weaver' : 'drift',
        phase: range(rng, 0, Math.PI * 2),
      });
    }
  } else if (waveKind === 'ring') {
    const count = rangeInt(rng, 7, 9);
    const cx = FIELD.width / 2;
    const cy = FIELD.height / 2;
    for (let i = 0; i < count; i += 1) {
      const a = (i / count) * Math.PI * 2;
      const x = cx + Math.cos(a) * 300;
      const y = cy + Math.sin(a) * 300;
      addShard(world, {
        x, y,
        vx: -Math.cos(a) * speed * 0.45,
        vy: -Math.sin(a) * speed * 0.45,
        kind: 'drift',
      });
    }
  } else if (waveKind === 'wall') {
    const fromLeft = rng() < 0.5;
    const gap = rangeInt(rng, 2, 6);
    const gapSize = 2;
    const rows = 9;
    for (let i = 0; i < rows; i += 1) {
      if (i >= gap && i < gap + gapSize) continue; // the gap to thread
      addShard(world, {
        x: fromLeft ? -30 : FIELD.width + 30,
        y: 60 + i * 52,
        vx: (fromLeft ? 1 : -1) * speed * 0.8,
        vy: 0,
        kind: 'drift',
      });
    }
  } else {
    // spiral: shards orbit the centre, two rings turning opposite ways
    const count = 8;
    for (let i = 0; i < count; i += 1) {
      const ring = i % 2;
      const a = (i / count) * Math.PI * 2;
      addShard(world, {
        x: FIELD.width / 2 + Math.cos(a) * (ring === 0 ? 130 : 205),
        y: FIELD.height / 2 + Math.sin(a) * (ring === 0 ? 130 : 205),
        vx: 0, vy: 0,
        kind: 'orbiter',
        cx: FIELD.width / 2, cy: FIELD.height / 2,
        orbitR: ring === 0 ? 130 : 205,
        orbitAngle: a,
        orbitSpeed: (ring === 0 ? 0.55 : -0.4) * (0.9 + rng() * 0.25),
      });
    }
  }
}

function burst(world, x, y, color, count, speed) {
  for (let i = 0; i < count; i += 1) {
    const a = world.rng() * Math.PI * 2;
    const v = range(world.rng, speed * 0.3, speed);
    world.particles.push({
      x, y,
      vx: Math.cos(a) * v, vy: Math.sin(a) * v,
      life: 0, maxLife: range(world.rng, 0.35, 0.7),
      color, size: range(world.rng, 2, 4.5),
    });
  }
}

function collectMote(world, mote) {
  const gained = MOTE.baseValue * world.multiplier;
  world.score += gained;
  world.waveMotes += 1;
  world.events.push('collect');
  burst(world, mote.x, mote.y, '#4de8e8', 10, 130);
  if (world.waveMotes >= world.waveMotesNeeded) {
    world.score += WAVE.clearBonus;
    world.wave += 1;
    world.waveMotes = 0;
    world.waveMotesNeeded = WAVE.motesToClear(world.wave);
    world.events.push('waveclear');
    showBanner(world, `WAVE ${world.wave}`, `+${WAVE.clearBonus} wave bonus`);
    spawnFormation(world);
  }
}

/** A shard hit: lose a life, or the game. The reason is always named on screen. */
function shardHit(world, shard) {
  world.events.push('death');
  burst(world, world.player.x, world.player.y, '#ff4d6d', 26, 260);
  burst(world, world.player.x, world.player.y, '#ffc53d', 16, 190);
  world.multiplier = 1;
  world.skimCharge = 0;
  if (world.lives <= 1) {
    world.lives = 0;
    world.screen = SCREEN_OVER;
    world.best = Math.max(world.best, world.score);
    world.events.push('gameover');
    return;
  }
  world.lives -= 1;
  world.player.x = FIELD.width / 2;
  world.player.y = FIELD.height / 2;
  world.player.vx = 0;
  world.player.vy = 0;
  world.player.trail = [];
  world.invulnerableUntil = world.time + PLAYER.invulnerableSeconds;
  showBanner(world, 'SHARD HIT', `Life lost — ${world.lives} left`);
  // Clear the shards crowding the respawn so the next death has a fair cause.
  for (let i = world.shards.length - 1; i >= 0; i -= 1) {
    const s = world.shards[i];
    if (Math.hypot(s.x - world.player.x, s.y - world.player.y) < 190) {
      burst(world, s.x, s.y, '#ff4d6d', 6, 110);
      world.shards.splice(i, 1);
    }
  }
}

function updateShards(world, dt) {
  for (let i = world.shards.length - 1; i >= 0; i -= 1) {
    const s = world.shards[i];
    s.angle += s.spin * dt;
    if (s.skimCooldown > 0) s.skimCooldown -= dt;
    if (s.kind === 'orbiter') {
      s.orbitAngle += s.orbitSpeed * dt;
      s.x = s.cx + Math.cos(s.orbitAngle) * s.orbitR;
      s.y = s.cy + Math.sin(s.orbitAngle) * s.orbitR;
    } else if (s.kind === 'weaver') {
      s.phase += dt * 2.4;
      s.x += s.vx * dt + Math.cos(s.phase) * 46 * dt;
      s.y += s.vy * dt + Math.sin(s.phase) * 46 * dt;
    } else {
      s.x += s.vx * dt;
      s.y += s.vy * dt;
    }
    if (s.kind !== 'orbiter' && (s.x < -90 || s.x > FIELD.width + 90 || s.y < -90 || s.y > FIELD.height + 90)) {
      world.shards.splice(i, 1);
    }
  }
}

function updateSkim(world, dt) {
  const p = world.player;
  let nearest = Infinity;
  let nearestShard = null;
  for (const s of world.shards) {
    const d = Math.hypot(s.x - p.x, s.y - p.y) - s.r - PLAYER.radius;
    if (d < nearest) {
      nearest = d;
      nearestShard = s;
    }
  }
  if (nearestShard !== null && nearest < SKIM.band && nearestShard.skimCooldown <= 0) {
    world.skimCharge += SKIM.chargePerSecond * dt;
    world.skimIdle = 0;
    nearestShard.skimCooldown = 0.25;
    if (world.skimCharge >= SKIM.chargePerLevel) {
      world.skimCharge = 0;
      if (world.multiplier < SKIM.maxMultiplier) {
        world.multiplier += 1;
        world.events.push('skim');
        burst(world, p.x, p.y, '#ffc53d', 8, 120);
      }
    }
  } else {
    world.skimIdle += dt;
    if (world.skimIdle > 1.2 && world.multiplier > 1) {
      world.multiplier = Math.max(1, world.multiplier - SKIM.decayPerSecond * dt);
    }
  }
}

/**
 * Advance the world one fixed step. `move` is the steering the player asked for this
 * frame: { dir: {x, y} } from keys, or { pointer: {x, y, active} } from the mouse.
 * Returns nothing; sounds and banners the step caused land in world.events.
 */
export function stepWorld(world, dt, move) {
  world.time += dt;
  world.events = [];
  const p = world.player;

  // Steering: keys win; otherwise chase the pointer, easing off as it arrives.
  let ax = 0;
  let ay = 0;
  if (move.dir && (move.dir.x !== 0 || move.dir.y !== 0)) {
    ax = move.dir.x * PLAYER.accel;
    ay = move.dir.y * PLAYER.accel;
  } else if (move.pointer && move.pointer.active) {
    const dx = move.pointer.x - p.x;
    const dy = move.pointer.y - p.y;
    const dist = Math.hypot(dx, dy);
    if (dist > 6) {
      const pull = Math.min(1, dist / 120);
      ax = (dx / dist) * PLAYER.accel * pull;
      ay = (dy / dist) * PLAYER.accel * pull;
    }
  }
  const damp = Math.exp(-PLAYER.damping * dt);
  p.vx = (p.vx + ax * dt) * damp;
  p.vy = (p.vy + ay * dt) * damp;
  const speed = Math.hypot(p.vx, p.vy);
  if (speed > PLAYER.maxSpeed) {
    p.vx = (p.vx / speed) * PLAYER.maxSpeed;
    p.vy = (p.vy / speed) * PLAYER.maxSpeed;
  }
  p.x = Math.min(FIELD.width - PLAYER.radius, Math.max(PLAYER.radius, p.x + p.vx * dt));
  p.y = Math.min(FIELD.height - PLAYER.radius, Math.max(PLAYER.radius, p.y + p.vy * dt));
  if (p.x === PLAYER.radius || p.x === FIELD.width - PLAYER.radius) p.vx = 0;
  if (p.y === PLAYER.radius || p.y === FIELD.height - PLAYER.radius) p.vy = 0;
  p.trail.unshift({ x: p.x, y: p.y });
  if (p.trail.length > PLAYER.trailLength) p.trail.pop();

  // Backdrop life: stars twinkle, nebulae drift, particles fade.
  for (const star of world.stars) star.phase += dt * star.speed;
  for (const neb of world.nebulae) {
    neb.x += neb.drift * dt;
    if (neb.x < -neb.r) neb.x = FIELD.width + neb.r;
    if (neb.x > FIELD.width + neb.r) neb.x = -neb.r;
  }
  for (let i = world.particles.length - 1; i >= 0; i -= 1) {
    const pt = world.particles[i];
    pt.life += dt;
    pt.x += pt.vx * dt;
    pt.y += pt.vy * dt;
    pt.vx *= Math.exp(-2.5 * dt);
    pt.vy *= Math.exp(-2.5 * dt);
    if (pt.life >= pt.maxLife) world.particles.splice(i, 1);
  }

  updateShards(world, dt);
  if (world.banner !== null && world.time >= world.banner.until) world.banner = null;

  // Title screen: the field lives, but nothing can kill you and nothing scores.
  if (world.screen !== SCREEN_PLAY) return;

  // Motes: collect, then keep the field stocked.
  for (let i = world.motes.length - 1; i >= 0; i -= 1) {
    const mote = world.motes[i];
    mote.phase += dt * 3;
    if (Math.hypot(mote.x - p.x, mote.y - p.y) < mote.r + PLAYER.radius + 2) {
      world.motes.splice(i, 1);
      collectMote(world, mote);
      world.moteTimer = MOTE.respawnDelaySeconds;
    }
  }
  if (world.motes.length < MOTE.targetOnField) {
    world.moteTimer -= dt;
    if (world.moteTimer <= 0) {
      spawnMote(world);
      world.moteTimer = MOTE.respawnDelaySeconds;
    }
  }

  // Shards: trickle in until the wave's count is on the field.
  if (world.shards.length < shardTarget(world)) {
    world.shardTimer -= dt;
    if (world.shardTimer <= 0) {
      spawnFormation(world, pick(world.rng, ['stream', 'scatter']));
      world.shardTimer = 1.4;
    }
  }

  updateSkim(world, dt);

  // Hits: only when the wisp is not flashing invulnerable.
  if (world.time >= world.invulnerableUntil) {
    for (const s of world.shards) {
      if (Math.hypot(s.x - p.x, s.y - p.y) < s.r + PLAYER.radius - 2) {
        shardHit(world, s);
        break;
      }
    }
  }
}
