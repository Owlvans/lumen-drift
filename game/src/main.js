// Lumen Drift — the loop: fixed-step simulation, same-frame steering, screen state
// machine (title → play → game over → instant restart), and the ?shot= scenes that
// stage a deterministic frame for screenshots.
import { FIELD, STEP } from './config.js';
import { createWorld, startGame, stepWorld, SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './world.js';
import { renderWorld } from './render.js';
import { createInput } from './input.js';
import {
  ensureAudio,
  toggleMute,
  playCollect,
  playSkim,
  playDeath,
  playWaveClear,
  playGameOver,
} from './audio.js';
import { stageShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const status = document.getElementById('status');
const params = new URLSearchParams(window.location.search);
const shotName = params.get('shot');
const seed = Number(params.get('seed') ?? '1') || 1;

let world;
let scale = 1;
let offsetX = 0;
let offsetY = 0;
let lastStatus = '';

/** Fit the 960×540 field into the window, letterboxed, and keep it crisp. */
function resize() {
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = Math.floor(window.innerWidth * dpr);
  canvas.height = Math.floor(window.innerHeight * dpr);
  scale = Math.min(canvas.width / FIELD.width, canvas.height / FIELD.height);
  offsetX = (canvas.width - FIELD.width * scale) / 2;
  offsetY = (canvas.height - FIELD.height * scale) / 2;
}
window.addEventListener('resize', resize);
resize();

const input = createInput(canvas);

function pointerInField() {
  if (!input.pointer.active) return { active: false, x: 0, y: 0 };
  return {
    active: true,
    x: (input.pointer.x * (canvas.width / window.innerWidth) - offsetX) / scale,
    y: (input.pointer.y * (canvas.height / window.innerHeight) - offsetY) / scale,
  };
}

function announce() {
  const line =
    world.screen === SCREEN_PLAY
      ? `Score ${world.score}, wave ${world.wave}, ${world.lives} lives, multiplier ${Math.floor(world.multiplier)}.`
      : world.screen === SCREEN_OVER
        ? `Game over. Final score ${world.score}. Press R to play again.`
        : 'Lumen Drift. Click or press Enter to play.';
  if (line !== lastStatus) {
    status.textContent = line;
    lastStatus = line;
  }
}

function drawFrame() {
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.fillStyle = '#07081a';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.setTransform(scale, 0, 0, scale, offsetX, offsetY);
  renderWorld(ctx, world);
  announce();
}

function handleEvents() {
  for (const event of world.events) {
    if (event === 'collect') playCollect(Math.floor(world.multiplier));
    else if (event === 'skim') playSkim(Math.floor(world.multiplier));
    else if (event === 'death') playDeath();
    else if (event === 'waveclear') playWaveClear();
    else if (event === 'gameover') playGameOver();
  }
}

function handlePressed() {
  for (const key of input.consumePressed()) {
    ensureAudio();
    if (key === 'm') {
      toggleMute();
    } else if (key === 'p' && world.screen === SCREEN_PLAY) {
      world.paused = !world.paused;
    } else if (world.screen === SCREEN_TITLE && (key === 'enter' || key === ' ' || key === 'pointer')) {
      startGame(world);
    } else if (world.screen === SCREEN_OVER && (key === 'r' || key === 'enter' || key === ' ' || key === 'pointer')) {
      world.best = Math.max(world.best, world.score);
      try {
        window.localStorage.setItem('lumen-drift-best', String(world.best));
      } catch {
        // Storage may be unavailable; the best score simply does not persist.
      }
      startGame(world);
    }
  }
}

let accumulator = 0;
let lastTime = 0;

function frame(time) {
  requestAnimationFrame(frame);
  const dt = Math.min(0.1, (time - lastTime) / 1000 || 0);
  lastTime = time;
  handlePressed();
  if (world.screen === SCREEN_PLAY && !world.paused) {
    accumulator += dt;
    while (accumulator >= STEP) {
      stepWorld(world, STEP, { dir: input.keyVector(), pointer: pointerInField() });
      handleEvents();
      accumulator -= STEP;
    }
  } else if (world.screen === SCREEN_TITLE) {
    // The title field lives: the wisp drifts on its own behind the title.
    accumulator += dt;
    while (accumulator >= STEP) {
      stepWorld(world, STEP, { dir: { x: 0, y: 0 }, pointer: { active: false } });
      accumulator -= STEP;
    }
  }
  drawFrame();
}

if (shotName !== null) {
  // A screenshot scene: stage it once, draw one frame, and say so for the capture.
  const staged = stageShot(shotName, seed);
  world = staged.world;
  world.screen = staged.screen;
  drawFrame();
  window.__shotReady = true;
} else {
  world = createWorld((Date.now() % 2147483647) || 1);
  try {
    world.best = Number(window.localStorage.getItem('lumen-drift-best') ?? '0') || 0;
  } catch {
    world.best = 0;
  }
  requestAnimationFrame(frame);
}
