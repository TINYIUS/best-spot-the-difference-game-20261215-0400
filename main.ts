// Double Take entry point for make.fun.
//
// The scorer runs `node main.ts` and then reads /output. This program's whole
// job is to hand over exactly three things, copied verbatim from this
// repository:
//
//   /output/game/          the playable static game (index.html at its root)
//   /output/screenshots/   the rendered screenshots, first by name the cover
//   /output/dossier.json   the dossier describing those two directories
//
// The dossier bytes come from the vendored makefun-game library, called with
// the same text cap the bounty gate uses, so the file written here matches
// what the scorer rebuilds from the handed-in game/ and screenshots/.
// Nothing is transformed, minified, or fetched: the copies are byte for byte.

import { cpSync, existsSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

// Source directories are resolved relative to this file, not the working
// directory, so the program behaves the same however it is invoked.
const repoRoot = dirname(fileURLToPath(import.meta.url));

// /output is where the platform collects the entry. OUTPUT_DIR may override
// it for a local dry run; the scorer never sets it.
const outputDir = process.env.OUTPUT_DIR ? resolve(process.env.OUTPUT_DIR) : '/output';

const HANDOVER = ['game', 'screenshots'] as const;

// The bounty gate's dossier text cap. Only this cap shapes the dossier bytes;
// the remaining caps merely refuse oversized entries, and this entry is far
// inside all of them, so the text cap alone reproduces the scorer's bytes.
const DOSSIER_TEXT_MAX_BYTES = 163840;

function requireDirectory(name: string): string {
  const source = join(repoRoot, name);
  if (!existsSync(source)) {
    throw new Error(`main.ts: ${name}/ is missing next to main.ts; nothing to hand over`);
  }
  return source;
}

function copyHandover(): void {
  mkdirSync(outputDir, { recursive: true });
  for (const name of HANDOVER) {
    const source = requireDirectory(name);
    const target = join(outputDir, name);
    // Start each directory clean so a stale file from an earlier local run
    // can never leak into the entry the scorer sees.
    rmSync(target, { recursive: true, force: true });
    cpSync(source, target, { recursive: true });
  }
}

function writeDossier(): void {
  const dossier = buildDossier(outputDir, { text_max_bytes: DOSSIER_TEXT_MAX_BYTES });
  writeFileSync(join(outputDir, 'dossier.json'), dossier);
}

function main(): void {
  copyHandover();
  writeDossier();
  console.log(`Double Take: game/, screenshots/ and dossier.json written to ${outputDir}`);
}

main();
