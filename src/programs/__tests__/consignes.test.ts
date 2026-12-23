/// <reference types="node" />
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { totalDurationMs } from '../../engine/timeline';
import { CONSIGNES, avecConsigne, consigneUrl, type ConsigneId } from '../consignes';
import { STEPPED_TESTS, compileSteppedTest, compileVameval } from '../tests';

/** Durée (s) lue dans l'en-tête « mvhd » d'un fichier M4A. */
function dureeM4a(chemin: string): number {
  const b = readFileSync(chemin);
  const i = b.indexOf('mvhd') + 4;
  const v1 = b[i] === 1;
  const echelle = b.readUInt32BE(i + (v1 ? 20 : 12));
  const duree = v1 ? Number(b.readBigUInt64BE(i + 24)) : b.readUInt32BE(i + 16);
  return duree / echelle;
}

describe('consignes parlées', () => {
  it('chaque fichier existe et ne dépasse pas la durée annoncée', () => {
    for (const [id, sec] of Object.entries(CONSIGNES)) {
      const reelle = dureeM4a(`public/${consigneUrl(id as ConsigneId).slice(2)}`);
      expect(reelle, id).toBeLessThanOrEqual(sec + 0.1);
      expect(reelle, id).toBeGreaterThan(sec - 0.2);
    }
  });

  it('décale la bande, le saut et les silences d’un départ avancé', () => {
    const sans = compileSteppedTest(STEPPED_TESTS['luc-leger'], 3);
    const avec = avecConsigne(sans, 'LUCLEGER_9', 'note');
    const ms = 50_600;
    expect(avec.phases[0]?.label).toBe('Consigne');
    expect(totalDurationMs(avec)).toBe(totalDurationMs(sans) + ms);
    expect(avec.phases.map((p) => p.id)).toEqual(avec.phases.map((_, i) => `p${i}`));
    expect(avec.tracks?.[0]).toEqual({ url: './tests-vma/LUCLEGER_9_consigne.m4a', startMs: 0 });
    expect(avec.tracks?.[1]?.startMs).toBe(ms);
    expect(avec.tracks?.[1]?.jump?.atMs).toBe(sans.tracks![0]!.jump!.atMs + ms);
    expect(avec.tracks?.[1]?.mute?.[0]?.[0]).toBe(sans.tracks![0]!.mute![0]![0] + ms);
    expect(avec.suivi).toEqual(sans.suivi);
  });

  it('VAMEVAL : la consigne dépend de la vitesse de départ', () => {
    expect(compileVameval(true).tracks?.[0]?.url).toBe('./tests-vma/VAMEVAL_1_consigne.m4a');
    expect(compileVameval(true, 3).tracks?.[0]?.url).toBe('./tests-vma/VAMEVAL_9_consigne.m4a');
  });
});
