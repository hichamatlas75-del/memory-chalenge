/**
 * MODULE 4 — MÉMOIRE DES COULEURS
 * Séquences lumineuses progressives (4 couleurs de base, jusqu'à 6 aux niveaux élevés),
 * mode visuel uniquement ou audio + visuel.
 */

import { randInt, createSeededRng } from '../../utils/random.js';

export const COLOR_PADS = [
  { id: 'blue', label: 'Bleu', hex: '#3978E8', soft: '#DBEAFE', noteIndex: 0 },
  { id: 'teal', label: 'Turquoise', hex: '#22B8A7', soft: '#CCFBF1', noteIndex: 1 },
  { id: 'orange', label: 'Orange', hex: '#F5A742', soft: '#FEF3C7', noteIndex: 3 },
  { id: 'violet', label: 'Violet', hex: '#8064D8', soft: '#EDE9FE', noteIndex: 2 },
  { id: 'coral', label: 'Corail', hex: '#E11D48', soft: '#FFE4E6', noteIndex: 4 },
  { id: 'emerald', label: 'Émeraude', hex: '#10B981', soft: '#D1FAE5', noteIndex: 5 }
];

const CONFIG_BY_DIFFICULTY = {
  debutant: { padCount: 4, startLen: 3, targetRounds: 5, stepMs: 650 },
  facile: { padCount: 4, startLen: 3, targetRounds: 6, stepMs: 580 },
  moyen: { padCount: 4, startLen: 4, targetRounds: 7, stepMs: 500 },
  difficile: { padCount: 5, startLen: 4, targetRounds: 8, stepMs: 450 },
  expert: { padCount: 6, startLen: 5, targetRounds: 9, stepMs: 400 },
  legende: { padCount: 6, startLen: 5, targetRounds: 10, stepMs: 360 }
};

export class ColorMemoryEngine {
  constructor({
    difficultyId = 'facile',
    modeId = 'libre',
    audioVisual = true,
    seed = null
  } = {}) {
    this.difficultyId = difficultyId;
    this.modeId = modeId;
    this.audioVisual = audioVisual;
    this.rng = seed ? createSeededRng(seed) : Math.random;
    this.cfg = CONFIG_BY_DIFFICULTY[difficultyId] || CONFIG_BY_DIFFICULTY.facile;
    this.pads = COLOR_PADS.slice(0, this.cfg.padCount);
    this.sequence = [];
    this.inputIndex = 0;
    this.round = 0;
    this.correctCount = 0;
    this.mistakes = 0;
    this.streak = 0;
    this.maxStreak = 0;
    this.score = 0;
    this.lives = modeId === 'detente' ? 99 : 3;
    this.responseTimesMs = [];
    this.turnStartedAt = Date.now();
    this._initSequence();
  }

  _initSequence() {
    this.sequence = [];
    for (let i = 0; i < this.cfg.startLen; i += 1) {
      this.sequence.push(randInt(0, this.pads.length - 1, this.rng));
    }
    this.inputIndex = 0;
    this.round = 1;
  }

  markInputStart(now = Date.now()) {
    this.turnStartedAt = now;
  }

  pressPad(padIndex, now = Date.now()) {
    const expected = this.sequence[this.inputIndex];
    const isCorrect = padIndex === expected;

    if (!isCorrect) {
      this.mistakes += 1;
      this.streak = 0;
      this.lives = Math.max(0, this.lives - 1);
      this.inputIndex = 0;
      const finished = this.lives <= 0;
      return {
        isCorrect: false,
        roundComplete: false,
        finished,
        won: false,
        expectedPad: expected,
        lives: this.lives,
        score: this.score
      };
    }

    this.inputIndex += 1;
    const roundComplete = this.inputIndex >= this.sequence.length;
    if (roundComplete) {
      this.correctCount += 1;
      this.streak += 1;
      this.maxStreak = Math.max(this.maxStreak, this.streak);
      this.responseTimesMs.push(Math.max(150, now - this.turnStartedAt));
      this.score += this.sequence.length * 90 + this.streak * 35;

      const finished = this.round >= this.cfg.targetRounds;
      if (!finished) {
        this.round += 1;
        this.sequence.push(randInt(0, this.pads.length - 1, this.rng));
        this.inputIndex = 0;
      }

      return {
        isCorrect: true,
        roundComplete: true,
        finished,
        won: finished,
        score: this.score,
        nextLength: this.sequence.length
      };
    }

    return {
      isCorrect: true,
      roundComplete: false,
      finished: false,
      progress: this.inputIndex,
      total: this.sequence.length,
      score: this.score
    };
  }

  getSummary(elapsedSeconds) {
    const total = this.correctCount + this.mistakes;
    const avgResponseMs = this.responseTimesMs.length
      ? Math.round(this.responseTimesMs.reduce((a, b) => a + b, 0) / this.responseTimesMs.length)
      : 0;
    return {
      disciplineId: 'color-memory',
      modeId: this.modeId,
      difficultyId: this.difficultyId,
      won: this.lives > 0 && this.correctCount >= Math.ceil(this.cfg.targetRounds * 0.6),
      score: this.score,
      correctCount: this.correctCount,
      totalCount: Math.max(total, 1),
      mistakes: this.mistakes,
      elapsedSeconds,
      avgResponseMs,
      maxCombo: this.maxStreak
    };
  }
}
