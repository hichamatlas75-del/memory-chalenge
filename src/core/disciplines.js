/**
 * MEMORY CHALLENGE V2 — Catalogue des 8 disciplines cognitives et difficultés
 */

export const DIFFICULTY_LEVELS = [
  { id: 'debutant', label: 'Débutant', rank: 1, xpMult: 1.0, color: '#22B8A7' },
  { id: 'facile', label: 'Facile', rank: 2, xpMult: 1.2, color: '#3978E8' },
  { id: 'moyen', label: 'Moyen', rank: 3, xpMult: 1.45, color: '#6366F1' },
  { id: 'difficile', label: 'Difficile', rank: 4, xpMult: 1.75, color: '#8064D8' },
  { id: 'expert', label: 'Expert', rank: 5, xpMult: 2.1, color: '#D97706' },
  { id: 'legende', label: 'Légende', rank: 6, xpMult: 2.6, color: '#E11D48' }
];

export const DIFFICULTY_BY_ID = Object.fromEntries(
  DIFFICULTY_LEVELS.map((d) => [d.id, d])
);

export const DISCIPLINES = [
  {
    id: 'visual-memory',
    name: 'Mémoire Visuelle',
    shortName: 'Mémoire Visuelle',
    category: 'Mémoire',
    accent: '#3978E8',
    accentSoft: '#EBF2FD',
    description: 'Retourne les cartes et associe les paires de symboles en limitant tes erreurs.',
    iconSvg: '<rect x="3" y="4" width="11" height="14" rx="2.5"/><rect x="10" y="6" width="11" height="14" rx="2.5" fill="currentColor" fill-opacity="0.12"/><path d="M15.5 11v4M13.5 13h4"/>'
  },
  {
    id: 'mental-math',
    name: 'Calcul Mental',
    shortName: 'Calcul Mental',
    category: 'Calcul',
    accent: '#8064D8',
    accentSoft: '#F1EEFC',
    description: 'Résous des opérations variées, priorités opératoires, suites et estimations.',
    iconSvg: '<rect x="4" y="3" width="16" height="18" rx="3"/><line x1="8" y1="7" x2="16" y2="7"/><line x1="8" y1="12" x2="10" y2="12"/><line x1="14" y1="12" x2="16" y2="12"/><line x1="8" y1="16" x2="10" y2="16"/><line x1="14" y1="16" x2="16" y2="16"/>'
  },
  {
    id: 'number-memory',
    name: 'Mémoire des Chiffres',
    shortName: 'Chiffres',
    category: 'Mémoire',
    accent: '#22B8A7',
    accentSoft: '#E7F8F6',
    description: 'Mémorise des séquences de 3 à 12 chiffres en ordre normal, inversé ou répété.',
    iconSvg: '<path d="M5 7h4v10M5 17h4"/><rect x="13" y="7" width="6" height="10" rx="2"/><line x1="13" y1="12" x2="19" y2="12"/>'
  },
  {
    id: 'color-memory',
    name: 'Mémoire des Couleurs',
    shortName: 'Couleurs',
    category: 'Mémoire',
    accent: '#F5A742',
    accentSoft: '#FEF5E7',
    description: 'Observe la séquence lumineuse et reproduis l\'ordre exact des couleurs.',
    iconSvg: '<circle cx="8.5" cy="8.5" r="4"/><circle cx="15.5" cy="8.5" r="4"/><circle cx="8.5" cy="15.5" r="4"/><circle cx="15.5" cy="15.5" r="4"/>'
  },
  {
    id: 'word-memory',
    name: 'Mémoire des Mots',
    shortName: 'Mots',
    category: 'Verbal',
    accent: '#3978E8',
    accentSoft: '#EBF2FD',
    description: 'Retiens une liste de mots français puis retrouve l\'ordre, les manquants ou les nouveaux.',
    iconSvg: '<path d="M4 5h16M4 10h12M4 15h14M4 20h9"/>'
  },
  {
    id: 'logic',
    name: 'Logique',
    shortName: 'Logique',
    category: 'Raisonnement',
    accent: '#8064D8',
    accentSoft: '#F1EEFC',
    description: 'Déchiffre des suites, intrus, analogies, déductions et motifs géométriques.',
    iconSvg: '<polygon points="12 2 21 7 21 17 12 22 3 17 3 7 12 2"/><circle cx="12" cy="12" r="3"/>'
  },
  {
    id: 'attention',
    name: 'Attention & Concentration',
    shortName: 'Attention',
    category: 'Vigilance',
    accent: '#22B8A7',
    accentSoft: '#E7F8F6',
    description: 'Repère l\'intrus visuel, compte des cibles, identifie les doublons et changements.',
    iconSvg: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1.5"/>'
  },
  {
    id: 'auditory-memory',
    name: 'Mémoire Auditive',
    shortName: 'Auditive',
    category: 'Son & Rythme',
    accent: '#F5A742',
    accentSoft: '#FEF5E7',
    description: 'Écoute des notes et rythmes Web Audio puis reproduis-les (option visuelle incluse).',
    iconSvg: '<path d="M9 18V5l12-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="18" cy="16" r="3"/>'
  }
];

export const DISCIPLINE_BY_ID = Object.fromEntries(
  DISCIPLINES.map((d) => [d.id, d])
);

export const COMMON_MODES = [
  { id: 'libre', label: 'Entraînement libre', description: 'Choisis ton niveau et progresse à ton rythme.' },
  { id: 'detente', label: 'Mode Détente', description: 'Aucun chronomètre et aucune pénalité de temps.' },
  { id: 'chrono', label: 'Contre-la-montre', description: 'Résous un maximum d\'exercices dans le temps imparti.' },
  { id: 'progressif', label: 'Challenge progressif', description: 'Enchaîne les 6 niveaux de Débutant à Légende.' },
  { id: 'quotidien', label: 'Défi quotidien', description: 'Une série unique par jour pour bâtir ta régularité.' }
];
