/**
 * MEMORY CHALLENGE — Contrôleur d'interface principal
 * Relie le moteur MemoryEngine, le stockage GameStorage, l'audio SoundEngine et la PWA au DOM.
 */

import {
  DIFFICULTIES,
  DIFFICULTY_MAP,
  GAME_MODES,
  MODE_MAP,
  BADGE_DEFINITIONS
} from './config.js';
import { MemoryEngine } from './engine.js';
import { GameStorage } from './storage.js';
import { SoundEngine } from './audio.js';
import { initPwa } from './pwa.js';
import { getLocalDateKey, getDailyDifficultyId } from './prng.js';

function formatTime(totalSeconds) {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

function formatNumber(n) {
  return new Intl.NumberFormat('fr-FR').format(Math.round(n || 0));
}

const storage = new GameStorage();
const sound = new SoundEngine(storage.isSoundEnabled());

// Références DOM
const el = {
  modeSelector: document.getElementById('mode-selector'),
  difficultySelector: document.getElementById('difficulty-selector'),
  modeDescription: document.getElementById('mode-description'),
  modeExtraInfo: document.getElementById('mode-extra-info'),
  cardBoard: document.getElementById('card-board'),
  previewToast: document.getElementById('preview-toast'),
  pauseOverlay: document.getElementById('pause-overlay'),

  hudLevel: document.getElementById('hud-level'),
  hudTimeCard: document.getElementById('hud-time-card'),
  hudTimeLabel: document.getElementById('hud-time-label'),
  hudTime: document.getElementById('hud-time'),
  hudMoves: document.getElementById('hud-moves'),
  hudPairs: document.getElementById('hud-pairs'),
  hudScore: document.getElementById('hud-score'),
  hudCombo: document.getElementById('hud-combo'),
  hudLivesCard: document.getElementById('hud-lives-card'),
  hudLives: document.getElementById('hud-lives'),
  hudProgressPct: document.getElementById('hud-progress-pct'),
  hudProgressBar: document.getElementById('hud-progress-bar'),
  hudProgressFill: document.getElementById('hud-progress-fill'),

  hudPlayerLevel: document.getElementById('hud-player-level'),
  hudPlayerXpFill: document.getElementById('hud-player-xp-fill'),
  hudBadgesCount: document.getElementById('hud-badges-count'),

  btnSound: document.getElementById('btn-sound'),
  soundLabel: document.getElementById('sound-label'),
  btnPause: document.getElementById('btn-pause'),
  btnRestart: document.getElementById('btn-restart'),
  btnResume: document.getElementById('btn-resume'),
  btnPauseRestart: document.getElementById('btn-pause-restart'),
  btnProfile: document.getElementById('btn-profile'),
  btnInstall: document.getElementById('btn-install'),
  statusDot: document.getElementById('status-dot'),
  statusText: document.getElementById('status-text'),

  resultModal: document.getElementById('result-modal'),
  resultBadge: document.getElementById('result-badge'),
  resultTitle: document.getElementById('result-title'),
  resultSubtitle: document.getElementById('result-subtitle'),
  resultRibbons: document.getElementById('result-ribbons'),
  resScore: document.getElementById('res-score'),
  resTime: document.getElementById('res-time'),
  resMoves: document.getElementById('res-moves'),
  resXp: document.getElementById('res-xp'),
  resBreakdown: document.getElementById('res-breakdown'),
  resBadges: document.getElementById('res-badges'),
  resBadgesList: document.getElementById('res-badges-list'),
  btnResultPrimary: document.getElementById('btn-result-primary'),
  btnResultNext: document.getElementById('btn-result-next'),
  btnResultClose: document.getElementById('btn-result-close'),

  profileModal: document.getElementById('profile-modal'),
  btnProfileClose: document.getElementById('btn-profile-close'),
  profileRankLabel: document.getElementById('profile-rank-label'),
  profileXpLevel: document.getElementById('profile-xp-level'),
  profileXpNumbers: document.getElementById('profile-xp-numbers'),
  profileXpFill: document.getElementById('profile-xp-fill'),
  statGames: document.getElementById('stat-games'),
  statWins: document.getElementById('stat-wins'),
  statCombo: document.getElementById('stat-combo'),
  statStreak: document.getElementById('stat-streak'),
  tabBadges: document.getElementById('tab-badges'),
  tabRecords: document.getElementById('tab-records'),
  tabHistory: document.getElementById('tab-history'),
  btnResetData: document.getElementById('btn-reset-data')
};

let selectedModeId = 'classique';
let selectedDifficultyId = 'facile';
let cardElements = [];

// Initialisation du moteur de jeu
const engine = new MemoryEngine({
  onGameStart(payload, state) {
    closeResultModal();
    el.pauseOverlay.hidden = true;
    el.cardBoard.classList.remove('is-paused');
    el.previewToast.hidden = state.status !== 'preview';
    renderBoard(state);
    updateHud(state);
    renderSelectors();
  },
  onPreviewEnd(_, state) {
    el.previewToast.hidden = true;
    syncAllCards(state);
    updateHud(state);
  },
  onCardFlip({ index }, state) {
    sound.playFlip();
    syncCardElement(index, state.cards[index]);
    updateHud(state);
  },
  onMatch({ indices, combo }, state) {
    sound.playMatch(combo);
    indices.forEach((idx) => {
      syncCardElement(idx, state.cards[idx], { justMatched: true });
    });
    updateHud(state);
  },
  onMismatch({ indices }, state) {
    sound.playMismatch();
    indices.forEach((idx) => {
      syncCardElement(idx, state.cards[idx]);
    });
    updateHud(state);
  },
  onMismatchResolved({ indices }, state) {
    indices.forEach((idx) => {
      syncCardElement(idx, state.cards[idx]);
    });
  },
  onTick(_, state) {
    updateHud(state);
  },
  onPause(_, state) {
    el.cardBoard.classList.add('is-paused');
    el.pauseOverlay.hidden = false;
    updateHud(state);
  },
  onResume(_, state) {
    el.cardBoard.classList.remove('is-paused');
    el.pauseOverlay.hidden = true;
    updateHud(state);
  },
  onStageClear(info, state) {
    sound.playStageClear();
    updateHud(state);
    openStageClearModal(info, state);
  },
  onGameEnd(summary, state) {
    if (summary.won) {
      sound.playWin();
    } else {
      sound.playLose();
    }
    const progression = storage.recordGameResult(summary);
    updateHud(state);
    updatePlayerPill();
    renderSelectors();
    openEndGameModal(summary, progression);
  }
});

/* ---------- Rendu des sélecteurs ---------- */
function renderSelectors() {
  el.modeSelector.innerHTML = '';
  const todayKey = getLocalDateKey();
  const dailyDone = storage.isDailyCompleted(todayKey);

  GAME_MODES.forEach((mode) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = `selector-pill${mode.id === selectedModeId ? ' active' : ''}`;
    btn.style.setProperty('--pill-accent', mode.accent);
    btn.setAttribute('role', 'tab');
    btn.setAttribute('aria-selected', String(mode.id === selectedModeId));
    const badge = mode.id === 'quotidien' && dailyDone ? ' ✓' : '';
    btn.innerHTML = `<span>${mode.icon} ${mode.shortLabel}${badge}</span>`;
    btn.addEventListener('click', () => {
      if (selectedModeId === mode.id) return;
      sound.playClick();
      selectedModeId = mode.id;
      startCurrentGame();
    });
    el.modeSelector.appendChild(btn);
  });

  const activeMode = MODE_MAP[selectedModeId] || MODE_MAP.classique;
  const activeState = engine.getState();
  const effectiveDiffId = activeMode.allowDifficultySelect
    ? selectedDifficultyId
    : activeState.difficultyId;

  el.difficultySelector.innerHTML = '';
  DIFFICULTIES.forEach((diff) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = `selector-pill${diff.id === effectiveDiffId ? ' active' : ''}`;
    btn.style.setProperty('--pill-accent', diff.badgeColor);
    btn.disabled = !activeMode.allowDifficultySelect;
    btn.setAttribute('role', 'tab');
    btn.setAttribute('aria-selected', String(diff.id === effectiveDiffId));
    btn.innerHTML = `<span>${diff.label}</span><span class="pill-sub">${diff.pairs}p</span>`;
    btn.addEventListener('click', () => {
      if (!activeMode.allowDifficultySelect) return;
      sound.playClick();
      selectedDifficultyId = diff.id;
      startCurrentGame();
    });
    el.difficultySelector.appendChild(btn);
  });

  el.modeDescription.textContent = activeMode.description;

  if (selectedModeId === 'quotidien') {
    const dDiff = DIFFICULTY_MAP[getDailyDifficultyId(todayKey)];
    const streak = storage.getState().daily.streak;
    el.modeExtraInfo.textContent = `${todayKey} · ${dDiff.label} (${dDiff.pairs}p) · Série ${streak} j`;
  } else if (selectedModeId === 'progressif') {
    el.modeExtraInfo.textContent = `Palier ${activeState.progressiveStageIndex + 1} / ${DIFFICULTIES.length}`;
  } else {
    const rec = storage.getRecord(selectedModeId, effectiveDiffId);
    el.modeExtraInfo.textContent = rec
      ? `Record : ${formatNumber(rec.bestScore)} pts · ${formatTime(rec.bestTime)}`
      : 'Aucun record établi';
  }
}

