/** Découpe un texte d’aide pour repérer les noms à mettre en couleur. */
export interface Morceau {
  texte: string;
  genre?: 'rubrique' | 'fonction';
}

const RUBRIQUES = ['Chronométrer', 'Programmer', 'Tester', 'Calculer'];

/** Les plus longs d’abord : « Calculateur 36/24 » avant « 36/24 », « demi-Cooper » avant « Cooper ». */
const FONCTIONS = [
  'Chronomètre',
  'Chrono par coureur',
  'Minuteur',
  'Séance collective',
  'Séquence de travail tactique',
  'Fractionné',
  'Pyramidal',
  'HIIT',
  'Tabata',
  'EMOM',
  'AMRAP',
  'Enchaînement libre',
  'VAMEVAL',
  'Léger-Boucher',
  'Luc Léger',
  'demi-Cooper',
  'Cooper',
  'test de 5 min',
  'Test de 5 min',
  '36/24',
  'Gacon 45-15',
  'Gacon',
  '30-15 IFT',
  'Calculateur simple',
  'Calculateur 36/24',
  'Calculer la VMA',
  'Calculer la VMI / VIFT',
  'Distance à x % de la VMA',
  'Distance à x %',
  'Temps à x % de la VMA',
  'Temps à x %',
  'Mes programmes',
  'Bibliothèque',
  'Réglages sonores',
].sort((a, b) => b.length - a.length);

const echapper = (t: string) => t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const MOTIF = new RegExp(`(${[...FONCTIONS, ...RUBRIQUES].map(echapper).join('|')})`);
const LETTRE = /[A-Za-zÀ-ÿ]/;

export function decouper(texte: string): Morceau[] {
  const parts = texte.split(MOTIF);
  const morceaux: Morceau[] = [];
  parts.forEach((part, i) => {
    if (part === '') return;
    let genre: Morceau['genre'];
    // Rang impair : un nom trouvé. On écarte les mots plus longs et les noms de boutons.
    if (i % 2 === 1) {
      const avant = parts[i - 1] ?? '';
      const apres = parts[i + 1] ?? '';
      const entier = !LETTRE.test(avant.slice(-1)) && !LETTRE.test(apres.charAt(0));
      const rubrique = RUBRIQUES.indexOf(part) >= 0;
      // « Tester » est aussi un bouton des sons ; « Calculer les allures », un bouton des résultats.
      const bouton = rubrique && (avant.endsWith('« ') && apres.startsWith(' »') || apres.startsWith(' les allures'));
      if (entier && !bouton) genre = rubrique ? 'rubrique' : 'fonction';
    }
    morceaux.push(genre ? { texte: part, genre } : { texte: part });
  });
  return morceaux;
}
