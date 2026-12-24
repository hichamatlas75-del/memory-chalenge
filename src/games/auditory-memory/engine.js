/**
 * MODULE 8 — MÉMOIRE AUDITIVE
 * Exercices Web Audio API :
 * 1. Reproduire une séquence de sons dans l'ordre
 * 2. Reconnaître le son différent (intrus sonore)
 * 3. Mémoriser et reproduire un rythme simple (Court / Long)
 * Inclut un mode visuel accessible (sans son obligatoire).
 */

import { MUSICAL_NOTES } from '../../audio/audio.js';
import { randInt, createSeededRng } from '../../utils/random.js';

const LEN_BY_DIFF = {
  debutant: 3,
  facile: 4,
  moyen: 4,
  difficile: 5,
  expert: 6,
  legende: 7
};

export const AUDITORY_MODES = ['sequence', 'odd_sound', 'rhythm'];

export class AuditoryMemoryEngine {
  constructor({
    difficultyId = 'facile',
    modeId = 'libre',
    exerciseType = 'auto', // auto | sequence | odd_sound | rhythm
    rounds = 5,
    seed = null
  } = {}) {
    this.difficultyId = difficultyId;
    this.modeId = modeId;
    this.exerciseType = exerciseType;
    this.rounds = rounds;
    this.rng = seed ? createSeededRng(seed) : Math.random;
    this.roundIndex = 0;
    this.correctCount = 0;
    this.mistakes = 0;
    this.streak = 0;
    this.maxStreak = 0;
    this.score = 0;
    this.responseTimesMs = [];
    this.currentRound = null;
    this.userInput = [];
    this.inputStartedAt = Date.now();
    this.prepareRound();
  }

  prepareRound() {
    const type = this.exerciseType === 'auto'
      ? AUDITORY_MODES[this.roundIndex % AUDITORY_MODES.length]
      : this.exerciseType;

    const baseLen = LEN_BY_DIFF[this.difficultyId] || 4;
    this.userInput = [];

    if (type === 'odd_sound') {
      const baseNote = randInt(0, 3, this.rng);
      const oddNote = (baseNote + randInt(1, 2, this.rng)) % 4;
      const oddPos = randInt(0, 3, this.rng);
      const seq = [baseNote, baseNote, baseNote, baseNote];
      seq[oddPos] = oddNote;
      this.currentRound = {
        round: this.roundIndex + 1,
        totalRounds: this.rounds,
        type,
        prompt: 'Écoute les 4 sons et indique lequel est différent des trois autres.',
        sequence: seq,
        expected: String(oddPos + 1),
        choices: ['1', '2', '3', '4']
      };
    } else if (type === 'rhythm') {
      const len = Math.min(6, baseLen);
      const pattern = Array.from({ length: len }, () => (this.rng() < 0.55 ? 'C' : 'L'));
      if (!pattern.includes('L')) pattern[len - 1] = 'L';
      this.currentRound = {
        round: this.roundIndex + 1,
        totalRounds: this.rounds,
        type,
        prompt: `Écoute le rythme (${len} temps) puis reproduis-le avec Court (•) et Long (—).`,
        pattern,
        expected: pattern.join('')
      };
    } else {
      const padCount = 4;
      const seq = Array.from({ length: baseLen }, () => randInt(0, padCount - 1, this.rng));
      this.currentRound = {
        round: this.roundIndex + 1,
        totalRounds: this.rounds,
        type: 'sequence',
        prompt: `Écoute la séquence de ${baseLen} notes et reproduis-la dans le même ordre.`,
        notes: MUSICAL_NOTES.slice(0, padCount),
        sequence: seq,
        expected: seq.join(',')
      };
    }

    return this.currentRound;
  }

  markInputStart(now = Date.now()) {
    this.inputStartedAt = now;
  }

  submitAnswer(answer, now = Date.now()) {
    const r = this.currentRound;
    const responseMs = Math.max(100, now - this.inputStartedAt);
    this.responseTimesMs.push(responseMs);

    const normalized = Array.isArray(answer)
      ? (r.type === 'rhythm' ? answer.join('') : answer.join(','))
      : String(answer);
    const isCorrect = normalized === r.expected;
    this.roundIndex += 1;

    if (isCorrect) {
      this.correctCount += 1;
      this.streak += 1;
      this.maxStreak = Math.max(this.maxStreak, this.streak);
      this.score += 170 + this.streak * 30;
    } else {
      this.mistakes += 1;
      this.streak = 0;
    }

    const finished = this.roundIndex >= this.rounds;
    return {
      isCorrect,
      expected: r.expected,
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
      disciplineId: 'auditory-memory',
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
