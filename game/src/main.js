// main.js — the game loop and rules for Lumen Drift Overdrive.
// One rule, learned in ten seconds: eat motes, dodge threats. The mastery is the skim —
// flying close to a threat without touching it charges a multiplier up to x8 that every
// mote then pays out, so the safest line is never the best-paid line.

import { TUNING, VIEW } from "./config.js";
import { makeRandom } from "./random.js";
import { createAudio } from "./audio.js";
import { createInput } from "./input.js";
import { createWorld, startWave, stepWorld, addPopup, burst, splitThreat, pilotShielded } from "./entities.js";
import { drawBackground, drawMote, drawThreat, drawPilot, drawParticles, drawPopups } from "./render.js";
import { drawHud, drawTitle, drawWaveBanner, drawGameOver, drawPaused } from "./hud.js";
import { buildShotScene } from "./shots.js";

const canvas = document.getElementById("game-canvas");
const ctx = canvas.getContext("2d");
const params = new URLSearchParams(location.search);
const seed = Number(params.get("seed") || "7");
const audio = createAudio();
const input = createInput(canvas);

const game = {
  state: "title",
  score: 0,
  best: 0,
  lives: TUNING.startLives,
  multiplier: 1,
  charge: 0,
  invulnerableUntil: 0,
  world: createWorld(makeRandom(seed * 1000 + 17)),
};

function resetRun() {
  game.score = 0;
  game.lives = TUNING.startLives;
  game.multiplier = 1;
  game.charge = 0;
  game.invulnerableUntil = 0;
  game.world.pilot.x = VIEW.width / 2;
  game.world.pilot.y = VIEW.height - 150;
  game.world.pilot.vx = 0;
  game.world.pilot.vy = 0;
  game.world.pilot.shieldUntil = 0;
  startWave(game.world, 1);
  game.state = "playing";
}

function award(base, x, y, label) {
  const points = base * game.multiplier;
  game.score += points;
  addPopup(game.world, x, y, label || `+${points}`, "#3ae2e6");
}

function loseLife() {
  const world = game.world;
  audio.hit();
  burst(world, world.pilot.x, world.pilot.y, "#ff4d6d", 26);
  game.lives -= 1;
  game.multiplier = 1;
  game.charge = 0;
  if (game.lives <= 0) {
    game.state = "over";
    game.best = Math.max(game.best, game.score);
    audio.gameOver();
  } else {
    game.invulnerableUntil = world.time + TUNING.invulnerableSeconds;
    world.pilot.x = VIEW.width / 2;
    world.pilot.y = VIEW.height - 150;
    world.pilot.vx = 0;
    world.pilot.vy = 0;
  }
}

