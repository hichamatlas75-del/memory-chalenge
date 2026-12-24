/**
 * MEMORY CHALLENGE V2 — Stockage centralisé LocalStorage
 * Gère la migration automatique V1 -> V2, la validation, les erreurs de quota,
 * les 32 badges, le défi quotidien anti-doublon et les résultats des 8 disciplines.
 */

import { DISCIPLINES, DISCIPLINE_BY_ID } from '../core/disciplines.js';
import { BADGE_BY_ID } from '../core/achievements.js';
import { computeLevelInfo, computeDisciplineLevel } from '../core/progression.js';
import { getLocalDateKey } from '../utils/random.js';
import {
  V1_STORAGE_KEY,
  V2_STORAGE_KEY,
  createDefaultV2State,
  migrateV1ToV2,
  validateV2State
} from './migration.js';

const MAX_HISTORY = 120;

function getSafeStorage(customStorage) {
  if (customStorage) return customStorage;
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      return window.localStorage;
    }
  } catch {
    // Stockage indisponible
  }
  return null;
}

export class BrainStorage {
  constructor(customStorage = null) {
    this.backend = getSafeStorage(customStorage);
    this.memoryFallback = null;
    this.lastSaveError = null;
    this.state = this.load();
  }

  load() {
    try {
      const rawV2 = this.backend
        ? this.backend.getItem(V2_STORAGE_KEY)
        : this.memoryFallback;

      if (rawV2) {
        return validateV2State(JSON.parse(rawV2));
      }

      // Migration transparente depuis V1 si présent
      if (this.backend) {
        const rawV1 = this.backend.getItem(V1_STORAGE_KEY);
        if (rawV1) {
          const migrated = migrateV1ToV2(JSON.parse(rawV1));
          this.state = migrated;
          this.save();
          return migrated;
        }
      }
    } catch {
      // Fallback sécurisé
    }
    return createDefaultV2State();
  }

  save() {
    const serialized = JSON.stringify(this.state);
    this.memoryFallback = serialized;
    this.lastSaveError = null;

    if (!this.backend) return true;

    try {
      this.backend.setItem(V2_STORAGE_KEY, serialized);
      return true;
    } catch (err) {
      // Gestion d'erreur de quota : réduire l'historique et réessayer une fois
      this.lastSaveError = err ? String(err.name || err.message) : 'QuotaExceededError';
      try {
        if (this.state.history.length > 30) {
          this.state.history = this.state.history.slice(0, 30);
          this.backend.setItem(V2_STORAGE_KEY, JSON.stringify(this.state));
          return true;
        }
      } catch {
        // Fallback mémoire actif
      }
      return false;
    }
  }

  getState() {
    return this.state;
  }

  getLevelInfo() {
    return computeLevelInfo(this.state.xp);
  }

  getDisciplineSummary(disciplineId) {
    const d = this.state.disciplines[disciplineId];
    if (!d) return { level: 1, bestScore: 0, sessions: 0, wins: 0, successRate: 0 };
    const totalAttempts = d.correct + d.mistakes;
    return {
      level: computeDisciplineLevel(d.xp),
      bestScore: d.bestScore || 0,
      sessions: d.sessions || 0,
      wins: d.wins || 0,
      successRate: totalAttempts > 0 ? Math.round((d.correct / totalAttempts) * 100) : 0,
      avgResponseMs: d.responseSamples > 0 ? Math.round(d.totalResponseMs / d.responseSamples) : 0
    };
  }

  getSettings() {
    return this.state.settings;
  }

  updateSettings(partial) {
    this.state.settings = {
      ...this.state.settings,
      ...partial
    };
    this.save();
    return this.state.settings;
  }

  setPlayerName(name) {
    const clean = String(name || '').trim().slice(0, 24);
    this.state.playerName = clean || 'Joueur';
    this.save();
  }

  getRecord(disciplineId, modeId, difficultyId) {
    const d = this.state.disciplines[disciplineId];
    if (!d) return null;
    return d.records[`${modeId}:${difficultyId}`] || null;
  }

  isDailyCompleted(dateKey = getLocalDateKey()) {
    return this.state.daily.completedDates.includes(dateKey);
  }

  getDailyResult(dateKey = getLocalDateKey()) {
    return this.state.daily.resultsByDate[dateKey] || null;
  }

