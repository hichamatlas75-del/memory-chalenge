import test from 'node:test';
import assert from 'node:assert/strict';

import {
  DIFFICULTIES,
  CARD_SYMBOLS,
  MISMATCH_DELAY_MS,
  computeLevelFromXp
} from '../js/config.js';
import { createSeededRng, getDailyDifficultyId } from '../js/prng.js';
import { buildDeck, calculateScore, MemoryEngine } from '../js/engine.js';
import { GameStorage } from '../js/storage.js';

function createMemoryStorageMock() {
  const map = new Map();
  return {
    getItem(k) { return map.has(k) ? map.get(k) : null; },
    setItem(k, v) { map.set(k, String(v)); },
    removeItem(k) { map.delete(k); }
  };
}

test('Configuration : 24 symboles uniques et 6 difficultés conformes', () => {
  const uniqueIds = new Set(CARD_SYMBOLS.map((s) => s.id));
  assert.equal(CARD_SYMBOLS.length, 24);
  assert.equal(uniqueIds.size, 24);

  const expectedPairs = [6, 8, 10, 15, 18, 24];
  assert.deepEqual(DIFFICULTIES.map((d) => d.pairs), expectedPairs);

  for (const d of DIFFICULTIES) {
    assert.equal(d.colsDesktop * d.rowsDesktop, d.pairs * 2, `Grille desktop ${d.id}`);
    assert.equal(d.colsMobile * d.rowsMobile, d.pairs * 2, `Grille mobile ${d.id}`);
  }
});

test('Deck : toutes les difficultés génèrent exactement 2 exemplaires par symbole sans doublon incorrect', () => {
  for (const diff of DIFFICULTIES) {
    const deck = buildDeck(diff.pairs, createSeededRng(`test-${diff.id}`));
    assert.equal(deck.length, diff.pairs * 2);

    const counts = new Map();
    const uids = new Set();
    for (const card of deck) {
      uids.add(card.uid);
      counts.set(card.symbolId, (counts.get(card.symbolId) || 0) + 1);
    }

    assert.equal(uids.size, diff.pairs * 2);
    assert.equal(counts.size, diff.pairs);
    for (const [sym, count] of counts.entries()) {
      assert.equal(count, 2, `Symbole ${sym} devrait apparaître exactement 2 fois`);
    }
  }
});

test('Mélange aléatoire : deux decks consécutifs sont mélangés différemment', () => {
  const deckA = buildDeck(12).map((c) => c.symbolId).join(',');
  const deckB = buildDeck(12).map((c) => c.symbolId).join(',');
  const deckC = buildDeck(12).map((c) => c.symbolId).join(',');
  assert.ok(deckA !== deckB || deckB !== deckC, 'Le mélange doit varier');
});

test('Défi quotidien : graine déterministe identique pour une même date', () => {
  const dateKey = '2026-12-24';
  const e1 = new MemoryEngine();
  const e2 = new MemoryEngine();
  const s1 = e1.startGame({ modeId: 'quotidien', dailyDateKey: dateKey });
  const s2 = e2.startGame({ modeId: 'quotidien', dailyDateKey: dateKey });
  assert.equal(s1.difficultyId, getDailyDifficultyId(dateKey));
  assert.deepEqual(
    s1.cards.map((c) => c.symbolId),
    s2.cards.map((c) => c.symbolId)
  );
  e1.destroy();
  e2.destroy();
});

test('Gameplay : correspondance, erreur 800 ms et interdiction absolue de retourner une 3e carte', async () => {
  let resolved = false;
  const engine = new MemoryEngine({
    onMismatchResolved() {
      resolved = true;
    }
  });
  const state = engine.startGame({
    modeId: 'classique',
    difficultyId: 'debutant',
    rng: createSeededRng('lock-test')
  });

  // Trouver deux cartes différentes et une 3e carte
  const idx0 = 0;
  const idxDiff = state.cards.findIndex((c, i) => i !== idx0 && c.symbolId !== state.cards[idx0].symbolId);
  const idxThird = state.cards.findIndex((_, i) => i !== idx0 && i !== idxDiff);

  assert.equal(engine.flipCard(idx0).accepted, true);
  // Cliquer deux fois sur la même carte est refusé
  assert.equal(engine.flipCard(idx0).accepted, false);

  // 2e carte différente -> verrouillage
  assert.equal(engine.flipCard(idxDiff).accepted, true);
  assert.equal(state.isLocked, true);
  assert.equal(state.mistakes, 1);

  // 3e carte strictement interdite pendant la vérification (~800ms)
  const thirdAttempt = engine.flipCard(idxThird);
  assert.equal(thirdAttempt.accepted, false);
  assert.equal(thirdAttempt.reason, 'locked');

  // Attendre la fin du délai de 800ms
  await new Promise((r) => setTimeout(r, MISMATCH_DELAY_MS + 60));
  assert.equal(resolved, true);
  assert.equal(state.isLocked, false);
  assert.equal(state.cards[idx0].isFlipped, false);
  assert.equal(state.cards[idxDiff].isFlipped, false);

  // Maintenant tester une vraie paire
  const pairIdx = state.cards.findIndex((c, i) => i !== idx0 && c.symbolId === state.cards[idx0].symbolId);
  assert.equal(engine.flipCard(idx0).accepted, true);
  assert.equal(engine.flipCard(pairIdx).accepted, true);
  assert.equal(state.cards[idx0].isMatched, true);
  assert.equal(state.cards[pairIdx].isMatched, true);
  assert.equal(state.pairsFound, 1);
  assert.equal(state.combo, 1);

  engine.destroy();
});

