// Still air: a lantern flame leans toward moving air and stands still in a closed passage. This
// looks down each open passage from where the bearer stands; one that ends in stone within the
// level's `sense` reach, with nothing worth fetching at its end, is flagged so the renderer can
// tint it and the HUD can warn. The reach is short (4 steps in the first warren, none in the last
// two), so it never decides a fork for the player: it only spares the last steps of a wrong one,
// and a passage that forks again before it ends is never flagged at all.
import { DIRECTIONS, isOpen } from './maze-paths.js';

function itemAt(run, x, y) {
  return run.maze.items.some((item) => !item.taken && item.x === x && item.y === y);
}

/** Follow one passage from the bearer; the tiles of it when it is a dead end, else null. */
function followPassage(run, direction) {
  const { maze } = run;
  let x = run.x + direction.dx;
  let y = run.y + direction.dy;
  if (!isOpen(maze, x, y, true)) return null;
  let cameX = run.x;
  let cameY = run.y;
  const tiles = [];
  for (let step = 0; step < run.rule.sense; step += 1) {
    tiles.push({ x, y });
    if (itemAt(run, x, y) || (x === maze.exit.x && y === maze.exit.y)) return null;
    const onward = DIRECTIONS.filter((d) => {
      const nx = x + d.dx;
      const ny = y + d.dy;
      return !(nx === cameX && ny === cameY) && isOpen(maze, nx, ny, true);
    });
    if (onward.length === 0) return tiles;
    if (onward.length > 1) return null;
    cameX = x;
    cameY = y;
    x += onward[0].dx;
    y += onward[0].dy;
  }
  return null;
}

/** Every passage from here that is a dead end close by: [{ direction, tiles }]. */
export function senseDeadEnds(run) {
  const found = [];
  for (const direction of DIRECTIONS) {
    const tiles = followPassage(run, direction);
    if (tiles !== null) found.push({ direction, tiles });
  }
  return found;
}

/** The dead end straight ahead of the bearer, if the way they face is one. */
export function deadEndAhead(run, sensed) {
  return sensed.find((s) => s.direction.dx === run.facing.dx && s.direction.dy === run.facing.dy) ?? null;
}
