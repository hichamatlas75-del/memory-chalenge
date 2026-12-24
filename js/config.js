/**
 * MEMORY CHALLENGE — Configuration centrale
 * Difficultés, modes de jeu, 24 symboles SVG néon uniques, paliers XP et badges.
 */

export const DIFFICULTIES = [
  {
    id: 'debutant',
    label: 'Débutant',
    pairs: 6,
    colsDesktop: 4,
    rowsDesktop: 3,
    colsMobile: 3,
    rowsMobile: 4,
    chronoSeconds: 60,
    extremeLives: 5,
    extremePreviewMs: 2200,
    targetSeconds: 28,
    xpMultiplier: 1.0,
    badgeColor: '#00f5ff'
  },
  {
    id: 'facile',
    label: 'Facile',
    pairs: 8,
    colsDesktop: 4,
    rowsDesktop: 4,
    colsMobile: 4,
    rowsMobile: 4,
    chronoSeconds: 85,
    extremeLives: 6,
    extremePreviewMs: 2400,
    targetSeconds: 42,
    xpMultiplier: 1.25,
    badgeColor: '#22d3ee'
  },
  {
    id: 'moyen',
    label: 'Moyen',
    pairs: 10,
    colsDesktop: 5,
    rowsDesktop: 4,
    colsMobile: 4,
    rowsMobile: 5,
    chronoSeconds: 115,
    extremeLives: 7,
    extremePreviewMs: 2600,
    targetSeconds: 60,
    xpMultiplier: 1.5,
    badgeColor: '#818cf8'
  },
  {
    id: 'difficile',
    label: 'Difficile',
    pairs: 15,
    colsDesktop: 6,
    rowsDesktop: 5,
    colsMobile: 5,
    rowsMobile: 6,
    chronoSeconds: 175,
    extremeLives: 9,
    extremePreviewMs: 2900,
    targetSeconds: 105,
    xpMultiplier: 1.9,
    badgeColor: '#a855f7'
  },
  {
    id: 'expert',
    label: 'Expert',
    pairs: 18,
    colsDesktop: 6,
    rowsDesktop: 6,
    colsMobile: 6,
    rowsMobile: 6,
    chronoSeconds: 220,
    extremeLives: 10,
    extremePreviewMs: 3200,
    targetSeconds: 135,
    xpMultiplier: 2.3,
    badgeColor: '#d946ef'
  },
  {
    id: 'legende',
    label: 'Légende',
    pairs: 24,
    colsDesktop: 8,
    rowsDesktop: 6,
    colsMobile: 6,
    rowsMobile: 8,
    chronoSeconds: 300,
    extremeLives: 12,
    extremePreviewMs: 3600,
    targetSeconds: 195,
    xpMultiplier: 3.0,
    badgeColor: '#ff2ef5'
  }
];

export const DIFFICULTY_MAP = Object.fromEntries(
  DIFFICULTIES.map((d) => [d.id, d])
);

export const GAME_MODES = [
  {
    id: 'classique',
    label: 'Classique',
    shortLabel: 'Classique',
    icon: '◈',
    accent: '#00f5ff',
    description: 'Trouve toutes les paires avec le moins de mouvements possible et bats ton record.',
    allowDifficultySelect: true,
    xpBonus: 1.0
  },
  {
    id: 'chrono',
    label: 'Chrono',
    shortLabel: 'Chrono',
    icon: '⏱',
    accent: '#ff2ef5',
    description: 'Compte à rebours sous pression ! Chaque paire trouvée ajoute +2 s de bonus.',
    allowDifficultySelect: true,
    xpBonus: 1.3
  },
  {
    id: 'progressif',
    label: 'Challenge progressif',
    shortLabel: 'Progressif',
    icon: '▲',
    accent: '#a855f7',
    description: 'Enchaîne les 6 niveaux de Débutant (6 paires) jusqu\'à Légende (24 paires) en une seule run.',
    allowDifficultySelect: false,
    xpBonus: 1.6
  },
  {
    id: 'extreme',
    label: 'Mémoire extrême',
    shortLabel: 'Extrême',
    icon: '⚡',
    accent: '#f43f5e',
    description: 'Aperçu éclair au départ, vies limitées et double pénalité sur les erreurs.',
    allowDifficultySelect: true,
    xpBonus: 1.75
  },
  {
    id: 'quotidien',
    label: 'Défi quotidien',
    shortLabel: 'Quotidien',
    icon: '★',
    accent: '#facc15',
    description: 'Une grille unique générée pour la date du jour. Maintiens ta série quotidienne !',
    allowDifficultySelect: false,
    xpBonus: 1.5
  }
];

