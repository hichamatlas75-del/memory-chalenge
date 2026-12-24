/**
 * MEMORY CHALLENGE V2 — Rendu des vues Tableau de bord, Statistiques, Profil & Paramètres
 */

import { DISCIPLINES, DISCIPLINE_BY_ID } from '../core/disciplines.js';
import { BADGES } from '../core/achievements.js';
import { buildStatisticsReport } from '../core/statistics.js';
import { getDailyChallengeSpec } from '../core/daily-challenge.js';

export function formatTime(sec) {
  const s = Math.max(0, Math.floor(sec || 0));
  const m = Math.floor(s / 60);
  const r = s % 60;
  return `${String(m).padStart(2, '0')}:${String(r).padStart(2, '0')}`;
}

export function formatDuration(totalSec) {
  const s = Math.max(0, Math.floor(totalSec || 0));
  if (s < 60) return `${s} s`;
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  return h > 0 ? `${h} h ${m} min` : `${m} min`;
}

export function formatNum(n) {
  return new Intl.NumberFormat('fr-FR').format(Math.round(n || 0));
}

export function renderDashboard({ storage, onPlayDiscipline }) {
  const grid = document.getElementById('disciplines-grid');
  grid.innerHTML = '';

  DISCIPLINES.forEach((disc) => {
    const summary = storage.getDisciplineSummary(disc.id);
    const card = document.createElement('article');
    card.className = 'discipline-card';
    card.style.setProperty('--card-accent', disc.accent);
    card.style.setProperty('--card-accent-soft', disc.accentSoft);
    card.innerHTML = `
      <div class="disc-card-top">
        <span class="disc-icon-box" aria-hidden="true">
          <svg viewBox="0 0 24 24">${disc.iconSvg}</svg>
        </span>
        <span class="disc-level-badge">Niv. ${summary.level}</span>
      </div>
      <h3>${disc.name}</h3>
      <p>${disc.description}</p>
      <div class="disc-metrics">
        <span>Meilleur score : <strong class="mono">${formatNum(summary.bestScore)}</strong></span>
        <span>Sessions : <strong class="mono">${summary.sessions}</strong></span>
      </div>
      <button type="button" class="btn-play-disc" data-discipline="${disc.id}">JOUER</button>
    `;
    card.querySelector('.btn-play-disc').addEventListener('click', () => onPlayDiscipline(disc.id));
    grid.appendChild(card);
  });

  // Carte Défi Quotidien
  const dailySpec = getDailyChallengeSpec();
  const dailyDone = storage.isDailyCompleted(dailySpec.dateKey);
  const streak = storage.getState().daily.streak || 0;
  document.getElementById('daily-streak-pill').textContent = `Série : ${streak} j`;
  document.getElementById('daily-card-title').textContent =
    `${dailySpec.discipline.name} · ${dailySpec.difficulty.label}`;
  document.getElementById('daily-card-desc').textContent = dailyDone
    ? `Défi du ${dailySpec.dateKey} déjà validé ! Tu peux t'entraîner à nouveau (récompense XP déjà obtenue).`
    : `Défi du ${dailySpec.dateKey} : réussis cette session pour prolonger ta série quotidienne.`;
  document.getElementById('btn-start-daily').textContent = dailyDone ? 'Rejouer (libre)' : 'Lancer le défi';
}

function renderBarChartSvg(items, valueKey, color, emptyText) {
  const maxVal = Math.max(1, ...items.map((i) => i[valueKey] || 0));
  if (items.every((i) => (i[valueKey] || 0) === 0)) {
    return `<p class="muted-note">${emptyText}</p>`;
  }
  const width = 320;
  const height = 140;
  const barW = Math.floor((width - 24) / items.length) - 8;
  const bars = items.map((item, idx) => {
    const val = item[valueKey] || 0;
    const h = Math.max(4, Math.round((val / maxVal) * 90));
    const x = 14 + idx * (barW + 8);
    const y = 108 - h;
    return `
      <g>
        <rect x="${x}" y="${y}" width="${barW}" height="${h}" rx="5" fill="${color}" opacity="0.88"/>
        <text x="${x + barW / 2}" y="${y - 4}" text-anchor="middle" font-size="10" fill="currentColor" opacity="0.78">${val}</text>
        <text x="${x + barW / 2}" y="128" text-anchor="middle" font-size="10" fill="currentColor" opacity="0.72">${item.label}</text>
      </g>
    `;
  }).join('');
  return `<svg viewBox="0 0 ${width} ${height}" width="100%" height="150" role="img" aria-label="Graphique de progression">${bars}</svg>`;
}

