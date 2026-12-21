import { describe, expect, it } from 'vitest';
import { compileHiit, compileInterval, compileTabata } from '../compile';
import { defaultHiit, defaultTabata } from '../defaults';
import { isInterval } from '../shape';
import type { IntervalModel } from '../types';
import { exampleInterval } from './fixtures';

function withIntensity(): IntervalModel {
  const m = exampleInterval();
  const first = m.cycles[0];
  if (!first || !first.sequences[0]) throw new Error('exemple vide');
  first.sequences[0] = { ...first.sequences[0], intensity: 'intense' };
  return m;
}

describe('intensité et vocabulaire', () => {
  it("l'intensité d'une répétition passe à la phase d'effort, pas à la récupération", () => {
    const t = compileInterval(withIntensity());
    const work = t.phases.filter((p) => p.kind === 'work');
    expect(work[0]?.intensity).toBe('intense');
    expect(work[1]?.intensity).toBeUndefined();
    expect(t.phases.filter((p) => p.kind === 'recover').every((p) => p.intensity === undefined)).toBe(true);
  });

  it('une sauvegarde avec une intensité inconnue est refusée', () => {
    expect(isInterval(withIntensity())).toBe(true);
    const bad = withIntensity() as unknown as { cycles: { sequences: { intensity: string }[] }[] };
    bad.cycles[0]!.sequences[0]!.intensity = 'extreme';
    expect(isInterval(bad)).toBe(false);
  });

  it('chaque mode annonce son propre vocabulaire', () => {
    expect(compileInterval(exampleInterval()).labels).toEqual({ group: 'Série', item: 'Répétition' });
    expect(compileTabata(defaultTabata()).labels).toEqual({ group: 'Série', item: 'Répétition' });
    expect(compileHiit(defaultHiit()).labels).toEqual({ group: 'Tour', item: 'Atelier' });
  });
});
