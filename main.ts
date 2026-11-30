// Emberfall — entrypoint for make.fun's best-survival-game-20261130-2200.
// Copies game/ and screenshots/ to the output directory and writes the
// dossier with buildDossier from vendor/makefun-game.ts, exactly as the kit
// asks. Node 22 standard library only; no network, no build step.

import { cpSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

const repoRoot = dirname(fileURLToPath(import.meta.url));
const outDir = process.env.MAKEFUN_OUTPUT_DIR || '/output';

rmSync(outDir, { recursive: true, force: true });
mkdirSync(outDir, { recursive: true });

cpSync(join(repoRoot, 'game'), join(outDir, 'game'), { recursive: true });
cpSync(join(repoRoot, 'screenshots'), join(outDir, 'screenshots'), { recursive: true });

const dossier = buildDossier(outDir, {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
});

writeFileSync(join(outDir, 'dossier.json'), dossier);

// Self-check: the dossier on disk must be exactly what buildDossier writes
// from the handed-in files, so a partial or stale write fails loudly here
// instead of at the gate.
const written = readFileSync(join(outDir, 'dossier.json'));
const rebuilt = buildDossier(outDir, {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
});
if (!written.equals(rebuilt)) {
  throw new Error('Emberfall: dossier.json does not match buildDossier output');
}
console.log(`Emberfall dossier written to ${join(outDir, 'dossier.json')} (${dossier.length} bytes)`);
