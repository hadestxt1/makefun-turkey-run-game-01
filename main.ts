// Tom's Thanksgiving Breakout — the hand-in program for make.fun's
// turkey-run-game-01 bounty (Node 22, standard library only).
//
// The game itself is plain static files in game/ next to this script: an
// index page and its own modules, no library, no network request, playable
// in a desktop browser. This program does exactly one job: gather that game,
// its screenshots, and a dossier describing both into the folder the grader
// reads. It copies game/ and screenshots/ from beside this file to /output
// and writes /output/dossier.json with the vendored make.fun library.
//
// Run it from the repository root the way the kit describes:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
// Inside the grader the destination is /output. Run it twice and the bytes
// come out identical both times: it only copies files that are already in
// the repository and derives the dossier from them, so nothing here depends
// on the clock, on chance, or on the machine.
//
// It needs nothing beyond the Node standard library plus the vendored
// make.fun helper that writes the dossier.
import { buildDossier, DossierError } from './vendor/makefun-game.ts';
import { cpSync, existsSync, mkdirSync, writeFileSync, readdirSync, lstatSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

mkdirSync(out, { recursive: true });
cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });
if (existsSync(join(here, 'screenshots'))) {
  cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });
}

// The dossier caps the kit's scorer enforces: at most 4 screenshots of
// 256 KiB, a game/ of at most 993 entries and 48 MiB, and a dossier text
// of at most 160 KiB.
const caps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

try {
  writeFileSync(join(out, 'dossier.json'), buildDossier(out, caps));
  const shots = readdirSync(join(out, 'screenshots'))
    .filter((n) => !n.startsWith('.'))
    .sort();
  const gameFiles = countFiles(join(out, 'game'));
  console.log(`dossier written: ${shots.length} screenshot(s), ${gameFiles} game file(s)`);
} catch (err) {
  if (err instanceof DossierError) {
    console.error(`main.ts: no dossier.json written: ${err.message}`);
    process.exitCode = 1;
  } else {
    throw err;
  }
}

function countFiles(dir) {
  let n = 0;
  for (const e of readdirSync(dir, { withFileTypes: true })) {
    const p = join(dir, e.name);
    if (e.isDirectory()) n += countFiles(p);
    else if (lstatSync(p).isFile()) n += 1;
  }
  return n;
}
