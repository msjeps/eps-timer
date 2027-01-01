import type { Timeline, Track } from '../engine/timeline';
import { TimelineBuilder } from './builder';
import { avecConsigne, type ConsigneId } from './consignes';

/**
 * Test VMA 36/24 (dit aussi test de Pradet) : 10 courses de 36 s, chacune suivie de 24 s de marche
 * pour se replacer à un plot. Pas de récupération après la dernière course (le test s'arrête).
 * Plots tous les 10 m ; l'observateur compte les plots franchis à chaque course ; VMA ≈ total de plots ÷ 10.
 */
export const TEST_3624 = { prepareSec: 10, runSec: 36, walkSec: 24, runs: 10, plotM: 10 } as const;

export function compileTest3624(): Timeline {
  const t = TEST_3624;
  const b = new TimelineBuilder('Test VMA 36/24', { group: 'Test', item: 'Course' });
  b.add('prepare', 'Placez-vous sur un plot', t.prepareSec, { note: 'Plots tous les 10 m. L’observateur ne compte pas le plot de départ.' });
  for (let r = 1; r <= t.runs; r++) {
    const pos = { cycle: 1, cycleCount: 1, rep: r, repCount: t.runs, groupStart: b.nextIndex };
    b.add('work', 'Cours le plus vite possible', t.runSec, { ...pos, countdownFrom: 3, note: 'Observateur : compte les plots franchis.' });
    if (r < t.runs) b.add('recover', 'Marche, replace-toi à un plot', t.walkSec, { ...pos, countdownFrom: 3 });
  }
  return b.build();
}

/**
 * VAMEVAL : bande-son enregistrée (bips tous les 20 m, annonces des paliers par la voix de Nathalie).
 * Fichier du test : le signal de départ sonne à 9 s ; 2 min à 8 km/h (palier 1), puis +0,5 km/h chaque
 * minute jusqu'au palier 25 (20 km/h), puis 40 s de fin de bande. La consigne (`consignes.ts`) est
 * facultative et passe avant le test. Les bips sont dans les fichiers : l'appli n'en ajoute aucun.
 */
export const VAMEVAL = {
  departSec: 9,
  paliers: 25,
  finSec: 40,
  testUrl: './tests-vma/VAMEVAL_2_test.m4a',
} as const;

export function vamevalSpeed(palier: number): number {
  return 8 + 0.5 * (palier - 1);
}

export function formatKmh(v: number): string {
  return `${String(v).replace('.', ',')} km/h`;
}

/** Vitesses de départ proposées pour les tests à paliers (km/h). */
export const VITESSES_DEPART = [8, 8.5, 9, 9.5, 10];

/** Temps laissé au bip long de départ avant d'avancer dans le fichier. */
const BIP_DEPART_MS = 1400;

/**
 * Départ au palier `palier` sans nouvelle bande-son. Les bips du fichier sont posés tous les
 * `plotM` mètres depuis le tout début : on avance la lecture pour que le premier bip du palier
 * tombe exactement un intervalle après le signal de départ. Le palier de départ dure donc
 * quelques secondes de plus (`extraSec`), et l'annonce du palier non couru est muette.
 */
function departAuPalier(plotM: number, paliers: { kmh: number; sec: number }[], palier: number, departMs: number) {
  const avant = paliers.slice(0, palier - 1);
  const debut = avant.reduce((t, p) => t + p.sec, 0);
  const distance = avant.reduce((d, p) => d + (p.kmh / 3.6) * p.sec, 0);
  const vitesse = paliers[palier - 1]!.kmh / 3.6;
  const intervalle = plotM / vitesse;
  const premierBip = debut + ((Math.floor(distance / plotM + 1e-6) + 1) * plotM - distance) / vitesse;
  const decalage = premierBip - intervalle;
  const bip = departMs + intervalle * 1000;
  return {
    extraSec: debut - decalage,
    jump: { atMs: departMs + BIP_DEPART_MS, shiftMs: Math.round(decalage * 1000) },
    mute: [
      [departMs + BIP_DEPART_MS, bip - 100],
      [bip + 450, bip + intervalle * 1000 - 200],
    ] as [number, number][],
  };
}

