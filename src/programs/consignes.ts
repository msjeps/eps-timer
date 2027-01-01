/**
 * Consignes parlées des tests (voix de Nathalie), facultatives. Elles passent avant la bande du test.
 * Fichiers et durées (s) : `TESTS VMA/generer-consignes.py` ; VAMEVAL à 8 km/h : enregistrement d'origine.
 */
import type { Timeline } from '../engine/timeline';

export const CONSIGNES = {
  'VAMEVAL_1': 47.79,
  'VAMEVAL_8.5': 47.84,
  'VAMEVAL_9': 51.53,
  'VAMEVAL_9.5': 51.29,
  'VAMEVAL_10': 50.87,
  'LUCLEGER_8': 46.27,
  'LUCLEGER_8.5': 46.91,
  'LUCLEGER_9': 50.6,
  'LUCLEGER_9.5': 50.36,
  'LUCLEGER_10': 49.94,
  'LEGERBOUCHER_8': 42.21,
  'LEGERBOUCHER_9': 46.54,
  'LEGERBOUCHER_10': 45.88,
  'COOPER_12': 27.67,
  'COOPER_6': 27.92,
  'COOPER_5': 25.68,
  'GACON': 47.54,
  'IFT3015': 42.81,
  'IFT3015_8.5': 43.45,
  'IFT3015_9': 47.14,
  'IFT3015_9.5': 46.90,
  'IFT3015_10': 46.48,
} as const;

export type ConsigneId = keyof typeof CONSIGNES;

export function consigneUrl(id: ConsigneId): string {
  return `./tests-vma/${id}_consigne.m4a`;
}

/** Ajoute la phase « Consigne » devant le test et décale toute sa bande-son d'autant. */
export function avecConsigne(t: Timeline, id: ConsigneId, note: string): Timeline {
  const ms = Math.round(CONSIGNES[id] * 1000);
  const [premiere] = t.phases;
  if (!premiere) return t;
  const phases = [
    { ...premiere, id: 'p0', label: 'Consigne', durationMs: ms, note, sounds: {}, position: { ...premiere.position, cycle: 0, rep: 0, groupStart: 0 } },
    ...t.phases.map((p, i) => ({ ...p, id: `p${i + 1}`, position: { ...p.position, groupStart: p.position.groupStart + 1 } })),
  ];
  const tracks = (t.tracks ?? []).map((piste) => ({
    ...piste,
    startMs: piste.startMs + ms,
    ...(piste.jump && { jump: { ...piste.jump, atMs: piste.jump.atMs + ms } }),
    ...(piste.mute && { mute: piste.mute.map(([a, b]): [number, number] => [a + ms, b + ms]) }),
  }));
  return { ...t, phases, tracks: [{ url: consigneUrl(id), startMs: 0 }, ...tracks] };
}
