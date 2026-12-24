/**
 * MODULE 2 — CALCUL MENTAL
 * 10 types d'exercices mathématiquement vérifiés, 6 difficultés,
 * priorité opératoire stricte, divisions toujours entières, QCM ou clavier numérique,
 * explication immédiate et difficulté adaptative facultative.
 */

import { DIFFICULTY_LEVELS } from '../../core/disciplines.js';
import { randInt, pickRandom, shuffleArray, createSeededRng } from '../../utils/random.js';

const TYPES_BY_DIFFICULTY = {
  debutant: ['addition', 'subtraction'],
  facile: ['addition', 'subtraction', 'multiplication', 'missing'],
  moyen: ['addition', 'subtraction', 'multiplication', 'division', 'combined', 'missing', 'sequence'],
  difficile: ['multiplication', 'division', 'combined', 'missing', 'sequence', 'inverse', 'comparison'],
  expert: ['combined', 'division', 'missing', 'sequence', 'inverse', 'comparison', 'estimation'],
  legende: ['combined', 'missing', 'sequence', 'inverse', 'comparison', 'estimation', 'division']
};

function makeNumericChoices(answer, rng, spread = 8) {
  const set = new Set([answer]);
  let attempts = 0;
  while (set.size < 4 && attempts < 60) {
    attempts += 1;
    const step = randInt(1, Math.max(3, spread), rng);
    const sign = rng() < 0.5 ? -1 : 1;
    const cand = answer + sign * step;
    if (cand !== answer && (answer >= 0 ? cand >= 0 : true)) {
      set.add(cand);
    }
  }
  let fallback = answer + 1;
  while (set.size < 4) {
    set.add(fallback);
    fallback += 1;
  }
  return shuffleArray(Array.from(set).map(String), rng);
}

/**
 * Génère une question de calcul mental vérifiée pour un niveau donné.
 */
