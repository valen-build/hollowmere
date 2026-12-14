// Hollowmere's hand-in (Node 22, standard library only).
//
// The game is game/: static files a desktop browser opens offline (game/index.html and its ES
// modules under game/src, no library, no asset fetched, no network request). This program copies
// game/ and screenshots/ (the cover first by name) from beside this file into the output directory
// and writes dossier.json there with the kit's buildDossier, held to this bounty's gate caps. It
// reads nothing else and writes nothing else, so every run writes the same bytes.
//
//   node serve.ts                                          play it at http://localhost:8080
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts    build the hand-in (the grader uses /output)

import { cpSync, mkdirSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError, type DossierCaps } from './vendor/makefun-game.ts';

const repo = fileURLToPath(new URL('.', import.meta.url));
const output = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

/**
 * The gate's caps (RULES.txt, Gate): 160 KiB of source text for the judge's outline, at most four
 * screenshots of 256 KiB each, and game/ within 993 entries, 48 MiB and 1,000-byte paths.
 */
const CAPS: DossierCaps = {
  text_max_bytes: 163_840,
  screenshots: { max: 4, max_bytes: 262_144 },
  game_max_files: 993,
  game_max_bytes: 48 * 1024 * 1024,
  game_path_max_bytes: 1000,
};

/** Copies one folder of the repository into the output, whole. */
function handIn(folder: string): void {
  cpSync(join(repo, folder), join(output, folder), { recursive: true });
}

/** Files and bytes under `dir`, for the one-line report of a local run. */
function tally(dir: string): { files: number; bytes: number } {
  let files = 0;
  let bytes = 0;
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) {
      const inner = tally(path);
      files += inner.files;
      bytes += inner.bytes;
    } else {
      files += 1;
      bytes += statSync(path).size;
    }
  }
  return { files, bytes };
}

/** What to look at when buildDossier refuses: each screenshot's size against its cap, and game/'s size. */
function explainRefusal(err: DossierError): string {
  const lines = [`main.ts: no dossier.json written: ${err.message}`];
  const shots = readdirSync(join(output, 'screenshots')).filter((name) => !name.startsWith('.')).sort();
  for (const name of shots) {
    const size = statSync(join(output, 'screenshots', name)).size;
    const over = size > CAPS.screenshots!.max_bytes ? `  OVER ${CAPS.screenshots!.max_bytes}` : '';
    lines.push(`  screenshots/${name}: ${size} bytes${over}`);
  }
  if (shots.length > CAPS.screenshots!.max) lines.push(`  ${shots.length} screenshots, at most ${CAPS.screenshots!.max}`);
  const game = tally(join(output, 'game'));
  lines.push(`  game/: ${game.files} files, ${game.bytes} bytes`);
  return lines.join('\n');
}

mkdirSync(output, { recursive: true });
handIn('game');
handIn('screenshots');

try {
  const dossier = buildDossier(output, CAPS);
  writeFileSync(join(output, 'dossier.json'), dossier);
  const game = tally(join(output, 'game'));
  console.log(`main.ts: game/ ${game.files} files (${game.bytes} bytes), dossier.json ${dossier.byteLength} bytes`);
} catch (err) {
  if (!(err instanceof DossierError)) throw err;
  console.error(explainRefusal(err));
  process.exitCode = 1;
}