export const MODE_MAP = Object.fromEntries(
  GAME_MODES.map((m) => [m.id, m])
);

export const MISMATCH_DELAY_MS = 800;

/**
 * 24 symboles vectoriels SVG néon uniques (pour couvrir jusqu'au niveau Légende = 24 paires).
 * Chaque symbole possède un id unique, un nom, une couleur d'accentuation et des primitives SVG.
 */
export const CARD_SYMBOLS = [
  {
    id: 'bolt',
    name: 'Éclair',
    color: '#00f5ff',
    svg: '<polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/>'
  },
  {
    id: 'diamond',
    name: 'Cristal',
    color: '#38bdf8',
    svg: '<polygon points="12 2 22 9 12 22 2 9 12 2"/><line x1="2" y1="9" x2="22" y2="9"/><polyline points="12 2 8 9 12 22 16 9 12 2"/>'
  },
  {
    id: 'star',
    name: 'Nova',
    color: '#facc15',
    svg: '<polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/>'
  },
  {
    id: 'flame',
    name: 'Plasma',
    color: '#ff2ef5',
    svg: '<path d="M12 2c1.5 3.5 5 5.5 5 10a5 5 0 0 1-10 0c0-2.2 1-4 2.5-5.5C9.5 8.5 11 9 11 9s-.5-3.5 1-7z"/>'
  },
  {
    id: 'moon',
    name: 'Éclipse',
    color: '#a855f7',
    svg: '<path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/>'
  },
  {
    id: 'crown',
    name: 'Couronne',
    color: '#fbbf24',
    svg: '<path d="M2 18h20l-2-11-5 5-3-7-3 7-5-5-2 11z"/><line x1="4" y1="21" x2="20" y2="21"/>'
  },
  {
    id: 'heart',
    name: 'Cœur Cyber',
    color: '#fb7185',
    svg: '<path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"/>'
  },
  {
    id: 'shield',
    name: 'Bouclier',
    color: '#2dd4bf',
    svg: '<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/><polyline points="9 12 11 14 15 10"/>'
  },
  {
    id: 'rocket',
    name: 'Fusée',
    color: '#f472b6',
    svg: '<path d="M4.5 16.5c-1.5 1.26-2 5-2 5s3.74-.5 5-2c.71-.84.7-2.13-.09-2.91a2.18 2.18 0 0 0-2.91-.09z"/><path d="M12 15l-3-3a22 22 0 0 1 2-3.95A12.88 12.88 0 0 1 22 2c0 2.72-.78 7.5-6 11a22.35 22.35 0 0 1-4 2z"/><path d="M9 12H4s.55-3.03 2-4c1.62-1.08 5 0 5 0"/><path d="M12 15v5s3.03-.55 4-2c1.08-1.62 0-5 0-5"/>'
  },
  {
    id: 'atom',
    name: 'Atome',
    color: '#06b6d4',
    svg: '<circle cx="12" cy="12" r="2"/><ellipse cx="12" cy="12" rx="10" ry="4" transform="rotate(30 12 12)"/><ellipse cx="12" cy="12" rx="10" ry="4" transform="rotate(-30 12 12)"/>'
  },
  {
    id: 'gamepad',
    name: 'Arcade',
    color: '#c084fc',
    svg: '<line x1="6" y1="12" x2="10" y2="12"/><line x1="8" y1="10" x2="8" y2="14"/><circle cx="15" cy="13" r="1"/><circle cx="18" cy="11" r="1"/><rect x="2" y="6" width="20" height="12" rx="5"/>'
  },
  {
    id: 'eye',
    name: 'Oracle',
    color: '#22d3ee',
    svg: '<path d="M1 12s4-7 11-7 11 7 11 7-4 7-11 7-11-7-11-7z"/><circle cx="12" cy="12" r="3"/>'
  },
  {
    id: 'cube',
    name: 'Hypercube',
    color: '#818cf8',
    svg: '<path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z"/><polyline points="3.27 6.96 12 12.01 20.73 6.96"/><line x1="12" y1="22.08" x2="12" y2="12"/>'
  },
  {
    id: 'compass',
    name: 'Boussole',
    color: '#34d399',
    svg: '<circle cx="12" cy="12" r="9"/><polygon points="16.24 7.76 14.12 14.12 7.76 16.24 9.88 9.88 16.24 7.76"/>'
  },
  {
    id: 'anchor',
    name: 'Ancre',
    color: '#60a5fa',
    svg: '<circle cx="12" cy="5" r="3"/><line x1="12" y1="8" x2="12" y2="21"/><path d="M5 12H2a10 10 0 0 0 20 0h-3"/>'
  },
  {
    id: 'sun',
    name: 'Solaris',
    color: '#fb923c',
    svg: '<circle cx="12" cy="12" r="4"/><line x1="12" y1="2" x2="12" y2="5"/><line x1="12" y1="19" x2="12" y2="22"/><line x1="4.93" y1="4.93" x2="7.05" y2="7.05"/><line x1="16.95" y1="16.95" x2="19.07" y2="19.07"/><line x1="2" y1="12" x2="5" y2="12"/><line x1="19" y1="12" x2="22" y2="12"/><line x1="4.93" y1="19.07" x2="7.05" y2="16.95"/><line x1="16.95" y1="7.05" x2="19.07" y2="4.93"/>'
  },
  {
    id: 'feather',
    name: 'Phénix',
    color: '#e879f9',
    svg: '<path d="M20.24 12.24a6 6 0 0 0-8.49-8.49L5 10.5V19h8.5z"/><line x1="16" y1="8" x2="2" y2="22"/><line x1="17.5" y1="15" x2="9" y2="15"/>'
  },
  {
    id: 'key',
    name: 'Clé Code',
    color: '#fde047',
    svg: '<circle cx="7.5" cy="15.5" r="4.5"/><path d="M21 2l-9.6 9.6"/><path d="M15.5 7.5L19 11"/>'
  },
  {
    id: 'trophy',
    name: 'Trophée',
    color: '#f59e0b',
    svg: '<path d="M8 21h8"/><path d="M12 17v4"/><path d="M7 4h10v5a5 5 0 0 1-10 0V4z"/><path d="M7 6H4a2 2 0 0 0 0 4h3"/><path d="M17 6h3a2 2 0 0 1 0 4h-3"/>'
  },
  {
    id: 'music',
    name: 'Synthé',
    color: '#ec4899',
    svg: '<path d="M9 18V5l12-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="18" cy="16" r="3"/>'
  },
  {
    id: 'target',
    name: 'Cible',
    color: '#f43f5e',
    svg: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1.5"/>'
  },
  {
    id: 'cpu',
    name: 'Cortex',
    color: '#14b8a6',
    svg: '<rect x="5" y="5" width="14" height="14" rx="2"/><rect x="9" y="9" width="6" height="6"/><line x1="9" y1="2" x2="9" y2="5"/><line x1="15" y1="2" x2="15" y2="5"/><line x1="9" y1="19" x2="9" y2="22"/><line x1="15" y1="19" x2="15" y2="22"/><line x1="2" y1="9" x2="5" y2="9"/><line x1="2" y1="15" x2="5" y2="15"/><line x1="19" y1="9" x2="22" y2="9"/><line x1="19" y1="15" x2="22" y2="15"/>'
  },
  {
    id: 'infinity',
    name: 'Infini',
    color: '#a78bfa',
    svg: '<path d="M18.178 8c5.096 0 5.096 8 0 8-5.095 0-7.133-8-12.739-8-4.585 0-4.585 8 0 8 5.606 0 7.644-8 12.74-8z"/>'
  },
  {
    id: 'hourglass',
    name: 'Sablier',
    color: '#38bdf8',
    svg: '<path d="M6 2h12"/><path d="M6 22h12"/><path d="M7 2v4.5a5 5 0 0 0 2.5 4.33L12 12l2.5-1.17A5 5 0 0 0 17 6.5V2"/><path d="M7 22v-4.5a5 5 0 0 1 2.5-4.33L12 12l2.5 1.17A5 5 0 0 1 17 17.5V22"/>'
  }
];

