// The chart that fills in as you go: unexplored stone is cross-hatched, every tile the lantern or
// a flare has shown is inked in, your walked trail glows amber, and the daylight door is always
// pinned with a pulsing blue beacon so you know which way you are heading.
import { COLORS, FONT } from './palette.js';
import { GATE, WALL } from './maze-paths.js';
import { lanternReach, mappedShare } from './fog-of-war.js';

function hatch(ctx, rect) {
  ctx.fillStyle = COLORS.mapUnknown;
  ctx.fillRect(rect.x, rect.y, rect.width, rect.height);
  ctx.strokeStyle = COLORS.mapHatch;
  ctx.lineWidth = 2;
  ctx.save();
  ctx.beginPath();
  ctx.rect(rect.x, rect.y, rect.width, rect.height);
  ctx.clip();
  ctx.beginPath();
  for (let offset = -rect.height; offset < rect.width; offset += 10) {
    ctx.moveTo(rect.x + offset, rect.y + rect.height);
    ctx.lineTo(rect.x + offset + rect.height, rect.y);
  }
  ctx.stroke();
  ctx.restore();
}

/** Draw the chart inside `rect` ({ x, y, width, height }); returns the share charted, 0 to 1. */
export function drawMinimap(ctx, run, rect) {
  const { maze } = run;
  const cell = Math.floor(Math.min(rect.width / maze.width, rect.height / maze.height));
  const mapWidth = cell * maze.width;
  const mapHeight = cell * maze.height;
  const ox = rect.x + Math.floor((rect.width - mapWidth) / 2);
  const oy = rect.y + Math.floor((rect.height - mapHeight) / 2);
  const area = { x: ox, y: oy, width: mapWidth, height: mapHeight };
  // Markers keep a fixed size on a small warren's big chart cells.
  const mark = Math.min(cell, 9);
  hatch(ctx, area);

  for (let y = 0; y < maze.height; y += 1) {
    for (let x = 0; x < maze.width; x += 1) {
      const index = y * maze.width + x;
      if (!run.explored[index]) continue;
      const tile = maze.tiles[index];
      ctx.fillStyle = tile === WALL ? COLORS.mapWall : tile === GATE ? COLORS.gate : COLORS.mapFloor;
      ctx.fillRect(ox + x * cell, oy + y * cell, cell, cell);
      if (tile !== WALL && run.visits[index] > 0) {
        ctx.fillStyle = COLORS.mapTrail;
        const inset = Math.max(1, Math.floor(cell / 4));
        ctx.fillRect(ox + x * cell + inset, oy + y * cell + inset, cell - inset * 2, cell - inset * 2);
      }
    }
  }

  for (const item of maze.items) {
    if (item.taken || !run.explored[item.y * maze.width + item.x]) continue;
    ctx.fillStyle = item.kind === 'key' ? COLORS.key : COLORS.flask;
    ctx.beginPath();
    ctx.arc(ox + (item.x + 0.5) * cell, oy + (item.y + 0.5) * cell, mark * 0.75, 0, Math.PI * 2);
    ctx.fill();
  }

  // The daylight beacon: always shown, charted or not.
  const ex = ox + (maze.exit.x + 0.5) * cell;
  const ey = oy + (maze.exit.y + 0.5) * cell;
  const pulse = (run.now * 0.8) % 1;
  ctx.strokeStyle = `rgba(143, 232, 255, ${1 - pulse})`;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(ex, ey, mark * (1.2 + pulse * 3), 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = COLORS.daylight;
  ctx.shadowColor = COLORS.daylight;
  ctx.shadowBlur = 10;
  ctx.fillRect(ex - mark, ey - mark, mark * 2, mark * 2);
  ctx.shadowBlur = 0;
  ctx.font = `bold 12px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.fillStyle = COLORS.daylightCore;
  ctx.fillText('EXIT', ex, ey < oy + 24 ? ey + mark * 2 + 12 : ey - mark * 1.6);

  // The bearer, and the reach of their light.
  const px = ox + (run.x + 0.5) * cell;
  const py = oy + (run.y + 0.5) * cell;
  ctx.strokeStyle = 'rgba(255, 182, 72, 0.55)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(px, py, (lanternReach(run) + 0.5) * cell, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = COLORS.lanternCore;
  ctx.strokeStyle = '#000';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(px, py, Math.max(3, mark * 0.9), 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.strokeStyle = COLORS.panelEdge;
  ctx.lineWidth = 2;
  ctx.strokeRect(ox - 1, oy - 1, mapWidth + 2, mapHeight + 2);
  return mappedShare(run);
}

/** The chart's caption: how much of the warren is charted. */
export function drawMapCaption(ctx, share, x, y) {
  ctx.font = `bold 15px ${FONT}`;
  ctx.textAlign = 'left';
  ctx.fillStyle = COLORS.muted;
  ctx.fillText('MAP', x, y);
  ctx.fillStyle = COLORS.mapFloor;
  ctx.fillText(`${Math.round(share * 100)}% charted`, x + 42, y);
}
