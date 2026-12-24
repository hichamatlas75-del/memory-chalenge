import test from 'node:test';
import assert from 'node:assert/strict';

import { DISCIPLINES } from '../src/core/disciplines.js';
import { BADGES } from '../src/core/achievements.js';
import { computeLevelInfo, computeSessionXp } from '../src/core/progression.js';
import { V1_STORAGE_KEY } from '../src/storage/migration.js';
import { BrainStorage } from '../src/storage/storage.js';
import { buildStatisticsReport } from '../src/core/statistics.js';

function createMockStorage(initial = {}) {
  const map = new Map(Object.entries(initial));
  return {
    getItem(k) { return map.has(k) ? map.get(k) : null; },
    setItem(k, v) { map.set(k, String(v)); },
    removeItem(k) { map.delete(k); }
  };
}

test('V2 Core : 8 disciplines et au moins 30 badges uniques', () => {
  assert.equal(DISCIPLINES.length, 8);
  assert.ok(BADGES.length >= 30, `Attendu >= 30 badges, trouvé ${BADGES.length}`);
  const ids = new Set(BADGES.map((b) => b.id));
  assert.equal(ids.size, BADGES.length);
});

test('Migration V1 -> V2 : conserve XP, records, badges, série quotidienne et historique', () => {
  const v1Data = {
    version: 1,
    xp: 650,
    gamesPlayed: 4,
    gamesWon: 3,
    totalPairsFound: 32,
    bestCombo: 5,
    soundEnabled: false,
    badges: ['first_win', 'combo_5'],
    records: {
      'classique:facile': { bestScore: 2450, bestTime: 28, bestMoves: 9, updatedAt: '2026-12-23T10:00:00Z' }
    },
    daily: {
      lastCompletedDate: '2026-12-23',
      streak: 2,
      bestStreak: 2,
      completedDates: ['2026-12-22', '2026-12-23']
    },
    history: [
      {
        id: 'h1',
        playedAt: '2026-12-23T10:00:00Z',
        modeId: 'classique',
        difficultyId: 'facile',
        won: true,
        score: 2450,
        mistakes: 1,
        pairsFound: 8,
        totalPairs: 8,
        elapsedSeconds: 28,
        xpEarned: 210
      }
    ]
  };

  const mock = createMockStorage({ [V1_STORAGE_KEY]: JSON.stringify(v1Data) });
  const storage = new BrainStorage(mock);
  const state = storage.getState();

  assert.equal(state.version, 2);
  assert.equal(state.xp, 650);
  assert.equal(state.gamesPlayed, 4);
  assert.equal(state.gamesWon, 3);
  assert.equal(state.settings.soundEnabled, false);
  assert.equal(state.settings.theme, 'light');
  assert.equal(state.daily.streak, 2);
  assert.equal(state.disciplines['visual-memory'].bestScore, 2450);
  assert.equal(state.disciplines['visual-memory'].records['classique:facile'].bestScore, 2450);
  assert.ok(state.badges.includes('first_win'));
  assert.equal(state.history.length, 1);
});

test('BrainStorage : pas de double récompense XP sur le Défi quotidien + statistiques cohérentes', () => {
  const mock = createMockStorage();
  const storage = new BrainStorage(mock);

  const r1 = storage.recordSession({
    disciplineId: 'mental-math',
    modeId: 'quotidien',
    difficultyId: 'moyen',
    won: true,
    score: 1800,
    correctCount: 9,
    totalCount: 10,
    mistakes: 1,
    elapsedSeconds: 45,
    avgResponseMs: 4500,
    maxCombo: 6,
    xpEarned: 260,
    dateKey: '2026-12-24'
  });
  assert.equal(r1.effectiveXp, 260);
  assert.equal(r1.alreadyCompletedDaily, false);
  assert.equal(storage.getState().daily.streak, 1);

  // Rejouer le même jour : aucune XP additionnelle
  const r2 = storage.recordSession({
    disciplineId: 'mental-math',
    modeId: 'quotidien',
    difficultyId: 'moyen',
    won: true,
    score: 1950,
    correctCount: 10,
    totalCount: 10,
    mistakes: 0,
    elapsedSeconds: 40,
    avgResponseMs: 4000,
    maxCombo: 10,
    xpEarned: 280,
    dateKey: '2026-12-24'
  });
  assert.equal(r2.effectiveXp, 0);
  assert.equal(r2.alreadyCompletedDaily, true);
  assert.equal(storage.getState().xp, 260);

  // Recharger et vérifier persistance + stats
  const reloaded = new BrainStorage(mock);
  const stats = buildStatisticsReport(reloaded.getState());
  assert.equal(stats.sessions, 2);
  assert.equal(stats.wins, 2);
  assert.equal(stats.globalSuccessRate, 95);
  assert.equal(stats.avgResponseMs, 4250);
  assert.equal(stats.weekly.length, 7);
  assert.equal(stats.monthly.length, 4);

  const xpTest = computeSessionXp({ won: true, correctCount: 10, totalCount: 10, difficultyId: 'moyen' });
  assert.ok(xpTest > 100);
  assert.ok(computeLevelInfo(reloaded.getState().xp).level >= 2);
});
