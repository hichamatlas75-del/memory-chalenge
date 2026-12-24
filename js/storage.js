/**
 * MEMORY CHALLENGE — Gestion de la persistance locale (LocalStorage)
 * Sauvegarde : XP, niveaux, badges, records personnels, défi quotidien & historique.
 */

import { computeLevelFromXp, BADGE_DEFINITIONS, DIFFICULTY_MAP } from './config.js';
import { getLocalDateKey } from './prng.js';

const STORAGE_KEY = 'hicham_memory_challenge_v1';
const MAX_HISTORY = 40;

function createDefaultState() {
  return {
    version: 1,
    xp: 0,
    gamesPlayed: 0,
    gamesWon: 0,
    totalPairsFound: 0,
    bestCombo: 0,
    soundEnabled: true,
    badges: [],
    records: {},
    daily: {
      lastCompletedDate: null,
      streak: 0,
      bestStreak: 0,
      completedDates: []
    },
    history: []
  };
}

function getSafeStorage(customStorage) {
  if (customStorage) return customStorage;
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      return window.localStorage;
    }
  } catch {
    // Mode privé ou stockage indisponible
  }
  return null;
}

export class GameStorage {
  constructor(customStorage = null) {
    this.backend = getSafeStorage(customStorage);
    this.memoryFallback = null;
    this.state = this.load();
  }

  load() {
    const fallback = createDefaultState();
    try {
      const raw = this.backend
        ? this.backend.getItem(STORAGE_KEY)
        : this.memoryFallback;
      if (!raw) return fallback;
      const parsed = JSON.parse(raw);
      return {
        ...fallback,
        ...parsed,
        daily: {
          ...fallback.daily,
          ...(parsed.daily || {})
        },
        badges: Array.isArray(parsed.badges) ? parsed.badges : [],
        records: parsed.records && typeof parsed.records === 'object' ? parsed.records : {},
        history: Array.isArray(parsed.history) ? parsed.history : []
      };
    } catch {
      return fallback;
    }
  }

  save() {
    const serialized = JSON.stringify(this.state);
    this.memoryFallback = serialized;
    if (this.backend) {
      try {
        this.backend.setItem(STORAGE_KEY, serialized);
      } catch {
        // Quota plein ou stockage bloqué
      }
    }
  }

  getState() {
    return this.state;
  }

  getLevelInfo() {
    return computeLevelFromXp(this.state.xp);
  }

  isSoundEnabled() {
    return this.state.soundEnabled !== false;
  }

  setSoundEnabled(enabled) {
    this.state.soundEnabled = Boolean(enabled);
    this.save();
  }

  getRecordKey(modeId, difficultyId) {
    return `${modeId}:${difficultyId}`;
  }

  getRecord(modeId, difficultyId) {
    return this.state.records[this.getRecordKey(modeId, difficultyId)] || null;
  }

  isDailyCompleted(dateKey = getLocalDateKey()) {
    return this.state.daily.completedDates.includes(dateKey);
  }