export function compileVameval(withConsigne: boolean, depuis = 1): Timeline {
  const v = VAMEVAL;
  const paliers = Array.from({ length: v.paliers }, (_, i) => ({ kmh: vamevalSpeed(i + 1), sec: i === 0 ? 120 : 60 }));
  const saut = depuis > 1 ? departAuPalier(20, paliers, depuis, v.departSec * 1000) : null;
  const piste: Track = { url: v.testUrl, startMs: 0, ...(saut && { jump: saut.jump, mute: saut.mute }) };
  const b = new TimelineBuilder('VAMEVAL', { group: 'Palier', item: 'Minute' }, undefined, [piste]);
  b.add('prepare', 'Décompte', v.departSec, { note: 'Départ au signal long.' });
  for (let p = depuis; p <= v.paliers; p++) {
    const sec = (p === 1 ? 120 : 60) + (saut && p === depuis ? saut.extraSec : 0);
    const label = p === 1 ? `Échauffement, palier 1 : ${formatKmh(vamevalSpeed(p))}` : `Palier ${p} : ${formatKmh(vamevalSpeed(p))}`;
    b.add('work', label, sec, { cycle: p, cycleCount: v.paliers, rep: 1, repCount: 1, note: 'Un bip tous les 20 m : sois au plot à chaque bip.' });
  }
  b.add('cooldown', 'Fin du test', v.finSec);
  const test: Timeline = { ...b.build(), fixedPace: true, suivi: { v0: vamevalSpeed(1), pas: 0.5 } };
  if (!withConsigne) return test;
  const kmh = vamevalSpeed(depuis);
  const id = (kmh === 8 ? 'VAMEVAL_1' : `VAMEVAL_${kmh}`) as ConsigneId;
  return avecConsigne(test, id, 'Écoute la consigne, puis place-toi à un plot.');
}

// ---------------------------------------------------------------- Tests à paliers, bande avec la voix de Nathalie
export type SteppedTestId = 'luc-leger' | 'leger-boucher';

export interface SteppedTest {
  id: SteppedTestId;
  title: string;
  /** Vitesse du palier 1, pas entre deux paliers (km/h), nombre de paliers, durée d'un palier (s). */
  v0: number;
  pas: number;
  paliers: number;
  palierSec: number;
  /** Distance entre deux bips (m). */
  plotM: number;
  /** Léger-Boucher : le palier dure au moins `palierSec` et se termine au plot suivant. */
  surPlot?: boolean;
  trackUrl: string;
  route: string;
  description: string;
  rule: string;
}

/** Valeurs tirées de `TESTS VMA/INTERVALLES ENTRE BIPS SELON TESTS.xlsx` ; bandes : `TESTS VMA/generer-bandes-voix.py`. */
export const STEPPED_TESTS: Record<SteppedTestId, SteppedTest> = {
  'luc-leger': {
    id: 'luc-leger',
    title: 'Luc Léger',
    v0: 8,
    pas: 0.5,
    paliers: 26,
    palierSec: 60,
    plotM: 20,
    trackUrl: './tests-vma/LUCLEGER_test.m4a',
    route: '#/luc-leger',
    description: 'Navette de 20 m : 8 km/h au palier 1, puis +0,5 km/h chaque minute, jusqu’à 20,5 km/h (26 paliers).',
    rule: 'À chaque bip, le coureur doit être à l’une des deux lignes. Le test s’arrête quand il ne peut plus suivre le rythme ; on note son dernier palier validé et le temps couru dans le suivant (VMA estimée à partir du test Luc Léger = vitesse de ce palier + part du palier entamé).',
  },
  'leger-boucher': {
    id: 'leger-boucher',
    title: 'Léger-Boucher',
    v0: 8,
    pas: 1,
    paliers: 17,
    palierSec: 120,
    plotM: 50,
    surPlot: true,
    trackUrl: './tests-vma/LEGERBOUCHER_test.m4a',
    route: '#/leger-boucher',
    description: 'Piste avec des plots tous les 50 m : 8 km/h au palier 1, puis +1 km/h toutes les 2 minutes environ (chaque palier se termine sur un plot), jusqu’à 24 km/h (17 paliers).',
    rule: 'À chaque bip, le coureur doit être à un plot. Le test s’arrête quand il ne peut plus suivre le rythme ; on note son dernier palier validé et le temps couru dans le suivant (VMA = vitesse de ce palier + part du palier entamé). Un palier est validé quand on passe au suivant.',
  },
};

