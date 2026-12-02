// config.js — every tuning number and the single colour palette for Lumen Drift Overdrive.
// One palette, used by every file: deep indigo space, amber pilot, cyan motes, magenta threat.

export const VIEW = { width: 1280, height: 720 };

export const PALETTE = {
  spaceTop: "#121238",
  spaceBottom: "#070818",
  nebulaA: "rgba(88, 60, 180, 0.20)",
  nebulaB: "rgba(16, 110, 160, 0.16)",
  starDim: "#8f96c8",
  starBright: "#e8ecff",
  pilotCore: "#fff3c4",
  pilotMid: "#ffc93c",
  pilotEdge: "#f08c1e",
  pilotRing: "#ffe9a3",
  moteCore: "#eaffff",
  moteMid: "#3ae2e6",
  moteGlow: "rgba(58, 226, 230, 0.55)",
  prismCore: "#ffffff",
  prismMid: "#ffe066",
  prismGlow: "rgba(255, 224, 102, 0.6)",
  shardLight: "#ff7ab8",
  shardMid: "#f43f8e",
  shardDark: "#8e1e56",
  shardGlow: "rgba(244, 63, 142, 0.5)",
  splitterLight: "#c99aff",
  splitterMid: "#8b5cf6",
  splitterDark: "#4c1d95",
  chaserLight: "#ffb199",
  chaserMid: "#ff5a3c",
  chaserDark: "#8e2412",
  hudText: "#f4f6ff",
  hudDim: "#aab3e0",
  accent: "#ffc93c",
  danger: "#ff4d6d",
  shield: "#7df0ff",
};

export const TUNING = {
  pilotRadius: 17,
  pilotSpeed: 520,
  pilotAccel: 4200,
  startLives: 3,
  invulnerableSeconds: 1.6,
  moteScore: 25,
  prismScore: 150,
  skimRadius: 46,
  skimCharge: 0.34,
  skimScore: 40,
  multiplierMax: 8,
  waveBonusBase: 250,
  shieldSeconds: 6,
};