  /**
   * Enregistre le résultat d'une session (quelle que soit la discipline).
   * Empêche la double récompense sur le Défi quotidien du même jour.
   */
  recordSession(summary) {
    const {
      disciplineId = 'visual-memory',
      modeId = 'libre',
      difficultyId = 'facile',
      won = false,
      score = 0,
      correctCount = 0,
      totalCount = 0,
      mistakes = 0,
      elapsedSeconds = 0,
      avgResponseMs = 0,
      maxCombo = 0,
      xpEarned = 0,
      progressiveCleared = false,
      isCompleteTest = false,
      dateKey = getLocalDateKey()
    } = summary;

    const alreadyCompletedDaily = modeId === 'quotidien' && this.isDailyCompleted(dateKey);
    const effectiveXp = alreadyCompletedDaily ? 0 : Math.max(0, Math.round(xpEarned));

    const prevLevel = this.getLevelInfo().level;
    this.state.gamesPlayed += 1;
    if (won) this.state.gamesWon += 1;
    this.state.totalCorrect += Math.max(0, Math.round(correctCount));
    this.state.totalMistakes += Math.max(0, Math.round(mistakes));
    this.state.totalPlayTimeSec += Math.max(0, Math.round(elapsedSeconds));
    this.state.bestScore = Math.max(this.state.bestScore, Math.round(score));
    this.state.bestCombo = Math.max(this.state.bestCombo, Math.round(maxCombo));
    this.state.xp += effectiveXp;

    let isNewScoreRecord = false;
    let isNewTimeRecord = false;

    const dStats = this.state.disciplines[disciplineId];
    if (dStats) {
      dStats.sessions += 1;
      if (won) dStats.wins += 1;
      dStats.correct += Math.max(0, Math.round(correctCount));
      dStats.mistakes += Math.max(0, Math.round(mistakes));
      dStats.totalTimeSec += Math.max(0, Math.round(elapsedSeconds));
      dStats.xp += effectiveXp;

      if (avgResponseMs > 0) {
        dStats.totalResponseMs += Math.round(avgResponseMs);
        dStats.responseSamples += 1;
      }

      if (score > dStats.bestScore) {
        dStats.bestScore = Math.round(score);
        isNewScoreRecord = true;
      }

      if (won) {
        const recKey = `${modeId}:${difficultyId}`;
        const prev = dStats.records[recKey];
        if (!prev) {
          dStats.records[recKey] = {
            bestScore: Math.round(score),
            bestTime: Math.round(elapsedSeconds * 10) / 10,
            updatedAt: new Date().toISOString()
          };
          isNewScoreRecord = true;
          isNewTimeRecord = true;
        } else {
          if (score > prev.bestScore) {
            prev.bestScore = Math.round(score);
            isNewScoreRecord = true;
          }
          if (elapsedSeconds > 0 && elapsedSeconds < prev.bestTime) {
            prev.bestTime = Math.round(elapsedSeconds * 10) / 10;
            isNewTimeRecord = true;
          }
          prev.updatedAt = new Date().toISOString();
        }
      }
    }

    // Défi quotidien : enregistrement unique par jour
    if (modeId === 'quotidien' && won && !alreadyCompletedDaily) {
      this._recordDailyCompletion(dateKey, {
        date: dateKey,
        disciplineId,
        score: Math.round(score),
        elapsedSeconds: Math.round(elapsedSeconds * 10) / 10,
        won: true
      });
    }

    // Historique
    this.state.history.unshift({
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      playedAt: new Date().toISOString(),
      disciplineId,
      modeId,
      difficultyId,
      won,
      score: Math.round(score),
      correctCount: Math.round(correctCount),
      totalCount: Math.round(totalCount),
      mistakes: Math.round(mistakes),
      elapsedSeconds: Math.round(elapsedSeconds * 10) / 10,
      avgResponseMs: Math.round(avgResponseMs),
      xpEarned: effectiveXp
    });
    if (this.state.history.length > MAX_HISTORY) {
      this.state.history.length = MAX_HISTORY;
    }

    const newlyUnlockedBadges = this._evaluateBadges({
      disciplineId,
      modeId,
      difficultyId,
      won,
      score,
      mistakes,
      elapsedSeconds,
      maxCombo,
      progressiveCleared,
      isCompleteTest
    });

    const nextLevelInfo = this.getLevelInfo();
    this.save();

    return {
      effectiveXp,
      alreadyCompletedDaily,
      isNewScoreRecord,
      isNewTimeRecord,
      leveledUp: nextLevelInfo.level > prevLevel,
      levelInfo: nextLevelInfo,
      newlyUnlockedBadges
    };
  }

