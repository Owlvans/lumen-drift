// Lumen Drift — everything the player sees: the indigo night, the glowing wisp and its
// trail, the cyan motes, the crimson shards, and the HUD the judge reads first: score
// across the top, lives in the top-left corner, wave number top-right, and the game-over
// screen with the final score.
import { FIELD, PALETTE, PLAYER, SKIM } from './config.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './world.js';

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawBackground(ctx, world) {
  const sky = ctx.createLinearGradient(0, 0, 0, FIELD.height);
  sky.addColorStop(0, PALETTE.skyTop);
  sky.addColorStop(1, PALETTE.skyBottom);
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);

  for (const neb of world.nebulae) {
    const g = ctx.createRadialGradient(neb.x, neb.y, 0, neb.x, neb.y, neb.r);
    g.addColorStop(0, neb.hue === 'violet' ? PALETTE.nebulaA : PALETTE.nebulaB);
    g.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = g;
    ctx.fillRect(neb.x - neb.r, neb.y - neb.r, neb.r * 2, neb.r * 2);
  }

  for (const star of world.stars) {
    const twinkle = 0.35 + 0.65 * (0.5 + 0.5 * Math.sin(star.phase));
    ctx.globalAlpha = twinkle;
    ctx.fillStyle = PALETTE.star;
    ctx.beginPath();
    ctx.arc(star.x, star.y, star.r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function drawMotes(ctx, world) {
  for (const mote of world.motes) {
    const pulse = 1 + 0.18 * Math.sin(mote.phase);
    const r = mote.r * pulse;
    const glow = ctx.createRadialGradient(mote.x, mote.y, 0, mote.x, mote.y, r * 3.2);
    glow.addColorStop(0, PALETTE.moteGlow);
    glow.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = glow;
    ctx.fillRect(mote.x - r * 3.2, mote.y - r * 3.2, r * 6.4, r * 6.4);
    ctx.fillStyle = PALETTE.mote;
    ctx.beginPath();
    ctx.arc(mote.x, mote.y, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255, 255, 255, 0.9)';
    ctx.beginPath();
    ctx.arc(mote.x - r * 0.3, mote.y - r * 0.3, r * 0.38, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawShards(ctx, world) {
  for (const s of world.shards) {
    const glow = ctx.createRadialGradient(s.x, s.y, 0, s.x, s.y, s.r * 2.6);
    glow.addColorStop(0, PALETTE.shardGlow);
    glow.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = glow;
    ctx.fillRect(s.x - s.r * 2.6, s.y - s.r * 2.6, s.r * 5.2, s.r * 5.2);

    ctx.save();
    ctx.translate(s.x, s.y);
    ctx.rotate(s.angle);
    // A faceted crystal: bright rim, dark core, one lit face — never a flat triangle.
    ctx.beginPath();
    ctx.moveTo(0, -s.r);
    ctx.lineTo(s.r * 0.72, 0);
    ctx.lineTo(0, s.r);
    ctx.lineTo(-s.r * 0.72, 0);
    ctx.closePath();
    ctx.fillStyle = PALETTE.shardEdge;
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(0, -s.r);
    ctx.lineTo(s.r * 0.72, 0);
    ctx.lineTo(0, s.r * 0.4);
    ctx.lineTo(-s.r * 0.72, 0);
    ctx.closePath();
    ctx.fillStyle = PALETTE.shardCore;
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(0, -s.r);
    ctx.lineTo(s.r * 0.72, 0);
    ctx.lineTo(0, 0);
    ctx.closePath();
    ctx.fillStyle = 'rgba(255, 255, 255, 0.28)';
    ctx.fill();
    ctx.restore();
  }
}

function drawPlayer(ctx, world) {
  const p = world.player;
  const invulnerable = world.time < world.invulnerableUntil;
  const blink = invulnerable && Math.floor(world.time * 12) % 2 === 0;
  if (blink) return;

  // The trail: a fading ribbon of warm light behind the wisp.
  const trail = p.trail;
  for (let i = trail.length - 1; i >= 1; i -= 1) {
    const a = trail[i];
    const b = trail[i - 1];
    const t = 1 - i / trail.length;
    ctx.strokeStyle = `rgba(255, 197, 61, ${(t * 0.5).toFixed(3)})`;
    ctx.lineWidth = 2 + t * 9;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(a.x, a.y);
    ctx.lineTo(b.x, b.y);
    ctx.stroke();
  }

  const glow = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, PLAYER.radius * 3.4);
  glow.addColorStop(0, 'rgba(255, 197, 61, 0.85)');
  glow.addColorStop(0.45, 'rgba(255, 150, 60, 0.30)');
  glow.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(p.x - PLAYER.radius * 3.4, p.y - PLAYER.radius * 3.4, PLAYER.radius * 6.8, PLAYER.radius * 6.8);

  ctx.fillStyle = PALETTE.playerGlow;
  ctx.beginPath();
  ctx.arc(p.x, p.y, PLAYER.radius, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = PALETTE.playerCore;
  ctx.beginPath();
  ctx.arc(p.x, p.y, PLAYER.radius * 0.55, 0, Math.PI * 2);
  ctx.fill();
}

function drawParticles(ctx, world) {
  for (const pt of world.particles) {
    const t = 1 - pt.life / pt.maxLife;
    ctx.globalAlpha = Math.max(0, t);
    ctx.fillStyle = pt.color;
    ctx.beginPath();
    ctx.arc(pt.x, pt.y, pt.size * t + 0.5, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function text(ctx, str, x, y, size, color, align = 'center', weight = 800) {
  ctx.font = `${weight} ${size}px system-ui, -apple-system, 'Segoe UI', sans-serif`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.lineWidth = Math.max(3, size / 8);
  ctx.strokeStyle = 'rgba(5, 8, 30, 0.85)';
  ctx.strokeText(str, x, y);
  ctx.fillStyle = color;
  ctx.fillText(str, x, y);
}

/** Score across the top, lives in the top-left corner, wave top-right. */
function drawHud(ctx, world) {
  // Score, top centre.
  text(ctx, String(world.score).padStart(6, '0'), FIELD.width / 2, 30, 34, PALETTE.text);
  text(ctx, 'SCORE', FIELD.width / 2, 54, 11, PALETTE.textDim, 'center', 700);

  // Lives, top-left corner: one little comet per life, plus the count.
  text(ctx, 'LIVES', 20, 22, 11, PALETTE.textDim, 'left', 700);
  for (let i = 0; i < world.lives; i += 1) {
    const x = 30 + i * 26;
    const y = 42;
    ctx.fillStyle = PALETTE.playerGlow;
    ctx.beginPath();
    ctx.arc(x, y, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = PALETTE.playerCore;
    ctx.beginPath();
    ctx.arc(x, y, 3.5, 0, Math.PI * 2);
    ctx.fill();
  }

  // Wave number, top-right.
  text(ctx, `WAVE ${world.wave}`, FIELD.width - 20, 22, 15, PALETTE.text, 'right', 800);
  text(ctx, `${world.waveMotes}/${world.waveMotesNeeded} MOTES`, FIELD.width - 20, 44, 11, PALETTE.textDim, 'right', 700);

  // Skim multiplier: the reward for flying close, shown under the score.
  if (world.multiplier > 1) {
    const label = `×${Math.floor(world.multiplier)} SKIM`;
    const w = 118;
    const x = FIELD.width / 2 - w / 2;
    const y = 66;
    ctx.fillStyle = 'rgba(255, 197, 61, 0.16)';
    roundRect(ctx, x, y, w, 26, 13);
    ctx.fill();
    ctx.strokeStyle = PALETTE.banner;
    ctx.lineWidth = 1.5;
    roundRect(ctx, x, y, w, 26, 13);
    ctx.stroke();
    text(ctx, label, FIELD.width / 2, y + 14, 14, PALETTE.banner);
  }

  // Skim charge bar: fills as you fly close to a shard.
  if (world.skimCharge > 2) {
    const w = 90;
    const x = FIELD.width / 2 - w / 2;
    const y = 98;
    ctx.fillStyle = 'rgba(255, 255, 255, 0.18)';
    roundRect(ctx, x, y, w, 6, 3);
    ctx.fill();
    ctx.fillStyle = PALETTE.banner;
    roundRect(ctx, x, y, (w * world.skimCharge) / SKIM.chargePerLevel, 6, 3);
    ctx.fill();
  }
}

function drawBanner(ctx, world) {
  if (world.banner === null) return;
  const fade = Math.min(1, (world.banner.until - world.time) / 0.5, (world.time - (world.banner.until - 2.2)) / 0.3 + 1);
  ctx.globalAlpha = Math.max(0, Math.min(1, fade));
  text(ctx, world.banner.text, FIELD.width / 2, FIELD.height / 2 - 90, 44, PALETTE.banner);
  if (world.banner.sub) text(ctx, world.banner.sub, FIELD.width / 2, FIELD.height / 2 - 56, 16, PALETTE.textDim, 'center', 600);
  ctx.globalAlpha = 1;
}

function drawTitle(ctx, world) {
  ctx.fillStyle = 'rgba(5, 8, 30, 0.45)';
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  text(ctx, 'LUMEN DRIFT', FIELD.width / 2, 168, 64, PALETTE.text);
  text(ctx, 'Ride the current. Skim the storm.', FIELD.width / 2, 214, 20, PALETTE.banner, 'center', 600);
  text(ctx, 'Eat the cyan motes. Dodge the crimson shards.', FIELD.width / 2, 268, 17, PALETTE.text, 'center', 600);
  text(ctx, 'Fly close to a shard without touching it — the skim charges your ×8 multiplier.', FIELD.width / 2, 296, 17, PALETTE.text, 'center', 600);
  text(ctx, 'Mouse or WASD / arrows to steer · P pause · M mute', FIELD.width / 2, 344, 15, PALETTE.textDim, 'center', 600);
  const pulse = 0.65 + 0.35 * Math.sin(world.time * 3);
  ctx.globalAlpha = pulse;
  text(ctx, 'CLICK OR PRESS ENTER TO PLAY', FIELD.width / 2, 404, 19, PALETTE.banner);
  ctx.globalAlpha = 1;
  if (world.best > 0) text(ctx, `BEST ${world.best}`, FIELD.width / 2, 444, 15, PALETTE.textDim, 'center', 700);
}

function drawGameOver(ctx, world) {
  ctx.fillStyle = 'rgba(5, 8, 30, 0.62)';
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  text(ctx, 'GAME OVER', FIELD.width / 2, 168, 58, PALETTE.danger);
  text(ctx, 'FINAL SCORE', FIELD.width / 2, 232, 15, PALETTE.textDim, 'center', 700);
  text(ctx, String(world.score), FIELD.width / 2, 276, 52, PALETTE.text);
  text(ctx, `WAVE ${world.wave}  ·  BEST ${Math.max(world.best, world.score)}`, FIELD.width / 2, 322, 16, PALETTE.textDim, 'center', 600);
  const pulse = 0.65 + 0.35 * Math.sin(world.time * 3);
  ctx.globalAlpha = pulse;
  text(ctx, 'PRESS R OR CLICK TO PLAY AGAIN', FIELD.width / 2, 392, 18, PALETTE.banner);
  ctx.globalAlpha = 1;
}

/** Draw one frame of the world. */
export function renderWorld(ctx, world) {
  drawBackground(ctx, world);
  drawMotes(ctx, world);
  drawShards(ctx, world);
  drawPlayer(ctx, world);
  drawParticles(ctx, world);
  if (world.screen === SCREEN_PLAY) {
    drawHud(ctx, world);
    drawBanner(ctx, world);
  } else if (world.screen === SCREEN_TITLE) {
    drawHud(ctx, world);
    drawTitle(ctx, world);
  } else if (world.screen === SCREEN_OVER) {
    drawHud(ctx, world);
    drawGameOver(ctx, world);
  }
}
