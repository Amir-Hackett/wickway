// Carves one warren from a level's rules and a seed: a perfect maze by an iterative depth-first
// backtracker, the way out at the room farthest from the start, sealed gates across that route
// with a brass key placed before each, oil flasks at side-passage dead ends, then loops knocked
// through (never past a gate). It returns the tiles, the items and the par: the fewest steps
// that fetch the keys in order and reach the way out.
import { createRandom } from './seeded-random.js';
import { DIRECTIONS, FLOOR, GATE, WALL, isOpen, openNeighbours, shortestPath, stepDistances } from './maze-paths.js';

/** Carve the perfect maze: every room joined to every other by exactly one route. */
function carveRooms(maze, cells, random) {
  const visited = new Uint8Array(cells * cells);
  const stack = [0];
  visited[0] = 1;
  maze.tiles[1 * maze.width + 1] = FLOOR;
  while (stack.length > 0) {
    const room = stack[stack.length - 1];
    const cx = room % cells;
    const cy = (room - cx) / cells;
    const choices = random.shuffle(DIRECTIONS.slice()).filter((d) => {
      const nx = cx + d.dx;
      const ny = cy + d.dy;
      return nx >= 0 && ny >= 0 && nx < cells && ny < cells && !visited[ny * cells + nx];
    });
    if (choices.length === 0) {
      stack.pop();
      continue;
    }
    const step = choices[0];
    const nx = cx + step.dx;
    const ny = cy + step.dy;
    visited[ny * cells + nx] = 1;
    maze.tiles[(2 * cy + 1 + step.dy) * maze.width + (2 * cx + 1 + step.dx)] = FLOOR;
    maze.tiles[(2 * ny + 1) * maze.width + (2 * nx + 1)] = FLOOR;
    stack.push(ny * cells + nx);
  }
}

/** The room tiles (odd, odd) that are dead ends, excluding the ones listed in `taken`. */
function deadEndRooms(maze, taken) {
  const found = [];
  for (let y = 1; y < maze.height; y += 2) {
    for (let x = 1; x < maze.width; x += 2) {
      if (taken.some((t) => t.x === x && t.y === y)) continue;
      if (openNeighbours(maze, x, y, true) === 1) found.push({ x, y });
    }
  }
  return found;
}

/** A passage tile (between two rooms) on the route near `fraction` of the way along it. */
function gateTileOnRoute(route, fraction) {
  const target = Math.round(fraction * (route.length - 1));
  for (let offset = 0; offset < route.length; offset += 1) {
    for (const index of [target - offset, target + offset]) {
      if (index <= 1 || index >= route.length - 2) continue;
      const tile = route[index];
      if ((tile.x + tile.y) % 2 === 1) return { tile, index };
    }
  }
  return null;
}

/** Label each open tile with the stretch of the route it hangs off: 0 before the first gate, 1 after it, and so on. */
function labelRegions(maze, route, gateIndices) {
  const regions = new Int8Array(maze.width * maze.height).fill(-1);
  const seeds = [route[0], ...gateIndices.map((index) => route[index + 1])];
  seeds.forEach((seed, region) => {
    const distances = stepDistances(maze, seed, (x, y) => isOpen(maze, x, y, false));
    for (let index = 0; index < distances.length; index += 1) {
      if (distances[index] !== -1 && regions[index] === -1) regions[index] = region;
    }
  });
  return regions;
}

/** Knock through the far wall of some dead ends so the halls loop, never joining two gated stretches. */
function addLoops(maze, share, regions, keep, random) {
  if (share <= 0) return;
  const ends = random.shuffle(deadEndRooms(maze, keep));
  const count = Math.round(ends.length * share);
  for (let index = 0; index < count; index += 1) {
    const end = ends[index];
    const options = random.shuffle(DIRECTIONS.slice()).filter((d) => {
      const wallX = end.x + d.dx;
      const wallY = end.y + d.dy;
      const roomX = end.x + 2 * d.dx;
      const roomY = end.y + 2 * d.dy;
      if (roomX < 1 || roomY < 1 || roomX >= maze.width - 1 || roomY >= maze.height - 1) return false;
      if (maze.tiles[wallY * maze.width + wallX] !== WALL) return false;
      return regions[roomY * maze.width + roomX] === regions[end.y * maze.width + end.x];
    });
    if (options.length > 0) {
      const d = options[0];
      maze.tiles[(end.y + d.dy) * maze.width + (end.x + d.dx)] = FLOOR;
      regions[(end.y + d.dy) * maze.width + (end.x + d.dx)] = regions[end.y * maze.width + end.x];
    }
  }
}

