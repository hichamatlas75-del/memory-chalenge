/**
 * MEMORY CHALLENGE V2 — Gestion du Défi Quotidien unifié
 * Sélectionne chaque jour une discipline et une difficulté de façon déterministe.
 */

import { DISCIPLINES, DIFFICULTY_BY_ID } from './disciplines.js';
import { hashSeed, getLocalDateKey } from '../utils/random.js';

const DAILY_DIFF_POOL = ['facile', 'moyen', 'difficile'];

export function getDailyChallengeSpec(dateKey = getLocalDateKey()) {
  const discHash = hashSeed(`v2-daily-disc-${dateKey}`);
  const diffHash = hashSeed(`v2-daily-diff-${dateKey}`);
  const discipline = DISCIPLINES[discHash % DISCIPLINES.length];
  const difficultyId = DAILY_DIFF_POOL[diffHash % DAILY_DIFF_POOL.length];
  const difficulty = DIFFICULTY_BY_ID[difficultyId];

  return {
    dateKey,
    discipline,
    disciplineId: discipline.id,
    difficultyId,
    difficulty,
    seed: `v2-daily-${dateKey}-${discipline.id}`
  };
}
