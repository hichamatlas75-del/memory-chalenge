/**
 * MEMORY CHALLENGE — BRAIN TRAINING V2
 * Contrôleur principal : navigation, thème clair/sombre, 8 disciplines,
 * Défi quotidien, Test Complet, statistiques, profil et PWA.
 */

import { DISCIPLINE_BY_ID, DIFFICULTY_LEVELS, COMMON_MODES } from './core/disciplines.js';
import { computeSessionXp } from './core/progression.js';
import { getDailyChallengeSpec } from './core/daily-challenge.js';
import { CompleteTestSession } from './core/complete-test.js';
import { BrainStorage } from './storage/storage.js';
import { BrainAudio } from './audio/audio.js';
import { initPwa } from '../js/pwa.js';
import {
  THEME_OPTIONS,
  renderDashboard,
  renderStatisticsView,
  renderProfileModal,
  renderSettingsView,
  renderCompleteTestModal,
  formatTime,
  formatNum
} from './ui/render-views.js';
import { mountDisciplineRunner } from './ui/game-runners.js';

const storage = new BrainStorage();
const audio = new BrainAudio(storage.getSettings().soundEnabled);

let activeView = 'dashboard';
let activeDisciplineId = 'visual-memory';
let activeModeId = 'libre';
let activeDifficultyId = 'facile';
let activeOptions = {};
let activeRunner = null;
let isPaused = false;
let activeCompleteTest = null;
let activeDailySeed = null;

// Références DOM principales
const views = {
  dashboard: document.getElementById('view-dashboard'),
  game: document.getElementById('view-game'),
  stats: document.getElementById('view-stats'),
  settings: document.getElementById('view-settings')
};

const dom = {
  headerAvatar: document.getElementById('header-avatar'),
  headerName: document.getElementById('header-player-name'),
  headerLevel: document.getElementById('header-level'),
  headerXpFill: document.getElementById('header-xp-fill'),
  headerBadges: document.getElementById('header-badges'),
  btnQuickSound: document.getElementById('btn-quick-sound'),

  gameTitle: document.getElementById('game-title'),
  gameSubtitle: document.getElementById('game-subtitle'),
  completeTestBanner: document.getElementById('complete-test-banner'),
  controlsCard: document.getElementById('game-controls-card'),
  modePills: document.getElementById('game-mode-pills'),
  diffRow: document.getElementById('game-difficulty-row'),
  diffPills: document.getElementById('game-difficulty-pills'),
  optionsRow: document.getElementById('game-options-row'),
  optionsSlot: document.getElementById('game-options-slot'),

  hudLevel: document.getElementById('hud-level'),
  hudTimeBox: document.getElementById('hud-time-box'),
  hudTimeLabel: document.getElementById('hud-time-label'),
  hudTime: document.getElementById('hud-time'),
  hudMetricLabel: document.getElementById('hud-metric-label'),
  hudMetric: document.getElementById('hud-metric'),
  hudProgressLabel: document.getElementById('hud-progress-label'),
  hudProgressText: document.getElementById('hud-progress-text'),
  hudScore: document.getElementById('hud-score'),
  hudExtraBox: document.getElementById('hud-extra-box'),
  hudExtraLabel: document.getElementById('hud-extra-label'),
  hudExtraVal: document.getElementById('hud-extra-val'),
  progressFill: document.getElementById('game-progress-fill'),

  gameStage: document.getElementById('game-stage'),
  pauseOverlay: document.getElementById('game-pause-overlay'),

  profileModal: document.getElementById('profile-modal'),
  resultModal: document.getElementById('result-modal'),
  completeTestModal: document.getElementById('complete-test-modal')
};

/* ---------- Application des préférences & en-tête ---------- */
function applySettingsToDocument() {
  const s = storage.getSettings();
  const themeObj = THEME_OPTIONS.find((t) => t.id === s.theme) || THEME_OPTIONS[0];
  document.documentElement.dataset.theme = themeObj.id;
  document.documentElement.dataset.reducedMotion = s.reducedMotion ? 'true' : 'false';
  const metaTheme = document.querySelector('meta[name="theme-color"]');
  if (metaTheme) metaTheme.setAttribute('content', themeObj.metaColor);

  const quickThemeBtn = document.getElementById('btn-quick-theme');
  if (quickThemeBtn) {
    quickThemeBtn.title = `Thème : ${themeObj.label} (cliquer pour changer)`;
  }

  audio.setEnabled(s.soundEnabled);
  dom.btnQuickSound.classList.toggle('is-active', s.soundEnabled);
  dom.btnQuickSound.setAttribute('aria-pressed', String(s.soundEnabled));
}

