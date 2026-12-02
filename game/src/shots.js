// shots.js — deterministic screenshot scenes (?shot=cover|play|wave|end&seed=n).
// Each scene builds a real game state with the game's own systems and renders it with the
// game's own renderer, so a screenshot is always a true render of the game, never a mock-up.

import { createWorld, startWave, addPopup } from "./entities.js";
import { TUNING } from "./config.js";

export function buildShotScene(name, game) {
  const world = game.world;
  if (name === "cover") {
    startWave(world, 3);
    game.state = "playing";
    game.score = 1240;
    game.multiplier = 4;
    game.charge = 0.62;
    world.motesEaten = 6;
    world.pilot.x = 470; world.pilot.y = 430;
    seedTrail(world);
    addPopup(world, 560, 330, "SKIM +40", "#ffc93c");
    addPopup(world, 385, 520, "+100 x4", "#3ae2e6");
  } else if (name === "play") {
    startWave(world, 5);
    game.state = "playing";
    game.score = 3870;
    game.lives = 2;
    game.multiplier = 6;
    game.charge = 0.35;
    world.motesEaten = 7;
    world.pilot.x = 700; world.pilot.y = 380;
    seedTrail(world);
    addPopup(world, 760, 280, "SKIM +40", "#ffc93c");
    world.pilot.shieldUntil = world.time + TUNING.shieldSeconds;
    addPopup(world, 640, 480, "SHIELD!", "#7df0ff");
  } else if (name === "wave") {
    startWave(world, 8);
    game.state = "playing";
    game.score = 8450;
    game.lives = 1;
    game.multiplier = 8;
    game.charge = 1;
    world.motesEaten = 0;
    world.bannerUntil = world.time + 99;
    world.pilot.x = 300; world.pilot.y = 500;
    seedTrail(world);
  } else if (name === "end") {
    startWave(world, 7);
    game.state = "over";
    game.score = 6920;
    game.best = 6920;
    game.lives = 0;
    world.motesEaten = 9;
    world.pilot.x = 620; world.pilot.y = 470;
  } else {
    startWave(world, 3);
    game.state = "playing";
    game.score = 730;
    world.motesEaten = 4;
    world.pilot.x = 640; world.pilot.y = 560;
    seedTrail(world);
  }
  // Freeze popups so they render at full strength, and keep the wave banner
  // out of every scene except the wave scene that exists to show it.
  for (const s of world.popups) s.born = world.time;
  if (name !== "wave") world.bannerUntil = 0;
  scatterThreats(world);
  return game;
}

// Threats spawn at the edges during live play and drift in; a frozen scene moves them
// into the field (same entities, same velocities) so the shot shows the game mid-action.
function scatterThreats(world) {
  const p = world.pilot;
  world.threats.forEach((t, i) => {
    const col = i % 5, row = Math.floor(i / 5);
    t.x = 150 + col * 245 + ((i * 67) % 90);
    t.y = 165 + row * 150 + ((i * 41) % 60);
    if (Math.hypot(t.x - p.x, t.y - p.y) < 150) t.x += 260;
    if (t.x > 1210) t.x -= 420;
  });
}

function seedTrail(world) {
  const p = world.pilot;
  p.trail = [];
  for (let i = 8; i >= 1; i--) {
    p.trail.push({ x: p.x - i * 13, y: p.y + i * 7, born: world.time - (8 - i) * 0.03 });
  }
}
