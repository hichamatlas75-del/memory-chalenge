/**
 * MODULE 5 — MÉMOIRE DES MOTS
 * Bibliothèque de 108 mots français sans répétition dans une session.
 * 5 variantes : retrouver, manquant, ordre, déjà affiché, nouveau mot.
 */

import { pickUnique, shuffleArray, randInt, createSeededRng } from '../../utils/random.js';

export const FRENCH_WORDS = [
  'Soleil', 'Nuage', 'Rivière', 'Montagne', 'Forêt', 'Océan', 'Désert', 'Volcan', 'Étoile', 'Lune',
  'Jardin', 'Fleur', 'Arbre', 'Feuille', 'Racine', 'Pluie', 'Neige', 'Orage', 'Vent', 'Brise',
  'Livre', 'Cahier', 'Plume', 'Encre', 'Lettre', 'Poème', 'Roman', 'Page', 'Chapitre', 'Histoire',
  'Horloge', 'Sablier', 'Boussole', 'Carte', 'Phare', 'Navire', 'Ancre', 'Voile', 'Île', 'Port',
  'Violon', 'Piano', 'Flûte', 'Tambour', 'Guitare', 'Harpe', 'Mélodie', 'Rythme', 'Accord', 'Chant',
  'Pomme', 'Citron', 'Cerise', 'Figue', 'Amande', 'Miel', 'Pain', 'Olive', 'Thé', 'Café',
  'Pont', 'Tour', 'Arche', 'Palais', 'Place', 'Sentier', 'Village', 'Maison', 'Fenêtre', 'Balcon',
  'Aigle', 'Dauphin', 'Renard', 'Hibou', 'Papillon', 'Tortue', 'Abeille', 'Loup', 'Cerf', 'Cygne',
  'Cristal', 'Ambre', 'Saphir', 'Perle', 'Argile', 'Marbre', 'Cuivre', 'Acier', 'Verre', 'Soie',
  'Lampe', 'Miroir', 'Clé', 'Coffre', 'Cadran', 'Télescope', 'Prisme', 'Sphère', 'Échelle', 'Tapis',
  'Aurore', 'Zénith', 'Horizon', 'Écho', 'Reflet', 'Ombre', 'Étincelle', 'Source'
];

const WORDS_PER_DIFF = {
  debutant: 4,
  facile: 5,
  moyen: 6,
  difficile: 7,
  expert: 8,
  legende: 10
};

export const WORD_VARIANTS = ['recall', 'missing', 'order', 'seen', 'novel'];

export class WordMemoryEngine {
  constructor({
    difficultyId = 'facile',
    modeId = 'libre',
    variant = 'auto', // auto | recall | missing | order | seen | novel
    rounds = 5,
    seed = null
  } = {}) {
    this.difficultyId = difficultyId;
    this.modeId = modeId;
    this.requestedVariant = variant;
    this.rounds = rounds;
    this.rng = seed ? createSeededRng(seed) : Math.random;
    this.usedWords = new Set();
    this.roundIndex = 0;
    this.correctCount = 0;
    this.mistakes = 0;
    this.streak = 0;
    this.maxStreak = 0;
    this.score = 0;
    this.responseTimesMs = [];
    this.currentRound = null;
    this.inputStartedAt = Date.now();
    this.prepareRound();
  }

  _drawFreshWords(count) {
    let available = FRENCH_WORDS.filter((w) => !this.usedWords.has(w));
    if (available.length < count) {
      this.usedWords.clear();
      available = FRENCH_WORDS.slice();
    }
    const picked = pickUnique(available, count, this.rng);
    picked.forEach((w) => this.usedWords.add(w));
    return picked;
  }