function updateHeaderProfile() {
  const st = storage.getState();
  const lvl = storage.getLevelInfo();
  const name = st.playerName || 'Joueur';
  dom.headerAvatar.textContent = name.charAt(0).toUpperCase();
  dom.headerName.textContent = name;
  dom.headerLevel.textContent = `Niv. ${lvl.level}`;
  dom.headerXpFill.style.width = `${lvl.progressPct}%`;
  dom.headerBadges.textContent = `🏆 ${st.badges.length}`;
}

/* ---------- Navigation ---------- */
function stopActiveRunner() {
  if (activeRunner) {
    activeRunner.destroy();
    activeRunner = null;
  }
  isPaused = false;
  dom.pauseOverlay.hidden = true;
  dom.gameStage.classList.remove('is-paused');
}

function showView(name) {
  if (name !== 'game') {
    stopActiveRunner();
    activeCompleteTest = null;
  }
  activeView = name;
  Object.entries(views).forEach(([k, node]) => {
    node.hidden = k !== name;
  });
  document.querySelectorAll('.nav-pill').forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.nav === name);
  });

  if (name === 'dashboard') {
    renderDashboard({ storage, onPlayDiscipline: openDiscipline });
  } else if (name === 'stats') {
    renderStatisticsView(storage);
  } else if (name === 'settings') {
    renderSettingsView(
      storage,
      () => {
        applySettingsToDocument();
        renderSettingsView(storage, onSettingsChanged, onResetAll);
      },
      onResetAll
    );
  }
}

function onSettingsChanged() {
  applySettingsToDocument();
  if (activeView === 'settings') {
    renderSettingsView(storage, onSettingsChanged, onResetAll);
  }
}

function onResetAll() {
  storage.resetAll();
  applySettingsToDocument();
  updateHeaderProfile();
  showView('dashboard');
}

/* ---------- Modes & options par discipline ---------- */
function getModesForDiscipline(discId) {
  if (discId === 'visual-memory') {
    return [
      { id: 'classique', label: 'Classique' },
      { id: 'detente', label: 'Détente' },
      { id: 'chrono', label: 'Chrono' },
      { id: 'progressif', label: 'Progressif' },
      { id: 'extreme', label: 'Extrême' },
      { id: 'quotidien', label: 'Quotidien' }
    ];
  }
  return COMMON_MODES.map((m) => ({ id: m.id, label: m.label }));
}

