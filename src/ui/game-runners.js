/**
 * MEMORY CHALLENGE V2 — Lanceurs d'interface pour les 8 disciplines
 * Chaque discipline possède son propre moteur indépendant et expose { pause, resume, destroy }.
 */

import { MemoryEngine } from '../../js/engine.js';
import { DIFFICULTIES as VISUAL_DIFFICULTIES } from '../../js/config.js';
import { MentalMathEngine } from '../games/mental-math/engine.js';
import { NumberMemoryEngine } from '../games/number-memory/engine.js';
import { ColorMemoryEngine } from '../games/color-memory/engine.js';
import { WordMemoryEngine } from '../games/word-memory/engine.js';
import { LogicEngine } from '../games/logic/engine.js';
import { AttentionEngine } from '../games/attention/engine.js';
import { AuditoryMemoryEngine } from '../games/auditory-memory/engine.js';
import { MUSICAL_NOTES } from '../audio/audio.js';

function createClock({ modeId, chronoSeconds = 60, onTick, onTimeout }) {
  let elapsedMs = 0;
  let remainingMs = modeId === 'chrono' ? chronoSeconds * 1000 : 0;
  let paused = false;
  let last = Date.now();
  const id = setInterval(() => {
    if (paused) {
      last = Date.now();
      return;
    }
    const now = Date.now();
    const delta = Math.max(0, now - last);
    last = now;
    elapsedMs += delta;
    if (modeId === 'chrono') {
      remainingMs = Math.max(0, remainingMs - delta);
      onTick(elapsedMs / 1000, remainingMs / 1000);
      if (remainingMs <= 0) {
        clearInterval(id);
        onTimeout(elapsedMs / 1000);
      }
    } else {
      onTick(elapsedMs / 1000, 0);
    }
  }, 200);

  return {
    pause() { paused = true; },
    resume() { paused = false; last = Date.now(); },
    getElapsedSec() { return elapsedMs / 1000; },
    stop() { clearInterval(id); }
  };
}

/* ==========================================================================
   MODULE 1 : MÉMOIRE VISUELLE (conserve 100% du moteur V1 corrigé)
   ========================================================================== */
function mountVisualMemory({ stage, difficultyId, modeId, seed, audio, updateHud, onComplete, onStageClear, isShortTest }) {
  const mappedMode = modeId === 'libre' ? 'classique' : modeId;
  const effectiveDiff = isShortTest ? 'debutant' : difficultyId;
  const board = document.createElement('div');
  board.className = 'card-board';
  const toast = document.createElement('div');
  toast.className = 'feedback-banner ok';
  toast.hidden = true;
  toast.textContent = '⚡ Mémorise la grille ! Retournement imminent…';
  stage.innerHTML = '';
  stage.appendChild(toast);
  stage.appendChild(board);

  let cardNodes = [];
  const applyCols = (diff) => {
    const isMobile = window.innerWidth <= 768;
    board.style.setProperty('--cols', String(isMobile ? diff.colsMobile : diff.colsDesktop));
    board.classList.toggle('board-dense', diff.pairs >= 15 && diff.pairs < 24);
    board.classList.toggle('board-legend', diff.pairs >= 24);
  };

  const syncCard = (idx, card) => {
    const node = cardNodes[idx];
    if (!node || !card) return;
    node.classList.toggle('is-flipped', card.isFlipped);
    node.classList.toggle('is-matched', card.isMatched);
    node.classList.toggle('is-mismatched', card.isMismatched);
  };

  const pushHud = (s) => {
    const isChrono = s.modeId === 'chrono';
    const pct = s.totalPairs ? Math.round((s.pairsFound / s.totalPairs) * 100) : 0;
    updateHud({
      level: `${s.difficulty.label} · ${s.totalPairs}p`,
      timeLabel: isChrono ? 'Chrono' : (s.modeId === 'detente' ? 'Détente' : 'Temps'),
      timeSec: isChrono ? Math.ceil(s.remainingMs / 1000) : s.elapsedMs / 1000,
      timeDanger: isChrono && s.remainingMs <= 15000,
      metricLabel: 'Mouvements',
      metricVal: String(s.moves),
      progressLabel: 'Paires',
      progressText: `${s.pairsFound} / ${s.totalPairs}`,
      progressPct: pct,
      score: s.score,
      extraLabel: s.modeId === 'extreme' ? 'Vies' : null,
      extraVal: s.modeId === 'extreme' ? `${s.lives} / ${s.maxLives}` : null
    });
  };

  const engine = new MemoryEngine({
    onGameStart(_, s) {
      toast.hidden = s.status !== 'preview';
      applyCols(s.difficulty);
      board.innerHTML = '';
      cardNodes = [];
      s.cards.forEach((card, idx) => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'memory-card';
        btn.style.setProperty('--symbol-color', card.color);
        btn.setAttribute('aria-label', `Carte ${idx + 1}`);
        btn.innerHTML = `
          <div class="card-inner">
            <div class="card-face card-back" aria-hidden="true">
              <svg class="card-back-emblem" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <polygon points="12 2 21 12 12 22 3 12 12 2"/>
              </svg>
            </div>
            <div class="card-face card-front">
              <svg class="card-symbol-svg" viewBox="0 0 24 24" aria-hidden="true">${card.svg}</svg>
              <span class="card-symbol-name">${card.name}</span>
            </div>
          </div>
        `;
        btn.addEventListener('click', () => engine.flipCard(idx));
        cardNodes.push(btn);
        board.appendChild(btn);
        syncCard(idx, card);
      });
      pushHud(s);
    },
    onPreviewEnd(_, s) {
      toast.hidden = true;
      s.cards.forEach((c, i) => syncCard(i, c));
    },
    onCardFlip({ index }, s) {
      audio.playFlip();
      syncCard(index, s.cards[index]);
      pushHud(s);
    },
    onMatch({ indices, combo }, s) {
      audio.playMatch(combo);
      indices.forEach((i) => syncCard(i, s.cards[i]));
      pushHud(s);
    },
    onMismatch({ indices }, s) {
      audio.playMismatch();
      indices.forEach((i) => syncCard(i, s.cards[i]));
      pushHud(s);
    },
    onMismatchResolved({ indices }, s) {
      indices.forEach((i) => syncCard(i, s.cards[i]));
    },
    onTick(_, s) {
      pushHud(s);
    },
    onStageClear(info, s) {
      audio.playStageClear();
      onStageClear({
        stageLabel: `${s.difficulty.label} réussi (${info.stageIndex + 1}/${VISUAL_DIFFICULTIES.length})`,
        nextLabel: `Continuer : ${info.nextStage.label}`,
        score: info.cumulativeScore,
        onContinue: () => engine.nextProgressiveStage()
      });
    },
    onGameEnd(summary) {
      onComplete(summary);
    }
  });

  const onResize = () => applyCols(engine.getState().difficulty);
  window.addEventListener('resize', onResize);

  engine.startGame({ modeId: mappedMode, difficultyId: effectiveDiff });

  return {
    pause() { engine.pause(); },
    resume() { engine.resume(); },
    destroy() {
      window.removeEventListener('resize', onResize);
      engine.destroy();
    }
  };
}