/** Durée (s) du palier à `kmh` : fixe, ou prolongée jusqu'au plot suivant (Léger-Boucher). */
export function dureePalier(t: SteppedTest, kmh: number): number {
  if (!t.surPlot) return t.palierSec;
  const intervalle = (t.plotM * 3.6) / kmh;
  return Math.ceil(t.palierSec / intervalle - 1e-9) * intervalle;
}

export function compileSteppedTest(t: SteppedTest, depuis = 1): Timeline {
  const paliers = Array.from({ length: t.paliers }, (_, i) => ({ kmh: t.v0 + t.pas * i, sec: dureePalier(t, t.v0 + t.pas * i) }));
  const saut = depuis > 1 ? departAuPalier(t.plotM, paliers, depuis, 10_000) : null;
  const piste: Track = { url: t.trackUrl, startMs: 0, ...(saut && { jump: saut.jump, mute: saut.mute }) };
  const b = new TimelineBuilder(t.title, { group: 'Palier', item: 'Minute' }, undefined, [piste]);
  b.add('prepare', 'Décompte', 10, { note: 'Départ au bip long, après le décompte.' });
  for (let p = depuis; p <= t.paliers; p++) {
    const v = t.v0 + t.pas * (p - 1);
    b.add('work', `Palier ${p} : ${formatKmh(v)}`, dureePalier(t, v) + (saut && p === depuis ? saut.extraSec : 0), {
      cycle: p,
      cycleCount: t.paliers,
      rep: 1,
      repCount: 1,
      note: `Un bip tous les ${t.plotM} m. La voix annonce chaque palier validé.`,
    });
  }
  b.add('cooldown', 'Fin du test', 10);
  return { ...b.build(), fixedPace: true, suivi: { v0: t.v0, pas: t.pas, ...(t.surPlot && { surPlot: { nominalMs: t.palierSec * 1000, plotM: t.plotM } }) } };
}

// ---------------------------------------------------------------- Cooper, demi-Cooper et test de 5 minutes
export type CooperMinutes = 5 | 6 | 12;

export const COOPER_TITRES: Record<CooperMinutes, string> = {
  5: 'Test de 5 minutes',
  6: 'Demi-Cooper (6 min)',
  12: 'Test de Cooper (12 min)',
};

/**
 * Cooper (12 min), demi-Cooper (6 min) et test de 5 minutes : courir la plus grande distance possible.
 * Bande-son : « Départ au signal long », décompte, bip long ; à chaque minute un bip aigu bien audible (piste de 400 m)
 * suivi de la voix « N minutes » ; 5 bips courts avant la fin puis un bip long.
 */
export function compileCooper(minutes: CooperMinutes): Timeline {
  const tracks: Track[] = [{ url: `./tests-vma/COOPER_${minutes}_test.m4a`, startMs: 0 }];
  const b = new TimelineBuilder(COOPER_TITRES[minutes], { group: 'Test', item: 'Minute' }, undefined, tracks);
  b.add('prepare', 'Préparation', 10, { note: 'Place-toi sur la ligne de départ.' });
  b.add('work', 'Cours le plus loin possible', minutes * 60, {
    cycle: 1,
    cycleCount: 1,
    rep: 1,
    repCount: 1,
    countdownFrom: 5,
    note: 'Un bip et la voix annoncent chaque minute écoulée. Relève la distance parcourue à la fin du temps.',
  });
  b.add('cooldown', 'Fin du test', 3);
  return { ...b.build(), tours: `cooper${minutes}` };
}

