/**
 * MEMORY CHALLENGE V2 — Synthétiseur Web Audio API étendu
 * Couvre les effets UI, Mémoire Visuelle, Couleurs (notes harmoniques) et Mémoire Auditive (notes & rythmes).
 */

import { SoundEngine as BaseSoundEngine } from '../../js/audio.js';

export const MUSICAL_NOTES = [
  { id: 'do', label: 'Do', freq: 261.63, color: '#3978E8' },
  { id: 're', label: 'Ré', freq: 293.66, color: '#22B8A7' },
  { id: 'mi', label: 'Mi', freq: 329.63, color: '#8064D8' },
  { id: 'sol', label: 'Sol', freq: 392.00, color: '#F5A742' },
  { id: 'la', label: 'La', freq: 440.00, color: '#E11D48' },
  { id: 'do2', label: 'Do+', freq: 523.25, color: '#0EA5E9' }
];

export class BrainAudio extends BaseSoundEngine {
  playNote(noteIndex, duration = 0.28, wave = 'triangle') {
    const note = MUSICAL_NOTES[noteIndex % MUSICAL_NOTES.length];
    this._tone({
      freq: note.freq,
      duration,
      type: wave,
      gain: 0.11
    });
  }

  playToneFreq(freq, duration = 0.26, wave = 'sine') {
    this._tone({
      freq,
      duration,
      type: wave,
      gain: 0.11
    });
  }

  playRhythmTap(accent = false) {
    this._tone({
      freq: accent ? 680 : 420,
      endFreq: accent ? 240 : 180,
      duration: 0.08,
      type: 'triangle',
      gain: accent ? 0.12 : 0.08
    });
  }
}
