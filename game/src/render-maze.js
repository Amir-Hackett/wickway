// Draws the warren around the lantern bearer in the left-hand view: raised indigo stone walls,
// lamp-lit floor, the chalk trail of where you have walked, keys, flasks, sealed gates, the
// daylight door and its beam (seen through stone, so the way out is always findable), the still-air
// tint on dead ends ahead, the darkness the lantern pushes back, and the arrow to daylight at the
// view's edge when the door is off screen.
import { COLORS, FONT, VIEW } from './palette.js';
import { FLOOR, GATE, WALL, tileAt } from './maze-paths.js';
import { lanternReach } from './fog-of-war.js';

const STEP_TWEEN = 0.085;

function tileNoise(x, y) {
  return (((x * 73856093) ^ (y * 19349663)) >>> 0) % 7;
}

/** The bearer's drawn position in tiles, eased between the last two tiles. */
export function bearerPosition(run) {
  const t = run.movedAt < 0 ? 1 : Math.min(1, (run.now - run.movedAt) / STEP_TWEEN);
  const ease = 1 - (1 - t) * (1 - t);
  return { x: run.from.x + (run.x - run.from.x) * ease, y: run.from.y + (run.y - run.from.y) * ease };
}

/** Where the view's top-left corner sits in tile units, keeping the bearer central and the warren in frame. */
export function cameraFor(run) {
  const size = VIEW.tile;
  const at = bearerPosition(run);
  const across = VIEW.width / size;
  const down = VIEW.height / size;
  const place = (centre, span, extent) => {
    if (extent <= span) return (extent - span) / 2;
    return Math.max(-0.5, Math.min(extent - span + 0.5, centre + 0.5 - span / 2));
  };
  return { x: place(at.x, across, run.maze.width), y: place(at.y, down, run.maze.height) };
}

/** The tile under a point of the view, in logical screen pixels. */
export function tileAtViewPoint(run, px, py) {
  const camera = cameraFor(run);
  return { x: Math.floor(camera.x + (px - VIEW.x) / VIEW.tile), y: Math.floor(camera.y + (py - VIEW.y) / VIEW.tile) };
}

/** Remembered stone and floor: the same shapes as lit ones in cooler, darker tones, so the chart of where you have been still reads. */
const REMEMBERED = { face: '#241e35', top: '#3a3352', edge: '#5a4f7c', floor: '#13111a', floorAlt: '#16131e' };

function drawWall(ctx, sx, sy, size, lit, x, y) {
  ctx.fillStyle = lit ? COLORS.stoneFace : REMEMBERED.face;
  ctx.fillRect(sx, sy, size, size);
  ctx.fillStyle = lit ? COLORS.stoneTop : REMEMBERED.top;
  ctx.fillRect(sx, sy, size, size - 9);
  ctx.fillStyle = lit ? COLORS.stoneEdge : REMEMBERED.edge;
  ctx.fillRect(sx, sy, size, 3);
  if (!lit) return;
  // Mortar lines, offset per row, so walls read as built stone.
  ctx.fillStyle = 'rgba(10, 8, 18, 0.35)';
  const offset = (y % 2) * (size / 2);
  ctx.fillRect(sx, sy + (size - 9) / 2, size, 2);
  ctx.fillRect(sx + ((offset + size / 3 + tileNoise(x, y)) % size), sy, 2, (size - 9) / 2);
}

function drawFloor(ctx, sx, sy, size, lit, x, y) {
  if (!lit) {
    ctx.fillStyle = tileNoise(x, y) < 3 ? REMEMBERED.floorAlt : REMEMBERED.floor;
    ctx.fillRect(sx, sy, size, size);
    return;
  }
  ctx.fillStyle = tileNoise(x, y) < 3 ? COLORS.floorAlt : COLORS.floorLit;
  ctx.fillRect(sx, sy, size, size);
  ctx.fillStyle = 'rgba(0, 0, 0, 0.12)';
  ctx.fillRect(sx + 4 + tileNoise(y, x) * 3, sy + 6 + tileNoise(x + 1, y) * 3, 6, 3);
}

