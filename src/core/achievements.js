/**
 * MEMORY CHALLENGE V2 — Catalogue de 32 badges déblocables
 */

export const BADGES = [
  // Victoires & volume
  { id: 'first_win', icon: '🏆', name: 'Première Victoire', description: 'Terminer ta première session avec succès.' },
  { id: 'sessions_5', icon: '🎯', name: 'Échauffement', description: 'Compléter 5 sessions d\'entraînement.' },
  { id: 'sessions_25', icon: '📘', name: 'Esprit Assidu', description: 'Compléter 25 sessions d\'entraînement.' },
  { id: 'sessions_50', icon: '🌟', name: 'Routine Cérébrale', description: 'Compléter 50 sessions d\'entraînement.' },
  { id: 'veteran_10', icon: '🎮', name: 'Vétéran Arcade', description: 'Jouer 10 parties complètes.' },

  // Précision & performance
  { id: 'flawless', icon: '💎', name: 'Mémoire Parfaite', description: 'Réussir une session sans aucune erreur.' },
  { id: 'combo_5', icon: '🔥', name: 'Série de 5', description: 'Enchaîner 5 bonnes réponses ou paires consécutives.' },
  { id: 'combo_10', icon: '⚡', name: 'Enchaînement x10', description: 'Atteindre une série de 10 réussites consécutives.' },
  { id: 'score_2500', icon: '🥉', name: 'Cap des 2 500', description: 'Atteindre 2 500 points sur une session.' },
  { id: 'score_5000', icon: '🌌', name: 'Score Cosmique', description: 'Atteindre 5 000 points sur une session.' },
  { id: 'speed_demon', icon: '🚀', name: 'Esprit Vif', description: 'Réussir une session en dessous du temps cible.' },

  // Modes
  { id: 'chrono_master', icon: '⏱️', name: 'Maître du Chrono', description: 'Remporter une session en Contre-la-montre.' },
  { id: 'detente_zen', icon: '🌿', name: 'Esprit Serein', description: 'Terminer une session en Mode Détente.' },
  { id: 'extreme_survivor', icon: '🛡️', name: 'Sang-Froid Extrême', description: 'Gagner en Mémoire extrême.' },
  { id: 'progressive_clear', icon: '🏔️', name: 'Ascension Totale', description: 'Terminer les 6 paliers d\'un Challenge progressif.' },
  { id: 'legend_clear', icon: '👑', name: 'Rang Légende', description: 'Réussir une session au niveau Légende.' },
  { id: 'complete_test', icon: '🧭', name: 'Parcours Complet', description: 'Terminer un Test Complet des 8 disciplines.' },

  // Défis quotidiens & régularité
  { id: 'daily_hero', icon: '☀️', name: 'Défi du Jour', description: 'Réussir un Défi quotidien.' },
  { id: 'daily_streak_3', icon: '📅', name: 'Série de 3 jours', description: 'Réussir 3 Défis quotidiens d\'affilée.' },
  { id: 'daily_streak_7', icon: '🗓️', name: 'Série de 7 jours', description: 'Réussir 7 Défis quotidiens d\'affilée.' },
  { id: 'daily_streak_30', icon: '🏅', name: 'Série de 30 jours', description: 'Réussir 30 Défis quotidiens d\'affilée.' },

  // Maîtrise par discipline (8 disciplines)
  { id: 'master_visual', icon: '🃏', name: 'Mémoire d\'Acier', description: 'Remporter 3 sessions de Mémoire Visuelle.' },
  { id: 'master_math', icon: '🧮', name: 'Calculateur Rapide', description: 'Remporter 3 sessions de Calcul Mental.' },
  { id: 'master_numbers', icon: '🔢', name: 'Maître des Chiffres', description: 'Remporter 3 sessions de Mémoire des Chiffres.' },
  { id: 'master_colors', icon: '🎨', name: 'Œil Chromatique', description: 'Remporter 3 sessions de Mémoire des Couleurs.' },
  { id: 'master_words', icon: '📖', name: 'Lexique Vivant', description: 'Remporter 3 sessions de Mémoire des Mots.' },
  { id: 'master_logic', icon: '🧩', name: 'Expert en Logique', description: 'Remporter 3 sessions de Logique.' },
  { id: 'master_attention', icon: '👁️', name: 'Concentration Maximale', description: 'Remporter 3 sessions d\'Attention & Concentration.' },
  { id: 'master_auditory', icon: '🎵', name: 'Oreille Fine', description: 'Remporter 3 sessions de Mémoire Auditive.' },

  // Polyvalence & niveaux
  { id: 'explorer_4', icon: '🔎', name: 'Esprit Curieux', description: 'Essayer au moins 4 disciplines différentes.' },
  { id: 'master_all_8', icon: '🎓', name: 'Maître des 8 Disciplines', description: 'Remporter au moins une session dans chacune des 8 disciplines.' },
  { id: 'level_10', icon: '⭐', name: 'Niveau 10', description: 'Atteindre le niveau 10 sur ton profil.' }
];

export const BADGE_BY_ID = Object.fromEntries(BADGES.map((b) => [b.id, b]));