export function generateMathQuestion(difficultyId = 'facile', rng = Math.random, forcedType = null) {
  const allowed = TYPES_BY_DIFFICULTY[difficultyId] || TYPES_BY_DIFFICULTY.facile;
  const type = forcedType || pickRandom(allowed, rng);
  const rank = (DIFFICULTY_LEVELS.find((d) => d.id === difficultyId) || DIFFICULTY_LEVELS[1]).rank;

  switch (type) {
    case 'addition': {
      const max = rank === 1 ? 15 : rank === 2 ? 65 : rank === 3 ? 140 : 380;
      const min = rank === 1 ? 2 : rank === 2 ? 12 : 25;
      const a = randInt(min, max, rng);
      const b = randInt(min, max, rng);
      const ans = a + b;
      return {
        type,
        kind: 'numeric',
        prompt: `${a} + ${b} = ?`,
        answer: String(ans),
        choices: makeNumericChoices(ans, rng, rank <= 2 ? 8 : 18),
        explanation: `${a} + ${b} = ${ans}.`
      };
    }

    case 'subtraction': {
      const max = rank === 1 ? 20 : rank === 2 ? 95 : rank === 3 ? 180 : 450;
      const b = randInt(rank === 1 ? 1 : 11, Math.floor(max * 0.65), rng);
      const a = randInt(b + 2, max, rng);
      const ans = a - b;
      return {
        type,
        kind: 'numeric',
        prompt: `${a} − ${b} = ?`,
        answer: String(ans),
        choices: makeNumericChoices(ans, rng, rank <= 2 ? 8 : 16),
        explanation: `${a} − ${b} = ${ans}.`
      };
    }

    case 'multiplication': {
      const a = rank <= 2 ? randInt(3, 9, rng) : rank === 3 ? randInt(6, 15, rng) : randInt(11, 24, rng);
      const b = rank <= 2 ? randInt(3, 9, rng) : rank === 3 ? randInt(4, 12, rng) : randInt(6, 15, rng);
      const ans = a * b;
      return {
        type,
        kind: 'numeric',
        prompt: `${a} × ${b} = ?`,
        answer: String(ans),
        choices: makeNumericChoices(ans, rng, Math.max(6, a)),
        explanation: `${a} × ${b} = ${ans}.`
      };
    }

    case 'division': {
      // Division strictement entière : dividend = divisor * quotient
      const divisor = rank <= 3 ? randInt(3, 12, rng) : randInt(6, 18, rng);
      const quotient = rank <= 3 ? randInt(3, 14, rng) : randInt(7, 24, rng);
      const dividend = divisor * quotient;
      return {
        type,
        kind: 'numeric',
        prompt: `${dividend} ÷ ${divisor} = ?`,
        answer: String(quotient),
        choices: makeNumericChoices(quotient, rng, 6),
        explanation: `${dividend} ÷ ${divisor} = ${quotient} (car ${divisor} × ${quotient} = ${dividend}).`
      };
    }

    case 'combined': {
      // Respect strict des priorités opératoires : multiplication / division avant addition / soustraction
      if (rank >= 5 && rng() < 0.45) {
        const d = randInt(3, 9, rng);
        const q = randInt(3, 12, rng);
        const div = d * q;
        const m1 = randInt(3, 9, rng);
        const m2 = randInt(2, 8, rng);
        const ans = m1 * m2 + q;
        return {
          type,
          kind: 'numeric',
          prompt: `${m1} × ${m2} + ${div} ÷ ${d} = ?`,
          answer: String(ans),
          choices: makeNumericChoices(ans, rng, 12),
          explanation: `Priorité aux × et ÷ : (${m1} × ${m2}) + (${div} ÷ ${d}) = ${m1 * m2} + ${q} = ${ans}.`
        };
      }
      const a = randInt(4, rank <= 3 ? 18 : 35, rng);
      const b = randInt(3, rank <= 3 ? 9 : 14, rng);
      const c = randInt(2, rank <= 3 ? 8 : 11, rng);
      const prod = b * c;
      const useSub = rng() < 0.4 && a + prod > 20;
      if (useSub) {
        const base = prod + randInt(5, 25, rng);
        const ans = base - prod;
        return {
          type,
          kind: 'numeric',
          prompt: `${base} − ${b} × ${c} = ?`,
          answer: String(ans),
          choices: makeNumericChoices(ans, rng, 10),
          explanation: `Priorité à la multiplication : ${b} × ${c} = ${prod}, puis ${base} − ${prod} = ${ans}.`
        };
      }
      const ans = a + prod;
      return {
        type,
        kind: 'numeric',
        prompt: `${a} + ${b} × ${c} = ?`,
        answer: String(ans),
        choices: makeNumericChoices(ans, rng, 10),
        explanation: `Priorité à la multiplication : ${b} × ${c} = ${prod}, puis ${a} + ${prod} = ${ans}.`
      };
    }

    case 'missing': {
      const a = randInt(6, rank <= 2 ? 25 : 65, rng);
      const ans = randInt(5, rank <= 2 ? 30 : 75, rng);
      const total = a + ans;
      return {
        type,
        kind: 'numeric',
        prompt: `${a} + ? = ${total}`,
        answer: String(ans),
        choices: makeNumericChoices(ans, rng, 9),
        explanation: `${total} − ${a} = ${ans}, donc ${a} + ${ans} = ${total}.`
      };
    }

    case 'sequence': {
      const useGeo = rank >= 3 && rng() < 0.45;
      if (useGeo) {
        const start = randInt(2, 4, rng);
        const ratio = randInt(2, 3, rng);
        const terms = [start, start * ratio, start * ratio ** 2, start * ratio ** 3];
        const ans = start * ratio ** 4;
        return {
          type,
          kind: 'numeric',
          prompt: `${terms.join(' · ')} · ?`,
          answer: String(ans),
          choices: makeNumericChoices(ans, rng, Math.max(8, Math.round(ans * 0.2))),
          explanation: `Chaque terme est multiplié par ${ratio} : ${terms[3]} × ${ratio} = ${ans}.`
        };
      }
      const start = randInt(3, 25, rng);
      const step = randInt(rank <= 3 ? 3 : 6, rank <= 3 ? 11 : 19, rng);
      const terms = [start, start + step, start + step * 2, start + step * 3];
      const ans = start + step * 4;
      return {
        type,
        kind: 'numeric',
        prompt: `${terms.join(' · ')} · ?`,
        answer: String(ans),
        choices: makeNumericChoices(ans, rng, step + 4),
        explanation: `Suite arithmétique (+${step}) : ${terms[3]} + ${step} = ${ans}.`
      };
    }

    case 'inverse': {
      const factor = randInt(4, rank >= 5 ? 14 : 9, rng);
      const ans = randInt(4, rank >= 5 ? 22 : 14, rng);
      const result = factor * ans;
      return {
        type,
        kind: 'numeric',
        prompt: `Quel nombre multiplié par ${factor} donne ${result} ?`,
        answer: String(ans),
        choices: makeNumericChoices(ans, rng, 6),
        explanation: `${result} ÷ ${factor} = ${ans} (calcul inverse).`
      };
    }

    case 'comparison': {
      const a1 = randInt(4, 14, rng);
      const a2 = randInt(3, 9, rng);
      const leftVal = a1 * a2;
      const b1 = randInt(15, 65, rng);
      const b2 = randInt(15, 65, rng);
      const rightVal = b1 + b2;
      const leftLabel = `${a1} × ${a2}`;
      const rightLabel = `${b1} + ${b2}`;
      let answer = 'Égaux';
      if (leftVal > rightVal) answer = leftLabel;
      else if (rightVal > leftVal) answer = rightLabel;

      const choices = [leftLabel, rightLabel, 'Égaux', 'Impossible à comparer'];
      return {
        type,
        kind: 'choice',
        prompt: `Quelle expression a la plus grande valeur ?\n${leftLabel}  ou  ${rightLabel}`,
        answer,
        choices,
        explanation: `${leftLabel} = ${leftVal} et ${rightLabel} = ${rightVal} → réponse : ${answer}.`
      };
    }

    case 'estimation':
    default: {
      const tensA = randInt(2, rank >= 6 ? 8 : 5, rng) * 10;
      const tensB = randInt(2, 4, rng) * 10;
      const a = tensA + (rng() < 0.5 ? -1 : 1);
      const b = tensB + (rng() < 0.5 ? -1 : 1);
      const exact = a * b;
      const bestApprox = tensA * tensB;
      const opts = [
        bestApprox,
        bestApprox + 200,
        Math.max(100, bestApprox - 200),
        bestApprox + 400
      ];
      const uniqueOpts = Array.from(new Set(opts));
      while (uniqueOpts.length < 4) uniqueOpts.push(bestApprox + uniqueOpts.length * 250);
      return {
        type: 'estimation',
        kind: 'choice',
        prompt: `Estimation la plus proche de ${a} × ${b} ?`,
        answer: String(bestApprox),
        choices: shuffleArray(uniqueOpts.map(String), rng),
        explanation: `${a} × ${b} = ${exact}, très proche de ${tensA} × ${tensB} = ${bestApprox}.`
      };
    }
  }
}