/* ---------- Rendu du plateau 3D ---------- */
function applyGridColumns(difficulty) {
  const isMobile = window.innerWidth <= 768;
  const cols = isMobile ? difficulty.colsMobile : difficulty.colsDesktop;
  el.cardBoard.style.setProperty('--cols', String(cols));
  el.cardBoard.classList.toggle('board-dense', difficulty.pairs >= 15 && difficulty.pairs < 24);
  el.cardBoard.classList.toggle('board-legend', difficulty.pairs >= 24);
}

function renderBoard(state) {
  applyGridColumns(state.difficulty);
  el.cardBoard.innerHTML = '';
  cardElements = [];

  const fragment = document.createDocumentFragment();
  state.cards.forEach((card, index) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'memory-card';
    btn.dataset.index = String(index);
    btn.setAttribute('aria-label', `Carte ${index + 1}`);
    btn.style.setProperty('--symbol-color', card.color);

    btn.innerHTML = `
      <div class="card-inner">
        <div class="card-face card-back" aria-hidden="true">
          <svg class="card-back-emblem" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8">
            <polygon points="12 2 21 12 12 22 3 12 12 2"/>
            <circle cx="12" cy="12" r="2.5"/>
          </svg>
        </div>
        <div class="card-face card-front">
          <svg class="card-symbol-svg" viewBox="0 0 24 24" aria-hidden="true">${card.svg}</svg>
          <span class="card-symbol-name">${card.name}</span>
        </div>
      </div>
    `;

    btn.addEventListener('click', () => {
      engine.flipCard(index);
    });

    cardElements.push(btn);
    fragment.appendChild(btn);
  });

  el.cardBoard.appendChild(fragment);
  syncAllCards(state);
}

