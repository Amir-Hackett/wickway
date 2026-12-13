// Reaching daylight: a wash of blue-white light floods out from the door, then the level card
// rises with the time, the steps against par, the oil left, how much was charted and the stars,
// each star popping in turn. After the fifth warren the card becomes the whole run's ledger.
import { COLORS, FONT, MONO, VIEW } from './palette.js';
import { formatClock } from './run-timer.js';
import { parSeconds } from './run-rating.js';
import { mappedShare } from './fog-of-war.js';
import { runTotals } from './game-session.js';
import { LEVELS } from './level-rules.js';

/** Seconds the finish takes to play out in full. */
export const FINISH_SECONDS = 2.2;

function easeOut(t) {
  return 1 - (1 - t) ** 3;
}

function drawStar(ctx, cx, cy, radius, filled, scale) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(scale, scale);
  ctx.beginPath();
  for (let point = 0; point < 10; point += 1) {
    const r = point % 2 === 0 ? radius : radius * 0.45;
    const angle = -Math.PI / 2 + (point * Math.PI) / 5;
    ctx.lineTo(Math.cos(angle) * r, Math.sin(angle) * r);
  }
  ctx.closePath();
  if (filled) {
    ctx.shadowColor = COLORS.lantern;
    ctx.shadowBlur = 18;
    ctx.fillStyle = COLORS.key;
    ctx.fill();
  } else {
    ctx.strokeStyle = COLORS.muted;
    ctx.lineWidth = 3;
    ctx.stroke();
  }
  ctx.restore();
}

function row(ctx, x, y, width, label, value, note) {
  ctx.textAlign = 'left';
  ctx.font = `bold 18px ${FONT}`;
  ctx.fillStyle = COLORS.muted;
  ctx.fillText(label, x, y);
  ctx.textAlign = 'right';
  ctx.font = `bold 26px ${MONO}`;
  ctx.fillStyle = COLORS.text;
  ctx.fillText(value, x + width - 150, y);
  ctx.font = `16px ${FONT}`;
  ctx.fillStyle = COLORS.muted;
  ctx.fillText(note, x + width, y);
}

function daylightWash(ctx, t) {
  const strength = t < 0.25 ? t / 0.25 : Math.max(0, 1 - (t - 0.25) / 0.5);
  const radius = VIEW.width * (0.2 + t * 1.2);
  const cx = VIEW.x + VIEW.width / 2;
  const cy = VIEW.y + VIEW.height / 2;
  const wash = ctx.createRadialGradient(cx, cy, 0, cx, cy, radius);
  wash.addColorStop(0, `rgba(233, 251, 255, ${0.95 * strength})`);
  wash.addColorStop(1, `rgba(143, 232, 255, ${0.25 * strength})`);
  ctx.fillStyle = wash;
  ctx.fillRect(VIEW.x, VIEW.y, VIEW.width, VIEW.height);
}

function drawLevelCard(ctx, session, x, y, width, t) {
  const run = session.run;
  const result = session.results[run.levelIndex];
  ctx.textAlign = 'center';
  ctx.font = `bold 54px ${FONT}`;
  ctx.shadowColor = COLORS.daylight;
  ctx.shadowBlur = 24;
  ctx.fillStyle = COLORS.daylightCore;
  ctx.fillText('DAYLIGHT', x + width / 2, y + 66);
  ctx.shadowBlur = 0;
  ctx.font = `20px ${FONT}`;
  ctx.fillStyle = COLORS.muted;
  ctx.fillText(`Level ${run.levelIndex + 1} · ${run.rule.name} · cleared`, x + width / 2, y + 100);

  for (let star = 0; star < 3; star += 1) {
    const appear = Math.min(1, Math.max(0, (t - 0.55 - star * 0.12) / 0.12));
    const pop = appear < 1 ? easeOut(appear) * 1.25 : 1;
    drawStar(ctx, x + width / 2 + (star - 1) * 70, y + 156, 28, star < result.stars && appear > 0, Math.max(0.01, pop));
  }
  ctx.textAlign = 'center';
  ctx.font = `bold 24px ${FONT}`;
  ctx.fillStyle = COLORS.key;
  ctx.fillText(result.title, x + width / 2, y + 214);

  const left = x + 50;
  const inner = width - 100;
  row(ctx, left, y + 262, inner, 'TIME', formatClock(result.seconds), `par ${formatClock(parSeconds(result.par))}`);
  row(ctx, left, y + 300, inner, 'STEPS', String(result.steps), `par ${result.par} · +${result.wasted}`);
  row(ctx, left, y + 338, inner, 'OIL LEFT', String(run.oil), result.darkSteps > 0 ? `${result.darkSteps} steps dark` : 'never dark');
  row(ctx, left, y + 376, inner, 'CHARTED', `${Math.round(mappedShare(run) * 100)}%`, `${run.broken.length} wall${run.broken.length === 1 ? '' : 's'} broken`);
}

