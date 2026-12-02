// Lumen Drift Overdrive — hand-in program (Node 22, standard library only).
// The game itself is the static site in game/ (index.html plus its ES modules, no network,
// no build step). This program copies game/ and screenshots/ to the output directory and
// writes dossier.json there with the kit's vendored library, exactly as the gate rebuilds it.
// Local run: mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts ; play with: node serve.ts

import { cpSync, existsSync, mkdirSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError, type DossierCaps } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

mkdirSync(out, { recursive: true });
cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });
if (existsSync(join(here, 'screenshots'))) {
  cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });
}

const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

try {
  writeFileSync(join(out, 'dossier.json'), buildDossier(out, caps));
  console.log(`main.ts: dossier.json (${statSync(join(out, 'dossier.json')).size} bytes) written to ${out}`);
} catch (err) {
  if (err instanceof DossierError) {
    console.error(`main.ts: dossier failed: ${err.message}`);
    process.exitCode = 1;
  } else {
    throw err;
  }
}
