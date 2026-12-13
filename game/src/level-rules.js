// The five warrens of one Wickway run, and what makes each harder than the last. Every level grows
// the maze and adds one rule; `harder` is the line the HUD shows so the player knows why.
//
//   cells      the maze is cells x cells rooms (2 * cells + 1 tiles a side)
//   newest     the carve's mix: the share of steps that run the newest passage on (long winding
//              halls) rather than sprouting a branch somewhere already cut (forks); lower means
//              more choices, higher means longer wrong branches
//   minPar     a warren whose par route comes out shorter than this is carved again (up to 5 times)
//   loops      share of dead ends knocked through into loops (loops mislead: more than one way round)
//   sense      how close to a dead end's stone the still air is felt, in steps; 0 is never. It is
//              short by design: a fork is the player's choice, and the warning only spares the
//              last few steps of a wrong one
//   light      the lantern's reach in tiles when full; it shrinks as the oil burns down
//   oil        oil at the start, as a multiple of the shortest route (one drop a step)
//   flasks     oil flasks hidden in side passages, each worth `flaskOil` of the shortest route
//   gates      sealed gates across the way out, each opened by one brass key found before it
//   flares     flares in the pack (reveal the map around you)
//   picks      picks in the pack (break one wall)
//   stars      [three-star, two-star] bars: the most steps, as a multiple of par, for that rating
//
// Oil and stars are set from a simulated first-time player (it sees only what is lit, no tools):
// its median run is about 1.8x par in the first warren and 2.3x to 3.5x par in the later ones,
// so the oil covers about a median run (flasks extend it) and a run of wrong turns goes dark.

export const LEVELS = [
  {
    name: 'The Cellar',
    cells: 8,
    newest: 0.55,
    minPar: 40,
    loops: 0,
    sense: 4,
    light: 5,
    oil: 3,
    flasks: 0,
    flaskOil: 0,
    gates: 0,
    flares: 1,
    picks: 0,
    stars: [1.3, 2],
    harder: 'Learn the lantern. Still air is felt 4 steps from a dead end: each fork is your call.',
  },
  {
    name: 'Root Tunnels',
    cells: 11,
    newest: 0.6,
    minPar: 62,
    loops: 0,
    sense: 3,
    light: 5,
    oil: 2.4,
    flasks: 2,
    flaskOil: 0.4,
    gates: 0,
    flares: 2,
    picks: 0,
    stars: [1.5, 2.4],
    harder: 'Oil runs short: flasks hide in side passages. Still air is felt only 3 steps out.',
  },
  {
    name: 'Ember Vault',
    cells: 13,
    newest: 0.7,
    minPar: 90,
    loops: 0,
    sense: 2,
    light: 5,
    oil: 2.7,
    flasks: 2,
    flaskOil: 0.35,
    gates: 1,
    flares: 1,
    picks: 1,
    stars: [1.6, 2.7],
    harder: 'The way out is sealed: find the brass key. A pick breaks a wall. Still air: 2 steps.',
  },
  {
    name: 'Drowned Halls',
    cells: 15,
    newest: 0.75,
    minPar: 140,
    loops: 0.2,
    sense: 0,
    light: 4,
    oil: 3,
    flasks: 3,
    flaskOil: 0.35,
    gates: 1,
    flares: 2,
    picks: 2,
    stars: [1.9, 3.1],
    harder: 'Halls loop back, damp air cuts your light to 4, and no still air warns of dead ends.',
  },
  {
    name: 'The Heart',
    cells: 17,
    newest: 0.8,
    minPar: 210,
    loops: 0.1,
    sense: 0,
    light: 4,
    oil: 2.8,
    flasks: 3,
    flaskOil: 0.3,
    gates: 2,
    flares: 2,
    picks: 2,
    stars: [1.8, 2.9],
    harder: 'Two sealed gates, two keys, the scarcest oil, and no still air: every turn a guess.',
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
