/**
 * MEMORY CHALLENGE — Moteur de Mémoire Visuelle (indépendant du DOM)
 * Gère : génération de deck, mélange, retournement 2 cartes, verrouillage 800 ms,
 * 6 difficultés, modes (Classique, Détente, Chrono, Progressif, Extrême, Quotidien),
 * chronomètre, pause/reprise étanche et calcul complet du score.
 */

import {
  DIFFICULTIES,
  DIFFICULTY_MAP,
  MODE_MAP,
  CARD_SYMBOLS,
  MISMATCH_DELAY_MS
} from './config.js';
import {
  createSeededRng,
  shuffleArray,
  getLocalDateKey,
  getDailyDifficultyId
} from './prng.js';

/**
 * Construit un deck de (pairs * 2) cartes mélangées aléatoirement (ou de façon déterministe via rng).
 * Garantit qu'il y a exactement 2 cartes par symbole sélectionné, sans doublon incorrect.
 */
export function buildDeck(pairs, rng = Math.random) {
  if (pairs < 1 || pairs > CARD_SYMBOLS.length) {
    throw new Error(`Nombre de paires invalide : ${pairs}`);
  }

  const chosenSymbols = shuffleArray(CARD_SYMBOLS, rng).slice(0, pairs);
  const rawCards = [];

  chosenSymbols.forEach((symbol, pairIdx) => {
    rawCards.push({
      uid: `c-${pairIdx}-a`,
      symbolId: symbol.id,
      name: symbol.name,
      color: symbol.color,
      svg: symbol.svg,
      isFlipped: false,
      isMatched: false,
      isMismatched: false
    });
    rawCards.push({
      uid: `c-${pairIdx}-b`,
      symbolId: symbol.id,
      name: symbol.name,
      color: symbol.color,
      svg: symbol.svg,
      isFlipped: false,
      isMatched: false,
      isMismatched: false
    });
  });

  return shuffleArray(rawCards, rng).map((card, index) => ({
    ...card,
    index
  }));
}

/**
 * Formule de calcul du score détaillé :
 * équilibre précision et rapidité (ne sur-récompense pas la vitesse au détriment de la précision).
 */
export function calculateScore({
  pairsFound,
  totalPairs,
  moves,
  mistakes,
  elapsedSeconds,
  maxCombo,
  difficulty,
  modeId,
  remainingSeconds = 0
}) {
  const basePoints = pairsFound * 150;
  const comboBonus = Math.max(0, maxCombo - 1) * 75;

  const efficiencyRatio = moves > 0 ? Math.min(1, pairsFound / moves) : 0;
  const efficiencyBonus = Math.round(efficiencyRatio * pairsFound * 95);

  let speedBonus = 0;
  if (modeId !== 'detente') {
    const target = difficulty ? difficulty.targetSeconds : totalPairs * 5;
    const speedRatio = elapsedSeconds > 0
      ? Math.max(0, (target - elapsedSeconds) / target)
      : 0;
    speedBonus = Math.round(speedRatio * totalPairs * 65);
    if (modeId === 'chrono' && remainingSeconds > 0) {
      speedBonus += Math.round(remainingSeconds * 10);
    }
  }

  const penaltyPerMistake = modeId === 'extreme' ? 75 : (modeId === 'detente' ? 0 : 35);
  const mistakePenalty = mistakes * penaltyPerMistake;

  const rawTotal = basePoints + comboBonus + efficiencyBonus + speedBonus - mistakePenalty;
  const total = Math.max(0, Math.round(rawTotal));

  return {
    basePoints,
    comboBonus,
    efficiencyBonus,
    speedBonus,
    mistakePenalty,
    total
  };
}

/**
 * Calcule l'XP gagnée à l'issue d'une partie.
 */
export function calculateXp({ won, pairsFound, score, difficulty, modeId }) {
  const mode = MODE_MAP[modeId] || { xpBonus: 1.0 };
  const diffMult = difficulty ? difficulty.xpMultiplier : 1;
  const baseXp = pairsFound * 12 + Math.floor(score / 50);
  const completionBonus = won ? 80 : 15;
  return Math.round((baseXp + completionBonus) * diffMult * (mode.xpBonus || 1.0));
}