function syncCardElement(index, card, { justMatched = false } = {}) {
  const node = cardElements[index];
  if (!node || !card) return;
  node.classList.toggle('is-flipped', card.isFlipped);
  node.classList.toggle('is-matched', card.isMatched);
  node.classList.toggle('is-mismatched', card.isMismatched);

  if (justMatched) {
    node.classList.remove('just-matched');
    void node.offsetWidth;
    node.classList.add('just-matched');
  }

  node.setAttribute(
    'aria-label',
    card.isFlipped || card.isMatched ? `Carte ${card.name}` : `Carte ${index + 1} face cachée`
  );
}

function syncAllCards(state) {
  state.cards.forEach((card, idx) => syncCardElement(idx, card));
}

/* ---------- Mise à jour du HUD ---------- */
function updateHud(state) {
  const mode = MODE_MAP[state.modeId] || MODE_MAP.classique;
  const stageSuffix =
    state.modeId === 'progressif'
      ? ` (${state.progressiveStageIndex + 1}/${DIFFICULTIES.length})`
      : '';
  el.hudLevel.textContent = `${state.difficulty.label} · ${state.totalPairs}p${stageSuffix}`;

  const isChrono = state.modeId === 'chrono';
  el.hudTimeLabel.textContent = isChrono ? 'Chrono' : 'Temps';
  const displaySec = isChrono ? Math.ceil(state.remainingMs / 1000) : state.elapsedMs / 1000;
  el.hudTime.textContent = formatTime(displaySec);
  el.hudTimeCard.classList.toggle('is-danger', isChrono && state.remainingMs <= 15000 && state.status === 'playing');

  el.hudMoves.textContent = String(state.moves);
  el.hudPairs.textContent = `${state.pairsFound} / ${state.totalPairs}`;
  el.hudScore.textContent = formatNumber(state.score);

  if (state.combo >= 2) {
    el.hudCombo.hidden = false;
    el.hudCombo.textContent = `×${state.combo}`;
  } else {
    el.hudCombo.hidden = true;
  }

  const isExtreme = state.modeId === 'extreme';
  el.hudLivesCard.hidden = !isExtreme;
  if (isExtreme) {
    el.hudLives.textContent = `${state.lives} / ${state.maxLives}`;
    el.hudLivesCard.classList.toggle('is-danger', state.lives <= 2);
  }

  const pct = state.totalPairs > 0
    ? Math.round((state.pairsFound / state.totalPairs) * 100)
    : 0;
  el.hudProgressPct.textContent = `${pct} %`;
  el.hudProgressBar.setAttribute('aria-valuenow', String(pct));
  el.hudProgressFill.style.width = `${pct}%`;

  const canPause = state.status === 'playing' || state.status === 'paused';
  el.btnPause.disabled = !canPause;
  el.btnPause.title = state.status === 'paused' ? 'Reprendre (P)' : 'Pause (P)';

  if (mode.id === 'progressif') {
    el.modeExtraInfo.textContent = `Palier ${state.progressiveStageIndex + 1} / ${DIFFICULTIES.length} · Cumul ${formatNumber(state.score)} pts`;
  }
}

