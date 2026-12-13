// The right-hand column: the level and why it is harder, the run timer and the step counter
// against par, the oil gauge that is also your light, the pack (flares, picks, keys) as buttons
// the mouse can press, and the chart. Big type, so it reads even shrunk to a thumbnail.
import { COLORS, FONT, MONO, PANEL } from './palette.js';
import { drawMapCaption, drawMinimap } from './minimap.js';
import { formatClock, totalSeconds } from './run-timer.js';
import { DARK_STEP_PENALTY, levelCount } from './level-rules.js';
import { GATE, tileAt } from './maze-paths.js';

const LEFT = PANEL.x + 20;
const WIDTH = PANEL.width - 40;

/** Where the pack's buttons sit, for the mouse. */
export const PACK_BUTTONS = {
  flare: { x: LEFT, y: 262, width: 114, height: 52 },
  pick: { x: LEFT + 123, y: 262, width: 114, height: 52 },
  keys: { x: LEFT + 246, y: 262, width: 114, height: 52 },
};

export const MAP_RECT = { x: LEFT, y: 346, width: WIDTH, height: WIDTH };

function wrapText(ctx, text, maxWidth) {
  const lines = [];
  let line = '';
  for (const word of text.split(' ')) {
    const tryLine = line === '' ? word : `${line} ${word}`;
    if (ctx.measureText(tryLine).width > maxWidth && line !== '') {
      lines.push(line);
      line = word;
    } else line = tryLine;
  }
  if (line !== '') lines.push(line);
  return lines;
}

function statBox(ctx, x, y, width, label, value, note, valueColor) {
  ctx.fillStyle = '#1c1830';
  ctx.fillRect(x, y, width, 74);
  ctx.textAlign = 'left';
  ctx.font = `bold 14px ${FONT}`;
  ctx.fillStyle = COLORS.muted;
  ctx.fillText(label, x + 12, y + 20);
  ctx.font = `bold 34px ${MONO}`;
  ctx.fillStyle = valueColor;
  ctx.fillText(value, x + 12, y + 56);
  if (note) {
    ctx.font = `14px ${FONT}`;
    ctx.fillStyle = COLORS.muted;
    ctx.textAlign = 'right';
    ctx.fillText(note, x + width - 10, y + 20);
  }
}

function packButton(ctx, rect, label, hotkey, count, color, glyph) {
  const empty = count <= 0;
  ctx.fillStyle = empty ? '#16131f' : '#231d36';
  ctx.fillRect(rect.x, rect.y, rect.width, rect.height);
  ctx.strokeStyle = empty ? COLORS.panelEdge : color;
  ctx.lineWidth = 2;
  ctx.strokeRect(rect.x + 1, rect.y + 1, rect.width - 2, rect.height - 2);
  ctx.fillStyle = empty ? COLORS.muted : color;
  ctx.font = `bold 24px ${FONT}`;
  ctx.textAlign = 'left';
  ctx.fillText(glyph, rect.x + 10, rect.y + 34);
  ctx.font = `bold 22px ${MONO}`;
  ctx.fillStyle = empty ? COLORS.muted : COLORS.text;
  ctx.fillText(`×${count}`, rect.x + 40, rect.y + 34);
  ctx.font = `12px ${FONT}`;
  ctx.fillStyle = COLORS.muted;
  ctx.fillText(hotkey === '' ? label : `${label} [${hotkey}]`, rect.x + 10, rect.y + 48);
}