export function renderStatisticsView(storage) {
  const container = document.getElementById('stats-content');
  const report = buildStatisticsReport(storage.getState());

  container.innerHTML = `
    <div class="stats-kpi-grid">
      <div class="stat-card"><span>Sessions jouées</span><strong class="mono accent-blue">${report.sessions}</strong></div>
      <div class="stat-card"><span>Temps total de jeu</span><strong class="mono">${formatDuration(report.totalTimeSec)}</strong></div>
      <div class="stat-card"><span>Taux de réussite global</span><strong class="mono accent-teal">${report.globalSuccessRate} %</strong></div>
      <div class="stat-card"><span>Temps moyen / réponse</span><strong class="mono">${report.avgResponseMs ? `${(report.avgResponseMs / 1000).toFixed(1)} s` : '—'}</strong></div>
      <div class="stat-card"><span>Meilleur score</span><strong class="mono accent-violet">${formatNum(report.bestScore)}</strong></div>
      <div class="stat-card"><span>Série quotidienne</span><strong class="mono accent-orange">${report.dailyStreak} j (max ${report.bestDailyStreak} j)</strong></div>
    </div>

    <div class="charts-grid">
      <div class="chart-card">
        <h3>Progression hebdomadaire (sessions / 7 derniers jours)</h3>
        ${renderBarChartSvg(report.weekly, 'sessions', '#3978E8', 'Joue une session pour voir ta courbe hebdomadaire.')}
      </div>
      <div class="chart-card">
        <h3>Progression mensuelle (XP / 4 dernières semaines)</h3>
        ${renderBarChartSvg(report.monthly, 'xp', '#22B8A7', 'Aucune donnée mensuelle enregistrée pour le moment.')}
      </div>
      <div class="chart-card">
        <h3>Évolution des derniers scores</h3>
        ${renderBarChartSvg(
          report.scoreHistory.slice(-8).map((s, idx) => ({ label: `#${idx + 1}`, score: s.score })),
          'score',
          '#8064D8',
          'Termine une partie pour afficher l\'évolution des scores.'
        )}
      </div>
    </div>

    <h3 style="margin: 8px 0 12px;">Performances par discipline</h3>
    <div class="disc-stats-list">
      ${report.perDiscipline.map((d) => `
        <div class="disc-stat-row">
          <div style="display:flex;justify-content:space-between;align-items:center;">
            <strong>${d.name}</strong>
            <span class="lvl-tag">Niv. ${d.level}</span>
          </div>
          <div style="display:flex;justify-content:space-between;font-size:0.82rem;color:var(--text-secondary);">
            <span>Réussite : <strong class="mono" style="color:var(--text-main)">${d.successRate} %</strong></span>
            <span>Record : <strong class="mono" style="color:var(--text-main)">${formatNum(d.bestScore)}</strong></span>
            <span>Sessions : <strong class="mono" style="color:var(--text-main)">${d.sessions}</strong></span>
          </div>
          <div class="progress-track">
            <div class="progress-fill" style="width:${d.successRate}%;background:${d.accent};"></div>
          </div>
        </div>
      `).join('')}
    </div>

    <div class="disclaimer-box">
      <strong>Note :</strong> Ces statistiques résument uniquement tes résultats et ta régularité dans les jeux de MEMORY CHALLENGE. Elles ne constituent pas une mesure scientifique de l'intelligence ni une évaluation médicale.
    </div>
  `;
}

export function renderProfileModal(storage, onProfileChanged) {
  const state = storage.getState();
  const lvl = storage.getLevelInfo();
  const owned = new Set(state.badges);

  document.getElementById('profile-subtitle').textContent =
    `Niveau ${lvl.level} · ${lvl.rank} · ${formatNum(lvl.totalXp)} XP`;

  const body = document.getElementById('profile-modal-body');
  body.innerHTML = `
    <div style="display:flex;gap:10px;align-items:center;flex-wrap:wrap;margin-bottom:14px;">
      <label for="player-name-input" style="font-weight:700;font-size:0.88rem;">Nom du joueur :</label>
      <input id="player-name-input" type="text" maxlength="24" value="${state.playerName || 'Joueur'}" style="padding:7px 12px;border-radius:10px;border:1px solid var(--border);background:var(--bg-subtle);" />
      <button type="button" class="btn-outline-sm" id="btn-save-name">Enregistrer</button>
    </div>

    <div class="stat-card" style="margin-bottom:16px;">
      <div style="display:flex;justify-content:space-between;font-size:0.86rem;">
        <strong>Niveau ${lvl.level} — ${lvl.rank}</strong>
        <span class="mono">${formatNum(lvl.currentLevelXp)} / ${formatNum(lvl.nextLevelXp)} XP</span>
      </div>
      <div class="progress-track" style="margin-top:6px;">
        <div class="progress-fill" style="width:${lvl.progressPct}%"></div>
      </div>
    </div>

    <h3 style="margin:0 0 10px;">Badges (${owned.size} / ${BADGES.length})</h3>
    <div class="badges-grid" style="margin-bottom:18px;">
      ${BADGES.map((b) => `
        <div class="badge-card ${owned.has(b.id) ? 'unlocked' : 'locked'}">
          <strong>${b.icon} ${b.name}</strong>
          <p>${b.description}</p>
        </div>
      `).join('')}
    </div>

    <h3 style="margin:0 0 10px;">Dernières sessions</h3>
    ${state.history.length === 0
      ? '<p class="muted-note">Aucune session enregistrée pour le moment.</p>'
      : `<div style="display:flex;flex-direction:column;gap:8px;">
          ${state.history.slice(0, 12).map((h) => {
            const d = DISCIPLINE_BY_ID[h.disciplineId];
            return `
              <div style="display:flex;justify-content:space-between;align-items:center;padding:9px 12px;border-radius:10px;background:var(--bg-subtle);font-size:0.84rem;">
                <div><strong>${h.won ? '✓' : '•'} ${d ? d.name : h.disciplineId}</strong> · ${h.difficultyId}</div>
                <div class="mono"><strong class="accent-blue">${formatNum(h.score)} pts</strong> · +${h.xpEarned} XP</div>
              </div>
            `;
          }).join('')}
        </div>`
    }
  `;

  body.querySelector('#btn-save-name').addEventListener('click', () => {
    const val = body.querySelector('#player-name-input').value;
    storage.setPlayerName(val);
    onProfileChanged();
  });
}

export const THEME_OPTIONS = [
  { id: 'light', label: 'Clair', swatch: '#F4F7FB', metaColor: '#F4F7FB' },
  { id: 'ocean', label: 'Océan', swatch: '#D7E6F4', metaColor: '#D7E6F4' },
  { id: 'lavender', label: 'Lavande', swatch: '#E1DCF4', metaColor: '#E1DCF4' },
  { id: 'sage', label: 'Sauge', swatch: '#D7E7DE', metaColor: '#D7E7DE' },
  { id: 'sand', label: 'Sable', swatch: '#ECE1D0', metaColor: '#ECE1D0' },
  { id: 'slate', label: 'Ardoise', swatch: '#CBD5E1', metaColor: '#CBD5E1' },
  { id: 'dark', label: 'Sombre', swatch: '#1E293B', metaColor: '#111827' }
];

export function renderSettingsView(storage, onSettingsChange, onResetAll) {
  const settings = storage.getSettings();
  const currentTheme = settings.theme || 'light';
  const container = document.getElementById('settings-content');

  container.innerHTML = `
    <div class="settings-grid">
      <div class="setting-card theme-picker-card">
        <div>
          <h3>Thème de couleur</h3>
          <p>Choisis entre Clair, des thèmes mi-teinte colorés (ni sombre ni clair) ou Sombre.</p>
        </div>
        <div class="theme-swatches" id="theme-swatches">
          ${THEME_OPTIONS.map((t) => `
            <button
              type="button"
              class="theme-swatch-btn${t.id === currentTheme ? ' active' : ''}"
              data-theme-pick="${t.id}"
              aria-pressed="${String(t.id === currentTheme)}"
            >
              <span class="theme-dot" style="background:${t.swatch}"></span>
              <span>${t.label}</span>
            </button>
          `).join('')}
        </div>
      </div>

      <div class="setting-card">
        <div>
          <h3>Effets sonores (Web Audio)</h3>
          <p>Sons doux lors des interactions, séquences musicales et réussites.</p>
        </div>
        <button type="button" class="btn-outline-sm" id="set-sound-btn">
          ${settings.soundEnabled ? '🔊 Activé' : '🔇 Désactivé'}
        </button>
      </div>

      <div class="setting-card">
        <div>
          <h3>Réduire les animations</h3>
          <p>Désactive les transitions rapides pour un confort visuel maximal.</p>
        </div>
        <button type="button" class="btn-outline-sm" id="set-motion-btn">
          ${settings.reducedMotion ? '✓ Activé' : 'Désactivé'}
        </button>
      </div>

      <div class="setting-card">
        <div>
          <h3>Mémoire Auditive sans son</h3>
          <p>Affiche un repère visuel clair des notes et rythmes pour l'accessibilité.</p>
        </div>
        <button type="button" class="btn-outline-sm" id="set-visual-assist-btn">
          ${settings.auditoryVisualAssist ? '✓ Activé' : 'Désactivé'}
        </button>
      </div>

      <div class="setting-card">
        <div>
          <h3>Réinitialiser la progression</h3>
          <p>Efface localement l'XP, les badges, les records et l'historique.</p>
        </div>
        <button type="button" class="btn-danger-sm" id="set-reset-btn">Réinitialiser</button>
      </div>
    </div>
  `;

  container.querySelectorAll('[data-theme-pick]').forEach((btn) => {
    btn.addEventListener('click', () => {
      storage.updateSettings({ theme: btn.dataset.themePick });
      onSettingsChange();
    });
  });

  container.querySelector('#set-sound-btn').addEventListener('click', () => {
    storage.updateSettings({ soundEnabled: !settings.soundEnabled });
    onSettingsChange();
  });

  container.querySelector('#set-motion-btn').addEventListener('click', () => {
    storage.updateSettings({ reducedMotion: !settings.reducedMotion });
    onSettingsChange();
  });

  container.querySelector('#set-visual-assist-btn').addEventListener('click', () => {
    storage.updateSettings({ auditoryVisualAssist: !settings.auditoryVisualAssist });
    onSettingsChange();
  });

  container.querySelector('#set-reset-btn').addEventListener('click', () => {
    if (window.confirm('Effacer toute la progression locale ? Cette action est irréversible.')) {
      onResetAll();
    }
  });
}

export function renderCompleteTestModal(report, onClose) {
  const body = document.getElementById('complete-test-body');
  body.innerHTML = `
    <div class="result-kpi-grid" style="margin-bottom:16px;">
      <div class="kpi-box"><span>Score total</span><strong class="mono accent-blue">${formatNum(report.totalScore)}</strong></div>
      <div class="kpi-box"><span>Réussite moyenne</span><strong class="mono accent-teal">${report.avgSuccessRate} %</strong></div>
    </div>
    <div class="disc-stats-list">
      ${report.results.map((r) => {
        const d = DISCIPLINE_BY_ID[r.disciplineId];
        return `
          <div class="disc-stat-row">
            <div style="display:flex;justify-content:space-between;">
              <strong>${d ? d.name : r.disciplineId}</strong>
              <span class="mono accent-blue">${formatNum(r.score)} pts</span>
            </div>
            <div style="display:flex;justify-content:space-between;font-size:0.82rem;color:var(--text-secondary);">
              <span>Réussite : ${r.successRate} % (${r.correctCount}/${r.totalCount})</span>
              <span>${r.elapsedSeconds} s</span>
            </div>
            <div class="progress-track">
              <div class="progress-fill" style="width:${r.successRate}%;background:${d ? d.accent : '#3978E8'};"></div>
            </div>
          </div>
        `;
      }).join('')}
    </div>
    <div class="disclaimer-box">${report.disclaimer}</div>
    <div class="modal-actions">
      <button type="button" class="btn-primary" id="btn-complete-test-done">Retour à l'accueil</button>
    </div>
  `;
  body.querySelector('#btn-complete-test-done').addEventListener('click', onClose);
}