function updatePlayerPill() {
  const info = storage.getLevelInfo();
  el.hudPlayerLevel.textContent = `Niv. ${info.level}`;
  el.hudPlayerXpFill.style.width = `${info.progressPct}%`;
  el.hudBadgesCount.textContent = `🏆 ${storage.getState().badges.length}`;
}

function updateSoundUi() {
  const enabled = sound.isEnabled();
  el.btnSound.classList.toggle('is-active', enabled);
  el.btnSound.setAttribute('aria-pressed', String(enabled));
  el.soundLabel.textContent = enabled ? 'Son ON' : 'Son OFF';
}

/* ---------- Modales Résultat & Palier ---------- */
function closeResultModal() {
  el.resultModal.hidden = true;
}

function openStageClearModal(info, state) {
  el.resultBadge.textContent = `PALIER ${info.stageIndex + 1} / ${DIFFICULTIES.length}`;
  el.resultBadge.classList.remove('is-loss');
  el.resultTitle.textContent = `Niveau ${state.difficulty.label} réussi !`;
  el.resultSubtitle.textContent = `Prochain défi : ${info.nextStage.label} (${info.nextStage.pairs} paires).`;
  el.resultRibbons.hidden = true;

  el.resScore.textContent = formatNumber(info.cumulativeScore);
  el.resTime.textContent = formatTime(state.elapsedMs / 1000);
  el.resMoves.textContent = String(state.moves);
  el.resXp.textContent = `+${formatNumber(info.stageScore)} pts`;

  renderBreakdown(state.scoreBreakdown);
  el.resBadges.hidden = true;

  el.btnResultPrimary.textContent = `▶ Continuer : ${info.nextStage.label}`;
  el.btnResultPrimary.onclick = () => {
    sound.playClick();
    closeResultModal();
    engine.nextProgressiveStage();
  };
  el.btnResultNext.hidden = true;
  el.resultModal.hidden = false;
}

