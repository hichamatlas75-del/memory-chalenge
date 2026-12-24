/**
 * MODULE 7 — ATTENTION ET CONCENTRATION
 * 7 types d'exercices de vigilance progressive :
 * symbole différent, comptage, cible unique, doublon, comparaison de séquences,
 * changement entre deux grilles et repérage rapide.
 */

import { randInt, pickUnique, shuffleArray, createSeededRng } from '../../utils/random.js';

const GLYPHS = ['◆', '▲', '●', '■', '★', '✦', '✚', '❖', '⬟', '⬢', '☀', '☾'];
const SIMILAR_PAIRS = [
  ['●', '◎'],
  ['■', '▣'],
  ['▲', '△'],
  ['◆', '◇'],
  ['★', '☆'],
  ['✚', '✕']
];

const GRID_SIZE_BY_DIFF = {
  debutant: 3,
  facile: 4,
  moyen: 4,
  difficile: 5,
  expert: 5,
  legende: 6
};

export const ATTENTION_TYPES = [
  'odd_one',
  'count_target',
  'find_target',
  'find_duplicate',
  'compare_sequences',
  'spot_change',
  'grid_locate'
];

export function generateAttentionTask(difficultyId = 'facile', rng = Math.random, forcedType = null) {
  const type = forcedType || ATTENTION_TYPES[randInt(0, ATTENTION_TYPES.length - 1, rng)];
  const size = GRID_SIZE_BY_DIFF[difficultyId] || 4;
  const totalCells = size * size;

  switch (type) {
    case 'odd_one': {
      const [base, odd] = SIMILAR_PAIRS[randInt(0, SIMILAR_PAIRS.length - 1, rng)];
      const oddIndex = randInt(0, totalCells - 1, rng);
      const cells = Array.from({ length: totalCells }, (_, i) => (i === oddIndex ? odd : base));
      return {
        type,
        interaction: 'grid',
        size,
        cells,
        prompt: 'Clique sur le symbole différent dans la grille.',
        answerIndex: oddIndex,
        answerLabel: `Case ${oddIndex + 1} (${odd})`
      };
    }

    case 'count_target': {
      const [target, ...others] = pickUnique(GLYPHS, 4, rng);
      const count = randInt(3, Math.min(8, totalCells - 3), rng);
      const cells = [];
      for (let i = 0; i < count; i += 1) cells.push(target);
      for (let i = count; i < totalCells; i += 1) {
        cells.push(others[randInt(0, others.length - 1, rng)]);
      }
      const shuffled = shuffleArray(cells, rng);
      const opts = Array.from(new Set([count, count + 1, Math.max(1, count - 1), count + 2]));
      while (opts.length < 4) opts.push(count + opts.length + 1);
      return {
        type,
        interaction: 'choice',
        size,
        cells: shuffled,
        prompt: `Combien de fois apparaît le symbole « ${target} » ?`,
        choices: shuffleArray(opts.map(String), rng),
        answer: String(count),
        answerLabel: `${count} fois`
      };
    }

    case 'find_target':
    case 'grid_locate': {
      const [target, ...pool] = pickUnique(GLYPHS, 6, rng);
      const targetIndex = randInt(0, totalCells - 1, rng);
      const cells = Array.from({ length: totalCells }, (_, i) =>
        i === targetIndex ? target : pool[randInt(0, pool.length - 1, rng)]
      );
      return {
        type,
        interaction: 'grid',
        size,
        cells,
        prompt: `Repère et clique sur la cible unique « ${target} ».`,
        answerIndex: targetIndex,
        answerLabel: `Case ${targetIndex + 1} (${target})`
      };
    }

    case 'find_duplicate': {
      const subsetCount = Math.min(8, GLYPHS.length - 1);
      const picked = pickUnique(GLYPHS, subsetCount, rng);
      const dup = picked[0];
      const items = shuffleArray([...picked, dup], rng);
      const distractors = picked.slice(1, 4);
      return {
        type,
        interaction: 'choice',
        size: 3,
        cells: items,
        prompt: 'Quel symbole apparaît EN DOUBLE dans la grille ?',
        choices: shuffleArray([dup, ...distractors], rng),
        answer: dup,
        answerLabel: dup
      };
    }

    case 'spot_change': {
      const rowSize = 6;
      const before = pickUnique(GLYPHS, rowSize, rng);
      const changedIdx = randInt(0, rowSize - 1, rng);
      const replacement = GLYPHS.find((g) => !before.includes(g)) || '❖';
      const after = before.slice();
      after[changedIdx] = replacement;
      return {
        type,
        interaction: 'choice',
        compareRows: [before, after],
        prompt: 'Quelle position (1 à 6) a changé entre la ligne A et la ligne B ?',
        choices: shuffleArray(
          Array.from(new Set([
            changedIdx + 1,
            ((changedIdx + 1) % rowSize) + 1,
            ((changedIdx + 2) % rowSize) + 1,
            ((changedIdx + 3) % rowSize) + 1
          ])).map(String),
          rng
        ),
        answer: String(changedIdx + 1),
        answerLabel: `Position ${changedIdx + 1} (${before[changedIdx]} → ${replacement})`
      };
    }

    case 'compare_sequences':
    default: {
      const len = size + 2;
      const seqA = Array.from({ length: len }, () => GLYPHS[randInt(0, 5, rng)]);
      const same = rng() < 0.5;
      const seqB = seqA.slice();
      if (!same) {
        const pos = randInt(0, len - 1, rng);
        seqB[pos] = GLYPHS[(GLYPHS.indexOf(seqB[pos]) + 1) % 6];
      }
      return {
        type: 'compare_sequences',
        interaction: 'choice',
        compareRows: [seqA, seqB],
        prompt: 'Ces deux séquences sont-elles strictement identiques ?',
        choices: ['Identiques', 'Différentes'],
        answer: same ? 'Identiques' : 'Différentes',
        answerLabel: same ? 'Identiques' : 'Différentes'
      };
    }
  }
}

export class AttentionEngine {
  constructor({ difficultyId = 'facile', modeId = 'libre', taskCount = 8, seed = null } = {}) {
    this.difficultyId = difficultyId;
    this.modeId = modeId;
    this.taskCount = modeId === 'chrono' ? 999 : taskCount;
    this.rng = seed ? createSeededRng(seed) : Math.random;
    this.index = 0;
    this.correctCount = 0;
    this.mistakes = 0;
    this.streak = 0;
    this.maxStreak = 0;
    this.score = 0;
    this.responseTimesMs = [];
    this.currentTask = null;
    this.taskStartedAt = Date.now();
    this.nextTask();
  }

  nextTask() {
    const forced = ATTENTION_TYPES[this.index % ATTENTION_TYPES.length];
    this.currentTask = generateAttentionTask(this.difficultyId, this.rng, forced);
    this.taskStartedAt = Date.now();
    return this.currentTask;
  }

  submitAnswer(value, now = Date.now()) {
    const t = this.currentTask;
    const responseMs = Math.max(100, now - this.taskStartedAt);
    this.responseTimesMs.push(responseMs);

    const isCorrect = t.interaction === 'grid'
      ? Number(value) === t.answerIndex
      : String(value) === String(t.answer);

    this.index += 1;
    if (isCorrect) {
      this.correctCount += 1;
      this.streak += 1;
      this.maxStreak = Math.max(this.maxStreak, this.streak);
      this.score += 150 + this.streak * 25;
    } else {
      this.mistakes += 1;
      this.streak = 0;
    }

    const finished = this.index >= this.taskCount;
    return {
      isCorrect,
      expected: t.answerLabel,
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
      disciplineId: 'attention',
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
