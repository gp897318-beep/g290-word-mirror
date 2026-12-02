// A tiny seeded random source (mulberry32): the same seed always deals the same chambers,
// racks and cracks, so a screenshot can be reproduced exactly.
export function createRandom(seed) {
  let state = seed >>> 0;
  function next() {
    state |= 0;
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }
  return {
    /** A float in [0, 1). */
    next,
    /** An integer in [0, max). */
    int(max) {
      return Math.floor(next() * max);
    },
    /** A shuffled copy of `items`. */
    shuffle(items) {
      const copy = items.slice();
      for (let i = copy.length - 1; i > 0; i -= 1) {
        const j = Math.floor(next() * (i + 1));
        const tmp = copy[i];
        copy[i] = copy[j];
        copy[j] = tmp;
      }
      return copy;
    },
    /** One item picked at random. */
    pick(items) {
      return items[Math.floor(next() * items.length)];
    },
  };
}