function openEndGameModal(summary, progression) {
  const mode = MODE_MAP[summary.modeId] || MODE_MAP.classique;
  const diff = DIFFICULTY_MAP[summary.difficultyId] || DIFFICULTY_MAP.facile;

  el.resultBadge.textContent = summary.won ? 'VICTOIRE' : 'PARTIE TERMINÉE';
  el.resultBadge.classList.toggle('is-loss', !summary.won);

  if (summary.won) {
    el.resultTitle.textContent =
      summary.progressiveCleared
        ? 'Challenge progressif complété !'
        : `Grille ${diff.label} maîtrisée !`;
    el.resultSubtitle.textContent = `${mode.label} · ${summary.pairsFound}/${summary.totalPairs} paires · ${summary.mistakes} erreur(s)`;
  } else {
    el.resultTitle.textContent =
      summary.reason === 'timeout' ? 'Temps écoulé !' : 'Plus de vies disponibles !';
    el.resultSubtitle.textContent = `${summary.pairsFound}/${summary.totalPairs} paires trouvées en mode ${mode.label}.`;
  }

  // Rubans de records / montée de niveau
  const ribbons = [];
  if (progression.isNewScoreRecord && summary.won) ribbons.push('🏅 Nouveau record de score');
  if (progression.isNewTimeRecord && summary.won) ribbons.push('⚡ Nouveau record de temps');
  if (progression.leveledUp) ribbons.push(`⬆️ Niveau ${progression.levelInfo.level} atteint !`);

  if (ribbons.length) {
    el.resultRibbons.hidden = false;
    el.resultRibbons.innerHTML = ribbons
      .map((r) => `<span class="record-ribbon">${r}</span>`)
      .join('');
  } else {
    el.resultRibbons.hidden = true;
  }

  el.resScore.textContent = formatNumber(summary.score);
  el.resTime.textContent = formatTime(summary.elapsedSeconds);
  el.resMoves.textContent = String(summary.moves);
  el.resXp.textContent = `+${formatNumber(summary.xpEarned)} XP`;

  renderBreakdown(summary.scoreBreakdown);

  if (progression.newlyUnlockedBadges.length) {
    el.resBadges.hidden = false;
    el.resBadgesList.innerHTML = progression.newlyUnlockedBadges
      .map((b) => `<span class="unlocked-badge-pill">${b.icon} ${b.name}</span>`)
      .join('');
  } else {
    el.resBadges.hidden = true;
  }

  el.btnResultPrimary.textContent = '↻ Rejouer';
  el.btnResultPrimary.onclick = () => {
    sound.playClick();
    closeResultModal();
    startCurrentGame();
  };

  // Bouton niveau supérieur si victoire en mode à difficulté sélectionnable
  const curIdx = DIFFICULTIES.findIndex((d) => d.id === summary.difficultyId);
  const hasNextDiff = summary.won && mode.allowDifficultySelect && curIdx >= 0 && curIdx < DIFFICULTIES.length - 1;
  el.btnResultNext.hidden = !hasNextDiff;
  if (hasNextDiff) {
    const nextDiff = DIFFICULTIES[curIdx + 1];
    el.btnResultNext.textContent = `Passer à ${nextDiff.label} (${nextDiff.pairs}p) →`;
    el.btnResultNext.onclick = () => {
      sound.playClick();
      selectedDifficultyId = nextDiff.id;
      closeResultModal();
      startCurrentGame();
    };
  }

  el.resultModal.hidden = false;
}