export class MemoryEngine {
  constructor(callbacks = {}) {
    this.callbacks = callbacks;
    this.mismatchTimer = null;
    this.pendingMismatch = null;
    this.previewTimer = null;
    this.tickTimer = null;
    this.lastTickAt = null;
    this.state = this._createEmptyState();
  }

  _createEmptyState() {
    return {
      status: 'idle', // idle | preview | playing | paused | stage_clear | won | lost
      modeId: 'classique',
      difficultyId: 'facile',
      difficulty: DIFFICULTY_MAP.facile,
      progressiveStageIndex: 0,
      cumulativeScore: 0,
      cumulativeMoves: 0,
      cumulativeMistakes: 0,
      cumulativeTime: 0,
      cumulativePairsFound: 0,
      cumulativeTotalPairs: 0,
      dailyDateKey: null,
      cards: [],
      flippedIndices: [],
      isLocked: false,
      moves: 0,
      mistakes: 0,
      pairsFound: 0,
      totalPairs: 8,
      combo: 0,
      maxCombo: 0,
      score: 0,
      scoreBreakdown: null,
      elapsedMs: 0,
      remainingMs: 0,
      lives: null,
      maxLives: null,
      started: false
    };
  }

  getState() {
    return this.state;
  }

  _emit(eventName, payload) {
    if (typeof this.callbacks[eventName] === 'function') {
      this.callbacks[eventName](payload, this.state);
    }
    if (typeof this.callbacks.onStateChange === 'function') {
      this.callbacks.onStateChange(this.state, eventName, payload);
    }
  }

  _clearTimers() {
    if (this.mismatchTimer) {
      clearTimeout(this.mismatchTimer);
      this.mismatchTimer = null;
    }
    this.pendingMismatch = null;
    if (this.previewTimer) {
      clearTimeout(this.previewTimer);
      this.previewTimer = null;
    }
    if (this.tickTimer) {
      clearInterval(this.tickTimer);
      this.tickTimer = null;
    }
    this.lastTickAt = null;
  }

  /**
   * Démarre une nouvelle partie selon le mode et la difficulté choisis.
   */
  startGame({
    modeId = 'classique',
    difficultyId = 'facile',
    progressiveStageIndex = 0,
    carryOver = null,
    dailyDateKey = getLocalDateKey(),
    rng = null
  } = {}) {
    this._clearTimers();

    let resolvedDifficultyId = difficultyId;
    let effectiveRng = rng || Math.random;

    if (modeId === 'progressif') {
      const stage = DIFFICULTIES[progressiveStageIndex] || DIFFICULTIES[0];
      resolvedDifficultyId = stage.id;
    } else if (modeId === 'quotidien') {
      resolvedDifficultyId = getDailyDifficultyId(dailyDateKey);
      effectiveRng = rng || createSeededRng(`hicham-memory-daily-${dailyDateKey}`);
    }

    const difficulty = DIFFICULTY_MAP[resolvedDifficultyId] || DIFFICULTY_MAP.facile;
    const deck = buildDeck(difficulty.pairs, effectiveRng);

    const isExtreme = modeId === 'extreme';
    const isChrono = modeId === 'chrono';

    this.state = {
      status: isExtreme ? 'preview' : 'playing',
      modeId,
      difficultyId: difficulty.id,
      difficulty,
      progressiveStageIndex: modeId === 'progressif' ? progressiveStageIndex : 0,
      cumulativeScore: carryOver ? carryOver.cumulativeScore : 0,
      cumulativeMoves: carryOver ? carryOver.cumulativeMoves : 0,
      cumulativeMistakes: carryOver ? carryOver.cumulativeMistakes : 0,
      cumulativeTime: carryOver ? carryOver.cumulativeTime : 0,
      cumulativePairsFound: carryOver ? carryOver.cumulativePairsFound : 0,
      cumulativeTotalPairs: carryOver ? carryOver.cumulativeTotalPairs : 0,
      dailyDateKey: modeId === 'quotidien' ? dailyDateKey : null,
      cards: deck,
      flippedIndices: [],
      isLocked: isExtreme,
      moves: 0,
      mistakes: 0,
      pairsFound: 0,
      totalPairs: difficulty.pairs,
      combo: 0,
      maxCombo: 0,
      score: carryOver ? carryOver.cumulativeScore : 0,
      scoreBreakdown: null,
      elapsedMs: 0,
      remainingMs: isChrono ? difficulty.chronoSeconds * 1000 : 0,
      lives: isExtreme ? difficulty.extremeLives : null,
      maxLives: isExtreme ? difficulty.extremeLives : null,
      started: false
    };

    if (isExtreme) {
      this.state.cards.forEach((c) => {
        c.isFlipped = true;
      });
      this._emit('onGameStart', { previewMs: difficulty.extremePreviewMs });
      this.previewTimer = setTimeout(() => {
        this.previewTimer = null;
        if (this.state.status !== 'preview') return;
        this.state.cards.forEach((c) => {
          c.isFlipped = false;
        });
        this.state.status = 'playing';
        this.state.isLocked = false;
        this._emit('onPreviewEnd', {});
      }, difficulty.extremePreviewMs);
    } else {
      this._emit('onGameStart', {});
    }

    return this.state;
  }

