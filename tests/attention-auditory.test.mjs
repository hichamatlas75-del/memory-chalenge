import test from 'node:test';
import assert from 'node:assert/strict';

import { ATTENTION_TYPES, generateAttentionTask, AttentionEngine } from '../src/games/attention/engine.js';
import { AUDITORY_MODES, AuditoryMemoryEngine } from '../src/games/auditory-memory/engine.js';
import { createSeededRng } from '../src/utils/random.js';

test('Attention : les 7 types d exercices génèrent des cibles et réponses valides', () => {
  const rng = createSeededRng('att-all');
  for (const type of ATTENTION_TYPES) {
    const task = generateAttentionTask('facile', rng, type);
    if (task.interaction === 'grid') {
      assert.ok(task.answerIndex >= 0 && task.answerIndex < task.cells.length);
    } else {
      assert.ok(task.choices.includes(task.answer), `Attention ${type} doit contenir la réponse`);
    }
  }

  const eng = new AttentionEngine({ difficultyId: 'moyen', taskCount: 3, seed: 'att-run' });
  for (let i = 0; i < 3; i += 1) {
    const t = eng.currentTask;
    const ans = t.interaction === 'grid' ? t.answerIndex : t.answer;
    const res = eng.submitAnswer(ans, Date.now() + 900);
    assert.equal(res.isCorrect, true);
    if (!res.finished) eng.nextTask();
  }
  assert.equal(eng.getSummary(12).won, true);
});

test('Mémoire Auditive : séquence, intrus sonore et rythme validés', () => {
  for (const exerciseType of AUDITORY_MODES) {
    const eng = new AuditoryMemoryEngine({
      difficultyId: 'facile',
      exerciseType,
      rounds: 2,
      seed: `aud-${exerciseType}`
    });
    for (let i = 0; i < 2; i += 1) {
      const r = eng.currentRound;
      const res = eng.submitAnswer(r.expected, Date.now() + 1000);
      assert.equal(res.isCorrect, true);
      if (!res.finished) eng.prepareRound();
    }
    assert.equal(eng.getSummary(14).won, true);
  }
});
