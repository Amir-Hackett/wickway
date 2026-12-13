// What each thing that happens says and sounds like: a short banner across the top of the maze
// view and a sound name for the synth. One table, so live play and replays give the same cues.
import { COLORS, FONT, VIEW } from './palette.js';

const FEEDBACK = {
  moved: { sound: 'step' },
  bump: { sound: 'bump', shake: 5 },
  'gate-locked': { text: 'Sealed gate: find a brass key', color: COLORS.gate, sound: 'locked', shake: 4 },
  'gate-open': { text: 'The gate grinds open', color: COLORS.key, sound: 'gate' },
  key: { text: 'Brass key! It opens one sealed gate', color: COLORS.key, sound: 'key' },
  flask: { text: 'Oil flask: the lantern burns brighter', color: COLORS.flask, sound: 'flask' },
  'oil-out': { text: 'Out of oil: walking blind, +1s a step', color: COLORS.stillAir, sound: 'dark' },
  flare: { text: 'Flare! The map fills in around you', color: COLORS.lanternCore, sound: 'flare' },
  'no-flares': { text: 'No flares left', color: COLORS.muted, sound: 'bump' },
  pick: { text: 'Pick! Wall broken: a new way through', color: COLORS.lantern, sound: 'pick', shake: 7 },
  'no-picks': { text: 'No picks left', color: COLORS.muted, sound: 'bump' },
  'pick-nothing': { text: 'Nothing to break there (the outer wall holds)', color: COLORS.muted, sound: 'bump' },
  'pick-far': { text: 'Stand next to a wall to break it', color: COLORS.muted, sound: 'bump' },
  exit: { sound: 'daylight' },
};

export function feedbackFor(result) {
  return FEEDBACK[result.kind] ?? {};
}

/** A banner across the top of the view, fading after two seconds. */
export function drawBanner(ctx, text, color, age) {
  if (age > 2.2) return;
  const alpha = age < 1.6 ? 1 : 1 - (age - 1.6) / 0.6;
  ctx.globalAlpha = Math.max(0, alpha);
  ctx.font = `bold 22px ${FONT}`;
  const width = ctx.measureText(text).width + 40;
  const x = VIEW.x + (VIEW.width - width) / 2;
  ctx.fillStyle = 'rgba(10, 9, 20, 0.85)';
  ctx.fillRect(x, 18, width, 42);
  ctx.strokeStyle = color;
  ctx.lineWidth = 2;
  ctx.strokeRect(x + 1, 19, width - 2, 40);
  ctx.fillStyle = color;
  ctx.textAlign = 'center';
  ctx.fillText(text, VIEW.x + VIEW.width / 2, 47);
  ctx.globalAlpha = 1;
}

/** The still-air warning at the foot of the view, while the way ahead is a dead end. */
export function drawStillAirWarning(ctx, distance, now) {
  const text = `STILL AIR: dead end ${distance} step${distance === 1 ? '' : 's'} ahead`;
  ctx.font = `bold 22px ${FONT}`;
  const width = ctx.measureText(text).width + 44;
  const x = VIEW.x + (VIEW.width - width) / 2;
  const y = VIEW.y + VIEW.height - 64;
  ctx.globalAlpha = 0.8 + 0.2 * Math.sin(now * 6);
  ctx.fillStyle = 'rgba(40, 8, 8, 0.9)';
  ctx.fillRect(x, y, width, 42);
  ctx.strokeStyle = COLORS.stillAir;
  ctx.lineWidth = 2;
  ctx.strokeRect(x + 1, y + 1, width - 2, 40);
  ctx.fillStyle = '#ffd2cc';
  ctx.textAlign = 'center';
  ctx.fillText(text, VIEW.x + VIEW.width / 2, y + 29);
  ctx.globalAlpha = 1;
}
