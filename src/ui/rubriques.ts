import type { ModeIconName } from './components/ModeIcon';

/** Une entrée d'une rubrique : un mode, un test lançable, ou une entrée annoncée (« bientôt »). */
export interface Entree {
  title: string;
  text: string;
  icone: ModeIconName;
  /** Couleur de la carte (classe `carte-mode-<couleur>`). */
  couleur: ModeIconName;
  route?: string;
  /** Titre de groupe affiché avant cette carte (et les suivantes jusqu'au prochain groupe). */
  groupe?: string;
  /** Explication affichée sous le titre du groupe, avant les cartes. */
  groupeTexte?: string;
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
    text: 'Chronomètre et minuteur.',
    icone: 'chrono',
    couleur: 'chrono',
    route: '#/chronometrage',
    entrees: [
      { title: 'Chronomètre', text: 'Temps écoulé, tours, meilleur tour.', route: '#/chrono', icone: 'chrono', couleur: 'chrono' },
      { title: 'Minuteur', text: 'Compte à rebours avec préparation et répétitions.', route: '#/minuteur', icone: 'minuteur', couleur: 'minuteur' },
    ],
  },
  {
    title: 'Fractionnés',
    text: 'Courses courtes et longues, répétitions, séries, pyramides.',
    icone: 'fractionne',
    couleur: 'fractionne',
    route: '#/fractionnes',
    entrees: [
      { title: 'Fractionné', text: 'Répétitions, séries, intensités, récupérations.', route: '#/fractionne', icone: 'fractionne', couleur: 'fractionne' },
      { title: 'Pyramidal', text: 'Efforts qui montent et descendent par paliers.', route: '#/pyramidal', icone: 'pyramide', couleur: 'fractionne' },
    ],
  },
  {
    title: 'Fitness et préparation physique',
    text: 'HIIT, Tabata, EMOM, AMRAP, Pyramidal.',
    icone: 'tabata',
    couleur: 'tabata',
    route: '#/fitness',
    entrees: [
      { title: 'HIIT', text: 'Intervalles intenses : ateliers, tours, récupérations.', route: '#/hiit', icone: 'hiit', couleur: 'hiit' },
      { title: 'Tabata', text: 'Effort / récupération, répétitions et séries.', route: '#/tabata', icone: 'tabata', couleur: 'tabata' },
      { title: 'EMOM', text: 'Every Minute On the Minute : un exercice à chaque minute.', route: '#/emom', icone: 'emom', couleur: 'emom' },
      { title: 'Pyramidal', text: 'Efforts et récupérations qui montent et descendent par paliers.', route: '#/pyramidal', icone: 'pyramide', couleur: 'fractionne' },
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
    text: 'Temps de match ou de situation, pauses, rotations.',
    icone: 'collectif',
    couleur: 'emom',
    route: '#/collectifs',
    intro: 'Temps de match ou de situation, pauses et changements. Rotations et alternance attaque / défense en option.',
    entrees: [
      { title: 'Séance collective', text: 'Temps de match ou de situation, pauses ; rotations et rôles en option.', route: '#/collectif', icone: 'collectif', couleur: 'emom' },
      { title: 'Séquence de travail tactique', text: 'Enchaînement de séquences de travail.', route: '#/libre', icone: 'libre', couleur: 'libre' },
    ],
  },
  {
    title: 'Tests physiques',
    text: 'Tests VMA et VMI / VIFT, avec fiche animée et suivi du ou des coureurs.',
    icone: 'tests',
    couleur: 'minuteur',
    route: '#/tests',
    intro: 'Chaque test a sa fiche (principe, déroulement, animation, résultat, avantages, inconvénients, matériel) et ses signaux sonores. VAMEVAL, Léger-Boucher, Luc Léger, Gacon 45-15 et 30-15 IFT permettent de suivre les coureurs en direct ; leurs prénoms et résultats restent sur cet appareil. Pour le Cooper, le demi-Cooper, le test de 5 min et le 36/24, saisissez les résultats du groupe après le test.',
    entrees: [
      { groupe: 'Tests VMA', groupeTexte: 'Ils mesurent, par des tests continus ou par paliers progressifs, la Vitesse Maximale Aérobie : la vitesse la plus rapide que l’on peut maintenir en utilisant de l’oxygène pendant la course.', title: 'VAMEVAL', text: 'Continu : paliers de 1 min, 8 km/h + 0,5 km/h, plots tous les 20 m.', route: '#/vameval', icone: 'tests', couleur: 'minuteur' },
      { title: 'Léger-Boucher', text: 'Continu : paliers d’environ 2 min, 8 km/h + 1 km/h, repères tous les 50 m.', route: '#/leger-boucher', icone: 'tests', couleur: 'minuteur' },
      { title: 'Luc Léger', text: 'Navette de 20 m, paliers de 1 min, 8 km/h + 0,5 km/h.', route: '#/luc-leger', icone: 'tests', couleur: 'minuteur' },
      { title: '1/2 Cooper (6 min)', text: 'Distance maximale en 6 minutes.', route: '#/test-cooper6', icone: 'tests', couleur: 'minuteur' },
      { title: 'Cooper (12 min)', text: 'Distance maximale en 12 minutes.', route: '#/test-cooper12', icone: 'tests', couleur: 'minuteur' },
      { title: 'Test de 5 min', text: 'Distance maximale en 5 minutes. Vitesse = distance × 0,012.', route: '#/test-cooper5', icone: 'tests', couleur: 'minuteur' },
      { groupe: 'Tests VMI / VIFT', groupeTexte: 'Ils mesurent la Vitesse Maximale Intermittente : la vitesse maximale qu’un athlète peut soutenir lors d’efforts répétés alternant phases intenses et courtes récupérations. Le 30-15 IFT donne la VIFT (vitesse en fin de test) : elle dépend aussi de la récupération et des changements de direction, et ne se compare pas à la VMI d’un autre test.', title: 'Test 36/24 (Pradet)', text: '10 courses de 36 s, 24 s de marche. Calculateur dédié.', route: '#/test-3624', icone: 'tests', couleur: 'minuteur' },
      { title: 'Gacon 45-15', text: '45 s de course, 15 s de récupération, 8 à 22 km/h.', route: '#/test-gacon', icone: 'tests', couleur: 'minuteur' },
      { title: '30-15 IFT', text: 'Navette de 40 m (lignes à 0, 20 et 40 m), 30 s de course, 15 s de marche, 8 à 22 km/h.', route: '#/test-ift', icone: 'tests', couleur: 'minuteur' },
    ],
  },
  {
    title: 'Calculateur VMA/VMI',
    text: 'La VMA ou la VMI d’un test, les allures, l’écart à l’allure visée.',
    icone: 'calcul',
    couleur: 'libre',
    route: '#/calculateur',
    intro: 'Aucune donnée de coureur n’est enregistrée : seuls les derniers chiffres saisis sont gardés sur la tablette.',
    entrees: [
      { title: 'Calculer la VMA', text: 'À partir d’un Cooper, d’un test de 5 ou 6 min ou d’un palier (Luc Léger, VAMEVAL, Léger-Boucher). Avec les allures.', route: '#/vma-calcul', icone: 'calcul', couleur: 'libre' },
      { title: 'Calculer la VMI / VIFT', text: 'À partir du 36/24, du Gacon 45-15 ou du 30-15 IFT. Avec les allures ; VMA estimée pour le 36/24.', route: '#/vmi-calcul', icone: 'calcul', couleur: 'libre' },
      { title: 'Calculateur 36/24', text: 'Les 10 distances (ou le total) : écart, vitesse moyenne active, vitesse estimée.', route: '#/vma-3624', icone: 'calcul', couleur: 'libre' },
      { title: 'Distance à x % de la VMA', text: 'Temps visé, chrono départ / arrivée, écart à l’allure.', route: '#/vma-distance', icone: 'calcul', couleur: 'libre' },
      { title: 'Temps à x % de la VMA', text: 'Distance à parcourir, chrono, écart avec la distance réelle.', route: '#/vma-temps', icone: 'calcul', couleur: 'libre' },
    ],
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
  '#/fractionne': '#/fractionnes',
  '#/pyramidal': '#/fitness',
  '#/hiit': '#/fitness',
  '#/libre': '#/collectifs',
  '#/collectif': '#/collectifs',
  '#/vma-calcul': '#/calculateur',
  '#/vmi-calcul': '#/calculateur',
  '#/vma-distance': '#/calculateur',
  '#/vma-temps': '#/calculateur',
  '#/vma-3624': '#/calculateur',
  '#/vameval': '#/tests',
  '#/luc-leger': '#/tests',
  '#/leger-boucher': '#/tests',
  '#/test-3624': '#/tests',
  '#/test-cooper5': '#/tests',
  '#/test-cooper6': '#/tests',
  '#/test-cooper12': '#/tests',
  '#/test-gacon': '#/tests',
  '#/test-ift': '#/tests',
};

/** Écran d'où un éditeur a été ouvert (rubrique, accueil, liste) : la flèche de retour y ramène. */
const origines: Record<string, string> = {};

export function noterOrigine(route: string, depuis: string): void {
  origines[route] = depuis;
}

export function retourDe(route: string): string {
  return origines[route] ?? BACK_OF[route] ?? '#/';
}
