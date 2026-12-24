/**
 * MEMORY CHALLENGE V2 — Progression XP, niveaux, rangs et calcul équilibré
 */

import { DIFFICULTY_BY_ID } from './disciplines.js';

export const RANKS = [
  { level: 1, title: 'Explorateur' },
  { level: 3, title: 'Apprenti Stratège' },
  { level: 6, title: 'Analyste Curieux' },
  { level: 10, title: 'Architecte Mental' },
  { level: 15, title: 'Maître Cognitif' },
  { level: 22, title: 'Grand Virtuose' }
];

export function computeLevelInfo(totalXp) {
  const safeXp = Math.max(0, Math.floor(totalXp || 0));
  let level = 1;
  let remaining = safeXp;
  let needed = 250;

  while (remaining >= needed) {
    remaining -= needed;
    level += 1;
    needed = Math.round(250 + (level - 1) * 140);
  }

  let rank = RANKS[0].title;
  for (const r of RANKS) {
    if (level >= r.level) rank = r.title;
  }

  return {
    level,
    rank,
    totalXp: safeXp,
    currentLevelXp: remaining,
    nextLevelXp: needed,
    progressPct: Math.min(100, Math.round((remaining / needed) * 100))
  };
}

export function computeDisciplineLevel(xp) {
  const safe = Math.max(0, Math.floor(xp || 0));
  return Math.max(1, Math.floor(Math.sqrt(safe / 120)) + 1);
}

/**
 * Calcul d'XP équilibré : privilégie la précision et la difficulté plutôt que la vitesse brute.
 */
export function computeSessionXp({
  won = false,
  correctCount = 0,
  totalCount = 1,
  difficultyId = 'facile',
  modeId = 'libre',
  streakDays = 0,
  isCompleteTest = false
}) {
  const diff = DIFFICULTY_BY_ID[difficultyId] || DIFFICULTY_BY_ID.facile;
  const accuracy = totalCount > 0 ? Math.min(1, correctCount / totalCount) : 0;

  const accuracyPoints = Math.round(correctCount * 14 * (0.6 + 0.6 * accuracy));
  const completionBonus = won ? 70 : 20;
  const modeMult =
    modeId === 'progressif' ? 1.4 :
    modeId === 'quotidien' ? 1.35 :
    modeId === 'extreme' ? 1.45 :
    modeId === 'chrono' ? 1.15 : 1.0;

  const regularityBonus = Math.min(40, streakDays * 5);
  const testBonus = isCompleteTest ? 180 : 0;

  return Math.max(
    10,
    Math.round((accuracyPoints + completionBonus) * diff.xpMult * modeMult + regularityBonus + testBonus)
  );
}