/* ==========================================================================
   MODULE 2 : CALCUL MENTAL
   ========================================================================== */
function mountMentalMath({ stage, difficultyId, modeId, options, seed, audio, updateHud, onComplete, isShortTest }) {
  const engine = new MentalMathEngine({
    difficultyId,
    modeId,
    adaptive: Boolean(options.adaptive),
    questionCount: isShortTest ? 5 : 10,
    seed
  });
  let inputMode = options.inputMode || 'qcm';
  let keypadVal = '';
  let locked = false;
  let nextTimeout = null;

  const clock = createClock({
    modeId,
    chronoSeconds: 60,
    onTick(elapsed, rem) {
      updateHud({
        level: engine.difficultyId,
        timeLabel: modeId === 'chrono' ? 'Chrono' : (modeId === 'detente' ? 'Détente' : 'Temps'),
        timeSec: modeId === 'chrono' ? Math.ceil(rem) : elapsed,
        timeDanger: modeId === 'chrono' && rem <= 12,
        metricLabel: 'Série',
        metricVal: `×${engine.streak}`,
        progressLabel: 'Questions',
        progressText: modeId === 'chrono' ? `${engine.currentIndex}` : `${engine.currentIndex} / ${engine.questionCount}`,
        progressPct: modeId === 'chrono' ? Math.min(100, engine.currentIndex * 8) : Math.round((engine.currentIndex / engine.questionCount) * 100),
        score: engine.score
      });
    },
    onTimeout(elapsed) {
      onComplete(engine.getSummary(elapsed));
    }
  });

  function render() {
    const q = engine.currentQuestion;
    keypadVal = '';
    locked = false;
    const useKeypad = inputMode === 'keypad' && q.kind === 'numeric';

    stage.innerHTML = `
      <div class="exercise-box">
        <span class="tile-tag tag-violet">Calcul Mental · ${q.type}</span>
        <p class="exercise-prompt">${q.prompt}</p>
        ${useKeypad ? `
          <div class="keypad-display" id="math-kp-display">_</div>
          <div class="keypad-grid" id="math-kp-grid">
            ${['7', '8', '9', '4', '5', '6', '1', '2', '3', 'C', '0', '✓'].map((k) => `<button type="button" class="keypad-btn" data-key="${k}">${k}</button>`).join('')}
          </div>
        ` : `
          <div class="choices-grid" id="math-choices">
            ${q.choices.map((c) => `<button type="button" class="answer-btn" data-val="${c}">${c}</button>`).join('')}
          </div>
        `}
        <div class="feedback-banner" id="math-feedback" hidden></div>
      </div>
    `;

    const handleSubmit = (val, btnNode = null) => {
      if (locked) return;
      locked = true;
      const res = engine.submitAnswer(val);
      const fb = stage.querySelector('#math-feedback');
      fb.hidden = false;
      fb.className = `feedback-banner ${res.isCorrect ? 'ok' : 'ko'}`;
      fb.textContent = `${res.isCorrect ? '✓ Exact ! ' : `✕ Réponse : ${res.expected}. `}${res.explanation}`;
      if (btnNode) btnNode.classList.add(res.isCorrect ? 'is-correct' : 'is-wrong');
      if (res.isCorrect) audio.playMatch(res.streak); else audio.playMismatch();

      nextTimeout = setTimeout(() => {
        if (res.finished) {
          clock.stop();
          onComplete(engine.getSummary(clock.getElapsedSec()));
        } else {
          engine.nextQuestion();
          render();
        }
      }, 1150);
    };

    if (useKeypad) {
      const disp = stage.querySelector('#math-kp-display');
      stage.querySelectorAll('#math-kp-grid .keypad-btn').forEach((b) => {
        b.addEventListener('click', () => {
          const k = b.dataset.key;
          if (k === 'C') keypadVal = '';
          else if (k === '✓') {
            if (keypadVal.length) handleSubmit(keypadVal);
            return;
          } else if (keypadVal.length < 6) {
            keypadVal += k;
          }
          disp.textContent = keypadVal || '_';
        });
      });
    } else {
      stage.querySelectorAll('#math-choices .answer-btn').forEach((b) => {
        b.addEventListener('click', () => handleSubmit(b.dataset.val, b));
      });
    }
  }

  render();

  return {
    pause() { clock.pause(); },
    resume() { clock.resume(); },
    destroy() {
      clock.stop();
      if (nextTimeout) clearTimeout(nextTimeout);
    }
  };
}

