// Carves the rooms of a warren into a perfect maze (every room joined to every other by exactly one
// route) with a growing-tree carve. The carve keeps a list of rooms still able to grow; each step
// it grows either the newest of them, which runs a long winding passage, or one picked at random,
// which sprouts a fresh side branch off a passage already cut. `newest` is the share of newest
// picks: near 1 the warren is one long corridor with short stubs, near 0 it is all forks and
// short spurs. A mix gives real choices that still lead somewhere: frequent forks, and wrong
// branches long enough to cost a walk back.
import { DIRECTIONS, FLOOR } from './maze-paths.js';

/** Carve maze.tiles (all stone to begin with) into cells x cells rooms joined as one tree. */
export function carveRooms(maze, cells, random, newest) {
  const visited = new Uint8Array(cells * cells);
  const growing = [0];
  visited[0] = 1;
  maze.tiles[1 * maze.width + 1] = FLOOR;
  while (growing.length > 0) {
    const pick = random.next() < newest ? growing.length - 1 : random.below(growing.length);
    const room = growing[pick];
    const cx = room % cells;
    const cy = (room - cx) / cells;
    const choices = DIRECTIONS.filter((d) => {
      const nx = cx + d.dx;
      const ny = cy + d.dy;
      return nx >= 0 && ny >= 0 && nx < cells && ny < cells && !visited[ny * cells + nx];
    });
    if (choices.length === 0) {
      growing.splice(pick, 1);
      continue;
    }
    const step = choices[random.below(choices.length)];
    const nx = cx + step.dx;
    const ny = cy + step.dy;
    visited[ny * cells + nx] = 1;
    maze.tiles[(2 * cy + 1 + step.dy) * maze.width + (2 * cx + 1 + step.dx)] = FLOOR;
    maze.tiles[(2 * ny + 1) * maze.width + (2 * nx + 1)] = FLOOR;
    growing.push(ny * cells + nx);
  }
}
