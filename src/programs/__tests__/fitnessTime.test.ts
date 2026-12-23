import { describe, expect, it } from 'vitest';
import { compileAmrap, compileEmom, compileHiit, compilePyramid, compileTabata, validateHiit } from '../compile';
import { defaultAmrap, defaultEmom, defaultHiit, defaultPyramid, defaultTabata } from '../defaults';
import { isHiit, isTabata } from '../shape';

const efforts = (t: { phases: { kind: string; countUp?: boolean }[] }) => t.phases.filter((p) => p.kind === 'work' || p.kind === 'station');
const autres = (t: { phases: { kind: string; countUp?: boolean }[] }) => t.phases.filter((p) => p.kind !== 'work' && p.kind !== 'station');

describe('fitness : affichage du temps', () => {
  const montants = [
    compileTabata({ ...defaultTabata(), countUp: true }),
    compileHiit({ ...defaultHiit(), countUp: true }),
    compileEmom({ ...defaultEmom(), countUp: true }),
    compilePyramid({ ...defaultPyramid(), countUp: true }),
  ];

  it('seuls les efforts comptent à la montée', () => {
    for (const t of montants) {
      expect(efforts(t).every((p) => p.countUp === true)).toBe(true);
      expect(autres(t).some((p) => p.countUp)).toBe(false);
    }
  });

  it('sans le réglage, tout reste en compte à rebours', () => {
    expect(compileTabata(defaultTabata()).phases.some((p) => p.countUp)).toBe(false);
  });

  it('le temps total écoulé est demandé pour les cinq modes', () => {
    for (const t of [...montants, compileAmrap(defaultAmrap())]) expect(t.showElapsed).toBe(true);
  });
});

describe('HIIT : récupération finale', () => {
  it('s’ajoute à la fin', () => {
    const { phases } = compileHiit({ ...defaultHiit(), finalRecoverySec: 120 });
    const last = phases[phases.length - 1];
    expect(last).toMatchObject({ kind: 'cooldown', durationMs: 120_000 });
  });

  it('absente (anciens programmes) ou à 0 : rien', () => {
    for (const m of [defaultHiit(), { ...defaultHiit(), finalRecoverySec: 0 }]) {
      const { phases } = compileHiit(m);
      expect(phases[phases.length - 1]?.kind).toBe('station');
      expect(isHiit(m)).toBe(true);
    }
  });

  it('refuse une valeur abîmée', () => {
    expect(validateHiit({ ...defaultHiit(), finalRecoverySec: -1 })).not.toHaveLength(0);
    expect(isTabata({ ...defaultTabata(), countUp: 'oui' })).toBe(false);
  });
});