/* ==========================================================================
   MODULE 3 : MÉMOIRE DES CHIFFRES
   ========================================================================== */
function mountNumberMemory({ stage, difficultyId, modeId, options, seed, audio, updateHud, onComplete, isShortTest }) {
  const engine = new NumberMemoryEngine({
    difficultyId,
    modeId,
    variant: options.variant || 'normal',
    rounds: isShortTest ? 3 : 5,
    seed
  });
  let timerId = null;
  let value = '';

  const clock = createClock({
    modeId,
    chronoSeconds: 75,
    onTick(elapsed, rem) {
      updateHud({
        level: `${difficultyId} (${engine.variant})`,
        timeLabel: modeId === 'chrono' ? 'Chrono' : (modeId === 'detente' ? 'Détente' : 'Temps'),
        timeSec: modeId === 'chrono' ? Math.ceil(rem) : elapsed,
        timeDanger: modeId === 'chrono' && rem <= 12,
        metricLabel: 'Série',
        metricVal: `×${engine.streak}`,
        progressLabel: 'Manches',
        progressText: `${engine.roundIndex} / ${engine.rounds}`,
        progressPct: Math.round((engine.roundIndex / engine.rounds) * 100),
        score: engine.score
      });
    },
    onTimeout(elapsed) {
      onComplete(engine.getSummary(elapsed));
    }
  });

  function showPhase(roundData) {
    stage.innerHTML = `
      <div class="exercise-box">
        <span class="tile-tag tag-teal">Manche ${roundData.round} / ${roundData.totalRounds} · Mémorise</span>
        <p class="exercise-sub">${roundData.variant === 'inverse' ? 'Retiens la séquence : tu devras la saisir À L\'ENVERS.' : 'Mémorise ces chiffres attentivement :'}</p>
        <div class="sequence-display">${roundData.sequence}</div>
      </div>
    `;
    timerId = setTimeout(() => {
      engine.markInputStart();
      inputPhase(roundData);
    }, roundData.displayMs);
  }

  function inputPhase(roundData) {
    value = '';
    stage.innerHTML = `
      <div class="exercise-box">
        <span class="tile-tag tag-blue">Manche ${roundData.round} / ${roundData.totalRounds} · Restitution</span>
        <p class="exercise-prompt">${roundData.variant === 'inverse' ? 'Saisis la séquence en ordre INVERSÉ' : 'Restitue la séquence de chiffres'}</p>
        <div class="keypad-display" id="num-disp">_</div>
        <div class="keypad-grid" id="num-kp">
          ${['7', '8', '9', '4', '5', '6', '1', '2', '3', '⌫', '0', '✓'].map((k) => `<button type="button" class="keypad-btn" data-key="${k}">${k}</button>`).join('')}
        </div>
        <div class="feedback-banner" id="num-fb" hidden></div>
      </div>
    `;

    const disp = stage.querySelector('#num-disp');
    const submit = () => {
      if (!value.length) return;
      const res = engine.submitAnswer(value);
      const fb = stage.querySelector('#num-fb');
      fb.hidden = false;
      fb.className = `feedback-banner ${res.isCorrect ? 'ok' : 'ko'}`;
      fb.textContent = res.isCorrect
        ? `✓ Parfait ! Séquence validée (${res.expected}).`
        : `✕ Attendu : ${res.expected} (affiché : ${res.shown}).`;
      if (res.isCorrect) audio.playMatch(res.streak); else audio.playMismatch();

      timerId = setTimeout(() => {
        if (res.finished) {
          clock.stop();
          onComplete(engine.getSummary(clock.getElapsedSec()));
        } else {
          showPhase(engine.prepareRound());
        }
      }, 1200);
    };

    stage.querySelectorAll('#num-kp .keypad-btn').forEach((b) => {
      b.addEventListener('click', () => {
        const k = b.dataset.key;
        if (k === '⌫') value = value.slice(0, -1);
        else if (k === '✓') { submit(); return; }
        else if (value.length < 14) value += k;
        disp.textContent = value || '_';
      });
    });
  }

  showPhase(engine.prepareRound());

  return {
    pause() { clock.pause(); },
    resume() { clock.resume(); },
    destroy() {
      clock.stop();
      if (timerId) clearTimeout(timerId);
    }
  };
}

