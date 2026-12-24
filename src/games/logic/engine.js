/**
 * MODULE 6 — LOGIQUE
 * 8 types d'exercices objectifs et vérifiés :
 * suites, intrus, analogies, relations logiques, formes géométriques,
 * déductions, cases manquantes (matrice) et associations.
 */

import { randInt, pickRandom, shuffleArray, createSeededRng } from '../../utils/random.js';

const INTRUDER_BANK = [
  { items: ['Carré', 'Triangle', 'Cercle', 'Table'], answer: 'Table', explanation: 'Les trois autres sont des formes géométriques.' },
  { items: ['Mars', 'Vénus', 'Jupiter', 'Soleil'], answer: 'Soleil', explanation: 'Le Soleil est une étoile, les trois autres sont des planètes.' },
  { items: ['Violon', 'Guitare', 'Harpe', 'Flûte'], answer: 'Flûte', explanation: 'La flûte est un instrument à vent, les autres sont à cordes.' },
  { items: ['Avril', 'Juin', 'Septembre', 'Mars'], answer: 'Mars', explanation: 'Mars compte 31 jours ; les trois autres mois en comptent 30.' },
  { items: ['Mercure', 'Cuivre', 'Fer', 'Bois'], answer: 'Bois', explanation: 'Le bois est organique, les trois autres sont des métaux.' },
  { items: ['Dauphin', 'Baleine', 'Phoque', 'Requin'], answer: 'Requin', explanation: 'Le requin est un poisson, les trois autres sont des mammifères marins.' },
  { items: ['2', '3', '5', '9'], answer: '9', explanation: '9 = 3 × 3 n\'est pas un nombre premier, contrairement à 2, 3 et 5.' },
  { items: ['16', '25', '36', '42'], answer: '42', explanation: '16 (4²), 25 (5²) et 36 (6²) sont des carrés parfaits, pas 42.' }
];

const ANALOGY_BANK = [
  { prompt: 'Jour : Nuit  ::  Chaud : ?', answer: 'Froid', choices: ['Froid', 'Tiède', 'Soleil', 'Hiver'], explanation: 'Relation d\'antonymes : l\'opposé de chaud est froid.' },
  { prompt: 'Livre : Lire  ::  Guitare : ?', answer: 'Jouer', choices: ['Jouer', 'Corde', 'Bois', 'Écouter'], explanation: 'Action principale associée à l\'objet : on joue de la guitare.' },
  { prompt: 'Oiseau : Plume  ::  Poisson : ?', answer: 'Écaille', choices: ['Écaille', 'Nageoire', 'Océan', 'Branchie'], explanation: 'Revêtement naturel du corps : l\'oiseau a des plumes, le poisson des écailles.' },
  { prompt: 'Peintre : Pinceau  ::  Sculpteur : ?', answer: 'Ciseau', choices: ['Ciseau', 'Marbre', 'Statue', 'Atelier'], explanation: 'Outil principal de l\'artisan.' },
  { prompt: 'Secondes : Minute  ::  Mois : ?', answer: 'Année', choices: ['Année', 'Semaine', 'Jour', 'Siècle'], explanation: 'L\'unité immédiatement supérieure aux mois est l\'année.' },
  { prompt: 'Graine : Arbre  ::  Chenille : ?', answer: 'Papillon', choices: ['Papillon', 'Feuille', 'Branche', 'Insecte'], explanation: 'Relation de transformation naturelle.' }
];

const DEDUCTION_BANK = [
  {
    prompt: 'Tous les carrés sont des rectangles. Figure X n\'est pas un rectangle. Que peut-on conclure ?',
    answer: 'Figure X n\'est pas un carré',
    choices: ['Figure X n\'est pas un carré', 'Figure X est un triangle', 'Figure X est un carré', 'On ne peut rien conclure'],
    explanation: 'Par contraposée : si X était un carré, il serait forcément un rectangle.'
  },
  {
    prompt: 'Dans une course, Nadia arrive avant Karim, et Karim arrive avant Samira. Qui arrive en dernier ?',
    answer: 'Samira',
    choices: ['Samira', 'Karim', 'Nadia', 'Impossible à savoir'],
    explanation: 'Ordre d\'arrivée : Nadia → Karim → Samira. Samira est dernière.'
  },
  {
    prompt: 'Trois boîtes (Rouge, Bleue, Verte) contiennent une clé, un livre et une pièce. La clé n\'est ni dans la Rouge ni dans la Bleue. Où est la clé ?',
    answer: 'Boîte Verte',
    choices: ['Boîte Verte', 'Boîte Rouge', 'Boîte Bleue', 'Impossible à savoir'],
    explanation: 'Par élimination, il ne reste que la boîte Verte.'
  },
  {
    prompt: 'Si le feu est rouge, la voiture s\'arrête. La voiture ne s\'est pas arrêtée. Quelle affirmation est forcément vraie ?',
    answer: 'Le feu n\'est pas rouge',
    choices: ['Le feu n\'est pas rouge', 'Le feu est vert', 'Le feu est cassé', 'La voiture roule vite'],
    explanation: 'Si le feu avait été rouge, la voiture se serait arrêtée.'
  }
];

