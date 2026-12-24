import test from 'node:test';
import assert from 'node:assert/strict';

import { DISCIPLINES } from '../src/core/disciplines.js';
import { getDailyChallengeSpec } from '../src/core/daily-challenge.js';
import { CompleteTestSession, COMPLETE_TEST_DISCLAIMER } from '../src/core/complete-test.js';

test('Défi Quotidien : déterministe par date et cohérent', () => {
  const s1 = getDailyChallengeSpec('2026-12-24');
  const s2 = getDailyChallengeSpec('2026-12-24');
  assert.equal(s1.disciplineId, s2.disciplineId);
  assert.equal(s1.difficultyId, s2.difficultyId);
  assert.equal(s1.seed, s2.seed);
  assert.ok(DISCIPLINES.some((d) => d.id === s1.disciplineId));
});

test('Test Complet : enchaîne les 8 disciplines et restitue un bilan séparé sans prétention clinique', () => {
  const session = new CompleteTestSession();
  assert.equal(session.steps.length, 8);

  for (let i = 0; i < 8; i += 1) {
    const discId = session.getCurrentDisciplineId();
    assert.equal(discId, DISCIPLINES[i].id);
    const done = session.recordStepResult({
      disciplineId: discId,
      score: 500 + i * 50,
      correctCount: 4,
      totalCount: 5,
      elapsedSeconds: 18
    });
    assert.equal(done, i === 7);
  }

  const report = session.buildReport();
  assert.equal(report.results.length, 8);
  assert.equal(report.avgSuccessRate, 80);
  assert.ok(report.totalScore > 4000);
  assert.ok(report.disclaimer.includes('clinique'));
  assert.equal(report.disclaimer, COMPLETE_TEST_DISCLAIMER);
});