/* ==========================================================================
   MODULE 4 : MÉMOIRE DES COULEURS
   ========================================================================== */
function mountColorMemory({ stage, difficultyId, modeId, options, seed, audio, updateHud, onComplete, isShortTest }) {
  const engine = new ColorMemoryEngine({
    difficultyId,
    modeId,
    audioVisual: options.audioVisual !== false,
    seed
  });
  if (isShortTest) engine.cfg.targetRounds = 3;

  let playingSeq = false;
  let timers = [];
  const clearAll = () => { timers.forEach(clearTimeout); timers = []; };

  const clock = createClock({
    modeId,
    chronoSeconds: 75,
    onTick(elapsed, rem) {
      updateHud({
        level: `${difficultyId} · ${engine.pads.length} couleurs`,
        timeLabel: modeId === 'chrono' ? 'Chrono' : (modeId === 'detente' ? 'Détente' : 'Temps'),
        timeSec: modeId === 'chrono' ? Math.ceil(rem) : elapsed,
        timeDanger: modeId === 'chrono' && rem <= 12,
        metricLabel: 'Longueur',
        metricVal: `${engine.sequence.length}`,
        progressLabel: 'Manches',
        progressText: `${engine.round} / ${engine.cfg.targetRounds}`,
        progressPct: Math.round(((engine.round - 1) / engine.cfg.targetRounds) * 100),
        score: engine.score,
        extraLabel: modeId === 'detente' ? null : 'Vies',
        extraVal: modeId === 'detente' ? null : String(engine.lives)
      });
    },
    onTimeout(elapsed) {
      onComplete(engine.getSummary(elapsed));
    }
  });

  stage.innerHTML = `
    <div class="exercise-box">
      <span class="tile-tag tag-orange" id="color-status">Observe la séquence…</span>
      <div class="color-pads-grid ${engine.pads.length > 4 ? 'pads-6' : ''}" id="color-pads">
        ${engine.pads.map((p, idx) => `<button type="button" class="color-pad" data-idx="${idx}" style="--pad-color:${p.hex}">${p.label}</button>`).join('')}
      </div>
      <div style="display:flex;gap:10px;align-items:center;">
        <button type="button" class="btn-outline-sm" id="btn-replay-colors">↻ Revoir la séquence</button>
      </div>
      <div class="feedback-banner" id="color-fb" hidden></div>
    </div>
  `;

  const padNodes = Array.from(stage.querySelectorAll('.color-pad'));
  const statusEl = stage.querySelector('#color-status');
  const fbEl = stage.querySelector('#color-fb');

  function flashPad(idx, ms = 360) {
    const node = padNodes[idx];
    if (!node) return;
    node.classList.add('is-lit');
    if (engine.audioVisual) audio.playNote(engine.pads[idx].noteIndex, 0.25);
    timers.push(setTimeout(() => node.classList.remove('is-lit'), ms));
  }

  function playSequence() {
    clearAll();
    playingSeq = true;
    fbEl.hidden = true;
    statusEl.textContent = `Observe la séquence (${engine.sequence.length} couleurs)…`;
    engine.sequence.forEach((padIdx, step) => {
      timers.push(setTimeout(() => flashPad(padIdx, Math.round(engine.cfg.stepMs * 0.65)), 400 + step * engine.cfg.stepMs));
    });
    timers.push(setTimeout(() => {
      playingSeq = false;
      engine.markInputStart();
      statusEl.textContent = 'À toi ! Reproduis la séquence dans l\'ordre.';
    }, 500 + engine.sequence.length * engine.cfg.stepMs));
  }

  padNodes.forEach((btn, idx) => {
    btn.addEventListener('click', () => {
      if (playingSeq) return;
      flashPad(idx, 200);
      const res = engine.pressPad(idx);
      if (!res.isCorrect) {
        audio.playMismatch();
        fbEl.hidden = false;
        fbEl.className = 'feedback-banner ko';
        fbEl.textContent = res.finished
          ? '✕ Plus de vies ! Session terminée.'
          : '✕ Mauvaise couleur ! Observe à nouveau la séquence.';
        timers.push(setTimeout(() => {
          if (res.finished) {
            clock.stop();
            onComplete(engine.getSummary(clock.getElapsedSec()));
          } else {
            playSequence();
          }
        }, 1000));
      } else if (res.roundComplete) {
        audio.playMatch(engine.streak);
        fbEl.hidden = false;
        fbEl.className = 'feedback-banner ok';
        fbEl.textContent = res.finished ? '✓ Toutes les séquences réussies !' : '✓ Séquence réussie ! Niveau suivant…';
        timers.push(setTimeout(() => {
          if (res.finished) {
            clock.stop();
            onComplete(engine.getSummary(clock.getElapsedSec()));
          } else {
            playSequence();
          }
        }, 900));
      }
    });
  });

  stage.querySelector('#btn-replay-colors').addEventListener('click', () => {
    if (!playingSeq) playSequence();
  });

  playSequence();

  return {
    pause() { clock.pause(); },
    resume() { clock.resume(); },
    destroy() { clearAll(); clock.stop(); }
  };
}