function renderGameControls() {
  const inCompleteTest = Boolean(activeCompleteTest);
  dom.controlsCard.hidden = inCompleteTest;
  dom.completeTestBanner.hidden = !inCompleteTest;
  if (inCompleteTest) {
    const p = activeCompleteTest.getProgress();
    dom.completeTestBanner.textContent = `Test Complet · ${p.current} / ${p.total}`;
    return;
  }

  // Modes
  const modes = getModesForDiscipline(activeDisciplineId);
  if (!modes.some((m) => m.id === activeModeId)) {
    activeModeId = modes[0].id;
  }
  dom.modePills.innerHTML = '';
  modes.forEach((m) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = `choice-pill${m.id === activeModeId ? ' active' : ''}`;
    b.textContent = m.label;
    b.addEventListener('click', () => {
      audio.playClick();
      activeModeId = m.id;
      activeDailySeed = m.id === 'quotidien' ? getDailyChallengeSpec().seed : null;
      launchCurrentDiscipline();
    });
    dom.modePills.appendChild(b);
  });

  // Difficultés
  const lockDiff = activeModeId === 'progressif' || activeModeId === 'quotidien';
  dom.diffPills.innerHTML = '';
  DIFFICULTY_LEVELS.forEach((d) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = `choice-pill${d.id === activeDifficultyId ? ' active' : ''}`;
    b.disabled = lockDiff;
    b.textContent = d.label;
    b.addEventListener('click', () => {
      if (lockDiff) return;
      audio.playClick();
      activeDifficultyId = d.id;
      launchCurrentDiscipline();
    });
    dom.diffPills.appendChild(b);
  });

  // Options spécifiques par discipline
  dom.optionsSlot.innerHTML = '';
  const addOptionPill = (label, isActive, onClick) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = `choice-pill${isActive ? ' active' : ''}`;
    b.textContent = label;
    b.addEventListener('click', () => {
      audio.playClick();
      onClick();
      launchCurrentDiscipline();
    });
    dom.optionsSlot.appendChild(b);
  };

  if (activeDisciplineId === 'mental-math') {
    dom.optionsRow.hidden = false;
    addOptionPill('QCM (4 choix)', (activeOptions.inputMode || 'qcm') === 'qcm', () => { activeOptions.inputMode = 'qcm'; });
    addOptionPill('Clavier numérique', activeOptions.inputMode === 'keypad', () => { activeOptions.inputMode = 'keypad'; });
    addOptionPill(activeOptions.adaptive ? 'Adaptatif : ON' : 'Adaptatif : OFF', Boolean(activeOptions.adaptive), () => { activeOptions.adaptive = !activeOptions.adaptive; });
  } else if (activeDisciplineId === 'number-memory') {
    dom.optionsRow.hidden = false;
    addOptionPill('Ordre normal', (activeOptions.variant || 'normal') === 'normal', () => { activeOptions.variant = 'normal'; });
    addOptionPill('Séquence inversée', activeOptions.variant === 'inverse', () => { activeOptions.variant = 'inverse'; });
    addOptionPill('Répétition progressive', activeOptions.variant === 'repetition', () => { activeOptions.variant = 'repetition'; });
  } else if (activeDisciplineId === 'color-memory') {
    dom.optionsRow.hidden = false;
    addOptionPill('Audio + Visuel', activeOptions.audioVisual !== false, () => { activeOptions.audioVisual = true; });
    addOptionPill('Visuel uniquement', activeOptions.audioVisual === false, () => { activeOptions.audioVisual = false; });
  } else if (activeDisciplineId === 'word-memory') {
    dom.optionsRow.hidden = false;
    addOptionPill('Variantes mixtes', (activeOptions.variant || 'auto') === 'auto', () => { activeOptions.variant = 'auto'; });
    addOptionPill('Retrouver', activeOptions.variant === 'recall', () => { activeOptions.variant = 'recall'; });
    addOptionPill('Manquants', activeOptions.variant === 'missing', () => { activeOptions.variant = 'missing'; });
    addOptionPill('Ordre', activeOptions.variant === 'order', () => { activeOptions.variant = 'order'; });
    addOptionPill('Nouveaux', activeOptions.variant === 'novel', () => { activeOptions.variant = 'novel'; });
  } else if (activeDisciplineId === 'auditory-memory') {
    dom.optionsRow.hidden = false;
    const assist = activeOptions.visualAssist ?? storage.getSettings().auditoryVisualAssist;
    addOptionPill(assist ? 'Repère visuel : ON' : 'Repère visuel : OFF', Boolean(assist), () => { activeOptions.visualAssist = !assist; });
  } else {
    dom.optionsRow.hidden = true;
  }
}

function updateHud(data) {
  dom.hudLevel.textContent = data.level || activeDifficultyId;
  dom.hudTimeLabel.textContent = data.timeLabel || 'Temps';
  dom.hudTime.textContent = formatTime(data.timeSec || 0);
  dom.hudTimeBox.classList.toggle('is-danger', Boolean(data.timeDanger));
  dom.hudMetricLabel.textContent = data.metricLabel || 'Série';
  dom.hudMetric.textContent = data.metricVal ?? '0';
  dom.hudProgressLabel.textContent = data.progressLabel || 'Progression';
  dom.hudProgressText.textContent = data.progressText || '0 / 0';
  dom.hudScore.textContent = formatNum(data.score || 0);
  dom.progressFill.style.width = `${Math.min(100, Math.max(0, data.progressPct || 0))}%`;

  if (data.extraLabel) {
    dom.hudExtraBox.hidden = false;
    dom.hudExtraLabel.textContent = data.extraLabel;
    dom.hudExtraVal.textContent = data.extraVal || '';
  } else {
    dom.hudExtraBox.hidden = true;
  }
}