function drawGate(ctx, sx, sy, size, lit) {
  ctx.fillStyle = lit ? COLORS.gate : '#4a2018';
  ctx.fillRect(sx + 2, sy + 2, size - 4, size - 4);
  ctx.fillStyle = lit ? COLORS.gateBand : '#6b5520';
  for (let bar = 0; bar < 4; bar += 1) ctx.fillRect(sx + 6 + bar * ((size - 14) / 3), sy + 4, 3, size - 8);
  ctx.fillRect(sx + 3, sy + size / 2 - 3, size - 6, 6);
  ctx.fillStyle = '#1a0d08';
  ctx.beginPath();
  ctx.arc(sx + size / 2, sy + size / 2, 5, 0, Math.PI * 2);
  ctx.fill();
}

function drawKey(ctx, cx, cy, bob) {
  ctx.save();
  ctx.translate(cx, cy + bob);
  ctx.shadowColor = COLORS.key;
  ctx.shadowBlur = 14;
  ctx.strokeStyle = COLORS.key;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(-7, 0, 6, 0, Math.PI * 2);
  ctx.moveTo(-1, 0);
  ctx.lineTo(13, 0);
  ctx.moveTo(9, 0);
  ctx.lineTo(9, 6);
  ctx.moveTo(13, 0);
  ctx.lineTo(13, 5);
  ctx.stroke();
  ctx.restore();
}

