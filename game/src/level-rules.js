// The five warrens of one Wickway run, and what makes each harder than the last. Every level grows
// the maze and adds one rule; `harder` is the line the HUD shows so the player knows why.
//
//   cells      the maze is cells x cells rooms (2 * cells + 1 tiles a side)
//   loops      share of dead ends knocked through into loops (loops mislead: more than one way round)
//   light      the lantern's reach in tiles when full; it shrinks as the oil burns down
//   oil        oil at the start, as a multiple of the shortest route (one drop a step)
//   flasks     oil flasks hidden in side passages, each worth `flaskOil` of the shortest route
//   gates      sealed gates across the way out, each opened by one brass key found before it
//   flares     flares in the pack (reveal the map around you)
//   picks      picks in the pack (break one wall)

export const LEVELS = [
  {
    name: 'The Cellar',
    cells: 7,
    loops: 0,
    light: 5,
    oil: 3,
    flasks: 0,
    flaskOil: 0,
    gates: 0,
    flares: 1,
    picks: 0,
    harder: 'Learn the lantern: each step burns a drop of oil.',
  },
  {
    name: 'Root Tunnels',
    cells: 10,
    loops: 0,
    light: 5,
    oil: 1.45,
    flasks: 2,
    flaskOil: 0.35,
    gates: 0,
    flares: 2,
    picks: 0,
    harder: 'Bigger, and oil runs short: flasks hide in side passages.',
  },
  {
    name: 'Ember Vault',
    cells: 12,
    loops: 0,
    light: 5,
    oil: 1.5,
    flasks: 2,
    flaskOil: 0.3,
    gates: 1,
    flares: 1,
    picks: 1,
    harder: 'The way out is sealed: find the brass key. A pick breaks one wall.',
  },
  {
    name: 'Drowned Halls',
    cells: 14,
    loops: 0.35,
    light: 4,
    oil: 1.4,
    flasks: 3,
    flaskOil: 0.3,
    gates: 1,
    flares: 2,
    picks: 2,
    harder: 'Halls loop back on themselves, and damp air cuts your light to 4.',
  },
  {
    name: 'The Heart',
    cells: 16,
    loops: 0.15,
    light: 4,
    oil: 1.35,
    flasks: 3,
    flaskOil: 0.25,
    gates: 2,
    flares: 2,
    picks: 2,
    harder: 'Two sealed gates, two keys, and the scarcest oil of all.',
  },
];

/** The lantern's dimmest reach, once the oil is gone: one tile, and every step costs time. */
export const DARK_LIGHT = 1;

/** Seconds added to the clock for each step taken with no oil (stumbling in the dark). */
export const DARK_STEP_PENALTY = 1;

export function levelCount() {
  return LEVELS.length;
}

export function levelRule(index) {
  return LEVELS[Math.max(0, Math.min(LEVELS.length - 1, index))];
}
