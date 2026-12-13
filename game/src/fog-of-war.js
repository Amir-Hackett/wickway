// What the lantern shows. Each step lights the tiles within the lantern's reach that a straight
// line from the bearer can reach without crossing stone, and every tile ever lit stays on the map.
// The reach shrinks as the oil burns: a long wrong turn leaves you nearly blind.
import { DARK_LIGHT } from './level-rules.js';
import { FLOOR, GATE, WALL, tileAt } from './maze-paths.js';

/** The lantern's reach in tiles: full at a full tank, shrinking to 2, then 1 with no oil at all. */
export function lanternReach(run) {
  if (run.oil <= 0) return DARK_LIGHT;
  const share = Math.min(1, run.oil / run.oilMax);
  return 2 + Math.ceil((run.rule.light - 2) * share);
}

/** True when nothing but open floor lies on the straight line between the two tile centres. */
function lineIsClear(maze, fromX, fromY, toX, toY) {
  const steps = Math.max(Math.abs(toX - fromX), Math.abs(toY - fromY)) * 3;
  for (let index = 1; index < steps; index += 1) {
    const t = index / steps;
    const x = Math.round(fromX + (toX - fromX) * t);
    const y = Math.round(fromY + (toY - fromY) * t);
    if (x === toX && y === toY) return true;
    if (tileAt(maze, x, y) !== FLOOR) return false;
  }
  return true;
}

/** Light the tiles around the bearer: fills run.visible for this moment and marks run.explored for good. */
export function revealFromLantern(run) {
  const { maze } = run;
  const reach = lanternReach(run);
  run.visible.fill(0);
  for (let y = run.y - reach; y <= run.y + reach; y += 1) {
    for (let x = run.x - reach; x <= run.x + reach; x += 1) {
      if (x < 0 || y < 0 || x >= maze.width || y >= maze.height) continue;
      const dx = x - run.x;
      const dy = y - run.y;
      if (dx * dx + dy * dy > reach * reach + reach) continue;
      if (!lineIsClear(maze, run.x, run.y, x, y)) continue;
      run.visible[y * maze.width + x] = 1;
      run.explored[y * maze.width + x] = 1;
    }
  }
}

/** Mark every tile within `radius` as explored, walls or not: what a flare thrown overhead shows. */
export function revealArea(run, centreX, centreY, radius) {
  const { maze } = run;
  for (let y = centreY - radius; y <= centreY + radius; y += 1) {
    for (let x = centreX - radius; x <= centreX + radius; x += 1) {
      if (x < 0 || y < 0 || x >= maze.width || y >= maze.height) continue;
      const dx = x - centreX;
      const dy = y - centreY;
      if (dx * dx + dy * dy <= radius * radius + radius) run.explored[y * maze.width + x] = 1;
    }
  }
}

/** The share of walkable tiles the player has seen, 0 to 1: how much of the map is filled in. */
export function mappedShare(run) {
  const { maze } = run;
  let open = 0;
  let seen = 0;
  for (let index = 0; index < maze.tiles.length; index += 1) {
    if (maze.tiles[index] === WALL) continue;
    open += 1;
    if (run.explored[index]) seen += 1;
  }
  return open === 0 ? 0 : seen / open;
}

export { GATE };
