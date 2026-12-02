// render.js — all drawing: shaded sprites with highlights and glow, nebula space, pilot with ring and trail.
// Sprites are drawn big and bold with a light side and a dark side so they read at contact-sheet size.

import { PALETTE, VIEW } from "./config.js";

export function drawBackground(ctx, world) {
  const grad = ctx.createLinearGradient(0, 0, 0, VIEW.height);
  grad.addColorStop(0, PALETTE.spaceTop);
  grad.addColorStop(1, PALETTE.spaceBottom);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);

  blob(ctx, 240, 150, 300, PALETTE.nebulaA);
  blob(ctx, 1060, 560, 340, PALETTE.nebulaB);
  blob(ctx, 880, 120, 220, PALETTE.nebulaA);

  for (const s of world.stars) {
    ctx.fillStyle = s.bright ? PALETTE.starBright : PALETTE.starDim;
    ctx.globalAlpha = s.bright ? 0.95 : 0.55;
    ctx.beginPath();
    ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function blob(ctx, x, y, r, color) {
  const g = ctx.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, color);
  g.addColorStop(1, "rgba(0,0,0,0)");
  ctx.fillStyle = g;
  ctx.fillRect(x - r, y - r, r * 2, r * 2);
}

function glowCircle(ctx, x, y, r, glow, mid, core) {
  ctx.save();
  ctx.shadowColor = glow;
  ctx.shadowBlur = 26;
  const g = ctx.createRadialGradient(x - r * 0.35, y - r * 0.35, r * 0.15, x, y, r);
  g.addColorStop(0, core);
  g.addColorStop(0.55, mid);
  g.addColorStop(1, mid);
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  ctx.fillStyle = "rgba(255,255,255,0.85)";
  ctx.beginPath();
  ctx.arc(x - r * 0.34, y - r * 0.36, r * 0.26, 0, Math.PI * 2);
  ctx.fill();
}

export function drawMote(ctx, m, time) {
  const pulse = 1 + Math.sin(time * 3 + m.pulse) * 0.1;
  if (m.kind === "prism") {
    ctx.save();
    ctx.translate(m.x, m.y);
    ctx.rotate(time * 1.6 + m.pulse);
    ctx.shadowColor = PALETTE.prismGlow;
    ctx.shadowBlur = 30;
    ctx.fillStyle = PALETTE.prismMid;
    const r = m.r * pulse;
    ctx.beginPath();
    ctx.moveTo(0, -r);
    ctx.lineTo(r * 0.72, 0);
    ctx.lineTo(0, r);
    ctx.lineTo(-r * 0.72, 0);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = PALETTE.prismCore;
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  } else {
    glowCircle(ctx, m.x, m.y, m.r * pulse, PALETTE.moteGlow, PALETTE.moteMid, PALETTE.moteCore);
  }
}

function shadedShard(ctx, t, light, mid, dark, glow) {
  ctx.save();
  ctx.translate(t.x, t.y);
  ctx.rotate(t.angle);
  ctx.shadowColor = glow;
  ctx.shadowBlur = 24;
  const r = t.r;
  ctx.beginPath();
  ctx.moveTo(0, -r);
  ctx.lineTo(r * 0.9, 0);
  ctx.lineTo(0, r);
  ctx.lineTo(-r * 0.9, 0);
  ctx.closePath();
  ctx.fillStyle = mid;
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.beginPath();
  ctx.moveTo(0, -r);
  ctx.lineTo(r * 0.9, 0);
  ctx.lineTo(0, 0);
  ctx.closePath();
  ctx.fillStyle = light;
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(0, r);
  ctx.lineTo(-r * 0.9, 0);
  ctx.closePath();
  ctx.fillStyle = dark;
  ctx.fill();
  ctx.strokeStyle = "rgba(255,255,255,0.35)";
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.restore();
}

