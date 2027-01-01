import { useSyncExternalStore } from 'react';
import { KEYS, readJson, writeJson } from '../platform/storage';
import { bornerGroupe, MAX_GROUPE, TOUR_DEFAUT, type Ligne, type SerieGroupe, type TestGroupe } from '../programs/groupe';
import { bornerNombre, MAX_SUIVIS, type Arret, type Passation } from '../programs/suivi';

/** Prénoms et temps relevés : gardés sur cet appareil seulement, jusqu'à effacement volontaire. */
export interface Suivi {
  actif: boolean;
  /** Nombre d’élèves qui passent le test. */
  nombre: number;
  noms: string[];
  passations: Passation[];
  /** Saisie à la main (Cooper, 5 min, 36/24) : nombre d’élèves, longueur du tour, une série par test. */
  nombreGroupe: number;
  tourM: number;
  /** Cooper et 5 min : cases « +1 tour » sur l’écran de course. */
  compterTours: boolean;
  groupe: Partial<Record<TestGroupe, SerieGroupe>>;
}

function charger(): Suivi {
  const s = readJson<Partial<Suivi>>(KEYS.suivi);
  const noms = Array.from({ length: MAX_GROUPE }, (_, i) => (typeof s?.noms?.[i] === 'string' ? s.noms[i]! : ''));
  // Avant le réglage du nombre : autant de cases que de prénoms saisis.
  const saisis = noms.map((n) => n.trim()).filter(Boolean);
  const ancien = s?.nombre === undefined;
  return {
    actif: s?.actif === true,
    nombre: typeof s?.nombre === 'number' ? bornerNombre(s.nombre) : saisis.length > 0 ? bornerNombre(saisis.length) : MAX_SUIVIS,
    // Anciens prénoms saisis avec des trous : regroupés en tête pour rester affichés.
    noms: ancien ? Array.from({ length: MAX_GROUPE }, (_, i) => saisis[i] ?? '') : noms,
    passations: Array.isArray(s?.passations) ? s.passations : [],
    nombreGroupe: typeof s?.nombreGroupe === 'number' ? bornerGroupe(s.nombreGroupe) : saisis.length > 0 ? bornerGroupe(saisis.length) : 24,
    tourM: typeof s?.tourM === 'number' && s.tourM >= 50 && s.tourM <= 500 ? s.tourM : TOUR_DEFAUT,
    compterTours: s?.compterTours === true,
    groupe: s?.groupe && typeof s.groupe === 'object' ? s.groupe : {},
  };
}

let etat: Suivi | null = null;
let echec = false;
const abonnes = new Set<() => void>();
const lire = () => (etat ??= charger());

function ecrire(suivant: Suivi): void {
  etat = suivant;
  echec = !writeJson(KEYS.suivi, suivant);
  abonnes.forEach((l) => l());
}

const abonner = (l: () => void) => {
  abonnes.add(l);
  return () => {
    abonnes.delete(l);
  };
};

export const useSuivi = () => useSyncExternalStore(abonner, lire);
/** La dernière écriture a échoué (stockage plein ou bloqué). */
export const useSuiviNonEnregistre = () => useSyncExternalStore(abonner, () => echec);

export const reglerSuivi = (patch: Partial<Suivi>) => ecrire({ ...lire(), ...patch });

/** Enregistre (ou, avec `null`, annule) l'arrêt d'un élève dans la passation `id`. */
export function noterArret(id: number, test: string, noms: string[], rang: number, arret: Arret | null): void {
  const s = lire();
  const p = s.passations.find((x) => x.id === id) ?? { id, test, noms, arrets: {} };
  const arrets = { ...p.arrets };
  if (arret) arrets[rang] = arret;
  else delete arrets[rang];
  ecrire({ ...s, passations: [...s.passations.filter((x) => x.id !== id), { ...p, arrets }] });
}

const serieDe = (test: TestGroupe): SerieGroupe => lire().groupe[test] ?? { debut: 0, coef: 100, lignes: [] };

export function reglerSerie(test: TestGroupe, patch: Partial<SerieGroupe>): void {
  const s = lire();
  ecrire({ ...s, groupe: { ...s.groupe, [test]: { ...serieDe(test), ...patch } } });
}

/** Saisie d'un élève ; la série est datée de sa première saisie. */
export function noterLigne(test: TestGroupe, rang: number, patch: Partial<Ligne>): void {
  const serie = serieDe(test);
  const lignes = Array.from({ length: Math.max(serie.lignes.length, rang + 1) }, (_, i) => serie.lignes[i] ?? { a: '', b: '' });
  lignes[rang] = { ...lignes[rang]!, ...patch };
  reglerSerie(test, { lignes, debut: serie.debut || Date.now() });
}

export function effacerSerie(test: TestGroupe): void {
  reglerSerie(test, { lignes: [], debut: 0 });
}