function drawRunLedger(ctx, session, x, y, width) {
  const totals = runTotals(session);
  ctx.textAlign = 'center';
  ctx.font = `bold 46px ${FONT}`;
  ctx.shadowColor = COLORS.daylight;
  ctx.shadowBlur = 24;
  ctx.fillStyle = COLORS.daylightCore;
  ctx.fillText('OUT OF THE WARREN', x + width / 2, y + 62);
  ctx.shadowBlur = 0;
  ctx.font = `20px ${FONT}`;
  ctx.fillStyle = COLORS.muted;
  ctx.fillText(`All ${LEVELS.length} warrens walked · ${totals.stars} of ${LEVELS.length * 3} stars`, x + width / 2, y + 96);

  const columns = [x + 40, x + width - 300, x + width - 170, x + width - 40];
  ctx.font = `bold 15px ${FONT}`;
  ctx.fillStyle = COLORS.muted;
  ctx.textAlign = 'left';
  ctx.fillText('WARREN', columns[0], y + 136);
  ctx.textAlign = 'right';
  ctx.fillText('TIME', columns[1], y + 136);
  ctx.fillText('STEPS', columns[2], y + 136);
  ctx.fillText('STARS', columns[3], y + 136);
  session.results.forEach((result, index) => {
    const rowY = y + 170 + index * 36;
    ctx.textAlign = 'left';
    ctx.font = `bold 20px ${FONT}`;
    ctx.fillStyle = COLORS.text;
    ctx.fillText(`${index + 1}. ${LEVELS[index].name}`, columns[0], rowY);
    ctx.textAlign = 'right';
    ctx.font = `bold 20px ${MONO}`;
    ctx.fillText(formatClock(result.seconds), columns[1], rowY);
    ctx.fillText(`${result.steps}`, columns[2], rowY);
    ctx.fillStyle = COLORS.key;
    ctx.fillText('★'.repeat(result.stars) + '☆'.repeat(3 - result.stars), columns[3], rowY);
  });
  const totalY = y + 170 + LEVELS.length * 36 + 14;
  ctx.fillStyle = COLORS.panelEdge;
  ctx.fillRect(columns[0], totalY - 26, columns[3] - columns[0], 2);
  ctx.textAlign = 'left';
  ctx.font = `bold 22px ${FONT}`;
  ctx.fillStyle = COLORS.daylight;
  ctx.fillText('WHOLE RUN', columns[0], totalY + 4);
  ctx.textAlign = 'right';
  ctx.font = `bold 22px ${MONO}`;
  ctx.fillText(formatClock(totals.seconds), columns[1], totalY + 4);
  ctx.fillText(String(totals.steps), columns[2], totalY + 4);
  ctx.fillText(`${totals.stars}★`, columns[3], totalY + 4);

  ctx.textAlign = 'center';
  ctx.font = `bold 16px ${FONT}`;
  ctx.fillStyle = COLORS.muted;
  ctx.fillText('YOUR LANTERN NAME', x + width / 2, totalY + 50);
  ctx.font = `bold 34px ${FONT}`;
  ctx.shadowColor = COLORS.lantern;
  ctx.shadowBlur = 16;
  ctx.fillStyle = COLORS.key;
  ctx.fillText(runTitle(totals.stars, LEVELS.length * 3), x + width / 2, totalY + 88);
  ctx.shadowBlur = 0;
}

/** The whole run's title, from the share of stars won. */
export function runTitle(stars, most) {
  const share = stars / most;
  if (share === 1) return 'Wickmaster of the Warren';
  if (share >= 0.75) return 'Lamplighter';
  if (share >= 0.5) return 'Steady Flame';
  return 'Smoke and Stumble';
}

/** Paint the finish over the maze view; `elapsed` is seconds since daylight was reached. */
export function drawFinishScreen(ctx, session, elapsed) {
  const t = Math.min(1, elapsed / FINISH_SECONDS);
  daylightWash(ctx, t);
  const rise = easeOut(Math.min(1, Math.max(0, (t - 0.2) / 0.4)));
  if (rise <= 0) return;
  const width = 640;
  const height = 520;
  const x = VIEW.x + (VIEW.width - width) / 2;
  const y = VIEW.y + (VIEW.height - height) / 2 + (1 - rise) * 120;
  ctx.globalAlpha = rise;
  ctx.fillStyle = 'rgba(10, 9, 20, 0.94)';
  ctx.fillRect(x, y, width, height);
  ctx.strokeStyle = COLORS.daylight;
  ctx.lineWidth = 2;
  ctx.strokeRect(x + 1, y + 1, width - 2, height - 2);
  if (session.complete) drawRunLedger(ctx, session, x, y, width);
  else drawLevelCard(ctx, session, x, y, width, t);
  ctx.textAlign = 'center';
  ctx.font = `bold 20px ${FONT}`;
  ctx.fillStyle = COLORS.lantern;
  ctx.fillText(session.complete ? 'Enter: a new run    R: walk this warren again' : 'Enter: next warren ▶    R: walk it again', x + width / 2, y + height - 30);
  ctx.globalAlpha = 1;
}