/* ---------- Lancement des disciplines ---------- */
function openDiscipline(disciplineId, { modeId = null, difficultyId = 'facile', dailySeed = null } = {}) {
  activeCompleteTest = null;
  activeDisciplineId = disciplineId;
  activeModeId = modeId || (disciplineId === 'visual-memory' ? 'classique' : 'libre');
  activeDifficultyId = difficultyId;
  activeDailySeed = dailySeed;
  activeOptions = {};
  showView('game');
  launchCurrentDiscipline();
}

function launchCurrentDiscipline() {
  stopActiveRunner();
  dom.resultModal.hidden = true;

  const disc = DISCIPLINE_BY_ID[activeDisciplineId];
  dom.gameTitle.textContent = disc ? disc.name : 'Entraînement';
  dom.gameSubtitle.textContent = disc ? disc.description : '';
  renderGameControls();

  const isShortTest = Boolean(activeCompleteTest);
  const runnerOptions = {
    ...activeOptions,
    visualAssist: activeOptions.visualAssist ?? storage.getSettings().auditoryVisualAssist
  };

  activeRunner = mountDisciplineRunner(activeDisciplineId, {
    stage: dom.gameStage,
    difficultyId: activeDifficultyId,
    modeId: activeModeId,
    options: runnerOptions,
    seed: activeDailySeed,
    audio,
    isShortTest,
    updateHud,
    onStageClear(stageInfo) {
      openStageClearModal(stageInfo);
    },
    onComplete(summary) {
      handleSessionComplete(summary);
    }
  });
}

function handleSessionComplete(summary) {
  if (summary.won) audio.playWin(); else audio.playLose();

  // Parcours Test Complet : enregistrer l'étape et passer à la discipline suivante
  if (activeCompleteTest) {
    const xp = computeSessionXp({
      won: summary.won,
      correctCount: summary.correctCount,
      totalCount: summary.totalCount,
      difficultyId: summary.difficultyId,
      modeId: 'libre'
    });
    storage.recordSession({ ...summary, xpEarned: xp });
    updateHeaderProfile();

    const finishedAll = activeCompleteTest.recordStepResult(summary);
    if (finishedAll) {
      const report = activeCompleteTest.buildReport();
      storage.recordCompleteTest(report);
      updateHeaderProfile();
      activeCompleteTest = null;
      stopActiveRunner();
      renderCompleteTestModal(report, () => {
        dom.completeTestModal.hidden = true;
        showView('dashboard');
      });
      dom.completeTestModal.hidden = false;
      return;
    }

    // Étape suivante du Test Complet
    activeDisciplineId = activeCompleteTest.getCurrentDisciplineId();
    activeDifficultyId = 'facile';
    activeModeId = activeDisciplineId === 'visual-memory' ? 'classique' : 'libre';
    launchCurrentDiscipline();
    return;
  }

  // Session standard (ou Challenge progressif hors Mémoire Visuelle)
  const xpEarned = summary.xpEarned || computeSessionXp({
    won: summary.won,
    correctCount: summary.correctCount,
    totalCount: summary.totalCount,
    difficultyId: summary.difficultyId,
    modeId: summary.modeId,
    streakDays: storage.getState().daily.streak || 0
  });

  const prog = storage.recordSession({ ...summary, xpEarned });
  updateHeaderProfile();
  openResultModal(summary, prog);
}

/* ---------- Modales Résultat & Palier ---------- */
function openStageClearModal(info) {
  document.getElementById('result-tag').textContent = 'PALIER VALIDÉ';
  document.getElementById('result-title').textContent = info.stageLabel;
  document.getElementById('result-subtitle').textContent = 'Prépare-toi pour le palier suivant.';
  document.getElementById('result-ribbons').hidden = true;
  document.getElementById('res-score').textContent = formatNum(info.score);
  document.getElementById('res-accuracy').textContent = '100 %';
  document.getElementById('res-time').textContent = dom.hudTime.textContent;
  document.getElementById('res-xp').textContent = 'En cours';
  document.getElementById('result-extra').textContent = '';
  document.getElementById('result-badges-wrap').hidden = true;

  const btnReplay = document.getElementById('btn-result-replay');
  btnReplay.textContent = `▶ ${info.nextLabel}`;
  btnReplay.onclick = () => {
    dom.resultModal.hidden = true;
    info.onContinue();
  };
  document.getElementById('btn-result-next').hidden = true;
  dom.resultModal.hidden = false;
}