test('Chronomètre, Pause et Reprise : gèle le temps et bloque les cartes en pause', () => {
  const engine = new MemoryEngine();
  const state = engine.startGame({ modeId: 'classique', difficultyId: 'debutant' });

  engine.flipCard(0);
  const base = Date.now();
  engine.lastTickAt = base;
  engine.tick(base + 3000);
  assert.equal(state.elapsedMs, 3000);

  // Pause
  assert.equal(engine.pause(), true);
  assert.equal(state.status, 'paused');
  assert.equal(engine.flipCard(1).accepted, false);
  const elapsedBeforePauseWait = state.elapsedMs;
  engine.tick(base + 8000);
  assert.equal(state.elapsedMs, elapsedBeforePauseWait, 'Le chrono ne doit pas avancer en pause');

  // Reprise
  assert.equal(engine.resume(), true);
  assert.equal(state.status, 'playing');
  engine.lastTickAt = base + 10000;
  engine.tick(base + 12000);
  assert.equal(state.elapsedMs, elapsedBeforePauseWait + 2000);

  engine.destroy();
});

test('Mode Chrono : bonus +2s par paire et défaite si temps écoulé', () => {
  let endSummary = null;
  const engine = new MemoryEngine({
    onGameEnd(s) {
      endSummary = s;
    }
  });
  const state = engine.startGame({ modeId: 'chrono', difficultyId: 'debutant' });
  const initialRemaining = state.remainingMs;

  // Trouver la paire de la carte 0
  const pairIdx = state.cards.findIndex((c, i) => i !== 0 && c.symbolId === state.cards[0].symbolId);
  engine.flipCard(0);
  engine.flipCard(pairIdx);
  assert.equal(state.remainingMs, initialRemaining + 2000);

  // Simuler expiration du temps
  const now = Date.now();
  engine.lastTickAt = now;
  engine.tick(now + state.remainingMs + 500);
  assert.equal(state.status, 'lost');
  assert.equal(endSummary.won, false);
  assert.equal(endSummary.reason, 'timeout');

  engine.destroy();
});

test('Calcul du score : pénalise les erreurs et récompense la rapidité', () => {
  const fastPerfect = calculateScore({
    pairsFound: 8,
    totalPairs: 8,
    moves: 8,
    mistakes: 0,
    elapsedSeconds: 20,
    maxCombo: 8,
    difficulty: DIFFICULTIES[1],
    modeId: 'classique'
  });

  const slowWithErrors = calculateScore({
    pairsFound: 8,
    totalPairs: 8,
    moves: 18,
    mistakes: 10,
    elapsedSeconds: 80,
    maxCombo: 2,
    difficulty: DIFFICULTIES[1],
    modeId: 'classique'
  });

  assert.ok(fastPerfect.total > slowWithErrors.total);
  assert.equal(fastPerfect.mistakePenalty, 0);
  assert.ok(slowWithErrors.mistakePenalty > 0);
  assert.ok(fastPerfect.speedBonus > slowWithErrors.speedBonus);
});

