// The title card over the first warren: the name, the one rule that matters (every step burns
// oil, and oil is light), the controls, and how to begin.
import { COLORS, FONT, VIEW } from './palette.js';

const LINES = [
  ['Every step burns a drop of lamp oil, and oil is your light:', COLORS.text],
  ['wrong turns cost steps, and leave you walking blind.', COLORS.text],
  ['Find the daylight door (the blue beacon on your map).', COLORS.daylight],
  ['A red, still flame means a dead end close ahead.', COLORS.stillAir],
  ['', COLORS.text],
  ['Walk: arrows or WASD    Flare: F    Pick a wall: E or click it', COLORS.muted],
  ['Retry level: R    Pause: P or Esc    Sound: M', COLORS.muted],
];

export function drawTitleScreen(ctx, now) {
  ctx.fillStyle = 'rgba(7, 7, 13, 0.82)';
  ctx.fillRect(VIEW.x, VIEW.y, VIEW.width, VIEW.height);
  const cx = VIEW.x + VIEW.width / 2;
  ctx.textAlign = 'center';
  ctx.font = `bold 86px ${FONT}`;
  ctx.shadowColor = COLORS.lantern;
  ctx.shadowBlur = 30 + Math.sin(now * 6) * 6;
  ctx.fillStyle = COLORS.lantern;
  ctx.fillText('WICKWAY', cx, 210);
  ctx.shadowBlur = 0;
  ctx.font = `italic 24px ${FONT}`;
  ctx.fillStyle = COLORS.lanternCore;
  ctx.fillText('five warrens, one lantern, not enough oil', cx, 252);
  ctx.font = `19px ${FONT}`;
  LINES.forEach(([text, color], index) => {
    ctx.fillStyle = color;
    ctx.fillText(text, cx, 320 + index * 30);
  });
  ctx.font = `bold 26px ${FONT}`;
  ctx.fillStyle = COLORS.daylight;
  ctx.globalAlpha = 0.65 + 0.35 * Math.sin(now * 4);
  ctx.fillText('Press Enter or click to light the lantern', cx, 600);
  ctx.globalAlpha = 1;
}

export function drawPausedScreen(ctx) {
  ctx.fillStyle = 'rgba(7, 7, 13, 0.75)';
  ctx.fillRect(VIEW.x, VIEW.y, VIEW.width, VIEW.height);
  ctx.textAlign = 'center';
  ctx.font = `bold 60px ${FONT}`;
  ctx.fillStyle = COLORS.lantern;
  ctx.fillText('PAUSED', VIEW.x + VIEW.width / 2, 340);
  ctx.font = `20px ${FONT}`;
  ctx.fillStyle = COLORS.muted;
  ctx.fillText('The clock is stopped. P, Esc or click to walk on.', VIEW.x + VIEW.width / 2, 384);
}
