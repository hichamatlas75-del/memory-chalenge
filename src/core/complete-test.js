/**
 * MEMORY CHALLENGE V2 — Orchestrateur du Test Complet (8 disciplines)
 * Enchaîne les 8 disciplines en format court et restitue les résultats séparément.
 * Ne constitue en aucun cas un diagnostic médical ou clinique.
 */

import { DISCIPLINES } from './disciplines.js';

export const COMPLETE_TEST_DISCLAIMER =
  'Ces résultats reflètent uniquement tes performances réalisées durant cette session de jeu. Ils ne constituent ni une mesure scientifique de l\'intelligence ni une évaluation médicale ou clinique.';

export class CompleteTestSession {
  constructor() {
    this.steps = DISCIPLINES.map((d) => d.id);
    this.currentIndex = 0;
    this.results = [];
    this.startedAt = Date.now();
  }

  getCurrentDisciplineId() {
    return this.steps[this.currentIndex] || null;
  }

  getProgress() {
    return {
      current: Math.min(this.currentIndex + 1, this.steps.length),
      total: this.steps.length
    };
  }

  recordStepResult(summary) {
    this.results.push({
      disciplineId: summary.disciplineId,
      score: Math.round(summary.score || 0),
      correctCount: summary.correctCount || 0,
      totalCount: summary.totalCount || 0,
      successRate: summary.totalCount > 0
        ? Math.round((summary.correctCount / summary.totalCount) * 100)
        : 0,
      elapsedSeconds: Math.round((summary.elapsedSeconds || 0) * 10) / 10
    });
    this.currentIndex += 1;
    return this.isComplete();
  }

  isComplete() {
    return this.currentIndex >= this.steps.length;
  }

  buildReport() {
    const totalScore = this.results.reduce((acc, r) => acc + r.score, 0);
    const totalTimeSec = Math.round((Date.now() - this.startedAt) / 1000);
    const avgRate = this.results.length
      ? Math.round(this.results.reduce((acc, r) => acc + r.successRate, 0) / this.results.length)
      : 0;
    return {
      totalScore,
      totalTimeSec,
      avgSuccessRate: avgRate,
      results: this.results.slice(),
      disclaimer: COMPLETE_TEST_DISCLAIMER
    };
  }
}