const ASSOCIATION_BANK = [
  { prompt: 'Quelle paire suit la même logique que « Thermomètre → Température » ?', answer: 'Baromètre → Pression', choices: ['Baromètre → Pression', 'Horloge → Métal', 'Règle → Papier', 'Lampe → Nuit'], explanation: 'Instrument de mesure associé à la grandeur mesurée.' },
  { prompt: 'Quelle paire suit la même logique que « Boussole → Nord » ?', answer: 'Girouette → Vent', choices: ['Girouette → Vent', 'Ancre → Bateau', 'Carte → Ville', 'Phare → Mer'], explanation: 'Dispositif associé à la direction qu\'il indique.' },
  { prompt: 'Quelle paire suit la même logique que « Abeille → Ruche » ?', answer: 'Fourmi → Fourmilière', choices: ['Fourmi → Fourmilière', 'Chat → Lait', 'Aigle → Ciel', 'Ours → Forêt'], explanation: 'Animal social associé à son habitat construit.' }
];

export const LOGIC_TYPES = [
  'sequence',
  'intruder',
  'analogy',
  'relation',
  'geometry',
  'deduction',
  'missing_cell',
  'association'
];

export function generateLogicQuestion(difficultyId = 'facile', rng = Math.random, forcedType = null) {
  const type = forcedType || pickRandom(LOGIC_TYPES, rng);

  switch (type) {
    case 'sequence': {
      // Suite à écart croissant : +d, +(d+1), +(d+2)...
      const start = randInt(2, 12, rng);
      const step = randInt(2, 5, rng);
      const t1 = start;
      const t2 = t1 + step;
      const t3 = t2 + step + 1;
      const t4 = t3 + step + 2;
      const ans = t4 + step + 3;
      const choices = shuffleArray(
        Array.from(new Set([ans, ans + 1, ans - 2, ans + 3])).map(String),
        rng
      );
      return {
        type,
        badge: 'Suite logique',
        prompt: `Complète la suite : ${t1} · ${t2} · ${t3} · ${t4} · ?`,
        answer: String(ans),
        choices,
        explanation: `Les écarts augmentent de +1 à chaque pas (+${step}, +${step + 1}, +${step + 2}, +${step + 3}) → ${t4} + ${step + 3} = ${ans}.`
      };
    }

    case 'intruder': {
      const item = pickRandom(INTRUDER_BANK, rng);
      return {
        type,
        badge: 'Trouver l\'intrus',
        prompt: 'Quel élément est l\'intrus parmi ces quatre propositions ?',
        answer: item.answer,
        choices: shuffleArray(item.items, rng),
        explanation: item.explanation
      };
    }

    case 'analogy': {
      const item = pickRandom(ANALOGY_BANK, rng);
      return {
        type,
        badge: 'Analogie',
        prompt: item.prompt,
        answer: item.answer,
        choices: shuffleArray(item.choices, rng),
        explanation: item.explanation
      };
    }

    case 'relation': {
      const names = shuffleArray(['Lina', 'Youssef', 'Maya', 'Sami', 'Inès'], rng).slice(0, 4);
      const [n1, n2, n3, n4] = names;
      const askTallest = rng() < 0.5;
      const answer = askTallest ? n1 : n4;
      return {
        type,
        badge: 'Relation logique',
        prompt: `${n1} est plus grand que ${n2}. ${n2} est plus grand que ${n3}. ${n4} est plus petit que ${n3}. Qui est le plus ${askTallest ? 'grand' : 'petit'} ?`,
        answer,
        choices: shuffleArray([n1, n2, n3, n4], rng),
        explanation: `Classement décroissant : ${n1} > ${n2} > ${n3} > ${n4}.`
      };
    }

    case 'geometry': {
      const shapes = ['▲', '■', '●', '◆'];
      const cycle = shuffleArray(shapes, rng).slice(0, 3);
      const seq = [cycle[0], cycle[1], cycle[2], cycle[0], cycle[1]];
      const answer = cycle[2];
      return {
        type,
        badge: 'Motif géométrique',
        prompt: `Quelle forme complète le motif ?\n${seq.join('  ')}  ?`,
        answer,
        choices: shuffleArray(shapes, rng),
        explanation: `Cycle régulier de 3 formes (${cycle.join(' → ')}) : la suivante est ${answer}.`
      };
    }

    case 'deduction': {
      const item = pickRandom(DEDUCTION_BANK, rng);
      return {
        type,
        badge: 'Déduction',
        prompt: item.prompt,
        answer: item.answer,
        choices: shuffleArray(item.choices, rng),
        explanation: item.explanation
      };
    }

    case 'missing_cell': {
      // Matrice 3×3 : somme des 2 premières colonnes = 3e colonne
      const r1a = randInt(2, 9, rng);
      const r1b = randInt(2, 9, rng);
      const r2a = randInt(3, 12, rng);
      const r2b = randInt(2, 10, rng);
      const r3a = randInt(4, 15, rng);
      const r3b = randInt(3, 12, rng);
      const ans = r3a + r3b;
      const gridText = `[ ${r1a} | ${r1b} | ${r1a + r1b} ]\n[ ${r2a} | ${r2b} | ${r2a + r2b} ]\n[ ${r3a} | ${r3b} | ? ]`;
      const choices = shuffleArray(
        Array.from(new Set([ans, ans + 2, ans - 1, ans + 4])).map(String),
        rng
      );
      return {
        type,
        badge: 'Case manquante',
        prompt: `Quelle valeur complète la dernière ligne ?\n${gridText}`,
        answer: String(ans),
        choices,
        explanation: `Sur chaque ligne, la 3e case est la somme des deux premières : ${r3a} + ${r3b} = ${ans}.`
      };
    }

    case 'association':
    default: {
      const item = pickRandom(ASSOCIATION_BANK, rng);
      return {
        type: 'association',
        badge: 'Association',
        prompt: item.prompt,
        answer: item.answer,
        choices: shuffleArray(item.choices, rng),
        explanation: item.explanation
      };
    }
  }
}