function updatePlaying(dt) {
  const world = game.world;
  const p = world.pilot;

  // Steering: keys accelerate, the mouse pulls directly — either way the pilot moves this frame.
  if (input.usingKeys()) {
    p.vx += input.axisX() * TUNING.pilotAccel * dt;
    p.vy += input.axisY() * TUNING.pilotAccel * dt;
  } else if (input.mouse.active) {
    const dx = input.mouse.x - p.x;
    const dy = input.mouse.y - p.y;
    const dist = Math.hypot(dx, dy);
    const step = Math.min(dist, TUNING.pilotSpeed * 1.7 * dt);
    if (dist > 2) { p.x += (dx / dist) * step; p.y += (dy / dist) * step; }
    p.vx = 0; p.vy = 0;
  }
  p.vx *= Math.pow(0.0015, dt);
  p.vy *= Math.pow(0.0015, dt);
  const speed = Math.hypot(p.vx, p.vy);
  if (speed > TUNING.pilotSpeed) { p.vx = (p.vx / speed) * TUNING.pilotSpeed; p.vy = (p.vy / speed) * TUNING.pilotSpeed; }
  p.x += p.vx * dt;
  p.y += p.vy * dt;

  stepWorld(world, dt);

  // Eating motes pays the multiplier; finishing the wave's motes clears the wave.
  for (let i = world.motes.length - 1; i >= 0; i--) {
    const m = world.motes[i];
    if (Math.hypot(m.x - p.x, m.y - p.y) < m.r + TUNING.pilotRadius + 4) {
      world.motes.splice(i, 1);
      if (m.kind === "prism") {
        award(TUNING.prismScore, m.x, m.y, `PRISM +${TUNING.prismScore * game.multiplier}`);
        p.shieldUntil = world.time + TUNING.shieldSeconds;
        audio.prism();
        burst(world, m.x, m.y, "#ffe066", 18);
      } else {
        world.motesEaten += 1;
        award(TUNING.moteScore, m.x, m.y);
        audio.pickup();
        burst(world, m.x, m.y, "#3ae2e6", 7);
      }
    }
  }
  if (world.motesEaten >= world.motesNeeded) {
    const bonus = TUNING.waveBonusBase + world.wave * 50;
    game.score += bonus;
    addPopup(world, VIEW.width / 2, 240, `WAVE BONUS +${bonus}`, "#ffc93c");
    audio.waveClear();
    startWave(world, world.wave + 1);
    return;
  }

  // Threats: touching one costs a life (or the shield). Skimming one charges the multiplier.
  const invulnerable = world.time < game.invulnerableUntil;
  for (let i = world.threats.length - 1; i >= 0; i--) {
    const t = world.threats[i];
    const dist = Math.hypot(t.x - p.x, t.y - p.y);
    if (dist < t.r + TUNING.pilotRadius - 4) {
      if (pilotShielded(world)) {
        world.threats.splice(i, 1);
        if (t.kind === "splitter") splitThreat(world, t);
        award(30, t.x, t.y, "SHIELD BASH +30");
        burst(world, t.x, t.y, "#7df0ff", 14);
      } else if (!invulnerable) {
        if (t.kind === "splitter") splitThreat(world, t);
        loseLife();
        return;
      }
    } else if (!t.skimmed && dist < t.r + TUNING.skimRadius) {
      t.skimmed = true;
      game.charge += TUNING.skimCharge;
      game.score += TUNING.skimScore;
      addPopup(world, p.x, p.y - 40, `SKIM +${TUNING.skimScore}`, "#ffc93c");
      audio.skim();
      if (game.charge >= 1 && game.multiplier < TUNING.multiplierMax) {
        game.charge = 0;
        game.multiplier += 1;
        addPopup(world, p.x, p.y - 74, `MULTIPLIER x${game.multiplier}`, "#ffc93c");
      } else if (game.multiplier >= TUNING.multiplierMax) {
        game.charge = 1;
      }
    }
  }
}

function render() {
  const world = game.world;
  drawBackground(ctx, world);
  for (const m of world.motes) drawMote(ctx, m, world.time);
  for (const t of world.threats) drawThreat(ctx, t);
  drawParticles(ctx, world);
  if (game.state !== "over") drawPilot(ctx, world, world.time < game.invulnerableUntil);
  drawPopups(ctx, world);
  drawHud(ctx, game);
  if (game.state === "title") drawTitle(ctx, game);
  if (game.state === "playing" && world.time < world.bannerUntil) drawWaveBanner(ctx, game);
  if (game.state === "over") drawGameOver(ctx, game);
  if (game.state === "paused") drawPaused(ctx);
}

// Screenshot mode: build one frozen, real scene and keep re-rendering it.
const shotName = params.get("shot");
if (shotName) {
  buildShotScene(shotName, game);
  render();
  setInterval(render, 500);
} else {
  startWave(game.world, 1);
  let last = performance.now();
  function frame(now) {
    const dt = Math.min(0.033, (now - last) / 1000);
    last = now;
    game.world.time += 0; // world time advances inside stepWorld / title drift below
    if (game.state === "playing") {
      updatePlaying(dt);
    } else {
      game.world.time += dt;
      if (game.state === "title") {
        // Gentle drift behind the title so the cabinet feels alive.
        for (const t of game.world.threats) { t.x += t.vx * dt * 0.4; t.y += t.vy * dt * 0.4; t.angle += t.spin * dt; }
      }
    }
    if (input.consumePress("Enter") || input.consumePress("MouseDown")) {
      audio.unlock();
      if (game.state === "title" || game.state === "over") resetRun();
    }
    if (input.consumePress("KeyR") && game.state === "over") resetRun();
    if (input.consumePress("KeyP")) {
      if (game.state === "playing") game.state = "paused";
      else if (game.state === "paused") game.state = "playing";
    }
    if (input.consumePress("KeyM")) audio.toggleMute();
    input.clearPresses();
    render();
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}
