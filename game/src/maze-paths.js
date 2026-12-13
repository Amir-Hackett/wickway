// Breadth-first searches over the tile grid, shared by the generator (where to put the gates, keys
// and flasks, and the par route), the dead-end sense and the play-tests. A maze is a flat tile
// array, row by row; a tile is floor, wall or a sealed gate.

export const FLOOR = 0;
export const WALL = 1;
export const GATE = 2;

export const DIRECTIONS = [
  { dx: 0, dy: -1, name: 'up' },
  { dx: 1, dy: 0, name: 'right' },
  { dx: 0, dy: 1, name: 'down' },
  { dx: -1, dy: 0, name: 'left' },
];

export function tileAt(maze, x, y) {
  if (x < 0 || y < 0 || x >= maze.width || y >= maze.height) return WALL;
  return maze.tiles[y * maze.width + x];
}

/** Open to walk on: floor always, a gate only when `gatesOpen` says so. */
export function isOpen(maze, x, y, gatesOpen = false) {
  const tile = tileAt(maze, x, y);
  return tile === FLOOR || (gatesOpen && tile === GATE);
}

/** Steps from `from` to every tile reachable, -1 where it cannot reach. */
export function stepDistances(maze, from, passable) {
  const distances = new Int32Array(maze.width * maze.height).fill(-1);
  const queue = new Int32Array(maze.width * maze.height);
  let head = 0;
  let tail = 0;
  distances[from.y * maze.width + from.x] = 0;
  queue[tail++] = from.y * maze.width + from.x;
  while (head < tail) {
    const at = queue[head++];
    const x = at % maze.width;
    const y = (at - x) / maze.width;
    for (const direction of DIRECTIONS) {
      const nx = x + direction.dx;
      const ny = y + direction.dy;
      if (!passable(nx, ny)) continue;
      const index = ny * maze.width + nx;
      if (distances[index] !== -1) continue;
      distances[index] = distances[at] + 1;
      queue[tail++] = index;
    }
  }
  return distances;
}

/** The tiles of one shortest walk from `from` to `to` (both included), or null when there is none. */
export function shortestPath(maze, from, to, passable) {
  const distances = stepDistances(maze, to, passable);
  if (distances[from.y * maze.width + from.x] === -1) return null;
  const path = [{ x: from.x, y: from.y }];
  let x = from.x;
  let y = from.y;
  while (x !== to.x || y !== to.y) {
    const here = distances[y * maze.width + x];
    for (const direction of DIRECTIONS) {
      const nx = x + direction.dx;
      const ny = y + direction.dy;
      if (nx < 0 || ny < 0 || nx >= maze.width || ny >= maze.height) continue;
      if (distances[ny * maze.width + nx] === here - 1) {
        x = nx;
        y = ny;
        break;
      }
    }
    path.push({ x, y });
  }
  return path;
}

/** How many open tiles touch this one (1 is a dead end, 3 or more a junction). */
export function openNeighbours(maze, x, y, gatesOpen = false) {
  let count = 0;
  for (const direction of DIRECTIONS) if (isOpen(maze, x + direction.dx, y + direction.dy, gatesOpen)) count += 1;
  return count;
}
