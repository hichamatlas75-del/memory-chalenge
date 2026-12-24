/**
 * MEMORY CHALLENGE — Synthétiseur audio procédural (Web Audio API)
 * Zéro dépendance externe, sons néon futuristes nets et réactifs.
 */

export class SoundEngine {
  constructor(enabled = true) {
    this.enabled = enabled;
    this.ctx = null;
  }

  setEnabled(enabled) {
    this.enabled = Boolean(enabled);
  }

  isEnabled() {
    return this.enabled;
  }

  _ensureContext() {
    if (!this.enabled) return null;
    if (typeof window === 'undefined') return null;
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return null;
    if (!this.ctx) {
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  _tone({ freq, endFreq = null, duration = 0.12, type = 'sine', gain = 0.08, delay = 0 }) {
    const ctx = this._ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const amp = ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (endFreq !== null) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), now + duration);
    }

    amp.gain.setValueAtTime(0.0001, now);
    amp.gain.exponentialRampToValueAtTime(gain, now + 0.012);
    amp.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(amp);
    amp.connect(ctx.destination);

    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  playFlip() {
    this._tone({ freq: 420, endFreq: 680, duration: 0.07, type: 'triangle', gain: 0.065 });
  }

  playMatch(combo = 1) {
    const semitoneBoost = Math.min(combo - 1, 7) * 55;
    const base = 523.25 + semitoneBoost;
    this._tone({ freq: base, duration: 0.11, type: 'triangle', gain: 0.085, delay: 0 });
    this._tone({ freq: base * 1.25, duration: 0.14, type: 'sine', gain: 0.09, delay: 0.07 });
    if (combo >= 3) {
      this._tone({ freq: base * 1.5, duration: 0.18, type: 'sine', gain: 0.08, delay: 0.14 });
    }
  }

  playMismatch() {
    this._tone({ freq: 240, endFreq: 165, duration: 0.15, type: 'sawtooth', gain: 0.045, delay: 0 });
    this._tone({ freq: 180, endFreq: 130, duration: 0.16, type: 'triangle', gain: 0.045, delay: 0.1 });
  }

  playStageClear() {
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((n, idx) => {
      this._tone({ freq: n, duration: 0.18, type: 'triangle', gain: 0.085, delay: idx * 0.09 });
    });
  }

  playWin() {
    const notes = [523.25, 659.25, 783.99, 1046.5, 1318.5];
    notes.forEach((n, idx) => {
      this._tone({ freq: n, duration: 0.22, type: 'triangle', gain: 0.09, delay: idx * 0.085 });
    });
  }

  playLose() {
    const notes = [330, 293.66, 246.94, 196];
    notes.forEach((n, idx) => {
      this._tone({ freq: n, duration: 0.2, type: 'sawtooth', gain: 0.045, delay: idx * 0.11 });
    });
  }

  playClick() {
    this._tone({ freq: 620, endFreq: 760, duration: 0.045, type: 'sine', gain: 0.04 });
  }
}
