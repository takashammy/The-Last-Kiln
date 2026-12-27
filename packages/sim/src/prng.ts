/**
 * Deterministic xoshiro128** PRNG seeded via FNV-1a + SplitMix32.
 * Pure functional: every draw returns [value, nextState] so full GameState
 * remains immutable and 100% replayable from a short Collapse Seed string.
 */

export type PrngState = readonly [number, number, number, number];

function fnv1aHash(str: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return h >>> 0;
}

function splitMix32(seed: number): [number, number] {
  let z = (seed + 0x9e3779b9) >>> 0;
  let t = z;
  t = Math.imul(t ^ (t >>> 16), 0x85ebca6b) >>> 0;
  t = Math.imul(t ^ (t >>> 13), 0xc2b2ae35) >>> 0;
  t = (t ^ (t >>> 16)) >>> 0;
  return [t, z];
}

export function createPrng(seedStr: string): PrngState {
  let s = fnv1aHash(seedStr || 'KILN-1192-A1');
  let a: number;
  let b: number;
  let c: number;
  let d: number;
  [a, s] = splitMix32(s);
  [b, s] = splitMix32(s);
  [c, s] = splitMix32(s);
  [d, s] = splitMix32(s);
  if ((a | b | c | d) === 0) {
    a = 0x9e3779b9;
  }
  return [a, b, c, d];
}

function rotl(x: number, k: number): number {
  return ((x << k) | (x >>> (32 - k))) >>> 0;
}

export function nextUint32(state: PrngState): [number, PrngState] {
  let [s0, s1, s2, s3] = state;
  const result = Math.imul(rotl(Math.imul(s1, 5) >>> 0, 7), 9) >>> 0;
  const t = (s1 << 9) >>> 0;

  s2 = (s2 ^ s0) >>> 0;
  s3 = (s3 ^ s1) >>> 0;
  s1 = (s1 ^ s2) >>> 0;
  s0 = (s0 ^ s3) >>> 0;
  s2 = (s2 ^ t) >>> 0;
  s3 = rotl(s3, 11);

  return [result, [s0, s1, s2, s3]];
}

export function nextFloat(state: PrngState): [number, PrngState] {
  const [u, next] = nextUint32(state);
  return [u / 4294967296, next];
}

export function nextInt(state: PrngState, minInclusive: number, maxInclusive: number): [number, PrngState] {
  const [f, next] = nextFloat(state);
  const span = Math.max(1, maxInclusive - minInclusive + 1);
  return [minInclusive + Math.floor(f * span), next];
}

export function chance(state: PrngState, probability: number): [boolean, PrngState] {
  const [f, next] = nextFloat(state);
  return [f < probability, next];
}

export function pick<T>(state: PrngState, items: readonly T[]): [T, PrngState] {
  if (items.length === 0) {
    throw new Error('Cannot pick from an empty array');
  }
  const [idx, next] = nextInt(state, 0, items.length - 1);
  return [items[idx]!, next];
}

export function generateSeedCode(seedInt?: number): string {
  const n = (seedInt ?? Math.floor(Date.now() % 100000)) >>> 0;
  const year = 1180 + (n % 13);
  const letters = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
  const l1 = letters[n % letters.length]!;
  const l2 = letters[Math.floor(n / 7) % letters.length]!;
  const digit = (n % 9) + 1;
  return `KILN-${year}-${l1}${l2}${digit}`;
}
