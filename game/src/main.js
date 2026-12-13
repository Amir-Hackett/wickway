// Boot and the one loop. The game moves between four screens (title, play, paused and the
// finish) and every command, from the keyboard, the mouse or a replay in the page address, goes
// through runCommand, so a replayed frame is exactly what play draws.
//
//   index.html                 plays a fresh run
//   ?seed=7&level=3            a given run, starting at a given warren
//   &replay=R4D2F...           plays those commands first and holds the frame (see replay-script.js)
import { COLORS, SCREEN, VIEW } from './palette.js';
import { advanceTime, applyCommand, createSession, hasNextLevel, pickWallAt, startLevel } from './game-session.js';
import { deadEndAhead, senseDeadEnds } from './dead-end-sense.js';
import { drawMazeView, tileAtViewPoint } from './render-maze.js';
import { drawHud, PACK_BUTTONS, pointInRect } from './hud.js';
import { drawFinishScreen } from './finish-screen.js';
import { drawPausedScreen, drawTitleScreen } from './title-screen.js';
import { drawBanner, drawStillAirWarning, feedbackFor } from './event-feedback.js';
import { createInput } from './input.js';
import { createSoundSynth } from './sound-synth.js';
import { readLaunchOptions, STEP_SECONDS, WAIT_SECONDS } from './replay-script.js';
import { WALL, tileAt } from './maze-paths.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const viewport = { scale: 1, x: 0, y: 0 };
const options = readLaunchOptions(window.location.search);
const synth = createSoundSynth();
let session = createSession(options.seed ?? Math.floor(Math.random() * 1e9), options.level);
const game = { screen: 'title', banner: null, shakeAt: -10, shake: 0, stillAhead: false, clock: 0 };

function fitToWindow() {
  const ratio = window.devicePixelRatio || 1;
  canvas.width = Math.round(window.innerWidth * ratio);
  canvas.height = Math.round(window.innerHeight * ratio);
  viewport.scale = Math.min(canvas.width / SCREEN.width, canvas.height / SCREEN.height);
  viewport.x = (canvas.width - SCREEN.width * viewport.scale) / 2;
  viewport.y = (canvas.height - SCREEN.height * viewport.scale) / 2;
}

/** Show and sound what a command did, and move to the finish when daylight is reached. */
function report(result) {
  const run = session.run;
  const feedback = feedbackFor(result);
  if (feedback.text) game.banner = { text: feedback.text, color: feedback.color, born: run.now };
  if (feedback.shake) {
    game.shake = feedback.shake;
    game.shakeAt = run.now;
  }
  synth.play(feedback.sound);
  if (result.kind === 'exit') game.screen = 'finish';
  const ahead = deadEndAhead(run, senseDeadEnds(run));
  if (ahead !== null && !game.stillAhead) synth.play('still');
  game.stillAhead = ahead !== null;
}

function runCommand(letter) {
  if (game.screen !== 'play') return;
  report(applyCommand(session, letter));
}

function confirm() {
  if (game.screen === 'title' || game.screen === 'paused') game.screen = 'play';
  else if (game.screen === 'finish') {
    if (hasNextLevel(session)) startLevel(session, session.run.levelIndex + 1);
    else session = createSession((session.seed + 1) >>> 0, 0);
    game.banner = null;
    game.screen = 'play';
  }
}

function retry() {
  if (game.screen === 'title') return;
  startLevel(session, session.run.levelIndex);
  game.banner = { text: `${session.run.rule.name}: once more`, color: COLORS.lantern, born: 0 };
  game.screen = 'play';
}

function click(point) {
  if (game.screen !== 'play') {
    confirm();
    return;
  }
  if (pointInRect(point, PACK_BUTTONS.flare)) runCommand('F');
  else if (pointInRect(point, PACK_BUTTONS.pick)) runCommand('P');
  else if (point.x < VIEW.x + VIEW.width) {
    const run = session.run;
    const tile = tileAtViewPoint(run, point.x, point.y);
    const dx = tile.x - run.x;
    const dy = tile.y - run.y;
    if (Math.abs(dx) + Math.abs(dy) !== 1) return;
    if (tileAt(run.maze, tile.x, tile.y) === WALL) report(pickWallAt(session, tile.x, tile.y));
    else runCommand(dx === 1 ? 'R' : dx === -1 ? 'L' : dy === 1 ? 'D' : 'U');
  }
}

function handle(event) {
  if (event.kind === 'walk') runCommand(event.command);
  else if (event.kind === 'flare') runCommand('F');
  else if (event.kind === 'pick') runCommand('P');
  else if (event.kind === 'confirm') confirm();
  else if (event.kind === 'retry') retry();
  else if (event.kind === 'mute') synth.toggleMute();
  else if (event.kind === 'pause') {
    if (game.screen === 'play') game.screen = 'paused';
    else if (game.screen === 'paused') game.screen = 'play';
  } else if (event.kind === 'click') click(event);
}

function draw() {
  const run = session.run;
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.fillStyle = COLORS.backdrop;
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.setTransform(viewport.scale, 0, 0, viewport.scale, viewport.x, viewport.y);
  const sensed = game.screen === 'play' ? senseDeadEnds(run) : [];
  const ahead = deadEndAhead(run, sensed);
  const shakeAge = run.now - game.shakeAt;
  const shake = shakeAge < 0.25 ? Math.sin(shakeAge * 90) * game.shake * (1 - shakeAge / 0.25) : 0;
  drawMazeView(ctx, run, sensed, ahead !== null, shake);
  if (game.banner && game.screen === 'play') drawBanner(ctx, game.banner.text, game.banner.color, run.now - game.banner.born);
  if (ahead !== null) drawStillAirWarning(ctx, ahead.tiles.length, run.now);
  drawHud(ctx, session);
  if (game.screen === 'title') drawTitleScreen(ctx, game.clock);
  else if (game.screen === 'paused') drawPausedScreen(ctx);
  else if (game.screen === 'finish') drawFinishScreen(ctx, session, run.now - run.finishedAt);
}

function playReplay(commands) {
  game.screen = 'play';
  for (const letter of commands) {
    if (letter === 'w') advanceTime(session, WAIT_SECONDS);
    else if (letter === 'N') confirm();
    else {
      runCommand(letter);
      advanceTime(session, STEP_SECONDS);
    }
  }
}

function startLoop() {
  const input = createInput(canvas, viewport);
  let last = performance.now();
  function frame(now) {
    requestAnimationFrame(frame);
    const seconds = Math.min(0.1, (now - last) / 1000);
    last = now;
    game.clock += seconds;
    for (const event of input.take(seconds)) handle(event);
    if (game.screen === 'play' || game.screen === 'finish') advanceTime(session, seconds);
    draw();
  }
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && game.screen === 'play') game.screen = 'paused';
  });
  requestAnimationFrame(frame);
}

fitToWindow();
window.addEventListener('resize', () => {
  fitToWindow();
  draw();
});
if (options.replay !== null) {
  // A held frame for screenshots: play the script, draw twice, then signal it is ready.
  playReplay(options.replay);
  requestAnimationFrame(() => {
    draw();
    requestAnimationFrame(() => {
      draw();
      window.__shotReady = true;
    });
  });
} else {
  if (options.screen === 'play') game.screen = 'play';
  startLoop();
}