export class MentalMathEngine {
  constructor({ difficultyId = 'facile', modeId = 'libre', adaptive = false, questionCount = 10, seed = null } = {}) {
    this.difficultyId = difficultyId;
    this.modeId = modeId;
    this.adaptive = adaptive;
    this.questionCount = modeId === 'chrono' ? 999 : questionCount;
    this.rng = seed ? createSeededRng(seed) : Math.random;
    this.currentIndex = 0;
    this.correctCount = 0;
    this.mistakes = 0;
    this.streak = 0;
    this.maxStreak = 0;
    this.score = 0;
    this.responseTimesMs = [];
    this.currentQuestion = null;
    this.questionStartedAt = Date.now();
    this.nextQuestion();
  }

  nextQuestion() {
    this.currentQuestion = generateMathQuestion(this.difficultyId, this.rng);
    this.questionStartedAt = Date.now();
    return this.currentQuestion;
  }

  submitAnswer(rawAnswer, now = Date.now()) {
    const q = this.currentQuestion;
    const responseMs = Math.max(50, now - this.questionStartedAt);
    this.responseTimesMs.push(responseMs);

    const normalized = String(rawAnswer).trim();
    const isCorrect = normalized === String(q.answer).trim();
    this.currentIndex += 1;

    if (isCorrect) {
      this.correctCount += 1;
      this.streak += 1;
      this.maxStreak = Math.max(this.maxStreak, this.streak);
      const diffRank = (DIFFICULTY_LEVELS.find((d) => d.id === this.difficultyId) || DIFFICULTY_LEVELS[1]).rank;
      const speedBonus = this.modeId === 'detente' ? 0 : Math.max(0, Math.round((8000 - responseMs) / 160));
      this.score += 120 * diffRank + this.streak * 20 + speedBonus;

      if (this.adaptive && this.streak >= 3) {
        const idx = DIFFICULTY_LEVELS.findIndex((d) => d.id === this.difficultyId);
        if (idx >= 0 && idx < DIFFICULTY_LEVELS.length - 1) {
          this.difficultyId = DIFFICULTY_LEVELS[idx + 1].id;
        }
      }
    } else {
      this.mistakes += 1;
      this.streak = 0;
      if (this.modeId !== 'detente') {
        this.score = Math.max(0, this.score - 40);
      }
      if (this.adaptive) {
        const idx = DIFFICULTY_LEVELS.findIndex((d) => d.id === this.difficultyId);
        if (idx > 0) {
          this.difficultyId = DIFFICULTY_LEVELS[idx - 1].id;
        }
      }
    }

    const finished = this.currentIndex >= this.questionCount;
    return {
      isCorrect,
      expected: q.answer,
      explanation: q.explanation,
      responseMs,
      finished,
      score: this.score,
      streak: this.streak,
      difficultyId: this.difficultyId
    };
  }

  getSummary(elapsedSeconds) {
    const total = this.correctCount + this.mistakes;
    const avgResponseMs = this.responseTimesMs.length
      ? Math.round(this.responseTimesMs.reduce((a, b) => a + b, 0) / this.responseTimesMs.length)
      : 0;
    const won = total > 0 && (this.correctCount / total) >= 0.6;
    return {
      disciplineId: 'mental-math',
      modeId: this.modeId,
      difficultyId: this.difficultyId,
      won,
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