function oilGauge(ctx, run, y) {
  ctx.textAlign = 'left';
  ctx.font = `bold 14px ${FONT}`;
  ctx.fillStyle = COLORS.muted;
  ctx.fillText('LAMP OIL', LEFT, y + 14);
  const share = Math.max(0, run.oil / run.oilMax);
  const low = share < 0.2;
  const barY = y + 22;
  ctx.fillStyle = '#1c1830';
  ctx.fillRect(LEFT, barY, WIDTH, 18);
  const gradient = ctx.createLinearGradient(LEFT, 0, LEFT + WIDTH, 0);
  gradient.addColorStop(0, low ? COLORS.warn : '#d9822b');
  gradient.addColorStop(1, low ? COLORS.stillAir : COLORS.lantern);
  ctx.fillStyle = gradient;
  ctx.fillRect(LEFT, barY, WIDTH * share, 18);
  // A tick for each tenth of the tank.
  ctx.fillStyle = 'rgba(0, 0, 0, 0.35)';
  for (let tick = 1; tick < 10; tick += 1) ctx.fillRect(LEFT + (WIDTH * tick) / 10, barY, 2, 18);
  ctx.textAlign = 'right';
  ctx.font = `bold 14px ${MONO}`;
  if (run.oil <= 0) {
    ctx.fillStyle = COLORS.stillAir;
    ctx.fillText(`DARK: +${DARK_STEP_PENALTY}s a step`, LEFT + WIDTH, y + 14);
  } else {
    ctx.fillStyle = low ? COLORS.warn : COLORS.text;
    ctx.fillText(`${run.oil} / ${run.oilMax} steps`, LEFT + WIDTH, y + 14);
  }
}

export function drawHud(ctx, session) {
  const run = session.run;
  ctx.fillStyle = COLORS.panel;
  ctx.fillRect(PANEL.x, PANEL.y, PANEL.width, PANEL.height);
  ctx.fillStyle = COLORS.panelEdge;
  ctx.fillRect(PANEL.x, PANEL.y, 3, PANEL.height);

  ctx.textAlign = 'left';
  ctx.font = `bold 24px ${FONT}`;
  ctx.fillStyle = COLORS.lantern;
  ctx.fillText('WICKWAY', LEFT, 38);
  ctx.textAlign = 'right';
  ctx.font = `bold 18px ${FONT}`;
  ctx.fillStyle = COLORS.text;
  ctx.fillText(`LEVEL ${run.levelIndex + 1} / ${levelCount()}`, LEFT + WIDTH, 36);

  ctx.textAlign = 'left';
  ctx.font = `bold 30px ${FONT}`;
  ctx.fillStyle = COLORS.text;
  ctx.fillText(run.rule.name, LEFT, 80);
  ctx.font = `15px ${FONT}`;
  ctx.fillStyle = COLORS.muted;
  wrapText(ctx, run.rule.harder, WIDTH).slice(0, 2).forEach((line, index) => ctx.fillText(line, LEFT, 104 + index * 19));

  const seconds = totalSeconds(run.timer);
  statBox(ctx, LEFT, 140, 175, 'TIME', formatClock(seconds), run.timer.penalty > 0 ? `+${run.timer.penalty}s dark` : '', COLORS.text);
  const over = run.steps > run.maze.par;
  statBox(ctx, LEFT + 185, 140, 175, 'STEPS', String(run.steps), `par ${run.maze.par}`, over ? COLORS.warn : COLORS.text);

  oilGauge(ctx, run, 216);

  packButton(ctx, PACK_BUTTONS.flare, 'Flare', 'F', run.flares, COLORS.lanternCore, '✸');
  packButton(ctx, PACK_BUTTONS.pick, 'Pick', 'E', run.picks, COLORS.stoneEdge, '⛏');
  const gatesLeft = run.maze.gates.filter((g) => tileAt(run.maze, g.x, g.y) === GATE).length;
  const keysLabel = run.maze.gates.length === 0 ? 'Keys' : gatesLeft === 0 ? 'Gates open' : `Keys · ${gatesLeft} sealed`;
  packButton(ctx, PACK_BUTTONS.keys, keysLabel, '', run.keys, COLORS.key, '⚷');

  const share = drawMinimap(ctx, run, MAP_RECT);
  drawMapCaption(ctx, share, LEFT, 334);
}

/** True when the logical point lies inside the rect. */
export function pointInRect(point, rect) {
  return point.x >= rect.x && point.x < rect.x + rect.width && point.y >= rect.y && point.y < rect.y + rect.height;
}
