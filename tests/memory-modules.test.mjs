import test from 'node:test';
import assert from 'node:assert/strict';

import { NumberMemoryEngine, NUMBER_LENGTHS } from '../src/games/number-memory/engine.js';
import { ColorMemoryEngine } from '../src/games/color-memory/engine.js';

test('Mémoire des Chiffres : progression 3 à 12 chiffres et mode inversé', () => {
  assert.equal(NUMBER_LENGTHS.debutant[0], 3);
  assert.equal(NUMBER_LENGTHS.legende[NUMBER_LENGTHS.legende.length - 1], 12);

  const engine = new NumberMemoryEngine({
    difficultyId: 'facile',
    variant: 'inverse',
    rounds: 3,
    seed: 'num-inv-1'
  });

  for (let i = 0; i < 3; i += 1) {
    const expected = engine.currentSequence.split('').reverse().join('');
    const res = engine.submitAnswer(expected, Date.now() + 1200);
    assert.equal(res.isCorrect, true);
    if (!res.finished) engine.prepareRound();
  }

  const summary = engine.getSummary(15);
  assert.equal(summary.won, true);
  assert.equal(summary.correctCount, 3);
  assert.ok(summary.score > 0);
});

test('Mémoire des Couleurs : séquence croissante, validation pas à pas et vies', () => {
  const engine = new ColorMemoryEngine({
    difficultyId: 'debutant',
    seed: 'color-1'
  });

  assert.equal(engine.pads.length, 4);
  const startLen = engine.sequence.length;

  // Compléter le premier tour
  for (let i = 0; i < startLen; i += 1) {
    const res = engine.pressPad(engine.sequence[i], Date.now() + 900);
    assert.equal(res.isCorrect, true);
    if (i === startLen - 1) {
      assert.equal(res.roundComplete, true);
      assert.equal(engine.sequence.length, startLen + 1);
    }
  }

  // Simuler une erreur -> perd une vie
  const wrongPad = (engine.sequence[0] + 1) % engine.pads.length;
  const err = engine.pressPad(wrongPad);
  assert.equal(err.isCorrect, false);
  assert.equal(err.lives, 2);
});
