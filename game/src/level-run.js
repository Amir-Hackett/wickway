// One level being played: where the bearer stands and faces, the oil, the pack, the keys, the
// step count and the clock, what has been seen and where they have walked. stepBearer is the one
// way to move, used alike by the keyboard, the mouse, replays and the play-tests; it returns what
// happened so the caller can sound it and show it.
import { DARK_STEP_PENALTY, levelRule } from './level-rules.js';
import { generateMaze } from './maze-generator.js';
import { levelSeed } from './seeded-random.js';
import { FLOOR, GATE, WALL, tileAt } from './maze-paths.js';
import { revealFromLantern } from './fog-of-war.js';
import { addTimePenalty, createRunTimer, stopRunTimer, tickRunTimer } from './run-timer.js';

/** Each warren must be a longer walk than the last: a maze whose loops make it too short is carved again. */
function carveWarren(rule, seed) {
  const shortest = Math.round(rule.cells * rule.cells * 1.1);
  let maze = generateMaze(rule, seed);
  for (let attempt = 1; attempt < 6 && maze.par < shortest; attempt += 1) maze = generateMaze(rule, seed + attempt * 104729);
  return maze;
}

export function createLevelRun(levelIndex, runSeed) {
  const rule = levelRule(levelIndex);
  const maze = carveWarren(rule, levelSeed(runSeed, levelIndex));
  const oilMax = Math.ceil(maze.par * rule.oil);
  const run = {
    levelIndex,
    rule,
    maze,
    x: maze.start.x,
    y: maze.start.y,
    facing: { dx: 1, dy: 0 },
    steps: 0,
    bumps: 0,
    darkSteps: 0,
    oil: oilMax,
    oilMax,
    keys: 0,
    flares: rule.flares,
    picks: rule.picks,
    flareGlow: 0,
    explored: new Uint8Array(maze.width * maze.height),
    visible: new Uint8Array(maze.width * maze.height),
    visits: new Uint8Array(maze.width * maze.height),
    broken: [],
    effects: [],
    timer: createRunTimer(),
    now: 0,
    started: false,
    movedAt: -1,
    from: { x: maze.start.x, y: maze.start.y },
    finished: false,
    finishedAt: 0,
  };
  run.visits[maze.start.y * maze.width + maze.start.x] = 1;
  revealFromLantern(run);
  return run;
}

/** Advance the level's clocks by `seconds`: the run timer, the flare's glow, and old effects cleared. */
export function tickLevelRun(run, seconds) {
  run.now += seconds;
  // The clock starts with the first command, not while the player reads the level.
  if (run.started) tickRunTimer(run.timer, seconds);
  run.flareGlow = Math.max(0, run.flareGlow - seconds);
  if (run.effects.length > 0 && run.now - run.effects[0].born > 3) run.effects.shift();
}

function collectItem(run) {
  for (const item of run.maze.items) {
    if (item.taken || item.x !== run.x || item.y !== run.y) continue;
    item.taken = true;
    run.effects.push({ kind: item.kind, x: item.x, y: item.y, born: run.now });
    if (item.kind === 'key') {
      run.keys += 1;
      return { kind: 'key' };
    }
    const flaskOil = Math.round(run.maze.par * run.rule.flaskOil);
    run.oil = Math.min(run.oilMax, run.oil + flaskOil);
    return { kind: 'flask', oil: flaskOil };
  }
  return null;
}

/** Try to move one tile; returns { kind } — moved, bump, gate-open, gate-locked, key, flask, exit or done. */
export function stepBearer(run, dx, dy) {
  if (run.finished) return { kind: 'done' };
  run.facing = { dx, dy };
  const tx = run.x + dx;
  const ty = run.y + dy;
  const tile = tileAt(run.maze, tx, ty);
  if (tile === WALL) {
    run.bumps += 1;
    return { kind: 'bump' };
  }
  if (tile === GATE) {
    if (run.keys <= 0) return { kind: 'gate-locked' };
    run.keys -= 1;
    run.maze.tiles[ty * run.maze.width + tx] = FLOOR;
    run.effects.push({ kind: 'gate', x: tx, y: ty, born: run.now });
    revealFromLantern(run);
    return { kind: 'gate-open' };
  }
  run.from = { x: run.x, y: run.y };
  run.movedAt = run.now;
  run.x = tx;
  run.y = ty;
  run.steps += 1;
  const index = ty * run.maze.width + tx;
  if (run.visits[index] < 255) run.visits[index] += 1;
  if (run.oil > 0) run.oil -= 1;
  else {
    run.darkSteps += 1;
    addTimePenalty(run.timer, DARK_STEP_PENALTY);
  }
  revealFromLantern(run);
  if (tx === run.maze.exit.x && ty === run.maze.exit.y) {
    run.finished = true;
    run.finishedAt = run.now;
    stopRunTimer(run.timer);
    return { kind: 'exit' };
  }
  return collectItem(run) ?? { kind: run.oil === 0 && run.darkSteps === 0 ? 'oil-out' : 'moved' };
}
