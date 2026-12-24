/**
 * MEMORY CHALLENGE — Générateur pseudo-aléatoire & mélange Fisher-Yates
 * Supporte un mode non-déterministe (Math.random) et un mode déterministe par graine (Défi quotidien).
 */

/**
 * Transforme une chaîne (ex. "2026-12-24") en entier 32 bits non signé (FNV-1a).
 */
export function hashSeed(seedString) {
  let h = 2166136261 >>> 0;
  const str = String(seedString);
  for (let i = 0; i < str.length; i += 1) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619) >>> 0;
  }
  return h >>> 0;
}

/**
 * Générateur Mulberry32 déterministe.
 */
export function createSeededRng(seedString) {
  let state = hashSeed(seedString) || 1;
  return function next() {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Retourne une nouvelle copie mélangée d'un tableau (Fisher-Yates).
 */
export function shuffleArray(items, rng = Math.random) {
  const copy = items.slice();
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rng() * (i + 1));
    const tmp = copy[i];
    copy[i] = copy[j];
    copy[j] = tmp;
  }
  return copy;
}

/**
 * Retourne la clé de date locale YYYY-MM-DD (utilisée pour le Défi quotidien).
 */
export function getLocalDateKey(date = new Date()) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

/**
 * Calcule la difficulté du Défi quotidien de manière déterministe selon la date.
 * Alterne entre Moyen (10), Difficile (15) et Expert (18) pour un défi équilibré.
 */
export function getDailyDifficultyId(dateKey = getLocalDateKey()) {
  const pool = ['moyen', 'difficile', 'expert'];
  const hash = hashSeed(`daily-diff-${dateKey}`);
  return pool[hash % pool.length];
}
