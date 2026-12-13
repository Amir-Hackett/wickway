// A whole Wickway run: the five levels in turn, each level's result kept for the run summary, and
// the commands a player gives (U D L R to walk, F to throw a flare, P to swing the pick). Live
// keyboard and mouse input, URL replays and the play-tests all drive the game through
// applyCommand, so what a replay shows is what play does.
import { createLevelRun, stepBearer, tickLevelRun } from './level-run.js';
import { levelCount } from './level-rules.js';
import { rateLevel } from './run-rating.js';
import { swingPick, throwFlare } from './tools.js';

const MOVES = { U: [0, -1], D: [0, 1], L: [-1, 0], R: [1, 0] };

export function createSession(seed, firstLevel = 0) {
  const session = { seed, run: null, results: [], complete: false };
  startLevel(session, firstLevel);
  return session;
}

export function startLevel(session, levelIndex) {
  session.run = createLevelRun(levelIndex, session.seed);
  session.results = session.results.slice(0, levelIndex);
  session.complete = false;
}

/** Record the finished level's result; true when it was the last level of the run. */
export function recordLevel(session) {
  const run = session.run;
  session.results[run.levelIndex] = rateLevel(run);
  session.complete = run.levelIndex + 1 >= levelCount();
  return session.complete;
}

export function hasNextLevel(session) {
  return session.run.levelIndex + 1 < levelCount();
}

export function runTotals(session) {
  const done = session.results.filter(Boolean);
  return {
    levels: done.length,
    seconds: done.reduce((sum, r) => sum + r.seconds, 0),
    steps: done.reduce((sum, r) => sum + r.steps, 0),
    stars: done.reduce((sum, r) => sum + r.stars, 0),
  };
}

/** One player command: 'U', 'D', 'L', 'R', 'F' (flare) or 'P' (pick the wall ahead). */
export function applyCommand(session, command) {
  const run = session.run;
  run.started = true;
  if (MOVES[command]) {
    const [dx, dy] = MOVES[command];
    const result = stepBearer(run, dx, dy);
    if (result.kind === 'exit') recordLevel(session);
    return result;
  }
  if (command === 'F') return throwFlare(run);
  if (command === 'P') return swingPick(run);
  return { kind: 'unknown' };
}

/** Break the wall at (x, y) beside the bearer: the mouse's way to swing the pick. */
export function pickWallAt(session, x, y) {
  session.run.started = true;
  return swingPick(session.run, x, y);
}

export function advanceTime(session, seconds) {
  tickLevelRun(session.run, seconds);
}
