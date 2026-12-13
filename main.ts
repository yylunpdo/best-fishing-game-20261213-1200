// Golden Hour Reel — Cast, Hook & Land 24 Species from Dawn Reef to Moonlit Deep:
// Tension Fights, Bait Shop & Trophy Log. A fishing game entry (Node 22, standard
// library only): the game is this directory's game/ folder, plain static files a
// desktop browser loads offline (game/index.html and its ES modules, no library,
// no network request), and this program hands it in. It copies game/ and
// screenshots/ from beside this file to /output and writes /output/dossier.json,
// the summary the judge reads, with the vendored make.fun library.
//
// The game: charge a cast into the sweet zone, read nibbles vs the real dive,
// strike for a PERFECT HOOK combo, then fight the fish on a tension meter —
// hold to reel, ease off through leaping surges, keep the line in the green.
// 24 species across Dawn Reef, Mangrove Shade and the Moonlit Deep, four hours
// of day, weather, baits, rod/reel/line tiers in the tackle shop, quests, and
// a trophy log that prices the whole day.
//
// Serve it locally with `node serve.ts`, then open http://localhost:8080
// (add ?seed=7 for a fixed day, ?shot=cover|bite|log|shop for staged states).
// Outside the grader's container, MAKEFUN_OUTPUT_DIR stands in for /output:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { cpSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, type DossierCaps } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

mkdirSync(out, { recursive: true });
cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });
if (existsSync(join(here, 'screenshots'))) {
  cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });
}

// The scorer's caps: dossier text cap shapes the bytes; the rest mirror the
// gate (at most 4 screenshots of 256 KiB, game/ within 993 entries / 48 MiB).
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};
writeFileSync(join(out, 'dossier.json'), buildDossier(out, caps));
console.log('Golden Hour Reel: game/ + screenshots/ + dossier.json written to', out);
// Deterministic by construction: the same repository always writes the same
// bytes, so both grader runs produce an identical dossier.