  /**
   * Passe au niveau suivant dans le mode Challenge progressif.
   */
  nextProgressiveStage() {
    if (this.state.modeId !== 'progressif') return null;
    const nextIdx = this.state.progressiveStageIndex + 1;
    if (nextIdx >= DIFFICULTIES.length) return null;

    return this.startGame({
      modeId: 'progressif',
      progressiveStageIndex: nextIdx,
      carryOver: {
        cumulativeScore: this.state.cumulativeScore,
        cumulativeMoves: this.state.cumulativeMoves,
        cumulativeMistakes: this.state.cumulativeMistakes,
        cumulativeTime: this.state.cumulativeTime,
        cumulativePairsFound: this.state.cumulativePairsFound,
        cumulativeTotalPairs: this.state.cumulativeTotalPairs
      }
    });
  }

  _startClock() {
    if (this.tickTimer) return;
    this.lastTickAt = Date.now();
    this.tickTimer = setInterval(() => {
      this.tick(Date.now());
    }, 100);
  }

  tick(now = Date.now()) {
    if (this.state.status !== 'playing' || !this.state.started) return;
    if (this.lastTickAt === null) {
      this.lastTickAt = now;
      return;
    }

    const delta = Math.max(0, now - this.lastTickAt);
    this.lastTickAt = now;
    this.state.elapsedMs += delta;

    if (this.state.modeId === 'chrono') {
      this.state.remainingMs = Math.max(0, this.state.remainingMs - delta);
      if (this.state.remainingMs <= 0) {
        this._finishGame(false, 'timeout');
        return;
      }
    }

    this._refreshLiveScore();
    this._emit('onTick', {
      elapsedMs: this.state.elapsedMs,
      remainingMs: this.state.remainingMs
    });
  }

  flipCard(index) {
    const s = this.state;
    if (s.status !== 'playing') return { accepted: false, reason: 'not_playing' };
    if (s.isLocked) return { accepted: false, reason: 'locked' };
    if (s.flippedIndices.length >= 2) return { accepted: false, reason: 'two_already_open' };

    const card = s.cards[index];
    if (!card) return { accepted: false, reason: 'invalid_index' };
    if (card.isMatched) return { accepted: false, reason: 'already_matched' };
    if (card.isFlipped) return { accepted: false, reason: 'already_flipped' };

    if (!s.started) {
      s.started = true;
      this._startClock();
    }

    card.isFlipped = true;
    card.isMismatched = false;
    s.flippedIndices.push(index);
    this._emit('onCardFlip', { index, card });

    if (s.flippedIndices.length === 2) {
      this._evaluatePair();
    }

    return { accepted: true };
  }

