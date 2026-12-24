/**
 * MODULE 3 — MÉMOIRE DES CHIFFRES
 * Séquences de 3 à 12 chiffres, variantes : normal, inversé, répétition (cumulatif),
 * mode chronométré ou sans limite de temps.
 */

import { randInt, createSeededRng } from '../../utils/random.js';

export const NUMBER_LENGTHS = {
  debutant: [3, 3, 4, 4, 5],
  facile: [4, 4, 5, 5, 6],
  moyen: [5, 6, 6, 7, 8],
  difficile: [6, 7, 8, 8, 9],
  expert: [8, 9, 9, 10, 10],
  legende: [9, 10, 11, 12, 12]
};

export function generateDigitSequence(length, rng = Math.random) {
  let seq = '';
  for (let i = 0; i < length; i += 1) {
    // Éviter 3 chiffres identiques consécutifs
    let digit = String(randInt(0, 9, rng));
    if (i >= 2 && seq[i - 1] === digit && seq[i - 2] === digit) {
      digit = String((Number(digit) + 1) % 10);
    }
    seq += digit;
  }
  return seq;
}

export class NumberMemoryEngine {
  constructor({
    difficultyId = 'facile',
    modeId = 'libre',
    variant = 'normal', // normal | inverse | repetition
    rounds = 5,
    seed = null
  } = {}) {
    this.difficultyId = difficultyId;
    this.modeId = modeId;
    this.variant = variant;
    this.rng = seed ? createSeededRng(seed) : Math.random;
    this.lengths = (NUMBER_LENGTHS[difficultyId] || NUMBER_LENGTHS.facile).slice(0, rounds);
    this.rounds = this.lengths.length;
    this.roundIndex = 0;
    this.correctCount = 0;
    this.mistakes = 0;
    this.streak = 0;
    this.maxStreak = 0;
    this.score = 0;
    this.responseTimesMs = [];
    this.baseSequence = '';
    this.currentSequence = '';
    this.inputStartedAt = Date.now();
    this.prepareRound();
  }

  prepareRound() {
    const targetLen = this.lengths[Math.min(this.roundIndex, this.lengths.length - 1)];
    if (this.variant === 'repetition' && this.baseSequence.length > 0) {
      while (this.baseSequence.length < targetLen) {
        this.baseSequence += String(randInt(0, 9, this.rng));
      }
      if (this.baseSequence.length === targetLen && this.roundIndex > 0) {
        this.baseSequence += String(randInt(0, 9, this.rng));
      }
      this.currentSequence = this.baseSequence;
    } else {
      this.currentSequence = generateDigitSequence(targetLen, this.rng);
      if (this.variant === 'repetition') {
        this.baseSequence = this.currentSequence;
      }
    }
    const displayMs = Math.min(6000, Math.max(1800, this.currentSequence.length * 520));
    return {
      round: this.roundIndex + 1,
      totalRounds: this.rounds,
      sequence: this.currentSequence,
      displayMs,
      variant: this.variant
    };
  }

  markInputStart(now = Date.now()) {
    this.inputStartedAt = now;
  }

  getExpectedAnswer() {
    if (this.variant === 'inverse') {
      return this.currentSequence.split('').reverse().join('');
    }
    return this.currentSequence;
  }

  submitAnswer(rawInput, now = Date.now()) {
    const cleaned = String(rawInput || '').replace(/\s+/g, '');
    const expected = this.getExpectedAnswer();
    const isCorrect = cleaned === expected;
    const responseMs = Math.max(100, now - this.inputStartedAt);
    this.responseTimesMs.push(responseMs);
    this.roundIndex += 1;

    if (isCorrect) {
      this.correctCount += 1;
      this.streak += 1;
      this.maxStreak = Math.max(this.maxStreak, this.streak);
      const variantBonus = this.variant === 'inverse' ? 1.35 : (this.variant === 'repetition' ? 1.2 : 1.0);
      this.score += Math.round((this.currentSequence.length * 75 + this.streak * 25) * variantBonus);
    } else {
      this.mistakes += 1;
      this.streak = 0;
    }

    const finished = this.roundIndex >= this.rounds;
    return {
      isCorrect,
      shown: this.currentSequence,
      expected,
      given: cleaned,
      finished,
      score: this.score,
      streak: this.streak
    };
  }

  getSummary(elapsedSeconds) {
    const total = this.correctCount + this.mistakes;
    const avgResponseMs = this.responseTimesMs.length
      ? Math.round(this.responseTimesMs.reduce((a, b) => a + b, 0) / this.responseTimesMs.length)
      : 0;
    return {
      disciplineId: 'number-memory',
      modeId: this.modeId,
      difficultyId: this.difficultyId,
      won: total > 0 && (this.correctCount / total) >= 0.6,
      score: this.score,
      correctCount: this.correctCount,
      totalCount: total,
      mistakes: this.mistakes,
      elapsedSeconds,
      avgResponseMs,
      maxCombo: this.maxStreak
    };
  }
}
