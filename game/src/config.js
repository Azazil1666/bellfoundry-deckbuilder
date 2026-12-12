// BELLFOUNDRY — shared constants: stage size, palette, count strip, seeded RNG.
// One clear job: every other module reads its numbers and colours from here so
// screenshots stay deterministic for a given seed.

export const W = 1280;
export const H = 720;
export const FIELD = { width: W, height: H };
export const FONT = 'Georgia, "Times New Roman", serif';

// Deep teal-black floodwater, molten bronze and gold, bone-white text,
// signal-red intents. Painted depth comes from layering these, never flat fills.
export const PALETTE = {
  ink: '#04161c',     // near-black teal, outlines and deepest shadow
  deep: '#06222b',    // page / floodwater background
  teal: '#0e4a5a',    // lit water, panels, Drown school
  bronze: '#b5762e',  // cast bronze, card frames, Echo rings
  gold: '#d9a441',    // molten highlights, energy, rewards
  bone: '#f2e8d5',    // primary text
  red: '#d64541',     // enemy intents, damage, danger
  green: '#4fae7a',   // healing, safe choices
  violet: '#7a5fa8',  // the Drowned Choir, curses, elites
};

export const COUNT_STRIP =
  '72 CARDS · 24 ENEMIES · 3 ACTS · 30 RELICS · 12 EVENTS · ASCENSION 10';

// mulberry32: tiny deterministic PRNG. rng(seed) returns a function producing
// floats in [0, 1); the same seed always deals the same run and screenshots.
export function rng(seed) {
  let a = (seed >>> 0) || 1;
  return function next() {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Pick one element using a seeded rng function.
export function pick(rand, arr) {
  if (!arr || arr.length === 0) return undefined;
  return arr[Math.floor(rand() * arr.length) % arr.length];
}

// Fisher-Yates shuffle on a copy, driven by a seeded rng function.
// The input array is never mutated, so card/enemy tables stay pristine.
export function shuffle(rand, arr) {
  const out = arr.slice();
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1)) % (i + 1);
    const tmp = out[i];
    out[i] = out[j];
    out[j] = tmp;
  }
  return out;
}

// Integer in [min, max] inclusive, from a seeded rng function.
export function randInt(rand, min, max) {
  return min + (Math.floor(rand() * (max - min + 1)) % (max - min + 1));
}

export const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