function drawFlask(ctx, cx, cy, bob) {
  ctx.save();
  ctx.translate(cx, cy + bob);
  ctx.shadowColor = COLORS.flask;
  ctx.shadowBlur = 12;
  ctx.fillStyle = COLORS.flask;
  ctx.beginPath();
  ctx.arc(0, 4, 9, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillRect(-3, -10, 6, 8);
  ctx.fillStyle = '#e8ffe9';
  ctx.fillRect(-4, -12, 8, 3);
  ctx.restore();
}

function drawDaylightDoor(ctx, sx, sy, size, now) {
  const pulse = 0.5 + 0.5 * Math.sin(now * 3);
  const cx = sx + size / 2;
  const cy = sy + size / 2;
  const glow = ctx.createRadialGradient(cx, cy, 2, cx, cy, size * (2.2 + pulse * 0.6));
  glow.addColorStop(0, 'rgba(200, 245, 255, 0.85)');
  glow.addColorStop(0.35, 'rgba(143, 232, 255, 0.35)');
  glow.addColorStop(1, 'rgba(143, 232, 255, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(cx - size * 3, cy - size * 3, size * 6, size * 6);
  ctx.fillStyle = COLORS.daylight;
  ctx.fillRect(sx + 6, sy + 4, size - 12, size - 6);
  ctx.fillStyle = COLORS.daylightCore;
  ctx.fillRect(sx + 11, sy + 9, size - 22, size - 13);
}

/** Daylight seeping through the stone round an unseen door: a glow, not the door itself. */
function drawDaylightLeak(ctx, sx, sy, size, now) {
  const cx = sx + size / 2;
  const cy = sy + size / 2;
  const glow = ctx.createRadialGradient(cx, cy, 2, cx, cy, size * (1.6 + Math.sin(now * 3) * 0.2));
  glow.addColorStop(0, 'rgba(190, 242, 255, 0.55)');
  glow.addColorStop(1, 'rgba(143, 232, 255, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(cx - size * 2, cy - size * 2, size * 4, size * 4);
}

/** The shaft of daylight over the door: drawn over the darkness, so it shows from far off. */
function drawDaylightBeam(ctx, sx, sy, size, now) {
  const cx = sx + size / 2;
  const sway = Math.sin(now * 1.7) * 3;
  const beam = ctx.createLinearGradient(cx, sy - size * 5, cx, sy + size);
  beam.addColorStop(0, 'rgba(143, 232, 255, 0)');
  beam.addColorStop(1, 'rgba(190, 242, 255, 0.55)');
  ctx.fillStyle = beam;
  ctx.beginPath();
  ctx.moveTo(cx - 8 + sway, sy - size * 5);
  ctx.lineTo(cx + 8 + sway, sy - size * 5);
  ctx.lineTo(cx + size / 2, sy + size);
  ctx.lineTo(cx - size / 2, sy + size);
  ctx.closePath();
  ctx.fill();
}

function drawBearer(ctx, cx, cy, run, stillAhead, now) {
  const size = VIEW.tile;
  // Cloak and hood.
  ctx.fillStyle = 'rgba(0, 0, 0, 0.35)';
  ctx.beginPath();
  ctx.ellipse(cx, cy + size * 0.3, size * 0.32, size * 0.12, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#2b5c74';
  ctx.strokeStyle = '#f3ead8';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.arc(cx, cy, size * 0.36, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#4b9cbf';
  ctx.beginPath();
  ctx.arc(cx - run.facing.dx * 4, cy - run.facing.dy * 4 - 2, size * 0.22, 0, Math.PI * 2);
  ctx.fill();
  // The lantern, held out the way they face; its flame stands red and still before a dead end.
  const lx = cx + run.facing.dx * size * 0.34 + (run.facing.dy !== 0 ? size * 0.2 : 0);
  const ly = cy + run.facing.dy * size * 0.34 + (run.facing.dx !== 0 ? size * 0.12 : 0);
  const flicker = stillAhead ? 0 : Math.sin(now * 23) * 1.5 + Math.sin(now * 37) * 1;
  ctx.fillStyle = '#2a1d10';
  ctx.fillRect(lx - 7, ly - 8, 14, 16);
  ctx.shadowColor = stillAhead ? COLORS.stillAir : COLORS.lantern;
  ctx.shadowBlur = 22;
  ctx.fillStyle = stillAhead ? COLORS.stillAir : COLORS.lantern;
  ctx.beginPath();
  ctx.ellipse(lx, ly - 1, 5, 7.5 + flicker * 0.5, flicker * 0.08, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = stillAhead ? '#ffd2cc' : COLORS.lanternCore;
  ctx.beginPath();
  ctx.ellipse(lx, ly + 1, 2, 3.5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.shadowBlur = 0;
}

function drawEffects(ctx, run, camera, size) {
  for (const effect of run.effects) {
    const age = run.now - effect.born;
    const sx = (effect.x - camera.x) * size + VIEW.x;
    const sy = (effect.y - camera.y) * size + VIEW.y;
    if (effect.kind === 'rubble' && age < 1.2) {
      ctx.fillStyle = COLORS.stoneEdge;
      for (let chip = 0; chip < 14; chip += 1) {
        const angle = chip * 2.39996 + effect.x;
        const speed = 40 + (chip % 5) * 22;
        const px = sx + size / 2 + Math.cos(angle) * speed * age;
        const py = sy + size / 2 + Math.sin(angle) * speed * age + 140 * age * age;
        const chipSize = 7 - (chip % 4);
        ctx.globalAlpha = Math.max(0, 1 - age / 1.2);
        ctx.fillRect(px, py, chipSize, chipSize);
      }
      ctx.fillStyle = 'rgba(200, 190, 220, 0.5)';
      ctx.beginPath();
      ctx.arc(sx + size / 2, sy + size / 2, size * (0.4 + age), 0, Math.PI * 2);
      ctx.globalAlpha = Math.max(0, 0.6 - age / 2);
      ctx.fill();
      ctx.globalAlpha = 1;
    } else if (effect.kind === 'flare' && age < 1.6) {
      ctx.strokeStyle = COLORS.lanternCore;
      ctx.lineWidth = 4;
      ctx.globalAlpha = Math.max(0, 1 - age / 1.6);
      ctx.beginPath();
      ctx.arc(sx + size / 2, sy + size / 2, size * (1 + age * 5), 0, Math.PI * 2);
      ctx.stroke();
      ctx.globalAlpha = 1;
    } else if ((effect.kind === 'key' || effect.kind === 'flask' || effect.kind === 'gate') && age < 1.4) {
      ctx.globalAlpha = Math.max(0, 1 - age / 1.4);
      ctx.fillStyle = effect.kind === 'flask' ? COLORS.flask : COLORS.key;
      ctx.font = `bold 20px ${FONT}`;
      ctx.textAlign = 'center';
      ctx.fillText(effect.kind === 'flask' ? '+ OIL' : effect.kind === 'key' ? '+ KEY' : 'GATE OPEN', sx + size / 2, sy - 8 - age * 30);
      ctx.globalAlpha = 1;
    }
  }
}

/** The arrow at the view's edge that points to daylight while the door is off screen. */
function drawDaylightCompass(ctx, run, camera, size, now) {
  const ex = (run.maze.exit.x - camera.x + 0.5) * size + VIEW.x;
  const ey = (run.maze.exit.y - camera.y + 0.5) * size + VIEW.y;
  const margin = 34;
  if (ex > VIEW.x + margin && ex < VIEW.x + VIEW.width - margin && ey > VIEW.y + margin && ey < VIEW.y + VIEW.height - margin) return;
  const cx = VIEW.x + VIEW.width / 2;
  const cy = VIEW.y + VIEW.height / 2;
  const angle = Math.atan2(ey - cy, ex - cx);
  const reachX = (VIEW.width / 2 - margin) / Math.max(0.001, Math.abs(Math.cos(angle)));
  const reachY = (VIEW.height / 2 - margin) / Math.max(0.001, Math.abs(Math.sin(angle)));
  const reach = Math.min(reachX, reachY);
  const ax = cx + Math.cos(angle) * reach;
  const ay = cy + Math.sin(angle) * reach;
  const pulse = 1 + Math.sin(now * 4) * 0.12;
  ctx.save();
  ctx.translate(ax, ay);
  ctx.rotate(angle);
  ctx.scale(pulse, pulse);
  ctx.shadowColor = COLORS.daylight;
  ctx.shadowBlur = 16;
  ctx.fillStyle = COLORS.daylight;
  ctx.beginPath();
  ctx.moveTo(18, 0);
  ctx.lineTo(-10, -13);
  ctx.lineTo(-4, 0);
  ctx.lineTo(-10, 13);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

/** Paint the maze view. `sensed` is the still-air list from senseDeadEnds; `shake` nudges the view after a bump. */
export function drawMazeView(ctx, run, sensed, stillAhead, shake) {
  const size = VIEW.tile;
  const { maze } = run;
  const camera = cameraFor(run);
  const now = run.now;
  ctx.save();
  ctx.beginPath();
  ctx.rect(VIEW.x, VIEW.y, VIEW.width, VIEW.height);
  ctx.clip();
  ctx.fillStyle = COLORS.void;
  ctx.fillRect(VIEW.x, VIEW.y, VIEW.width, VIEW.height);
  ctx.translate(shake, 0);

  const firstX = Math.floor(camera.x) - 1;
  const firstY = Math.floor(camera.y) - 1;
  const lastX = Math.ceil(camera.x + VIEW.width / size) + 1;
  const lastY = Math.ceil(camera.y + VIEW.height / size) + 1;
  for (let y = firstY; y <= lastY; y += 1) {
    for (let x = firstX; x <= lastX; x += 1) {
      if (x < 0 || y < 0 || x >= maze.width || y >= maze.height) continue;
      const index = y * maze.width + x;
      if (!run.explored[index]) continue;
      const sx = (x - camera.x) * size + VIEW.x;
      const sy = (y - camera.y) * size + VIEW.y;
      const lit = run.visible[index] === 1 || run.flareGlow > 0;
      const tile = tileAt(maze, x, y);
      if (tile === WALL) drawWall(ctx, sx, sy, size, lit, x, y);
      else {
        drawFloor(ctx, sx, sy, size, lit, x, y);
        if (tile === GATE) drawGate(ctx, sx, sy, size, lit);
        else if (run.visits[index] > 0 && tile === FLOOR) {
          ctx.fillStyle = lit ? 'rgba(244, 217, 160, 0.55)' : 'rgba(244, 217, 160, 0.22)';
          const dot = Math.min(7, 3 + run.visits[index]);
          ctx.beginPath();
          ctx.arc(sx + size / 2, sy + size / 2, dot / 2 + 1, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }
  }

  // Still air: the dead ends ahead, tinted red where they have been seen.
  const pulse = 0.22 + 0.12 * Math.sin(now * 5);
  for (const passage of sensed) {
    passage.tiles.forEach((tile, step) => {
      if (!run.explored[tile.y * maze.width + tile.x]) return;
      const sx = (tile.x - camera.x) * size + VIEW.x;
      const sy = (tile.y - camera.y) * size + VIEW.y;
      ctx.fillStyle = `rgba(255, 74, 61, ${pulse + 0.25 * ((step + 1) / passage.tiles.length)})`;
      ctx.fillRect(sx, sy, size, size);
    });
    const end = passage.tiles[passage.tiles.length - 1];
    if (run.explored[end.y * maze.width + end.x]) {
      const sx = (end.x - camera.x) * size + VIEW.x;
      const sy = (end.y - camera.y) * size + VIEW.y;
      ctx.strokeStyle = COLORS.stillAir;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(sx + 12, sy + 12);
      ctx.lineTo(sx + size - 12, sy + size - 12);
      ctx.moveTo(sx + size - 12, sy + 12);
      ctx.lineTo(sx + 12, sy + size - 12);
      ctx.stroke();
    }
  }

  for (const item of maze.items) {
    if (item.taken || !run.explored[item.y * maze.width + item.x]) continue;
    const cx = (item.x - camera.x + 0.5) * size + VIEW.x;
    const cy = (item.y - camera.y + 0.5) * size + VIEW.y;
    const bob = Math.sin(now * 3 + item.x) * 3;
    if (item.kind === 'key') drawKey(ctx, cx, cy, bob);
    else drawFlask(ctx, cx, cy, bob);
  }

  // Walls broken by the pick: rubble left on the floor, so the new route shows.
  for (const hole of run.broken) {
    if (!run.explored[hole.y * maze.width + hole.x]) continue;
    const sx = (hole.x - camera.x) * size + VIEW.x;
    const sy = (hole.y - camera.y) * size + VIEW.y;
    ctx.fillStyle = COLORS.stoneEdge;
    for (let chip = 0; chip < 7; chip += 1) {
      const px = sx + 6 + ((chip * 13 + hole.x * 7) % (size - 14));
      const py = sy + 6 + ((chip * 17 + hole.y * 5) % (size - 14));
      ctx.fillRect(px, py, 7 - (chip % 3), 6 - (chip % 2));
    }
    ctx.strokeStyle = COLORS.lantern;
    ctx.lineWidth = 2;
    ctx.setLineDash([5, 4]);
    ctx.strokeRect(sx + 2, sy + 2, size - 4, size - 4);
    ctx.setLineDash([]);
  }

  const exitX = (maze.exit.x - camera.x) * size + VIEW.x;
  const exitY = (maze.exit.y - camera.y) * size + VIEW.y;
  if (run.explored[maze.exit.y * maze.width + maze.exit.x]) drawDaylightDoor(ctx, exitX, exitY, size, now);
  else drawDaylightLeak(ctx, exitX, exitY, size, now);

  const at = bearerPosition(run);
  const bx = (at.x - camera.x + 0.5) * size + VIEW.x;
  const by = (at.y - camera.y + 0.5) * size + VIEW.y;
  drawBearer(ctx, bx, by, run, stillAhead, now);

  // The dark the lantern pushes back: clear at the bearer, thick at the edge of its reach.
  const reach = lanternReach(run) + 0.5;
  const flare = Math.min(1, run.flareGlow / 1.2);
  const flicker = 1 + Math.sin(now * 17) * 0.015;
  const dark = ctx.createRadialGradient(bx, by, size * 0.6, bx, by, size * reach * flicker);
  dark.addColorStop(0, 'rgba(255, 190, 90, 0.10)');
  dark.addColorStop(0.6, `rgba(6, 5, 14, ${0.08 * (1 - flare)})`);
  dark.addColorStop(1, `rgba(6, 5, 14, ${0.38 * (1 - flare)})`);
  ctx.fillStyle = dark;
  ctx.fillRect(VIEW.x - 20, VIEW.y, VIEW.width + 40, VIEW.height);

  drawDaylightBeam(ctx, exitX, exitY, size, now);
  drawEffects(ctx, run, camera, size);
  ctx.restore();
  drawDaylightCompass(ctx, run, camera, size, now);
}
