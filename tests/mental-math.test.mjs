import test from 'node:test';
import assert from 'node:assert/strict';

import { DIFFICULTY_LEVELS } from '../src/core/disciplines.js';
import { createSeededRng } from '../src/utils/random.js';
import { generateMathQuestion, MentalMathEngine } from '../src/games/mental-math/engine.js';

const ALL_TYPES = [
  'addition',
  'subtraction',
  'multiplication',
  'division',
  'combined',
  'missing',
  'sequence',
  'inverse',
  'comparison',
  'estimation'
];

test('Calcul Mental : les 10 types génèrent des réponses mathématiquement exactes et 4 choix distincts', () => {
  const rng = createSeededRng('math-verify-all');
  for (const diff of DIFFICULTY_LEVELS) {
    for (const type of ALL_TYPES) {
      const q = generateMathQuestion(diff.id, rng, type);
      assert.equal(q.choices.length, 4, `${type}/${diff.id} doit avoir 4 choix`);
      assert.equal(new Set(q.choices).size, 4, `${type}/${diff.id} doit avoir 4 choix distincts`);
      assert.ok(q.choices.includes(q.answer), `${type}/${diff.id} : la bonne réponse doit être dans les choix`);
      assert.ok(q.explanation.length > 5, `${type}/${diff.id} doit fournir une explication`);

      if (type === 'division') {
        const match = q.prompt.match(/(\d+)\s*÷\s*(\d+)/);
        assert.ok(match);
        const dividend = Number(match[1]);
        const divisor = Number(match[2]);
        assert.equal(dividend % divisor, 0, 'Division strictement entière exigée');
        assert.equal(dividend / divisor, Number(q.answer));
      }

      if (type === 'combined') {
        // Évaluer avec priorités opératoires standard JS
        const expr = q.prompt
          .replace('= ?', '')
          .replace(/×/g, '*')
          .replace(/÷/g, '/')
          .replace(/−/g, '-');
        const expected = Function(`"use strict"; return (${expr});`)();
        assert.equal(Number(q.answer), expected, `Priorité opératoire sur ${q.prompt}`);
      }
    }
  }
});

test('MentalMathEngine : validation, score, série et difficulté adaptative', () => {
  const engine = new MentalMathEngine({
    difficultyId: 'facile',
    modeId: 'libre',
    adaptive: true,
    questionCount: 4,
    seed: 'math-run-1'
  });

  // 3 bonnes réponses d'affilée -> montée automatique à moyen
  for (let i = 0; i < 3; i += 1) {
    const res = engine.submitAnswer(engine.currentQuestion.answer, Date.now() + 1500);
    assert.equal(res.isCorrect, true);
    if (!res.finished) engine.nextQuestion();
  }
  assert.equal(engine.difficultyId, 'moyen');

  // 1 erreur -> redescend à facile et termine la série de 4
  const wrong = engine.currentQuestion.choices.find((c) => c !== engine.currentQuestion.answer);
  const last = engine.submitAnswer(wrong, Date.now() + 2000);
  assert.equal(last.isCorrect, false);
  assert.equal(last.finished, true);
  assert.equal(engine.difficultyId, 'facile');

  const summary = engine.getSummary(12);
  assert.equal(summary.correctCount, 3);
  assert.equal(summary.mistakes, 1);
  assert.equal(summary.won, true);
  assert.ok(summary.score > 0);
});
