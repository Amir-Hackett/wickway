// Wickway's colours and type in one place. The whole warren is lit in warm lantern amber on cold
// indigo stone; the way out is the only cool daylight blue on screen, so it can always be found.

export const COLORS = {
  void: '#07070d',
  backdrop: '#0b0b14',
  stoneTop: '#3b3550',
  stoneFace: '#262138',
  stoneEdge: '#5a5175',
  floorLit: '#6b5640',
  floorAlt: '#62503b',
  floorDim: '#241f2c',
  wallDim: '#16131f',
  chalk: '#f4d9a0',
  lantern: '#ffb648',
  lanternCore: '#fff1c9',
  daylight: '#8fe8ff',
  daylightCore: '#e9fbff',
  gate: '#c2492f',
  gateBand: '#ffcf5a',
  key: '#ffd34d',
  flask: '#5fd38a',
  stillAir: '#ff4a3d',
  panel: '#13111e',
  panelEdge: '#2d2840',
  text: '#f3ead8',
  muted: '#a79db8',
  good: '#7ee08f',
  warn: '#ff7a59',
  mapUnknown: '#1a1726',
  mapHatch: '#241f34',
  mapFloor: '#d8c39a',
  mapWall: '#4a3f5e',
  mapTrail: '#ff9d2e',
};

export const FONT = '"Trebuchet MS", "Segoe UI", system-ui, sans-serif';
export const MONO = '"SF Mono", Menlo, Consolas, monospace';

/** The fixed logical screen; the renderer scales it to the window. */
export const SCREEN = { width: 1280, height: 720 };

/** The maze view on the left and the HUD column on the right. */
export const VIEW = { x: 0, y: 0, width: 880, height: 720, tile: 44 };
export const PANEL = { x: 880, y: 0, width: 400, height: 720 };
