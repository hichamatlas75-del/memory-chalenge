import test from 'node:test';
import assert from 'node:assert/strict';

import { FRENCH_WORDS, WORD_VARIANTS, WordMemoryEngine } from '../src/games/word-memory/engine.js';
import { LOGIC_TYPES, generateLogicQuestion, LogicEngine } from '../src/games/logic/engine.js';
import { createSeededRng } from '../src/utils/random.js';

test('Mémoire des Mots : bibliothèque française sans doublons et 5 variantes valides', () => {
  assert.ok(FRENCH_WORDS.length >= 100);
  assert.equal(new Set(FRENCH_WORDS).size, FRENCH_WORDS.length);

  for (const variant of WORD_VARIANTS) {
    const eng = new WordMemoryEngine({ difficultyId: 'facile', variant, rounds: 2, seed: `w-${variant}` });
    const r = eng.currentRound;
    assert.ok(r.choices.includes(r.answer), `Variante ${variant} doit inclure la bonne réponse`);
    const res = eng.submitAnswer(r.answer, Date.now() + 1000);
    assert.equal(res.isCorrect, true);
  }
});

test('Logique : les 8 types génèrent des réponses objectives présentes dans les choix', () => {
  const rng = createSeededRng('logic-all');
  for (const type of LOGIC_TYPES) {
    const q = generateLogicQuestion('moyen', rng, type);
    assert.equal(q.choices.length, 4);
    assert.ok(q.choices.includes(q.answer), `Type ${type} : bonne réponse absente des choix`);
    assert.ok(q.explanation.length > 5);
  }

  const eng = new LogicEngine({ difficultyId: 'moyen', questionCount: 4, seed: 'logic-run' });
  for (let i = 0; i < 4; i += 1) {
    const res = eng.submitAnswer(eng.currentQuestion.answer, Date.now() + 1200);
    assert.equal(res.isCorrect, true);
    if (!res.finished) eng.nextQuestion();
  }
  assert.equal(eng.getSummary(10).won, true);
});
