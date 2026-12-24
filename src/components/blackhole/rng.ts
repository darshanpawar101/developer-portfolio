/**
 * Deterministic PRNG for particle generation.
 * Same seed → same distribution.
 */

export function createRng(seed: number) {
  let s = seed >>> 0;
  return function rng() {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 0xffffffff;
  };
}