function renderBreakdown(b) {
  if (!b) {
    el.resBreakdown.innerHTML = '';
    return;
  }
  el.resBreakdown.innerHTML = `
    <div class="breakdown-row"><span>Paires trouvées</span><strong class="mono">+${formatNumber(b.basePoints)}</strong></div>
    <div class="breakdown-row"><span>Bonus combo</span><strong class="mono">+${formatNumber(b.comboBonus)}</strong></div>
    <div class="breakdown-row"><span>Bonus précision mouvements</span><strong class="mono">+${formatNumber(b.efficiencyBonus)}</strong></div>
    <div class="breakdown-row"><span>Bonus rapidité</span><strong class="mono">+${formatNumber(b.speedBonus)}</strong></div>
    <div class="breakdown-row penalty"><span>Pénalité erreurs</span><strong class="mono">−${formatNumber(b.mistakePenalty)}</strong></div>
  `;
}

/* ---------- Modale Profil, Badges, Records & Historique ---------- */
function openProfileModal() {
  sound.playClick();
  const s = storage.getState();
  const info = storage.getLevelInfo();

  el.profileRankLabel.textContent = `Niveau ${info.level} · ${info.rank}`;
  el.profileXpLevel.textContent = `Niveau ${info.level} (${formatNumber(info.totalXp)} XP total)`;
  el.profileXpNumbers.textContent = `${formatNumber(info.currentLevelXp)} / ${formatNumber(info.nextLevelXp)} XP`;
  el.profileXpFill.style.width = `${info.progressPct}%`;

  el.statGames.textContent = String(s.gamesPlayed);
  el.statWins.textContent = String(s.gamesWon);
  el.statCombo.textContent = `×${s.bestCombo}`;
  el.statStreak.textContent = `${s.daily.streak} j`;

  // Onglet Badges
  const owned = new Set(s.badges);
  el.tabBadges.innerHTML = `
    <div class="badges-grid">
      ${BADGE_DEFINITIONS.map((b) => {
        const isOwned = owned.has(b.id);
        return `
          <div class="badge-item ${isOwned ? 'unlocked' : 'locked'}">
            <div class="badge-item-head"><span>${b.icon}</span><span>${b.name}</span></div>
            <p>${b.description}</p>
          </div>
        `;
      }).join('')}
    </div>
  `;

  // Onglet Records
  const recordEntries = Object.entries(s.records);
  if (!recordEntries.length) {
    el.tabRecords.innerHTML = '<div class="empty-placeholder">Aucun record enregistré pour le moment. Gagne une partie pour apparaître ici !</div>';
  } else {
    el.tabRecords.innerHTML = `
      <div class="records-list">
        ${recordEntries
          .map(([key, rec]) => {
            const [mId, dId] = key.split(':');
            const m = MODE_MAP[mId];
            const d = DIFFICULTY_MAP[dId];
            return `
              <div class="record-row">
                <div><strong>${m ? m.label : mId}</strong> · ${d ? `${d.label} (${d.pairs}p)` : dId}</div>
                <div class="mono">
                  <span class="highlight-cyan">${formatNumber(rec.bestScore)} pts</span> · ${formatTime(rec.bestTime)} · ${rec.bestMoves} mvts
                </div>
              </div>
            `;
          })
          .join('')}
      </div>
    `;
  }

  // Onglet Historique
  if (!s.history.length) {
    el.tabHistory.innerHTML = '<div class="empty-placeholder">Aucune partie dans l\'historique.</div>';
  } else {
    el.tabHistory.innerHTML = `
      <div class="history-list">
        ${s.history
          .map((item) => {
            const m = MODE_MAP[item.modeId];
            const d = DIFFICULTY_MAP[item.difficultyId];
            const dateStr = new Date(item.playedAt).toLocaleDateString('fr-FR', {
              day: '2-digit',
              month: 'short',
              hour: '2-digit',
              minute: '2-digit'
            });
            return `
              <div class="history-row ${item.won ? 'is-win' : 'is-loss'}">
                <div>
                  <strong>${item.won ? '✓' : '✕'} ${m ? m.shortLabel : item.modeId}</strong> · ${d ? d.label : item.difficultyId}
                  <div style="font-size:0.72rem;color:var(--text-muted)">${dateStr}</div>
                </div>
                <div class="mono" style="text-align:right">
                  <div><span class="highlight-cyan">${formatNumber(item.score)} pts</span> · +${item.xpEarned} XP</div>
                  <div style="font-size:0.72rem;color:var(--text-muted)">${formatTime(item.elapsedSeconds)} · ${item.moves} mvts</div>
                </div>
              </div>
            `;
          })
          .join('')}
      </div>
    `;
  }

  el.profileModal.hidden = false;
}