  _scheduleMismatchResolution(firstIdx, secondIdx, delayMs) {
    this.pendingMismatch = {
      firstIdx,
      secondIdx,
      startedAt: Date.now(),
      remainingMs: delayMs
    };

    this.mismatchTimer = setTimeout(() => {
      this.mismatchTimer = null;
      const pending = this.pendingMismatch;
      this.pendingMismatch = null;
      if (!pending || this.state.status !== 'playing') return;

      const s = this.state;
      const first = s.cards[pending.firstIdx];
      const second = s.cards[pending.secondIdx];
      if (first) {
        first.isFlipped = false;
        first.isMismatched = false;
      }
      if (second) {
        second.isFlipped = false;
        second.isMismatched = false;
      }
      s.flippedIndices = [];
      s.isLocked = false;

      if (s.modeId === 'extreme' && s.lives === 0) {
        this._finishGame(false, 'no_lives');
        return;
      }

      this._emit('onMismatchResolved', { indices: [pending.firstIdx, pending.secondIdx] });
    }, delayMs);
  }

  _evaluatePair() {
    const s = this.state;
    const [firstIdx, secondIdx] = s.flippedIndices;
    const first = s.cards[firstIdx];
    const second = s.cards[secondIdx];

    s.moves += 1;

    if (first.symbolId === second.symbolId) {
      first.isMatched = true;
      second.isMatched = true;
      s.flippedIndices = [];
      s.pairsFound += 1;
      s.combo += 1;
      s.maxCombo = Math.max(s.maxCombo, s.combo);

      if (s.modeId === 'chrono') {
        s.remainingMs += 2000;
      }

      this._refreshLiveScore();
      this._emit('onMatch', {
        indices: [firstIdx, secondIdx],
        combo: s.combo,
        pairsFound: s.pairsFound,
        totalPairs: s.totalPairs
      });

      if (s.pairsFound >= s.totalPairs) {
        this._handleBoardComplete();
      }
    } else {
      s.isLocked = true;
      s.mistakes += 1;
      s.combo = 0;
      first.isMismatched = true;
      second.isMismatched = true;

      if (s.modeId === 'extreme' && typeof s.lives === 'number') {
        s.lives = Math.max(0, s.lives - 1);
      }

      this._refreshLiveScore();
      this._emit('onMismatch', {
        indices: [firstIdx, secondIdx],
        lives: s.lives
      });

      this._scheduleMismatchResolution(firstIdx, secondIdx, MISMATCH_DELAY_MS);
    }
  }

  _refreshLiveScore() {
    const s = this.state;
    const breakdown = calculateScore({
      pairsFound: s.pairsFound,
      totalPairs: s.totalPairs,
      moves: s.moves,
      mistakes: s.mistakes,
      elapsedSeconds: s.elapsedMs / 1000,
      maxCombo: s.maxCombo,
      difficulty: s.difficulty,
      modeId: s.modeId,
      remainingSeconds: s.remainingMs / 1000
    });
    s.scoreBreakdown = breakdown;
    s.score = (s.modeId === 'progressif' ? s.cumulativeScore : 0) + breakdown.total;
  }

  _handleBoardComplete() {
    const s = this.state;
    this._clearTimers();
    this._refreshLiveScore();

    if (s.modeId === 'progressif') {
      const stageScore = s.scoreBreakdown ? s.scoreBreakdown.total : 0;
      s.cumulativeScore += stageScore;
      s.cumulativeMoves += s.moves;
      s.cumulativeMistakes += s.mistakes;
      s.cumulativeTime += s.elapsedMs / 1000;
      s.cumulativePairsFound += s.pairsFound;
      s.cumulativeTotalPairs += s.totalPairs;
      s.score = s.cumulativeScore;

      const isFinalStage = s.progressiveStageIndex >= DIFFICULTIES.length - 1;
      if (!isFinalStage) {
        s.status = 'stage_clear';
        this._emit('onStageClear', {
          stageIndex: s.progressiveStageIndex,
          nextStage: DIFFICULTIES[s.progressiveStageIndex + 1],
          stageScore,
          cumulativeScore: s.cumulativeScore
        });
        return;
      }

      // Dernier palier complété : ne pas recalculer _refreshLiveScore pour éviter le double comptage
      this._finishGame(true, 'completed', { alreadyAccumulated: true });
      return;
    }

    this._finishGame(true, 'completed');
  }