/* ==========================================================================
   MODULE 5 : MÉMOIRE DES MOTS
   ========================================================================== */
function mountWordMemory({ stage, difficultyId, modeId, options, seed, audio, updateHud, onComplete, isShortTest }) {
  const engine = new WordMemoryEngine({
    difficultyId,
    modeId,
    variant: options.variant || 'auto',
    rounds: isShortTest ? 3 : 5,
    seed
  });
  let timerId = null;

  const clock = createClock({
    modeId,
    chronoSeconds: 90,
    onTick(elapsed, rem) {
      updateHud({
        level: difficultyId,
        timeLabel: modeId === 'chrono' ? 'Chrono' : (modeId === 'detente' ? 'Détente' : 'Temps'),
        timeSec: modeId === 'chrono' ? Math.ceil(rem) : elapsed,
        timeDanger: modeId === 'chrono' && rem <= 12,
        metricLabel: 'Série',
        metricVal: `×${engine.streak}`,
        progressLabel: 'Manches',
        progressText: `${engine.roundIndex} / ${engine.rounds}`,
        progressPct: Math.round((engine.roundIndex / engine.rounds) * 100),
        score: engine.score
      });
    },
    onTimeout(elapsed) {
      onComplete(engine.getSummary(elapsed));
    }
  });

  function showWords(r) {
    stage.innerHTML = `
      <div class="exercise-box">
        <span class="tile-tag tag-blue">Manche ${r.round} / ${r.totalRounds} · Mémorise les mots</span>
        <div class="words-cloud">
          ${r.shownWords.map((w, i) => `<span class="word-chip"><small style="opacity:.65;margin-right:5px;">${i + 1}.</small>${w}</span>`).join('')}
        </div>
        <p class="exercise-sub">Retiens les mots et leur ordre…</p>
      </div>
    `;
    timerId = setTimeout(() => {
      engine.markInputStart();
      askQuestion(r);
    }, r.displayMs);
  }

  function askQuestion(r) {
    let locked = false;
    stage.innerHTML = `
      <div class="exercise-box">
        <span class="tile-tag tag-violet">Manche ${r.round} / ${r.totalRounds} · Question</span>
        <p class="exercise-prompt">${r.question}</p>
        ${r.hintList ? `<div class="words-cloud">${r.hintList.map((w) => `<span class="word-chip">${w}</span>`).join('')}</div>` : ''}
        <div class="choices-grid">
          ${r.choices.map((c) => `<button type="button" class="answer-btn" data-val="${c}">${c}</button>`).join('')}
        </div>
        <div class="feedback-banner" id="word-fb" hidden></div>
      </div>
    `;
    stage.querySelectorAll('.answer-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (locked) return;
        locked = true;
        const res = engine.submitAnswer(btn.dataset.val);
        btn.classList.add(res.isCorrect ? 'is-correct' : 'is-wrong');
        const fb = stage.querySelector('#word-fb');
        fb.hidden = false;
        fb.className = `feedback-banner ${res.isCorrect ? 'ok' : 'ko'}`;
        fb.textContent = res.isCorrect ? '✓ Bonne réponse !' : `✕ La bonne réponse était : ${res.expected}.`;
        if (res.isCorrect) audio.playMatch(res.streak); else audio.playMismatch();
        timerId = setTimeout(() => {
          if (res.finished) {
            clock.stop();
            onComplete(engine.getSummary(clock.getElapsedSec()));
          } else {
            showWords(engine.prepareRound());
          }
        }, 1100);
      });
    });
  }

  showWords(engine.currentRound);

  return {
    pause() { clock.pause(); },
    resume() { clock.resume(); },
    destroy() { clock.stop(); if (timerId) clearTimeout(timerId); }
  };
}