  prepareRound() {
    const wordCount = WORDS_PER_DIFF[this.difficultyId] || 5;
    const variant = this.requestedVariant === 'auto'
      ? WORD_VARIANTS[this.roundIndex % WORD_VARIANTS.length]
      : this.requestedVariant;

    const shownWords = this._drawFreshWords(wordCount);
    const distractors = this._drawFreshWords(4);
    const displayMs = Math.min(7500, Math.max(3000, wordCount * 750));

    let question = '';
    let choices = [];
    let answer = '';
    let hintList = null;

    if (variant === 'missing') {
      const missingIdx = randInt(0, shownWords.length - 1, this.rng);
      answer = shownWords[missingIdx];
      hintList = shownWords.filter((_, i) => i !== missingIdx);
      question = 'Quel mot de la liste initiale a disparu ?';
      choices = shuffleArray([answer, ...distractors.slice(0, 3)], this.rng);
    } else if (variant === 'order') {
      const pos = randInt(0, shownWords.length - 1, this.rng);
      answer = shownWords[pos];
      const others = shuffleArray(shownWords.filter((_, i) => i !== pos), this.rng).slice(0, 3);
      question = `Quel mot apparaissait en position n° ${pos + 1} ?`;
      choices = shuffleArray([answer, ...others], this.rng);
    } else if (variant === 'seen') {
      const isShown = this.rng() < 0.5;
      const probe = isShown
        ? shownWords[randInt(0, shownWords.length - 1, this.rng)]
        : distractors[0];
      answer = isShown ? 'Déjà affiché' : 'Nouveau mot';
      question = `Le mot « ${probe} » faisait-il partie de la liste ?`;
      choices = ['Déjà affiché', 'Nouveau mot'];
    } else if (variant === 'novel') {
      const novelWord = distractors[0];
      const oldWords = shuffleArray(shownWords, this.rng).slice(0, 3);
      answer = novelWord;
      question = 'Lequel de ces mots est NOUVEAU (absent de la liste) ?';
      choices = shuffleArray([novelWord, ...oldWords], this.rng);
    } else {
      // recall : retrouver un mot qui était dans la liste parmi des distracteurs
      answer = shownWords[randInt(0, shownWords.length - 1, this.rng)];
      question = 'Lequel de ces mots figurait dans la liste mémorisée ?';
      choices = shuffleArray([answer, ...distractors.slice(0, 3)], this.rng);
    }

    this.currentRound = {
      round: this.roundIndex + 1,
      totalRounds: this.rounds,
      variant,
      shownWords,
      hintList,
      displayMs,
      question,
      choices,
      answer
    };
    return this.currentRound;
  }

  markInputStart(now = Date.now()) {
    this.inputStartedAt = now;
  }

  submitAnswer(choice, now = Date.now()) {
    const r = this.currentRound;
    const isCorrect = String(choice) === String(r.answer);
    const responseMs = Math.max(100, now - this.inputStartedAt);
    this.responseTimesMs.push(responseMs);
    this.roundIndex += 1;

    if (isCorrect) {
      this.correctCount += 1;
      this.streak += 1;
      this.maxStreak = Math.max(this.maxStreak, this.streak);
      this.score += 140 + r.shownWords.length * 25 + this.streak * 25;
    } else {
      this.mistakes += 1;
      this.streak = 0;
    }

    const finished = this.roundIndex >= this.rounds;
    return {
      isCorrect,
      expected: r.answer,
      finished,
      score: this.score,
      streak: this.streak
    };
  }

  getSummary(elapsedSeconds) {
    const total = this.correctCount + this.mistakes;
    const avgResponseMs = this.responseTimesMs.length
      ? Math.round(this.responseTimesMs.reduce((a, b) => a + b, 0) / this.responseTimesMs.length)
      : 0;
    return {
      disciplineId: 'word-memory',
      modeId: this.modeId,
      difficultyId: this.difficultyId,
      won: total > 0 && (this.correctCount / total) >= 0.6,
      score: this.score,
      correctCount: this.correctCount,
      totalCount: total,
      mistakes: this.mistakes,
      elapsedSeconds,
      avgResponseMs,
      maxCombo: this.maxStreak
    };
  }
}