  _finishGame(won, reason, { alreadyAccumulated = false } = {}) {
    const s = this.state;
    this._clearTimers();
    if (!alreadyAccumulated) {
      this._refreshLiveScore();
    } else {
      s.score = s.cumulativeScore;
    }
    s.status = won ? 'won' : 'lost';
    s.isLocked = true;

    const totalElapsed = s.modeId === 'progressif' && alreadyAccumulated
      ? s.cumulativeTime
      : (s.modeId === 'progressif' ? s.cumulativeTime + s.elapsedMs / 1000 : s.elapsedMs / 1000);
    const totalMoves = s.modeId === 'progressif' && alreadyAccumulated
      ? s.cumulativeMoves
      : (s.modeId === 'progressif' ? s.cumulativeMoves + s.moves : s.moves);
    const totalMistakes = s.modeId === 'progressif' && alreadyAccumulated
      ? s.cumulativeMistakes
      : (s.modeId === 'progressif' ? s.cumulativeMistakes + s.mistakes : s.mistakes);
    const totalPairsFound = s.modeId === 'progressif' && alreadyAccumulated
      ? s.cumulativePairsFound
      : (s.modeId === 'progressif' ? s.cumulativePairsFound + s.pairsFound : s.pairsFound);
    const totalPairsTarget = s.modeId === 'progressif' && alreadyAccumulated
      ? s.cumulativeTotalPairs
      : (s.modeId === 'progressif' ? s.cumulativeTotalPairs + s.totalPairs : s.totalPairs);

    const xpEarned = calculateXp({
      won,
      pairsFound: totalPairsFound,
      score: s.score,
      difficulty: s.difficulty,
      modeId: s.modeId
    });

    const summary = {
      won,
      reason,
      disciplineId: 'visual-memory',
      modeId: s.modeId,
      difficultyId: s.difficultyId,
      score: s.score,
      scoreBreakdown: s.scoreBreakdown,
      moves: totalMoves,
      mistakes: totalMistakes,
      correctCount: totalPairsFound,
      totalCount: totalPairsTarget,
      pairsFound: totalPairsFound,
      totalPairs: totalPairsTarget,
      elapsedSeconds: totalElapsed,
      avgResponseMs: totalMoves > 0 ? Math.round((totalElapsed * 1000) / totalMoves) : 0,
      maxCombo: s.maxCombo,
      xpEarned,
      progressiveCleared:
        s.modeId === 'progressif' && won && s.progressiveStageIndex === DIFFICULTIES.length - 1,
      dateKey: s.dailyDateKey || getLocalDateKey()
    };

    this._emit('onGameEnd', summary);
  }

  /**
   * Met la partie en pause : gèle le chronomètre ET suspend tout timer d'erreur en cours.
   */
  pause() {
    if (this.state.status !== 'playing') return false;
    this.tick(Date.now());
    if (this.tickTimer) {
      clearInterval(this.tickTimer);
      this.tickTimer = null;
    }
    this.lastTickAt = null;

    if (this.mismatchTimer && this.pendingMismatch) {
      clearTimeout(this.mismatchTimer);
      this.mismatchTimer = null;
      const elapsed = Date.now() - this.pendingMismatch.startedAt;
      this.pendingMismatch.remainingMs = Math.max(60, this.pendingMismatch.remainingMs - elapsed);
    }

    this.state.status = 'paused';
    this._emit('onPause', {});
    return true;
  }

  /**
   * Reprend une partie mise en pause (reprend aussi le timer d'erreur suspendu le cas échéant).
   */
  resume() {
    if (this.state.status !== 'paused') return false;
    this.state.status = 'playing';
    if (this.state.started) {
      this._startClock();
    }
    if (this.pendingMismatch) {
      const { firstIdx, secondIdx, remainingMs } = this.pendingMismatch;
      this._scheduleMismatchResolution(firstIdx, secondIdx, remainingMs);
    }
    this._emit('onResume', {});
    return true;
  }

  togglePause() {
    if (this.state.status === 'playing') return this.pause();
    if (this.state.status === 'paused') return this.resume();
    return false;
  }

  destroy() {
    this._clearTimers();
  }
}
