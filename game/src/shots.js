// Lumen Drift — the screenshot scenes behind ?shot=start|play|wave|end. Each one plays
// the real rules forward from a fresh world for a fixed number of steps, steered by a
// simple autopilot (chase the nearest mote, keep clear of shards), so the frame is what
// a short game really looks like and the same seed always gives the same frame.
import { FIELD, STEP } from './config.js';
import { createWorld, startGame, stepWorld, SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './world.js';

const START_SECONDS = 6;
const PLAY_SECONDS = 26;
const WAVE_SECONDS = 58;
const END_LIMIT_SECONDS = 600;
const SAMPLE = STEP;

/** Steer toward the nearest mote, swerving away from any shard closer than `danger`. */
function autopilot(world, danger) {
  const p = world.player;
  let mote = null;
  let bestD = Infinity;
  for (const m of world.motes) {
    const d = Math.hypot(m.x - p.x, m.y - p.y);
    if (d < bestD) {
      bestD = d;
      mote = m;
    }
  }
  let dx = 0;
  let dy = 0;
  if (mote !== null && bestD > 1) {
    // Unit vector toward the mote: a far mote must not outweigh a near shard.
    dx = (mote.x - p.x) / bestD;
    dy = (mote.y - p.y) / bestD;
  }
  for (const s of world.shards) {
    const d = Math.hypot(s.x - p.x, s.y - p.y);
    if (d < danger) {
      const push = ((danger - d) / danger) * 2.4;
      dx += ((p.x - s.x) / (d || 1)) * push;
      dy += ((p.y - s.y) / (d || 1)) * push;
    }
  }
  const len = Math.hypot(dx, dy);
  if (len < 1) return { x: 0, y: 0 };
  return { x: dx / len, y: dy / len };
}

/** A hurried pilot: chases motes and never looks at shards, so it is caught out. */
function recklessPilot(world) {
  return autopilot(world, 0);
}

function runSteps(world, seconds, pilot) {
  for (let i = 0; i < seconds / SAMPLE; i += 1) {
    stepWorld(world, SAMPLE, { dir: pilot(world), pointer: { active: false } });
    if (world.screen === SCREEN_OVER) break;
  }
}

/**
 * Set `world` to the named scene (start, play, wave or end; any other name is start)
 * and return the screen to draw over it.
 */
export function stageShot(name, seed) {
  const world = createWorld(seed);
  if (name !== 'play' && name !== 'wave' && name !== 'end') {
    runSteps(world, START_SECONDS, (w) => autopilot(w, 110));
    world.screen = SCREEN_TITLE;
    return { world, screen: SCREEN_TITLE };
  }
  startGame(world);
  if (name === 'play') {
    runSteps(world, PLAY_SECONDS, (w) => autopilot(w, 110));
  } else if (name === 'wave') {
    // Flies closer to the shards, so the skim multiplier shows on the HUD.
    runSteps(world, WAVE_SECONDS, (w) => autopilot(w, 100));
  } else {
    runSteps(world, END_LIMIT_SECONDS, recklessPilot);
  }
  return { world, screen: world.screen === SCREEN_OVER ? SCREEN_OVER : SCREEN_PLAY };
}
