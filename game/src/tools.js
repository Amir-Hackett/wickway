// The two tools in the pack. A flare thrown overhead fills in the map around you, walls and all,
// for a few seconds of bright light. A pick breaks one wall tile next to you (never the warren's
// outer wall), cutting a new route: a shortcut, or a way round a sealed gate.
import { FLOOR, WALL, tileAt } from './maze-paths.js';
import { revealArea, revealFromLantern } from './fog-of-war.js';

export const FLARE_RADIUS = 7;
export const FLARE_SECONDS = 2.4;

export function throwFlare(run) {
  if (run.flares <= 0) return { kind: 'no-flares' };
  run.flares -= 1;
  revealArea(run, run.x, run.y, FLARE_RADIUS);
  run.flareGlow = FLARE_SECONDS;
  run.effects.push({ kind: 'flare', x: run.x, y: run.y, born: run.now });
  return { kind: 'flare' };
}

/** Break the wall at (x, y), which must touch the bearer; by default the one they face. */
export function swingPick(run, x = run.x + run.facing.dx, y = run.y + run.facing.dy) {
  const { maze } = run;
  if (Math.abs(x - run.x) + Math.abs(y - run.y) !== 1) return { kind: 'pick-far' };
  if (run.picks <= 0) return { kind: 'no-picks' };
  const outer = x <= 0 || y <= 0 || x >= maze.width - 1 || y >= maze.height - 1;
  if (tileAt(maze, x, y) !== WALL || outer) return { kind: 'pick-nothing' };
  run.picks -= 1;
  maze.tiles[y * maze.width + x] = FLOOR;
  run.broken.push({ x, y });
  run.facing = { dx: x - run.x, dy: y - run.y };
  run.effects.push({ kind: 'rubble', x, y, born: run.now });
  revealFromLantern(run);
  return { kind: 'pick' };
}