/* ==========================================================================
   MODULE 6 : LOGIQUE
   ========================================================================== */
function mountLogic({ stage, difficultyId, modeId, seed, audio, updateHud, onComplete, isShortTest }) {
  const engine = new LogicEngine({
    difficultyId,
    modeId,
    questionCount: isShortTest ? 4 : 8,
    seed
  });
  let timerId = null;

  const clock = createClock({
    modeId,
    chronoSeconds: 90,
    onTick(elapsed, rem) {
      updateHud({
        level: difficultyId,
        timeLabel: modeId === 'chrono' ? 'Chrono' : (modeId === 'detente' ? 'Détente' : 'Temps'),
        timeSec: modeId === 'chrono' ? Math.ceil(rem) : elapsed,
        timeDanger: modeId === 'chrono' && rem <= 12,
        metricLabel: 'Série',
        metricVal: `×${engine.streak}`,
        progressLabel: 'Défis',
        progressText: modeId === 'chrono' ? `${engine.index}` : `${engine.index} / ${engine.questionCount}`,
        progressPct: modeId === 'chrono' ? Math.min(100, engine.index * 10) : Math.round((engine.index / engine.questionCount) * 100),
        score: engine.score
      });
    },
    onTimeout(elapsed) { onComplete(engine.getSummary(elapsed)); }
  });

  function render() {
    const q = engine.currentQuestion;
    let locked = false;
    stage.innerHTML = `
      <div class="exercise-box">
        <span class="tile-tag tag-violet">${q.badge}</span>
        <p class="exercise-prompt">${q.prompt}</p>
        <div class="choices-grid">
          ${q.choices.map((c) => `<button type="button" class="answer-btn" data-val="${c}">${c}</button>`).join('')}
        </div>
        <div class="feedback-banner" id="logic-fb" hidden></div>
      </div>
    `;
    stage.querySelectorAll('.answer-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (locked) return;
        locked = true;
        const res = engine.submitAnswer(btn.dataset.val);
        btn.classList.add(res.isCorrect ? 'is-correct' : 'is-wrong');
        const fb = stage.querySelector('#logic-fb');
        fb.hidden = false;
        fb.className = `feedback-banner ${res.isCorrect ? 'ok' : 'ko'}`;
        fb.textContent = `${res.isCorrect ? '✓ Bien vu ! ' : `✕ Réponse : ${res.expected}. `}${res.explanation}`;
        if (res.isCorrect) audio.playMatch(res.streak); else audio.playMismatch();
        timerId = setTimeout(() => {
          if (res.finished) {
            clock.stop();
            onComplete(engine.getSummary(clock.getElapsedSec()));
          } else {
            engine.nextQuestion();
            render();
          }
        }, 1250);
      });
    });
  }

  render();

  return {
    pause() { clock.pause(); },
    resume() { clock.resume(); },
    destroy() { clock.stop(); if (timerId) clearTimeout(timerId); }
  };
}

/* ==========================================================================
   MODULE 7 : ATTENTION & CONCENTRATION
   ========================================================================== */