// ---------------------------------------------------------------- Tests intermittents : Gacon 45-15 et 30-15 IFT
/** De 8 à 22 km/h, +0,5 km/h par palier : 29 paliers. */
export const INTERMITTENT = { v0: 8, pas: 0.5, paliers: 29, prepareSec: 10 } as const;

export function vitessePalier(p: number): number {
  return INTERMITTENT.v0 + INTERMITTENT.pas * (p - 1);
}

/** Écrit un nombre à la française (virgule), `dec` décimales au plus. */
export function nombreFr(n: number, dec = 2): string {
  return String(Math.round(n * 10 ** dec) / 10 ** dec).replace('.', ',');
}

/** Gacon 45-15 : distance (m) parcourue en 45 s à la vitesse du palier : D = V × 1000 × 45 ÷ 3600. */
export function distanceGacon(p: number): number {
  return (vitessePalier(p) * 1000 * 45) / 3600;
}

export const GACON = { runSec: 45, restSec: 15, trackUrl: './tests-vma/GACON_test.m4a' } as const;
export const IFT = { runSec: 30, restSec: 15, navetteM: 40, ligneM: 20, demiTourSec: 0.7, trackUrl: './tests-vma/IFT3015_test.m4a' } as const;

/** Lignes du 30-15 IFT : A (0 m), B (20 m), C (40 m). */
export type LigneIft = 'A' | 'B' | 'C';
const LIGNES_IFT: LigneIft[] = ['A', 'B', 'C'];

export interface PalierIft {
  /** Ligne de départ du palier. */
  depart: LigneIft;
  /** Distance à courir en 30 s, demi-tours déduits (m). */
  distanceM: number;
  /** Bips de passage aux lignes (s depuis le départ du palier). */
  bipsSec: number[];
  /** Ligne rejointe en marchant : départ du palier suivant. */
  arrivee: LigneIft;
}

/**
 * Déroulement du 30-15 IFT (Buchheit) : un bip à chaque ligne, tous les 20 m ; 0,7 s par demi-tour ;
 * pendant la récupération, marche vers l'avant jusqu'à la ligne suivante.
 * Même calcul dans `TESTS VMA/generer-bandes-voix.py` (bande-son).
 */
export function deroulementIft(): PalierIft[] {
  const { runSec, ligneM, navetteM, demiTourSec } = IFT;
  const nom = (x: number) => LIGNES_IFT[x / ligneM]!;
  const auBout = (x: number) => x === 0 || x === navetteM;
  let x = 0;
  let sens = 1;
  return Array.from({ length: INTERMITTENT.paliers }, (_, i) => {
    const v = vitessePalier(i + 1) / 3.6;
    const depart = nom(x);
    const bipsSec: number[] = [];
    let t = 0;
    let distanceM = 0;
    while (t + ligneM / v <= runSec) {
      t += ligneM / v;
      x += ligneM * sens;
      distanceM += ligneM;
      // Un bip trop proche du bip long de fin ne serait pas distinct.
      if (t < runSec - 0.6) bipsSec.push(t);
      if (auBout(x)) {
        sens = -sens;
        t += demiTourSec;
      }
    }
    if (runSec > t) {
      distanceM += (runSec - t) * v;
      x += ligneM * sens;
      if (auBout(x)) sens = -sens;
    }
    return { depart, distanceM, bipsSec, arrivee: nom(x) };
  });
}