export class LogicEngine {
  constructor({ difficultyId = 'facile', modeId = 'libre', questionCount = 8, seed = null } = {}) {
    this.difficultyId = difficultyId;
    this.modeId = modeId;
    this.questionCount = modeId === 'chrono' ? 999 : questionCount;
    this.rng = seed ? createSeededRng(seed) : Math.random;
    this.index = 0;
    this.correctCount = 0;
    this.mistakes = 0;
    this.streak = 0;
    this.maxStreak = 0;
    this.score = 0;
    this.responseTimesMs = [];
    this.currentQuestion = null;
    this.questionStartedAt = Date.now();
    this.nextQuestion();
  }

  nextQuestion() {
    const forcedType = LOGIC_TYPES[this.index % LOGIC_TYPES.length];
    this.currentQuestion = generateLogicQuestion(this.difficultyId, this.rng, forcedType);
    this.questionStartedAt = Date.now();
    return this.currentQuestion;
  }

  submitAnswer(choice, now = Date.now()) {
    const q = this.currentQuestion;
    const isCorrect = String(choice) === String(q.answer);
    const responseMs = Math.max(100, now - this.questionStartedAt);
    this.responseTimesMs.push(responseMs);
    this.index += 1;

    if (isCorrect) {
      this.correctCount += 1;
      this.streak += 1;
      this.maxStreak = Math.max(this.maxStreak, this.streak);
      this.score += 170 + this.streak * 30;
    } else {
      this.mistakes += 1;
      this.streak = 0;
    }

    const finished = this.index >= this.questionCount;
    return {
      isCorrect,
      expected: q.answer,
      explanation: q.explanation,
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
      disciplineId: 'logic',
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
