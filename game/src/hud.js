// hud.js — the arcade cabinet frame: SCORE at top centre, LIVES icons top-left, WAVE top-right,
// multiplier bar under the score, and the full-screen states (title, wave banner, game over).

import { PALETTE, TUNING, VIEW } from "./config.js";

function text(ctx, str, x, y, size, color, align, weight) {
  ctx.font = `${weight || 800} ${size}px 'Trebuchet MS', Verdana, sans-serif`;
  ctx.textAlign = align || "center";
  ctx.fillStyle = color;
  ctx.strokeStyle = "rgba(5,5,20,0.9)";
  ctx.lineWidth = Math.max(3, size / 8);
  ctx.strokeText(str, x, y);
  ctx.fillText(str, x, y);
}

export function drawHud(ctx, game) {
  const { score, lives, multiplier, charge } = game;
  const world = game.world;

  // Score, top centre, big.
  text(ctx, String(score).padStart(6, "0"), VIEW.width / 2, 56, 46, PALETTE.hudText);
  text(ctx, "SCORE", VIEW.width / 2, 82, 15, PALETTE.hudDim);

  // Multiplier bar under the score: skimming threats charges it, eating motes spends it.
  const barW = 190, barX = VIEW.width / 2 - barW / 2, barY = 94;
  ctx.fillStyle = "rgba(255,255,255,0.16)";
  ctx.fillRect(barX, barY, barW, 9);
  ctx.fillStyle = PALETTE.accent;
  ctx.fillRect(barX, barY, barW * Math.min(1, charge), 9);
  if (multiplier > 1) text(ctx, `x${multiplier}`, VIEW.width / 2 + barW / 2 + 30, barY + 11, 19, PALETTE.accent);

  // Lives, top-left corner: one pilot orb per life.
  text(ctx, "LIVES", 30, 34, 15, PALETTE.hudDim, "left");
  for (let i = 0; i < lives; i++) {
    const x = 42 + i * 36, y = 58;
    const g = ctx.createRadialGradient(x - 3, y - 3, 1, x, y, 11);
    g.addColorStop(0, PALETTE.pilotCore);
    g.addColorStop(0.6, PALETTE.pilotMid);
    g.addColorStop(1, PALETTE.pilotEdge);
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, 11, 0, Math.PI * 2);
    ctx.fill();
  }

  // Wave, top-right corner, with the mote goal.
  text(ctx, `WAVE ${world.wave}`, VIEW.width - 30, 44, 27, PALETTE.hudText, "right");
  text(ctx, `${world.motesEaten}/${world.motesNeeded} MOTES`, VIEW.width - 30, 70, 15, PALETTE.hudDim, "right");
}

export function drawTitle(ctx, game) {
  shade(ctx, 0.45);
  text(ctx, "LUMEN DRIFT", VIEW.width / 2, 218, 92, PALETTE.hudText);
  text(ctx, "O V E R D R I V E", VIEW.width / 2, 268, 34, PALETTE.accent);
  text(ctx, "Ride the current. Skim the storm.", VIEW.width / 2, 322, 27, PALETTE.accent);
  text(ctx, "Eat the cyan motes. Dodge the magenta shards.", VIEW.width / 2, 386, 24, PALETTE.hudText);
  text(ctx, "Fly close to a threat without touching it — the skim charges your x8 multiplier.", VIEW.width / 2, 424, 24, PALETTE.hudText);
  text(ctx, "Purple splitters break into shards. Orange chasers hunt you. Gold prisms pay 150.", VIEW.width / 2, 462, 24, PALETTE.hudText);
  text(ctx, "Mouse or WASD / arrows to steer · P pause · M mute", VIEW.width / 2, 516, 20, PALETTE.hudDim);
  if (Math.floor(game.world.time * 1.6) % 2 === 0) {
    text(ctx, "CLICK OR PRESS ENTER TO PLAY", VIEW.width / 2, 586, 28, PALETTE.accent);
  }
}

export function drawWaveBanner(ctx, game) {
  const world = game.world;
  text(ctx, `WAVE ${world.wave}`, VIEW.width / 2, 320, 76, PALETTE.accent);
  text(ctx, world.waveName, VIEW.width / 2, 362, 26, PALETTE.hudText);
}

export function drawGameOver(ctx, game) {
  shade(ctx, 0.55);
  text(ctx, "GAME OVER", VIEW.width / 2, 268, 84, PALETTE.danger);
  text(ctx, "FINAL SCORE", VIEW.width / 2, 336, 22, PALETTE.hudDim);
  text(ctx, String(game.score), VIEW.width / 2, 416, 72, PALETTE.hudText);
  text(ctx, `WAVE ${game.world.wave} REACHED · BEST ${Math.max(game.best, game.score)}`, VIEW.width / 2, 462, 24, PALETTE.hudText);
  if (Math.floor(game.world.time * 1.6) % 2 === 0) {
    text(ctx, "PRESS R OR CLICK — INSTANT RESTART", VIEW.width / 2, 540, 26, PALETTE.accent);
  }
}

export function drawPaused(ctx) {
  shade(ctx, 0.5);
  text(ctx, "PAUSED", VIEW.width / 2, 340, 60, PALETTE.hudText);
  text(ctx, "Press P to resume", VIEW.width / 2, 390, 22, PALETTE.hudDim);
}

function shade(ctx, alpha) {
  ctx.fillStyle = `rgba(5, 5, 22, ${alpha})`;
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
}

export { TUNING };