/** Steps along the par route: start, each key in turn (gates opened as keys allow), then the way out. */
export function parRoute(maze) {
  const stops = [maze.start, ...maze.items.filter((item) => item.kind === 'key').sort((a, b) => a.order - b.order), maze.exit];
  const walk = [];
  for (let leg = 0; leg + 1 < stops.length; leg += 1) {
    const keysHeld = leg;
    const passable = (x, y) => {
      const tile = x >= 0 && y >= 0 && x < maze.width && y < maze.height ? maze.tiles[y * maze.width + x] : WALL;
      if (tile === FLOOR) return true;
      return tile === GATE && maze.gates.findIndex((g) => g.x === x && g.y === y) < keysHeld;
    };
    const part = shortestPath(maze, stops[leg], stops[leg + 1], passable);
    if (part === null) return null;
    walk.push(...(leg === 0 ? part : part.slice(1)));
  }
  return walk;
}

export function generateMaze(rule, seed) {
  const random = createRandom(seed);
  const size = 2 * rule.cells + 1;
  const maze = {
    width: size,
    height: size,
    tiles: new Uint8Array(size * size).fill(WALL),
    start: { x: 1, y: 1 },
    exit: { x: 1, y: 1 },
    items: [],
    gates: [],
    par: 0,
  };
  carveRooms(maze, rule.cells, random);

  // The way out: the room farthest from the start.
  const fromStart = stepDistances(maze, maze.start, (x, y) => isOpen(maze, x, y));
  let farthest = 0;
  for (let y = 1; y < size; y += 2) {
    for (let x = 1; x < size; x += 2) {
      const d = fromStart[y * size + x];
      if (d > farthest) {
        farthest = d;
        maze.exit = { x, y };
      }
    }
  }
  const route = shortestPath(maze, maze.start, maze.exit, (x, y) => isOpen(maze, x, y));

  // Gates across the route, nearer the way out the later they come.
  const fractions = rule.gates === 1 ? [0.72] : rule.gates === 2 ? [0.42, 0.8] : [];
  const gateIndices = [];
  for (const fraction of fractions) {
    const found = gateTileOnRoute(route, fraction);
    if (found === null || gateIndices.includes(found.index)) continue;
    gateIndices.push(found.index);
  }
  gateIndices.sort((a, b) => a - b);
  for (const index of gateIndices) {
    const tile = route[index];
    maze.tiles[tile.y * size + tile.x] = GATE;
    maze.gates.push({ x: tile.x, y: tile.y });
  }
  const regions = labelRegions(maze, route, gateIndices);

  // How far each tile hangs off the route: keys go deep in side branches, so a key is a detour.
  const offRoute = new Int32Array(size * size).fill(-1);
  {
    const queue = [];
    for (const tile of route) {
      offRoute[tile.y * size + tile.x] = 0;
      queue.push(tile);
    }
    for (let head = 0; head < queue.length; head += 1) {
      const at = queue[head];
      for (const d of DIRECTIONS) {
        const nx = at.x + d.dx;
        const ny = at.y + d.dy;
        if (!isOpen(maze, nx, ny)) continue;
        if (offRoute[ny * size + nx] !== -1) continue;
        offRoute[ny * size + nx] = offRoute[at.y * size + at.x] + 1;
        queue.push({ x: nx, y: ny });
      }
    }
  }

  const reserved = [maze.start, maze.exit];
  for (let key = 0; key < maze.gates.length; key += 1) {
    const candidates = deadEndRooms(maze, reserved).filter((t) => regions[t.y * size + t.x] === key);
    candidates.sort((a, b) => offRoute[b.y * size + b.x] - offRoute[a.y * size + a.x]);
    // Deep enough to be a real detour, not always the very deepest.
    const pool = candidates.slice(0, Math.max(1, Math.ceil(candidates.length * 0.35)));
    const spot = pool[random.below(pool.length)];
    if (spot === undefined) continue;
    maze.items.push({ x: spot.x, y: spot.y, kind: 'key', order: key, taken: false });
    reserved.push(spot);
  }

  const flaskSpots = random.shuffle(deadEndRooms(maze, reserved).filter((t) => offRoute[t.y * size + t.x] >= 2));
  for (const spot of flaskSpots) {
    if (maze.items.filter((i) => i.kind === 'flask').length >= rule.flasks) break;
    const crowded = maze.items.some((i) => Math.abs(i.x - spot.x) + Math.abs(i.y - spot.y) < size / 3);
    if (crowded) continue;
    maze.items.push({ x: spot.x, y: spot.y, kind: 'flask', order: 0, taken: false });
    reserved.push(spot);
  }

  addLoops(maze, rule.loops, regions, reserved, random);

  const walk = parRoute(maze);
  maze.par = walk === null ? 0 : walk.length - 1;
  return maze;
}