export function compileGacon(): Timeline {
  const n = INTERMITTENT.paliers;
  const b = new TimelineBuilder('Gacon 45-15', { group: 'Palier', item: 'Course' }, undefined, [{ url: GACON.trackUrl, startMs: 0 }]);
  b.add('prepare', 'Décompte', INTERMITTENT.prepareSec, { note: 'Départ au bip long, après le décompte. Premier plot à 100 m.' });
  for (let p = 1; p <= n; p++) {
    const v = vitessePalier(p);
    const pos = { cycle: p, cycleCount: n, rep: 1, repCount: 1, groupStart: b.nextIndex };
    b.add('work', `Palier ${p} : ${formatKmh(v)}`, GACON.runSec, {
      ...pos,
      // Paliers impairs : aller ; paliers pairs : retour vers la ligne de départ.
      note: p % 2 === 1 ? `Aller : du départ jusqu’au plot à ${nombreFr(distanceGacon(p))} m, bip long à 45 s.` : `Retour : du plot à ${nombreFr(distanceGacon(p))} m jusqu’au départ, bip long à 45 s.`,
    });
    b.add('recover', 'Récupération', GACON.restSec, { ...pos, note: `Palier ${p} validé à ${formatKmh(v)}. ${p % 2 === 1 ? 'Marche jusqu’au plot suivant. ' : ''}Bip court : départ du palier suivant.` });
  }
  b.add('cooldown', 'Fin du test', 3);
  return { ...b.build(), suivi: { v0: INTERMITTENT.v0, pas: INTERMITTENT.pas } };
}

/**
 * `depuis` : palier de départ (1 à 5, soit 8 à 10 km/h, tous partant de la ligne A). La bande joue le
 * décompte puis saute les paliers précédents : chaque palier y occupe 45 s.
 */
export function compileIft(depuis = 1): Timeline {
  const n = INTERMITTENT.paliers;
  const saut = (depuis - 1) * (IFT.runSec + IFT.restSec) * 1000;
  const piste: Track = { url: IFT.trackUrl, startMs: 0, ...(saut > 0 && { jump: { atMs: INTERMITTENT.prepareSec * 1000 + BIP_DEPART_MS, shiftMs: saut } }) };
  const b = new TimelineBuilder('30-15 IFT', { group: 'Palier', item: 'Course' }, undefined, [piste]);
  b.add('prepare', 'Décompte', INTERMITTENT.prepareSec, { note: 'Départ de la ligne A au bip long. Lignes tous les 20 m, zones de 3 m.' });
  deroulementIft().slice(depuis - 1).forEach((d, i) => {
    const p = depuis + i;
    const v = vitessePalier(p);
    const pos = { cycle: p, cycleCount: n, rep: 1, repCount: 1, groupStart: b.nextIndex };
    b.add('work', `Palier ${p} : ${formatKmh(v)}`, IFT.runSec, {
      ...pos,
      note: `Départ ligne ${d.depart}. À chaque bip, sois dans la zone de la ligne suivante (tous les 20 m). Bip long à 30 s.`,
    });
    b.add('recover', `Marche jusqu’à la ligne ${d.arrivee}`, IFT.restSec, { ...pos, note: `Palier ${p} validé à ${formatKmh(v)}. Avance, ne reviens pas en arrière. Bip court : départ du palier suivant.` });
  });
  b.add('cooldown', 'Fin du test', 3);
  return { ...b.build(), suivi: { v0: INTERMITTENT.v0, pas: INTERMITTENT.pas } };
}

// ---------------------------------------------------------------- Calculateur de VMA : temps à x % de la VMA
/** Course sur un temps donné : 5 s de préparation puis le temps de travail, la distance à parcourir est annoncée. */
export function compileTempsVma(pct: number, sec: number, cibleM: number): Timeline {
  const b = new TimelineBuilder(`Temps à ${pct} % de la VMA`, { group: 'Test', item: 'Course' });
  b.add('prepare', 'Préparation', 5, { note: 'Place-toi sur la ligne de départ.' });
  b.add('work', `Cours à ${pct} % de ta VMA`, sec, {
    cycle: 1,
    cycleCount: 1,
    rep: 1,
    repCount: 1,
    countdownFrom: 5,
    note: `Distance à parcourir : ${Math.round(cibleM)} m.`,
  });
  return b.build();
}