test('Sauvegarde locale : XP, niveaux, badges, records, série quotidienne et historique', () => {
  const mock = createMemoryStorageMock();
  const storage = new GameStorage(mock);

  const res1 = storage.recordGameResult({
    modeId: 'quotidien',
    difficultyId: 'moyen',
    won: true,
    score: 2800,
    moves: 10,
    mistakes: 0,
    pairsFound: 10,
    totalPairs: 10,
    elapsedSeconds: 32,
    maxCombo: 6,
    xpEarned: 420,
    dateKey: '2026-12-23'
  });

  assert.equal(res1.isNewScoreRecord, true);
  assert.equal(res1.leveledUp, true);
  assert.ok(res1.newlyUnlockedBadges.some((b) => b.id === 'first_win'));
  assert.ok(res1.newlyUnlockedBadges.some((b) => b.id === 'flawless'));
  assert.ok(res1.newlyUnlockedBadges.some((b) => b.id === 'combo_5'));
  assert.ok(res1.newlyUnlockedBadges.some((b) => b.id === 'daily_hero'));

  // Recharger depuis le même stockage pour vérifier la persistance
  const reloaded = new GameStorage(mock);
  assert.equal(reloaded.getState().gamesWon, 1);
  assert.equal(reloaded.getState().daily.streak, 1);
  assert.equal(reloaded.getRecord('quotidien', 'moyen').bestScore, 2800);
  assert.equal(reloaded.getState().history.length, 1);
  assert.ok(computeLevelFromXp(reloaded.getState().xp).level >= 2);

  // Rejouer le même défi quotidien ne doit PAS octroyer d'XP supplémentaire
  const xpBeforeReplay = reloaded.getState().xp;
  reloaded.recordGameResult({
    modeId: 'quotidien',
    difficultyId: 'moyen',
    won: true,
    score: 2900,
    moves: 10,
    mistakes: 0,
    pairsFound: 10,
    totalPairs: 10,
    elapsedSeconds: 30,
    maxCombo: 6,
    xpEarned: 420,
    dateKey: '2026-12-23'
  });
  assert.equal(reloaded.getState().xp, xpBeforeReplay, 'Pas de double récompense XP sur le même défi quotidien');
});

test('Régression Phase 1 : Challenge progressif sans double comptage du score final et cumul des paires', () => {
  let finalSummary = null;
  let sumStageScores = 0;
  const engine = new MemoryEngine({
    onStageClear(info) {
      sumStageScores += info.stageScore;
    },
    onGameEnd(summary) {
      finalSummary = summary;
    }
  });

  engine.startGame({
    modeId: 'progressif',
    progressiveStageIndex: 0,
    rng: createSeededRng('prog-0')
  });

  // Compléter les 6 paliers successivement
  for (let stage = 0; stage < DIFFICULTIES.length; stage += 1) {
    const s = engine.getState();
    const bySymbol = new Map();
    s.cards.forEach((c, idx) => {
      if (!bySymbol.has(c.symbolId)) bySymbol.set(c.symbolId, []);
      bySymbol.get(c.symbolId).push(idx);
    });
    for (const [a, b] of bySymbol.values()) {
      engine.flipCard(a);
      engine.flipCard(b);
    }
    if (stage < DIFFICULTIES.length - 1) {
      assert.equal(engine.getState().status, 'stage_clear');
      engine.nextProgressiveStage();
    }
  }

  assert.ok(finalSummary, 'La partie progressive doit se terminer au palier 6');
  assert.equal(finalSummary.won, true);
  assert.equal(finalSummary.progressiveCleared, true);
  // Total des paires cumulées : 6 + 8 + 10 + 15 + 18 + 24 = 81
  assert.equal(finalSummary.pairsFound, 81);
  assert.equal(finalSummary.totalPairs, 81);
  // Le score final doit être exactement la somme des 6 paliers (aucun double comptage du palier 6)
  const lastStageScore = finalSummary.scoreBreakdown.total;
  assert.equal(finalSummary.score, sumStageScores + lastStageScore);
  engine.destroy();
});

test('Régression Phase 1 : Pause pendant le délai d erreur 800 ms suspend le retournement jusqu à reprise', async () => {
  let resolved = false;
  const engine = new MemoryEngine({
    onMismatchResolved() {
      resolved = true;
    }
  });
  const state = engine.startGame({
    modeId: 'classique',
    difficultyId: 'debutant',
    rng: createSeededRng('pause-mismatch')
  });

  const idx0 = 0;
  const idxDiff = state.cards.findIndex((c, i) => i !== idx0 && c.symbolId !== state.cards[idx0].symbolId);
  engine.flipCard(idx0);
  engine.flipCard(idxDiff);
  assert.equal(state.isLocked, true);

  // Mettre en pause immédiatement pendant le timer 800ms
  assert.equal(engine.pause(), true);
  await new Promise((r) => setTimeout(r, MISMATCH_DELAY_MS + 100));
  assert.equal(resolved, false, 'Le timer d erreur ne doit pas expirer pendant la pause');
  assert.equal(state.cards[idx0].isFlipped, true);

  // Reprendre : le retournement doit alors s achever
  assert.equal(engine.resume(), true);
  await new Promise((r) => setTimeout(r, MISMATCH_DELAY_MS + 100));
  assert.equal(resolved, true);
  assert.equal(state.isLocked, false);
  assert.equal(state.cards[idx0].isFlipped, false);
  engine.destroy();
});

