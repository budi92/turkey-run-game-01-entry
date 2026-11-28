// Seeded random numbers (mulberry32): the same seed always deals the same farm, so a
// screenshot staged from a seed is the same frame every time, and a run can be replayed.

/** @returns {( ) => number} a function returning a float in [0, 1). */
export function createRandom(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Pick one of `items` using `rand`. */
export function pick(rand, items) {
  return items[Math.floor(rand() * items.length)];
}

/** A float in [min, max) using `rand`. */
export function range(rand, min, max) {
  return min + rand() * (max - min);
}
