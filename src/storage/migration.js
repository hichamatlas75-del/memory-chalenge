/**
 * MEMORY CHALLENGE V2 — Migration V1 -> V2 sans aucune perte de données
 */

import { DISCIPLINES } from '../core/disciplines.js';

export const V1_STORAGE_KEY = 'hicham_memory_challenge_v1';
export const V2_STORAGE_KEY = 'hicham_memory_challenge_v2';
export const SCHEMA_VERSION = 2;

export function createEmptyDisciplineStats() {
  return {
    sessions: 0,
    wins: 0,
    correct: 0,
    mistakes: 0,
    totalTimeSec: 0,
    totalResponseMs: 0,
    responseSamples: 0,
    bestScore: 0,
    xp: 0,
    records: {}
  };
}

export function createDefaultV2State() {
  const byDiscipline = {};
  for (const d of DISCIPLINES) {
    byDiscipline[d.id] = createEmptyDisciplineStats();
  }

  return {
    version: SCHEMA_VERSION,
    playerName: 'Joueur',
    xp: 0,
    gamesPlayed: 0,
    gamesWon: 0,
    totalCorrect: 0,
    totalMistakes: 0,
    totalPlayTimeSec: 0,
    bestScore: 0,
    bestCombo: 0,
    settings: {
      theme: 'light',
      soundEnabled: true,
      reducedMotion: false,
      auditoryVisualAssist: false
    },
    badges: [],
    disciplines: byDiscipline,
    daily: {
      lastCompletedDate: null,
      streak: 0,
      bestStreak: 0,
      completedDates: [],
      resultsByDate: {}
    },
    completeTests: [],
    history: []
  };
}

/**
 * Migre un état sauvegardé en V1 vers le schéma V2 complet.
 */
export function migrateV1ToV2(v1Raw) {
  const state = createDefaultV2State();
  if (!v1Raw || typeof v1Raw !== 'object') return state;

  state.xp = Math.max(0, Math.round(Number(v1Raw.xp) || 0));
  state.gamesPlayed = Math.max(0, Math.round(Number(v1Raw.gamesPlayed) || 0));
  state.gamesWon = Math.max(0, Math.round(Number(v1Raw.gamesWon) || 0));
  state.totalCorrect = Math.max(0, Math.round(Number(v1Raw.totalPairsFound) || 0));
  state.bestCombo = Math.max(0, Math.round(Number(v1Raw.bestCombo) || 0));
  state.settings.soundEnabled = v1Raw.soundEnabled !== false;

  if (Array.isArray(v1Raw.badges)) {
    state.badges = Array.from(new Set(v1Raw.badges.filter((b) => typeof b === 'string')));
  }

  // Migrer les stats & records vers la discipline Mémoire Visuelle
  const vm = state.disciplines['visual-memory'];
  vm.sessions = state.gamesPlayed;
  vm.wins = state.gamesWon;
  vm.correct = state.totalCorrect;
  vm.xp = state.xp;

  if (v1Raw.records && typeof v1Raw.records === 'object') {
    let maxScore = 0;
    for (const [k, rec] of Object.entries(v1Raw.records)) {
      if (rec && typeof rec === 'object') {
        vm.records[k] = {
          bestScore: Number(rec.bestScore) || 0,
          bestTime: Number(rec.bestTime) || 0,
          bestMoves: Number(rec.bestMoves) || 0,
          updatedAt: rec.updatedAt || new Date().toISOString()
        };
        maxScore = Math.max(maxScore, Number(rec.bestScore) || 0);
      }
    }
    vm.bestScore = maxScore;
    state.bestScore = maxScore;
  }

  if (v1Raw.daily && typeof v1Raw.daily === 'object') {
    state.daily.lastCompletedDate = v1Raw.daily.lastCompletedDate || null;
    state.daily.streak = Math.max(0, Number(v1Raw.daily.streak) || 0);
    state.daily.bestStreak = Math.max(0, Number(v1Raw.daily.bestStreak) || 0);
    state.daily.completedDates = Array.isArray(v1Raw.daily.completedDates)
      ? v1Raw.daily.completedDates.slice(-90)
      : [];
  }

  if (Array.isArray(v1Raw.history)) {
    let sumTime = 0;
    let sumMistakes = 0;
    state.history = v1Raw.history.map((item) => {
      const elapsed = Number(item.elapsedSeconds) || 0;
      const mistakes = Number(item.mistakes) || 0;
      sumTime += elapsed;
      sumMistakes += mistakes;
      return {
        id: item.id || `v1-${Math.random().toString(36).slice(2, 7)}`,
        playedAt: item.playedAt || new Date().toISOString(),
        disciplineId: item.disciplineId || 'visual-memory',
        modeId: item.modeId || 'classique',
        difficultyId: item.difficultyId || 'facile',
        won: Boolean(item.won),
        score: Number(item.score) || 0,
        correctCount: Number(item.pairsFound) || 0,
        totalCount: Number(item.totalPairs) || 0,
        mistakes,
        elapsedSeconds: elapsed,
        avgResponseMs: 0,
        xpEarned: Number(item.xpEarned) || 0
      };
    });
    state.totalPlayTimeSec = Math.round(sumTime);
    state.totalMistakes = sumMistakes;
    vm.totalTimeSec = Math.round(sumTime);
    vm.mistakes = sumMistakes;
  }

  return state;
}

/**
 * Valide et normalise un objet V2 chargé depuis LocalStorage.
 */
export function validateV2State(raw) {
  const base = createDefaultV2State();
  if (!raw || typeof raw !== 'object') return base;

  const merged = {
    ...base,
    ...raw,
    version: SCHEMA_VERSION,
    settings: {
      ...base.settings,
      ...(raw.settings && typeof raw.settings === 'object' ? raw.settings : {})
    },
    daily: {
      ...base.daily,
      ...(raw.daily && typeof raw.daily === 'object' ? raw.daily : {})
    },
    badges: Array.isArray(raw.badges) ? Array.from(new Set(raw.badges)) : [],
    completeTests: Array.isArray(raw.completeTests) ? raw.completeTests.slice(0, 30) : [],
    history: Array.isArray(raw.history) ? raw.history.slice(0, 120) : []
  };

  merged.disciplines = {};
  for (const d of DISCIPLINES) {
    const existing = raw.disciplines && raw.disciplines[d.id];
    merged.disciplines[d.id] = {
      ...createEmptyDisciplineStats(),
      ...(existing && typeof existing === 'object' ? existing : {}),
      records: existing && existing.records && typeof existing.records === 'object'
        ? existing.records
        : {}
    };
  }

  return merged;
}