export const PLAYER_RANKS = [
  { level: 1, title: 'Initié Néon' },
  { level: 3, title: 'Éclaireur Cyber' },
  { level: 6, title: 'Tacticien Holo' },
  { level: 10, title: 'Architecte Mental' },
  { level: 15, title: 'Maître Synaptique' },
  { level: 22, title: 'Légende Quantique' }
];

export const BADGE_DEFINITIONS = [
  {
    id: 'first_win',
    icon: '🏆',
    name: 'Premier Triomphe',
    description: 'Terminer ta première partie avec succès.'
  },
  {
    id: 'flawless',
    icon: '💎',
    name: 'Mémoire Parfaite',
    description: 'Gagner une partie sans aucune erreur.'
  },
  {
    id: 'combo_5',
    icon: '🔥',
    name: 'Série Infernale',
    description: 'Enchaîner 5 paires consécutives sans erreur.'
  },
  {
    id: 'speed_demon',
    icon: '⚡',
    name: 'Vitesse Lumière',
    description: 'Terminer une partie plus vite que le temps cible.'
  },
  {
    id: 'chrono_master',
    icon: '⏱️',
    name: 'Maître du Temps',
    description: 'Remporter une partie en mode Chrono.'
  },
  {
    id: 'extreme_survivor',
    icon: '🛡️',
    name: 'Sang-Froid Extrême',
    description: 'Survivre et gagner en mode Mémoire extrême.'
  },
  {
    id: 'progressive_clear',
    icon: '🚀',
    name: 'Ascension Totale',
    description: 'Terminer les 6 paliers du Challenge progressif.'
  },
  {
    id: 'legend_clear',
    icon: '👑',
    name: 'Légende 24 Paires',
    description: 'Compléter une grille Légende (48 cartes).'
  },
  {
    id: 'daily_hero',
    icon: '🌟',
    name: 'Défi du Jour',
    description: 'Réussir un Défi quotidien.'
  },
  {
    id: 'daily_streak_3',
    icon: '📅',
    name: 'Régularité x3',
    description: 'Réussir 3 Défis quotidiens d\'affilée.'
  },
  {
    id: 'veteran_10',
    icon: '🎮',
    name: 'Vétéran Arcade',
    description: 'Jouer 10 parties complètes.'
  },
  {
    id: 'score_5000',
    icon: '🌌',
    name: 'Score Cosmique',
    description: 'Atteindre 5 000 points sur une seule partie.'
  }
];

/**
 * Calcule le niveau et le progrès XP à partir de l'XP totale cumulée.
 */
export function computeLevelFromXp(totalXp) {
  const safeXp = Math.max(0, Math.floor(totalXp || 0));
  let level = 1;
  let remaining = safeXp;
  let needed = 250;

  while (remaining >= needed) {
    remaining -= needed;
    level += 1;
    needed = Math.round(250 + (level - 1) * 140);
  }

  let rank = PLAYER_RANKS[0].title;
  for (const r of PLAYER_RANKS) {
    if (level >= r.level) rank = r.title;
  }

  return {
    level,
    rank,
    totalXp: safeXp,
    currentLevelXp: remaining,
    nextLevelXp: needed,
    progressPct: Math.min(100, Math.round((remaining / needed) * 100))
  };
}