function closeProfileModal() {
  el.profileModal.hidden = true;
}

/* ---------- Actions principales ---------- */
function startCurrentGame() {
  engine.startGame({
    modeId: selectedModeId,
    difficultyId: selectedDifficultyId,
    progressiveStageIndex: 0
  });
}

el.btnSound.addEventListener('click', () => {
  const next = !sound.isEnabled();
  sound.setEnabled(next);
  storage.setSoundEnabled(next);
  updateSoundUi();
  if (next) sound.playClick();
});

el.btnPause.addEventListener('click', () => {
  sound.playClick();
  engine.togglePause();
});

el.btnResume.addEventListener('click', () => {
  sound.playClick();
  engine.resume();
});

el.btnRestart.addEventListener('click', () => {
  sound.playClick();
  startCurrentGame();
});

el.btnPauseRestart.addEventListener('click', () => {
  sound.playClick();
  startCurrentGame();
});

el.btnResultClose.addEventListener('click', () => {
  sound.playClick();
  closeResultModal();
});

el.btnProfile.addEventListener('click', openProfileModal);
el.btnProfileClose.addEventListener('click', () => {
  sound.playClick();
  closeProfileModal();
});

el.profileModal.addEventListener('click', (e) => {
  if (e.target === el.profileModal) closeProfileModal();
});

document.querySelectorAll('.tab-btn').forEach((btn) => {
  btn.addEventListener('click', () => {
    sound.playClick();
    const target = btn.dataset.tab;
    document.querySelectorAll('.tab-btn').forEach((b) => {
      const active = b.dataset.tab === target;
      b.classList.toggle('active', active);
      b.setAttribute('aria-selected', String(active));
    });
    el.tabBadges.hidden = target !== 'badges';
    el.tabRecords.hidden = target !== 'records';
    el.tabHistory.hidden = target !== 'history';
  });
});

el.btnResetData.addEventListener('click', () => {
  if (window.confirm('Effacer toute ta progression locale (XP, badges, records et historique) ?')) {
    storage.resetAll();
    updatePlayerPill();
    renderSelectors();
    openProfileModal();
  }
});

// Raccourcis clavier desktop
window.addEventListener('keydown', (e) => {
  if (e.target && ['INPUT', 'TEXTAREA'].includes(e.target.tagName)) return;
  if (e.key === 'p' || e.key === 'P') {
    engine.togglePause();
  } else if (e.key === 'r' || e.key === 'R') {
    startCurrentGame();
  } else if (e.key === 'm' || e.key === 'M') {
    el.btnSound.click();
  } else if (e.key === 'Escape') {
    if (!el.profileModal.hidden) closeProfileModal();
    else if (!el.resultModal.hidden) closeResultModal();
    else if (engine.getState().status === 'paused') engine.resume();
  }
});

// Recalcul colonnes sur redimensionnement mobile/desktop
window.addEventListener('resize', () => {
  const s = engine.getState();
  if (s && s.difficulty) applyGridColumns(s.difficulty);
});

// Lecture des paramètres URL éventuels (?mode=quotidien&difficulty=moyen)
function applyUrlParams() {
  const params = new URLSearchParams(window.location.search);
  const m = params.get('mode');
  const d = params.get('difficulty');
  if (m && MODE_MAP[m]) selectedModeId = m;
  if (d && DIFFICULTY_MAP[d]) selectedDifficultyId = d;
}

// Initialisation
initPwa({
  installBtn: el.btnInstall,
  statusDot: el.statusDot,
  statusText: el.statusText
});
applyUrlParams();
updateSoundUi();
updatePlayerPill();
startCurrentGame();