function mountAttention({ stage, difficultyId, modeId, seed, audio, updateHud, onComplete, isShortTest }) {
  const engine = new AttentionEngine({
    difficultyId,
    modeId,
    taskCount: isShortTest ? 4 : 8,
    seed
  });
  let timerId = null;

  const clock = createClock({
    modeId,
    chronoSeconds: 75,
    onTick(elapsed, rem) {
      updateHud({
        level: difficultyId,
        timeLabel: modeId === 'chrono' ? 'Chrono' : (modeId === 'detente' ? 'Détente' : 'Temps'),
        timeSec: modeId === 'chrono' ? Math.ceil(rem) : elapsed,
        timeDanger: modeId === 'chrono' && rem <= 12,
        metricLabel: 'Série',
        metricVal: `×${engine.streak}`,
        progressLabel: 'Exercices',
        progressText: modeId === 'chrono' ? `${engine.index}` : `${engine.index} / ${engine.taskCount}`,
        progressPct: modeId === 'chrono' ? Math.min(100, engine.index * 10) : Math.round((engine.index / engine.taskCount) * 100),
        score: engine.score
      });
    },
    onTimeout(elapsed) { onComplete(engine.getSummary(elapsed)); }
  });

  function render() {
    const t = engine.currentTask;
    let locked = false;
    stage.innerHTML = `
      <div class="exercise-box">
        <span class="tile-tag tag-teal">Attention · Vigilance</span>
        <p class="exercise-prompt">${t.prompt}</p>
        ${t.cells ? `
          <div class="attention-grid" style="--att-cols:${t.size}">
            ${t.cells.map((sym, idx) => `<button type="button" class="attention-cell" data-idx="${idx}" ${t.interaction === 'choice' ? 'disabled' : ''}>${sym}</button>`).join('')}
          </div>
        ` : ''}
        ${t.compareRows ? `
          <div class="compare-rows">
            <div class="compare-row"><small style="font-size:0.78rem;letter-spacing:0;">Ligne A</small><span>${t.compareRows[0].join(' ')}</span></div>
            <div class="compare-row"><small style="font-size:0.78rem;letter-spacing:0;">Ligne B</small><span>${t.compareRows[1].join(' ')}</span></div>
          </div>
        ` : ''}
        ${t.interaction === 'choice' ? `
          <div class="choices-grid">
            ${t.choices.map((c) => `<button type="button" class="answer-btn" data-val="${c}">${c}</button>`).join('')}
          </div>
        ` : ''}
        <div class="feedback-banner" id="att-fb" hidden></div>
      </div>
    `;

    const submit = (val, node) => {
      if (locked) return;
      locked = true;
      const res = engine.submitAnswer(val);
      if (node) node.classList.add(res.isCorrect ? 'is-correct' : 'is-wrong');
      const fb = stage.querySelector('#att-fb');
      fb.hidden = false;
      fb.className = `feedback-banner ${res.isCorrect ? 'ok' : 'ko'}`;
      fb.textContent = res.isCorrect ? '✓ Bien repéré !' : `✕ Attendu : ${res.expected}.`;
      if (res.isCorrect) audio.playMatch(res.streak); else audio.playMismatch();
      timerId = setTimeout(() => {
        if (res.finished) {
          clock.stop();
          onComplete(engine.getSummary(clock.getElapsedSec()));
        } else {
          engine.nextTask();
          render();
        }
      }, 950);
    };

    if (t.interaction === 'grid') {
      stage.querySelectorAll('.attention-cell').forEach((cell) => {
        cell.addEventListener('click', () => submit(Number(cell.dataset.idx), cell));
      });
    } else {
      stage.querySelectorAll('.answer-btn').forEach((btn) => {
        btn.addEventListener('click', () => submit(btn.dataset.val, btn));
      });
    }
  }

  render();

  return {
    pause() { clock.pause(); },
    resume() { clock.resume(); },
    destroy() { clock.stop(); if (timerId) clearTimeout(timerId); }
  };
}

/* ==========================================================================
   MODULE 8 : MÉMOIRE AUDITIVE (avec mode visuel sans son accessible)
   ========================================================================== */