function openResultModal(summary, prog) {
  const disc = DISCIPLINE_BY_ID[summary.disciplineId];
  const accuracy = summary.totalCount > 0
    ? Math.round((summary.correctCount / summary.totalCount) * 100)
    : 0;

  document.getElementById('result-tag').textContent = summary.won ? 'SESSION RÉUSSIE' : 'SESSION TERMINÉE';
  document.getElementById('result-title').textContent = summary.won
    ? `Bravo ! ${disc ? disc.name : ''}`
    : `Continue ton entraînement !`;
  document.getElementById('result-subtitle').textContent =
    `${summary.correctCount} / ${summary.totalCount} réussites · ${summary.mistakes} erreur(s)`;

  const ribbons = [];
  if (prog.isNewScoreRecord && summary.won) ribbons.push('<span class="tile-tag tag-orange">🏅 Nouveau record</span>');
  if (prog.leveledUp) ribbons.push(`<span class="tile-tag tag-violet">⬆️ Niveau ${prog.levelInfo.level} atteint</span>`);
  if (prog.alreadyCompletedDaily) ribbons.push('<span class="tile-tag tag-blue">Défi du jour déjà récompensé</span>');

  const ribEl = document.getElementById('result-ribbons');
  ribEl.hidden = ribbons.length === 0;
  ribEl.innerHTML = ribbons.join('');

  document.getElementById('res-score').textContent = formatNum(summary.score);
  document.getElementById('res-accuracy').textContent = `${accuracy} %`;
  document.getElementById('res-time').textContent = formatTime(summary.elapsedSeconds);
  document.getElementById('res-xp').textContent = `+${formatNum(prog.effectiveXp)} XP`;
  document.getElementById('result-extra').textContent = '';

  const badgesWrap = document.getElementById('result-badges-wrap');
  if (prog.newlyUnlockedBadges.length) {
    badgesWrap.hidden = false;
    document.getElementById('result-badges-list').innerHTML = prog.newlyUnlockedBadges
      .map((b) => `<span class="tile-tag tag-orange">${b.icon} ${b.name}</span>`)
      .join('');
  } else {
    badgesWrap.hidden = true;
  }

  const btnReplay = document.getElementById('btn-result-replay');
  btnReplay.textContent = '↻ Rejouer';
  btnReplay.onclick = () => {
    dom.resultModal.hidden = true;
    launchCurrentDiscipline();
  };

  // Bouton niveau supérieur si Challenge progressif ou victoire
  const curIdx = DIFFICULTY_LEVELS.findIndex((d) => d.id === activeDifficultyId);
  const btnNext = document.getElementById('btn-result-next');
  const canAdvance = summary.won && curIdx >= 0 && curIdx < DIFFICULTY_LEVELS.length - 1 && activeModeId !== 'quotidien';
  btnNext.hidden = !canAdvance;
  if (canAdvance) {
    const nextDiff = DIFFICULTY_LEVELS[curIdx + 1];
    btnNext.textContent = `Niveau ${nextDiff.label} →`;
    btnNext.onclick = () => {
      activeDifficultyId = nextDiff.id;
      dom.resultModal.hidden = true;
      launchCurrentDiscipline();
    };
  }

  dom.resultModal.hidden = false;
}

/* ---------- Pause / Reprise ---------- */
function togglePause() {
  if (activeView !== 'game' || !activeRunner) return;
  if (!isPaused) {
    isPaused = true;
    activeRunner.pause();
    dom.gameStage.classList.add('is-paused');
    dom.pauseOverlay.hidden = false;
  } else {
    isPaused = false;
    dom.pauseOverlay.hidden = true;
    dom.gameStage.classList.remove('is-paused');
    activeRunner.resume();
  }
}

