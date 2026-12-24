/**
 * MEMORY CHALLENGE V2 — Utilitaires aléatoires & déterministes
 */
export {
  hashSeed,
  createSeededRng,
  shuffleArray,
  getLocalDateKey,
  getDailyDifficultyId
} from '../../js/prng.js';

export function randInt(min, max, rng = Math.random) {
  return Math.floor(rng() * (max - min + 1)) + min;
}

export function pickRandom(arr, rng = Math.random) {
  return arr[Math.floor(rng() * arr.length)];
}

export function pickUnique(arr, count, rng = Math.random) {
  const copy = arr.slice();
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rng() * (i + 1));
    const tmp = copy[i];
    copy[i] = copy[j];
    copy[j] = tmp;
  }
  return copy.slice(0, Math.min(count, copy.length));
}