export function drawThreat(ctx, t) {
  if (t.kind === "splitter") {
    shadedShard(ctx, t, PALETTE.splitterLight, PALETTE.splitterMid, PALETTE.splitterDark, "rgba(139,92,246,0.55)");
    ctx.fillStyle = PALETTE.prismCore;
    ctx.beginPath();
    ctx.arc(t.x, t.y, 4.5, 0, Math.PI * 2);
    ctx.fill();
  } else if (t.kind === "chaser") {
    ctx.save();
    ctx.translate(t.x, t.y);
    ctx.rotate(Math.atan2(t.vy, t.vx));
    ctx.shadowColor = "rgba(255,90,60,0.6)";
    ctx.shadowBlur = 24;
    const r = t.r;
    ctx.beginPath();
    ctx.moveTo(r, 0);
    ctx.lineTo(-r * 0.8, r * 0.72);
    ctx.lineTo(-r * 0.42, 0);
    ctx.lineTo(-r * 0.8, -r * 0.72);
    ctx.closePath();
    const g = ctx.createLinearGradient(-r, 0, r, 0);
    g.addColorStop(0, PALETTE.chaserDark);
    g.addColorStop(0.6, PALETTE.chaserMid);
    g.addColorStop(1, PALETTE.chaserLight);
    ctx.fillStyle = g;
    ctx.fill();
    ctx.restore();
    ctx.fillStyle = "#fff";
    ctx.beginPath();
    ctx.arc(t.x, t.y, 3.6, 0, Math.PI * 2);
    ctx.fill();
  } else {
    shadedShard(ctx, t, PALETTE.shardLight, PALETTE.shardMid, PALETTE.shardDark, PALETTE.shardGlow);
  }
}

export function drawPilot(ctx, world, invulnerable) {
  const p = world.pilot;
  // Trail: a tapering ribbon of fading light behind the pilot.
  for (let i = 0; i < p.trail.length; i++) {
    const s = p.trail[i];
    const age = (world.time - s.born) / 0.28;
    ctx.globalAlpha = (1 - age) * 0.28;
    ctx.fillStyle = PALETTE.pilotMid;
    ctx.beginPath();
    ctx.arc(s.x, s.y, 8 * (1 - age) + 1.5, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  if (invulnerable && Math.floor(world.time * 10) % 2 === 0) ctx.globalAlpha = 0.45;

  ctx.save();
  ctx.shadowColor = "rgba(255, 201, 60, 0.8)";
  ctx.shadowBlur = 34;
  const g = ctx.createRadialGradient(p.x - 6, p.y - 6, 3, p.x, p.y, 17);
  g.addColorStop(0, PALETTE.pilotCore);
  g.addColorStop(0.55, PALETTE.pilotMid);
  g.addColorStop(1, PALETTE.pilotEdge);
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(p.x, p.y, 17, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  ctx.strokeStyle = PALETTE.pilotRing;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(p.x, p.y, 24, world.time * 2.2, world.time * 2.2 + Math.PI * 1.45);
  ctx.stroke();

  if (world.time < p.shieldUntil) {
    ctx.strokeStyle = PALETTE.shield;
    ctx.lineWidth = 2.5;
    ctx.globalAlpha = 0.8;
    ctx.beginPath();
    ctx.arc(p.x, p.y, 33, 0, Math.PI * 2);
    ctx.stroke();
    ctx.globalAlpha = 1;
  }
  ctx.globalAlpha = 1;
}

export function drawParticles(ctx, world) {
  for (const s of world.particles) {
    const age = (world.time - s.born) / s.life;
    ctx.globalAlpha = Math.max(0, 1 - age);
    ctx.fillStyle = s.color;
    ctx.beginPath();
    ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

export function drawPopups(ctx, world) {
  ctx.textAlign = "center";
  for (const s of world.popups) {
    const age = (world.time - s.born) / s.life;
    ctx.globalAlpha = Math.max(0, 1 - age * age);
    ctx.font = "800 21px 'Trebuchet MS', Verdana, sans-serif";
    ctx.fillStyle = s.color;
    ctx.strokeStyle = "rgba(5,5,20,0.85)";
    ctx.lineWidth = 4;
    const y = s.y - age * 44;
    ctx.strokeText(s.text, s.x, y);
    ctx.fillText(s.text, s.x, y);
  }
  ctx.globalAlpha = 1;
}
