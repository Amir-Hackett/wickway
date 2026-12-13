// A seeded random number generator (a 32-bit mix in the style of mulberry32): one seed always gives
// the same warren, which makes replays, play-tests and screenshots repeatable.

export function createRandom(seed) {
  let state = (seed >>> 0) || 1;
  function next() {
    state = (state + 0x6d2b79f5) | 0;
    let mixed = Math.imul(state ^ (state >>> 15), 1 | state);
    mixed = (mixed + Math.imul(mixed ^ (mixed >>> 7), 61 | mixed)) ^ mixed;
    return ((mixed ^ (mixed >>> 14)) >>> 0) / 4294967296;
  }
  return {
    next,
    /** A whole number from 0 up to (not including) `limit`. */
    below(limit) {
      return Math.floor(next() * limit);
    },
    /** The list shuffled in place (Fisher-Yates) and returned. */
    shuffle(list) {
      for (let index = list.length - 1; index > 0; index -= 1) {
        const other = Math.floor(next() * (index + 1));
        const held = list[index];
        list[index] = list[other];
        list[other] = held;
      }
      return list;
    },
  };
}

/** A level's own seed from the run's seed, so each level of one run differs but repeats. */
export function levelSeed(runSeed, levelIndex) {
  return (Math.imul(runSeed ^ 0x9e3779b9, 2654435761) + levelIndex * 7919) >>> 0;
}
