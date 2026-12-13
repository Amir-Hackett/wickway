// Hands Wickway in (Node 22, standard library only). It copies the playable game (game/) and its
// screenshots (screenshots/) into the output directory, then writes dossier.json there with the
// kit's own buildDossier, the summary the judge reads. The grader's output directory is /output;
// to try it locally, point MAKEFUN_OUTPUT_DIR somewhere else:
//
//   MAKEFUN_OUTPUT_DIR=out node main.ts
//
// The game is plain static files: open game/index.html from any static server and play.

import { cpSync, existsSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError, type DossierCaps } from './vendor/makefun-game.ts';

const repoRoot = dirname(fileURLToPath(import.meta.url));
const outputDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

/** The scorer's limits, as its gate applies them: only the text cap changes the dossier's bytes. */
const scorerCaps: DossierCaps = {
  text_max_bytes: 160 * 1024,
  screenshots: { max: 4, max_bytes: 256 * 1024 },
  game_max_files: 993,
  game_max_bytes: 48 * 1024 * 1024,
  game_path_max_bytes: 1000,
};

function copyFolder(name: string): void {
  const target = join(outputDir, name);
  // A rerun into the same directory starts clean, so two runs always write the same bytes.
  rmSync(target, { recursive: true, force: true });
  cpSync(join(repoRoot, name), target, { recursive: true });
}

// Fail early and plainly when the page the browser opens is missing, before anything is written.
if (!existsSync(join(repoRoot, 'game', 'index.html'))) {
  console.error('main.ts: game/index.html is missing, so there is no game to hand in');
  process.exit(1);
}

mkdirSync(outputDir, { recursive: true });
copyFolder('game');
copyFolder('screenshots');

try {
  writeFileSync(join(outputDir, 'dossier.json'), buildDossier(outputDir, scorerCaps));
  console.log(`main.ts: game/, screenshots/ and dossier.json written to ${outputDir}`);
} catch (error) {
  if (!(error instanceof DossierError)) throw error;
  console.error(`main.ts: the dossier was refused: ${error.message}`);
  process.exitCode = 1;
}
