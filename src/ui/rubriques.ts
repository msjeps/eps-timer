import type { ModeIconName } from './components/ModeIcon';

/** Une entrée d'une rubrique : un mode, un test lançable, ou une entrée annoncée (« bientôt »). */
export interface Entree {
  title: string;
  text: string;
  icone: ModeIconName;
  /** Couleur de la carte (classe `carte-mode-<couleur>`). */
  couleur: ModeIconName;
  route?: string;
  /** Action spéciale (test lançable directement). */
  action?: 'test3624' | 'cooper6' | 'cooper12';
  soon?: boolean;
}

export interface Rubrique {
  title: string;
  text: string;
  icone: ModeIconName;
  couleur: ModeIconName;
  /** Page de la rubrique, ou éditeur direct quand elle n'a qu'une entrée. */
  route: string;
  /** Rubrique encore à construire en grande partie. */
  soon?: boolean;
  intro?: string;
  entrees: Entree[];
}

export const RUBRIQUES: Rubrique[] = [
  {
    title: 'Chronométrage classique',
    text: 'Chronomètre et compte à rebours.',
    icone: 'chrono',
    couleur: 'chrono',
    route: '#/chronometrage',
    entrees: [
      { title: 'Chronomètre', text: 'Temps écoulé, tours, meilleur tour.', route: '#/chrono', icone: 'chrono', couleur: 'chrono' },
      { title: 'Compte à rebours', text: 'Minuteur avec préparation et répétitions.', route: '#/minuteur', icone: 'minuteur', couleur: 'minuteur' },
    ],
  },
  {
    title: 'Fractionnés',
    text: 'Courses courtes et longues, répétitions, séries, intensités.',
    icone: 'fractionne',
    couleur: 'fractionne',
    route: '#/fractionne',
    entrees: [],
  },
  {
    title: 'Fitness et préparation physique',
    text: 'HIIT, Tabata, EMOM, AMRAP.',
    icone: 'tabata',
    couleur: 'tabata',
    route: '#/fitness',
    entrees: [
      { title: 'HIIT', text: 'Intervalles intenses : ateliers, tours, récupérations.', route: '#/hiit', icone: 'hiit', couleur: 'hiit' },
      { title: 'Tabata', text: 'Effort / récupération, répétitions et séries.', route: '#/tabata', icone: 'tabata', couleur: 'tabata' },
      { title: 'EMOM', text: 'Every Minute On the Minute : un exercice à chaque minute.', route: '#/emom', icone: 'emom', couleur: 'emom' },
      { title: 'AMRAP', text: 'As Many Rounds As Possible : un maximum de tours dans le temps.', route: '#/amrap', icone: 'amrap', couleur: 'amrap' },
    ],
  },
  {
    title: 'Circuits et ateliers',
    text: 'Ateliers nommés, tours, récupérations.',
    icone: 'hiit',
    couleur: 'hiit',
    route: '#/hiit',
    entrees: [],
  },
  {
    title: 'Sports collectifs',
    text: 'Temps de jeu, récupération, temps morts, rotations.',
    icone: 'collectif',
    couleur: 'emom',
    route: '#/collectifs',
    soon: true,
    intro: 'Cette rubrique est annoncée : les modèles ci-dessous seront construits ensuite. En attendant, l’enchaînement libre permet déjà de composer une séance (temps de jeu, repos, rotation).',
    entrees: [
      { title: 'Temps de jeu et récupération', text: 'Périodes de jeu séparées de temps de récupération.', icone: 'collectif', couleur: 'emom', soon: true },
      { title: 'Temps morts', text: 'Pauses tactiques à durée fixe.', icone: 'collectif', couleur: 'emom', soon: true },
      { title: 'Rotations', text: 'Changement d’atelier ou de poste à chaque période.', icone: 'collectif', couleur: 'emom', soon: true },
      { title: 'Alternance attaque / défense', text: 'Rôles qui s’inversent à chaque période.', icone: 'collectif', couleur: 'emom', soon: true },
      { title: 'Séquence de travail tactique', text: 'Enchaînement de séquences de travail.', route: '#/libre', icone: 'libre', couleur: 'libre' },
    ],
  },
  {
    title: 'Tests physiques VMA',
    text: 'Luc Léger, VAMEVAL, Léger-Boucher, Cooper, 36/24, Gacon.',
    icone: 'tests',
    couleur: 'minuteur',
    route: '#/tests',
    intro: 'Bande-son et chronométrage des tests. Aucune donnée d’élève n’est saisie ici : les résultats se notent sur la fiche.',
    entrees: [
      { title: 'Test 36/24 (Pradet)', text: '10 courses de 36 s, 24 s de marche. VMA ≈ plots ÷ 10.', action: 'test3624', icone: 'tests', couleur: 'minuteur' },
      { title: 'VAMEVAL', text: 'Bande-son : paliers de 1 min, 8 km/h + 0,5 km/h.', route: '#/vameval', icone: 'tests', couleur: 'minuteur' },
      { title: 'Luc Léger', text: 'Bande de bips : navette de 20 m, paliers de 1 min.', route: '#/luc-leger', icone: 'tests', couleur: 'minuteur' },
      { title: 'Léger-Boucher', text: 'Bande de bips : paliers de 2 min, 8 km/h + 1 km/h.', route: '#/leger-boucher', icone: 'tests', couleur: 'minuteur' },
      { title: 'Gacon 45-15', text: 'Courses de 45 s, 15 s de récupération.', icone: 'tests', couleur: 'minuteur', soon: true },
      { title: '1/2 Cooper (6 min)', text: 'Distance maximale en 6 minutes.', action: 'cooper6', icone: 'tests', couleur: 'minuteur' },
      { title: 'Cooper (12 min)', text: 'Distance maximale en 12 minutes.', action: 'cooper12', icone: 'tests', couleur: 'minuteur' },
    ],
  },
  {
    title: 'Calculateur de VMA',
    text: 'Un chrono à lancer, la VMA calculée.',
    icone: 'calcul',
    couleur: 'libre',
    route: '#/calculateur',
    soon: true,
    intro: 'Annoncé : on lance un chrono sur une distance ou un temps connu, et l’appli donne la VMA.',
    entrees: [],
  },
  {
    title: 'Programmation libre',
    text: 'Étapes libres : effort, repos, transition…',
    icone: 'libre',
    couleur: 'amrap',
    route: '#/libre',
    entrees: [],
  },
];

/** Rubrique à laquelle on revient depuis un éditeur (flèche de retour). */
export const BACK_OF: Record<string, string> = {
  '#/chrono': '#/chronometrage',
  '#/minuteur': '#/chronometrage',
  '#/tabata': '#/fitness',
  '#/emom': '#/fitness',
  '#/amrap': '#/fitness',
  '#/vameval': '#/tests',
  '#/luc-leger': '#/tests',
  '#/leger-boucher': '#/tests',
};