  recordCompleteTest(testReport) {
    this.state.completeTests.unshift({
      id: `test-${Date.now()}`,
      playedAt: new Date().toISOString(),
      totalScore: Math.round(testReport.totalScore || 0),
      totalTimeSec: Math.round(testReport.totalTimeSec || 0),
      results: testReport.results || []
    });
    if (this.state.completeTests.length > 20) {
      this.state.completeTests.length = 20;
    }
    const unlocked = this._evaluateBadges({
      won: true,
      isCompleteTest: true,
      score: testReport.totalScore || 0
    });
    this.save();
    return unlocked;
  }

  _recordDailyCompletion(dateKey, entry) {
    const daily = this.state.daily;
    if (daily.completedDates.includes(dateKey)) return;

    if (daily.lastCompletedDate && this._isPreviousDay(daily.lastCompletedDate, dateKey)) {
      daily.streak += 1;
    } else {
      daily.streak = 1;
    }

    daily.bestStreak = Math.max(daily.bestStreak, daily.streak);
    daily.lastCompletedDate = dateKey;
    daily.completedDates.push(dateKey);
    daily.resultsByDate[dateKey] = entry;
    if (daily.completedDates.length > 90) {
      daily.completedDates.shift();
    }
  }

  _isPreviousDay(prevKey, currentKey) {
    const prev = new Date(`${prevKey}T00:00:00Z`);
    const curr = new Date(`${currentKey}T00:00:00Z`);
    return Math.round((curr - prev) / 86400000) === 1;
  }

  _evaluateBadges(ctx) {
    const owned = new Set(this.state.badges);
    const unlocked = [];
    const award = (id) => {
      if (!owned.has(id) && BADGE_BY_ID[id]) {
        owned.add(id);
        this.state.badges.push(id);
        unlocked.push(BADGE_BY_ID[id]);
      }
    };

    if (ctx.won) {
      award('first_win');
      if ((ctx.mistakes || 0) === 0) award('flawless');
      if (ctx.modeId === 'chrono') award('chrono_master');
      if (ctx.modeId === 'detente') award('detente_zen');
      if (ctx.modeId === 'extreme') award('extreme_survivor');
      if (ctx.difficultyId === 'legende') award('legend_clear');
      if (ctx.progressiveCleared) award('progressive_clear');
      if (ctx.isCompleteTest) award('complete_test');
      if (ctx.modeId === 'quotidien') {
        award('daily_hero');
        if (this.state.daily.streak >= 3) award('daily_streak_3');
        if (this.state.daily.streak >= 7) award('daily_streak_7');
        if (this.state.daily.streak >= 30) award('daily_streak_30');
      }
    }

    if (this.state.gamesPlayed >= 5) award('sessions_5');
    if (this.state.gamesPlayed >= 10) award('veteran_10');
    if (this.state.gamesPlayed >= 25) award('sessions_25');
    if (this.state.gamesPlayed >= 50) award('sessions_50');

    if ((ctx.maxCombo || 0) >= 5 || this.state.bestCombo >= 5) award('combo_5');
    if ((ctx.maxCombo || 0) >= 10 || this.state.bestCombo >= 10) award('combo_10');
    if ((ctx.score || 0) >= 2500) award('score_2500');
    if ((ctx.score || 0) >= 5000) award('score_5000');

    if (this.getLevelInfo().level >= 10) award('level_10');

    // Maîtrise par discipline
    const discBadgeMap = {
      'visual-memory': 'master_visual',
      'mental-math': 'master_math',
      'number-memory': 'master_numbers',
      'color-memory': 'master_colors',
      'word-memory': 'master_words',
      logic: 'master_logic',
      attention: 'master_attention',
      'auditory-memory': 'master_auditory'
    };

    let triedCount = 0;
    let wonAllCount = 0;
    for (const d of DISCIPLINES) {
      const ds = this.state.disciplines[d.id];
      if (!ds) continue;
      if (ds.sessions > 0) triedCount += 1;
      if (ds.wins > 0) wonAllCount += 1;
      if (ds.wins >= 3 && discBadgeMap[d.id]) {
        award(discBadgeMap[d.id]);
      }
    }

    if (triedCount >= 4) award('explorer_4');
    if (wonAllCount >= DISCIPLINES.length) award('master_all_8');

    return unlocked;
  }

  resetAll() {
    this.state = createDefaultV2State();
    this.save();
  }
}

export { DISCIPLINE_BY_ID };