  /**
   * Enregistre le résultat d'une partie terminée (victoire ou défaite),
   * met à jour XP, records, série quotidienne, badges et historique.
   */
  recordGameResult(summary) {
    const {
      modeId,
      difficultyId,
      won,
      score,
      moves,
      mistakes,
      pairsFound,
      totalPairs,
      elapsedSeconds,
      maxCombo,
      xpEarned,
      progressiveCleared = false,
      dateKey = getLocalDateKey()
    } = summary;

    const alreadyCompletedDaily =
      modeId === 'quotidien' && this.isDailyCompleted(dateKey);
    const effectiveXp = alreadyCompletedDaily ? 0 : Math.max(0, Math.round(xpEarned || 0));

    const prevLevel = this.getLevelInfo().level;
    this.state.gamesPlayed += 1;
    if (won) this.state.gamesWon += 1;
    this.state.totalPairsFound += pairsFound || 0;
    this.state.bestCombo = Math.max(this.state.bestCombo, maxCombo || 0);
    this.state.xp += effectiveXp;

    let isNewScoreRecord = false;
    let isNewTimeRecord = false;

    if (won) {
      const key = this.getRecordKey(modeId, difficultyId);
      const prev = this.state.records[key];
      if (!prev) {
        this.state.records[key] = {
          bestScore: score,
          bestTime: elapsedSeconds,
          bestMoves: moves,
          updatedAt: new Date().toISOString()
        };
        isNewScoreRecord = true;
        isNewTimeRecord = true;
      } else {
        if (score > prev.bestScore) {
          prev.bestScore = score;
          isNewScoreRecord = true;
        }
        if (elapsedSeconds < prev.bestTime) {
          prev.bestTime = elapsedSeconds;
          isNewTimeRecord = true;
        }
        if (moves < prev.bestMoves) {
          prev.bestMoves = moves;
        }
        prev.updatedAt = new Date().toISOString();
      }

      if (modeId === 'quotidien') {
        this._updateDailyStreak(dateKey);
      }
    }

    // Ajouter à l'historique
    this.state.history.unshift({
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      playedAt: new Date().toISOString(),
      modeId,
      difficultyId,
      won,
      score,
      moves,
      mistakes,
      pairsFound,
      totalPairs,
      elapsedSeconds: Math.round(elapsedSeconds * 10) / 10,
      xpEarned: Math.round(xpEarned || 0)
    });
    if (this.state.history.length > MAX_HISTORY) {
      this.state.history.length = MAX_HISTORY;
    }

    // Évaluation des badges nouvellement débloqués
    const newlyUnlocked = this._evaluateBadges({
      modeId,
      difficultyId,
      won,
      score,
      mistakes,
      elapsedSeconds,
      maxCombo,
      progressiveCleared
    });

    const nextLevelInfo = this.getLevelInfo();
    this.save();

    return {
      isNewScoreRecord,
      isNewTimeRecord,
      leveledUp: nextLevelInfo.level > prevLevel,
      levelInfo: nextLevelInfo,
      newlyUnlockedBadges: newlyUnlocked
    };
  }

  _updateDailyStreak(dateKey) {
    const daily = this.state.daily;
    if (daily.completedDates.includes(dateKey)) return;

    const prevDate = daily.lastCompletedDate;
    if (prevDate && this._isPreviousDay(prevDate, dateKey)) {
      daily.streak += 1;
    } else {
      daily.streak = 1;
    }

    daily.bestStreak = Math.max(daily.bestStreak, daily.streak);
    daily.lastCompletedDate = dateKey;
    daily.completedDates.push(dateKey);
    if (daily.completedDates.length > 90) {
      daily.completedDates.shift();
    }
  }

  _isPreviousDay(prevKey, currentKey) {
    const prev = new Date(`${prevKey}T00:00:00Z`);
    const curr = new Date(`${currentKey}T00:00:00Z`);
    const diffDays = Math.round((curr - prev) / 86400000);
    return diffDays === 1;
  }

  _evaluateBadges(ctx) {
    const owned = new Set(this.state.badges);
    const unlocked = [];

    const award = (id) => {
      if (!owned.has(id)) {
        owned.add(id);
        this.state.badges.push(id);
        const def = BADGE_DEFINITIONS.find((b) => b.id === id);
        if (def) unlocked.push(def);
      }
    };

    if (ctx.won) {
      award('first_win');
      if (ctx.mistakes === 0) award('flawless');
      const diff = DIFFICULTY_MAP[ctx.difficultyId];
      if (diff && ctx.elapsedSeconds <= diff.targetSeconds) {
        award('speed_demon');
      }
      if (ctx.modeId === 'chrono') award('chrono_master');
      if (ctx.modeId === 'extreme') award('extreme_survivor');
      if (ctx.difficultyId === 'legende') award('legend_clear');
      if (ctx.progressiveCleared) award('progressive_clear');
      if (ctx.modeId === 'quotidien') {
        award('daily_hero');
        if (this.state.daily.streak >= 3) award('daily_streak_3');
      }
    }

    if ((ctx.maxCombo || 0) >= 5 || this.state.bestCombo >= 5) {
      award('combo_5');
    }
    if (this.state.gamesPlayed >= 10) {
      award('veteran_10');
    }
    if ((ctx.score || 0) >= 5000) {
      award('score_5000');
    }

    return unlocked;
  }

  resetAll() {
    this.state = createDefaultState();
    this.save();
  }
}