function mountAuditoryMemory({ stage, difficultyId, modeId, options, seed, audio, updateHud, onComplete, isShortTest }) {
  const engine = new AuditoryMemoryEngine({
    difficultyId,
    modeId,
    rounds: isShortTest ? 3 : 5,
    seed
  });
  const visualAssist = Boolean(options.visualAssist) || !audio.isEnabled();
  let timers = [];
  const clearAll = () => { timers.forEach(clearTimeout); timers = []; };

  const clock = createClock({
    modeId,
    chronoSeconds: 90,
    onTick(elapsed, rem) {
      updateHud({
        level: difficultyId,
        timeLabel: modeId === 'chrono' ? 'Chrono' : (modeId === 'detente' ? 'Détente' : 'Temps'),
        timeSec: modeId === 'chrono' ? Math.ceil(rem) : elapsed,
        timeDanger: modeId === 'chrono' && rem <= 12,
        metricLabel: 'Série',
        metricVal: `×${engine.streak}`,
        progressLabel: 'Manches',
        progressText: `${engine.roundIndex} / ${engine.rounds}`,
        progressPct: Math.round((engine.roundIndex / engine.rounds) * 100),
        score: engine.score
      });
    },
    onTimeout(elapsed) { onComplete(engine.getSummary(elapsed)); }
  });

  function renderRound() {
    clearAll();
    const r = engine.currentRound;
    let userSeq = [];
    let playing = false;

    stage.innerHTML = `
      <div class="exercise-box">
        <span class="tile-tag tag-orange">Manche ${r.round} / ${r.totalRounds} · ${visualAssist ? 'Mode Visuel + Audio' : 'Écoute active'}</span>
        <p class="exercise-prompt">${r.prompt}</p>
        <div class="sequence-display" id="aud-visual-box" style="font-size:1.35rem;min-height:64px;display:flex;align-items:center;justify-content:center;">
          🔊 Prêt à écouter…
        </div>
        <button type="button" class="btn-outline-sm" id="btn-aud-play">▶ Réécouter</button>
        <div id="aud-controls" style="width:100%;"></div>
        <div class="feedback-banner" id="aud-fb" hidden></div>
      </div>
    `;

    const visualBox = stage.querySelector('#aud-visual-box');
    const controls = stage.querySelector('#aud-controls');
    const fb = stage.querySelector('#aud-fb');

    const playClip = () => {
      clearAll();
      playing = true;
      visualBox.textContent = '🎵 Lecture…';
      if (r.type === 'rhythm') {
        let offset = 350;
        r.pattern.forEach((p, idx) => {
          const dur = p === 'L' ? 420 : 180;
          timers.push(setTimeout(() => {
            audio.playRhythmTap(p === 'L');
            visualBox.textContent = visualAssist ? `Temps ${idx + 1} : ${p === 'L' ? 'LONG (—)' : 'COURT (•)'}` : `♪ Temps ${idx + 1}`;
          }, offset));
          offset += dur + 260;
        });
        timers.push(setTimeout(() => {
          playing = false;
          engine.markInputStart();
          visualBox.textContent = 'À toi de reproduire le rythme !';
        }, offset));
      } else {
        r.sequence.forEach((noteIdx, step) => {
          timers.push(setTimeout(() => {
            audio.playNote(noteIdx, 0.3);
            const note = MUSICAL_NOTES[noteIdx];
            visualBox.textContent = visualAssist
              ? `Son ${step + 1} : ${note.label}`
              : `♪ Son ${step + 1} / ${r.sequence.length}`;
          }, 350 + step * 580));
        });
        timers.push(setTimeout(() => {
          playing = false;
          engine.markInputStart();
          visualBox.textContent = 'À toi de répondre !';
        }, 450 + r.sequence.length * 580));
      }
    };

    const finalize = (answer) => {
      const res = engine.submitAnswer(answer);
      fb.hidden = false;
      fb.className = `feedback-banner ${res.isCorrect ? 'ok' : 'ko'}`;
      fb.textContent = res.isCorrect ? '✓ Oreille impeccable !' : `✕ Réponse attendue : ${res.expected}.`;
      if (res.isCorrect) audio.playMatch(res.streak); else audio.playMismatch();
      timers.push(setTimeout(() => {
        if (res.finished) {
          clock.stop();
          onComplete(engine.getSummary(clock.getElapsedSec()));
        } else {
          engine.prepareRound();
          renderRound();
        }
      }, 1150));
    };

    if (r.type === 'odd_sound') {
      controls.innerHTML = `<div class="choices-grid">${r.choices.map((c) => `<button type="button" class="answer-btn" data-val="${c}">Son n° ${c}</button>`).join('')}</div>`;
      controls.querySelectorAll('.answer-btn').forEach((b) => {
        b.addEventListener('click', () => { if (!playing) finalize(b.dataset.val); });
      });
    } else if (r.type === 'rhythm') {
      controls.innerHTML = `
        <div class="choices-grid">
          <button type="button" class="answer-btn" data-r="C">• Court</button>
          <button type="button" class="answer-btn" data-r="L">— Long</button>
        </div>
        <p class="muted-note" id="rhythm-progress">Saisie : 0 / ${r.pattern.length}</p>
      `;
      controls.querySelectorAll('.answer-btn').forEach((b) => {
        b.addEventListener('click', () => {
          if (playing) return;
          const v = b.dataset.r;
          audio.playRhythmTap(v === 'L');
          userSeq.push(v);
          controls.querySelector('#rhythm-progress').textContent = `Saisie : ${userSeq.map((x) => (x === 'L' ? '—' : '•')).join(' ')} (${userSeq.length}/${r.pattern.length})`;
          if (userSeq.length >= r.pattern.length) finalize(userSeq);
        });
      });
    } else {
      controls.innerHTML = `
        <div class="choices-grid">
          ${r.notes.map((n, idx) => `<button type="button" class="answer-btn" data-n="${idx}" style="border-color:${n.color};">${n.label}</button>`).join('')}
        </div>
        <p class="muted-note" id="seq-progress">Saisie : 0 / ${r.sequence.length}</p>
      `;
      controls.querySelectorAll('.answer-btn').forEach((b) => {
        b.addEventListener('click', () => {
          if (playing) return;
          const idx = Number(b.dataset.n);
          audio.playNote(idx, 0.22);
          userSeq.push(idx);
          controls.querySelector('#seq-progress').textContent = `Saisie : ${userSeq.map((i) => r.notes[i].label).join(' · ')} (${userSeq.length}/${r.sequence.length})`;
          if (userSeq.length >= r.sequence.length) finalize(userSeq);
        });
      });
    }

    stage.querySelector('#btn-aud-play').addEventListener('click', playClip);
    playClip();
  }

  renderRound();

  return {
    pause() { clock.pause(); },
    resume() { clock.resume(); },
    destroy() { clearAll(); clock.stop(); }
  };
}

export function mountDisciplineRunner(disciplineId, ctx) {
  switch (disciplineId) {
    case 'visual-memory': return mountVisualMemory(ctx);
    case 'mental-math': return mountMentalMath(ctx);
    case 'number-memory': return mountNumberMemory(ctx);
    case 'color-memory': return mountColorMemory(ctx);
    case 'word-memory': return mountWordMemory(ctx);
    case 'logic': return mountLogic(ctx);
    case 'attention': return mountAttention(ctx);
    case 'auditory-memory': return mountAuditoryMemory(ctx);
    default: return mountVisualMemory(ctx);
  }
}