/* ---------- Événements globaux ---------- */
document.getElementById('nav-brand-home').addEventListener('click', () => showView('dashboard'));
document.getElementById('nav-dashboard').addEventListener('click', () => showView('dashboard'));
document.getElementById('nav-stats').addEventListener('click', () => showView('stats'));
document.getElementById('nav-settings').addEventListener('click', () => showView('settings'));
document.getElementById('btn-stats-back').addEventListener('click', () => showView('dashboard'));
document.getElementById('btn-settings-back').addEventListener('click', () => showView('dashboard'));
document.getElementById('btn-game-back').addEventListener('click', () => showView('dashboard'));
document.getElementById('btn-pause-home').addEventListener('click', () => showView('dashboard'));
document.getElementById('btn-result-home').addEventListener('click', () => {
  dom.resultModal.hidden = true;
  showView('dashboard');
});

document.getElementById('btn-game-pause').addEventListener('click', () => {
  audio.playClick();
  togglePause();
});
document.getElementById('btn-game-resume').addEventListener('click', () => {
  audio.playClick();
  togglePause();
});
document.getElementById('btn-game-restart').addEventListener('click', () => {
  audio.playClick();
  launchCurrentDiscipline();
});
document.getElementById('btn-pause-restart').addEventListener('click', () => {
  audio.playClick();
  launchCurrentDiscipline();
});

document.getElementById('btn-quick-theme').addEventListener('click', () => {
  const current = storage.getSettings().theme || 'light';
  const idx = THEME_OPTIONS.findIndex((t) => t.id === current);
  const next = THEME_OPTIONS[(idx + 1) % THEME_OPTIONS.length];
  storage.updateSettings({ theme: next.id });
  onSettingsChanged();
  audio.playClick();
});

dom.btnQuickSound.addEventListener('click', () => {
  const next = !storage.getSettings().soundEnabled;
  storage.updateSettings({ soundEnabled: next });
  applySettingsToDocument();
  if (next) audio.playClick();
});

document.getElementById('btn-open-profile').addEventListener('click', () => {
  audio.playClick();
  renderProfileModal(storage, updateHeaderProfile);
  dom.profileModal.hidden = false;
});
document.getElementById('btn-close-profile').addEventListener('click', () => {
  dom.profileModal.hidden = true;
});
dom.profileModal.addEventListener('click', (e) => {
  if (e.target === dom.profileModal) dom.profileModal.hidden = true;
});

document.getElementById('btn-close-complete-test').addEventListener('click', () => {
  dom.completeTestModal.hidden = true;
  showView('dashboard');
});

// Défi Quotidien
document.getElementById('btn-start-daily').addEventListener('click', () => {
  audio.playClick();
  const spec = getDailyChallengeSpec();
  openDiscipline(spec.disciplineId, {
    modeId: 'quotidien',
    difficultyId: spec.difficultyId,
    dailySeed: spec.seed
  });
});

// Test Complet (8 disciplines)
document.getElementById('btn-start-complete-test').addEventListener('click', () => {
  audio.playClick();
  activeCompleteTest = new CompleteTestSession();
  activeDisciplineId = activeCompleteTest.getCurrentDisciplineId();
  activeDifficultyId = 'facile';
  activeModeId = activeDisciplineId === 'visual-memory' ? 'classique' : 'libre';
  activeDailySeed = null;
  activeOptions = {};
  showView('game');
  launchCurrentDiscipline();
});

// Raccourcis clavier
window.addEventListener('keydown', (e) => {
  if (e.target && ['INPUT', 'TEXTAREA'].includes(e.target.tagName)) return;
  if (e.key === 'p' || e.key === 'P') togglePause();
  else if (e.key === 'm' || e.key === 'M') dom.btnQuickSound.click();
  else if (e.key === 'Escape') {
    if (!dom.profileModal.hidden) dom.profileModal.hidden = true;
    else if (!dom.resultModal.hidden) dom.resultModal.hidden = true;
    else if (isPaused) togglePause();
  }
});

// Initialisation PWA & application
initPwa({
  installBtn: document.getElementById('btn-install'),
  statusDot: document.getElementById('status-dot'),
  statusText: document.getElementById('status-text')
});

applySettingsToDocument();
updateHeaderProfile();
showView('dashboard');
