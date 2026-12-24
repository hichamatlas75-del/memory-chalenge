/**
 * MEMORY CHALLENGE V2 — Calcul des statistiques et séries temporelles
 * Représente uniquement les performances réalisées dans le jeu (aucune prétention clinique).
 */

import { DISCIPLINES } from './disciplines.js';
import { computeDisciplineLevel } from './progression.js';

export function buildStatisticsReport(state) {
  const totalAttempts = (state.totalCorrect || 0) + (state.totalMistakes || 0);
  const globalSuccessRate = totalAttempts > 0
    ? Math.round((state.totalCorrect / totalAttempts) * 100)
    : 0;

  // Temps moyen de réponse global pondéré
  let responseSum = 0;
  let responseCount = 0;

  const perDiscipline = DISCIPLINES.map((disc) => {
    const d = state.disciplines[disc.id] || {};
    const attempts = (d.correct || 0) + (d.mistakes || 0);
    const successRate = attempts > 0 ? Math.round((d.correct / attempts) * 100) : 0;
    const avgResponseMs = d.responseSamples > 0
      ? Math.round(d.totalResponseMs / d.responseSamples)
      : 0;
    if (d.responseSamples > 0) {
      responseSum += d.totalResponseMs;
      responseCount += d.responseSamples;
    }
    return {
      id: disc.id,
      name: disc.name,
      shortName: disc.shortName,
      accent: disc.accent,
      sessions: d.sessions || 0,
      wins: d.wins || 0,
      bestScore: d.bestScore || 0,
      level: computeDisciplineLevel(d.xp || 0),
      successRate,
      avgResponseMs,
      totalTimeSec: d.totalTimeSec || 0
    };
  });

  const avgResponseMs = responseCount > 0 ? Math.round(responseSum / responseCount) : 0;

  // Évolution des scores (15 dernières sessions chronologiques)
  const scoreHistory = (state.history || [])
    .slice(0, 15)
    .reverse()
    .map((h, i) => ({
      index: i + 1,
      score: h.score || 0,
      disciplineId: h.disciplineId,
      date: h.playedAt
    }));

  // Progression hebdomadaire (7 derniers jours) & mensuelle (4 dernières semaines)
  const weekly = buildDailySeries(state.history || [], 7);
  const monthly = buildWeeklySeries(state.history || [], 4);

  return {
    sessions: state.gamesPlayed || 0,
    wins: state.gamesWon || 0,
    totalTimeSec: state.totalPlayTimeSec || 0,
    globalSuccessRate,
    avgResponseMs,
    bestScore: state.bestScore || 0,
    dailyStreak: state.daily ? state.daily.streak : 0,
    bestDailyStreak: state.daily ? state.daily.bestStreak : 0,
    perDiscipline,
    scoreHistory,
    weekly,
    monthly
  };
}

function buildDailySeries(history, days) {
  const result = [];
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  for (let i = days - 1; i >= 0; i -= 1) {
    const d = new Date(today);
    d.setDate(today.getDate() - i);
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    const label = d.toLocaleDateString('fr-FR', { weekday: 'short' }).replace('.', '');
    result.push({ key, label, sessions: 0, xp: 0, avgScore: 0, _scoreSum: 0 });
  }

  const byKey = Object.fromEntries(result.map((r) => [r.key, r]));
  for (const h of history) {
    if (!h.playedAt) continue;
    const d = new Date(h.playedAt);
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    const bucket = byKey[key];
    if (bucket) {
      bucket.sessions += 1;
      bucket.xp += h.xpEarned || 0;
      bucket._scoreSum += h.score || 0;
    }
  }

  result.forEach((b) => {
    b.avgScore = b.sessions > 0 ? Math.round(b._scoreSum / b.sessions) : 0;
    delete b._scoreSum;
  });

  return result;
}

function buildWeeklySeries(history, weeks) {
  const now = Date.now();
  const buckets = [];
  for (let w = weeks - 1; w >= 0; w -= 1) {
    buckets.push({
      label: w === 0 ? 'Cette sem.' : `S-${w}`,
      minAgeDays: w * 7,
      maxAgeDays: (w + 1) * 7,
      sessions: 0,
      xp: 0
    });
  }

  for (const h of history) {
    if (!h.playedAt) continue;
    const ageDays = (now - new Date(h.playedAt).getTime()) / 86400000;
    for (const b of buckets) {
      if (ageDays >= b.minAgeDays && ageDays < b.maxAgeDays) {
        b.sessions += 1;
        b.xp += h.xpEarned || 0;
        break;
      }
    }
  }

  return buckets.map(({ label, sessions, xp }) => ({ label, sessions, xp }));
}
