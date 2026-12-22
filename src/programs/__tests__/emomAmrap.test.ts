import { describe, expect, it } from 'vitest';
import { totalDurationMs } from '../../engine/timeline';
import { compileAmrap, compileEmom, compileProgram, validateAmrap, validateEmom, validateProgram } from '../compile';
import { defaultAmrap, defaultEmom } from '../defaults';
import { isAmrap, isEmom, isProgram } from '../shape';

describe('EMOM', () => {
  it('exemple : 10 intervalles d’une minute, les deux exercices alternent', () => {
    const t = compileEmom(defaultEmom());
    const work = t.phases.filter((p) => p.kind === 'work');
    expect(work).toHaveLength(10);
    expect(work.map((p) => p.label).slice(0, 4)).toEqual(['10 burpees', '15 squats', '10 burpees', '15 squats']);
    expect(totalDurationMs(t)).toBe((10 + 600) * 1000);
    expect(t.labels).toEqual({ group: 'Série', item: 'Minute' });
  });

  it('les bips des dernières secondes sonnent à la fin de chaque intervalle', () => {
    const t = compileEmom(defaultEmom());
    expect(t.phases.filter((p) => p.kind === 'work').every((p) => p.sounds.countdownFrom === 3)).toBe(true);
  });

  it('temps de travail plus court que l’intervalle : travail puis repos jusqu’à la fin', () => {
    const t = compileEmom({ ...defaultEmom(), workSec: 40, rounds: 3, exercises: [] });
    expect(t.phases.filter((p) => p.kind !== 'prepare').map((p) => [p.kind, p.durationMs / 1000])).toEqual([
      ['work', 40],
      ['recover', 20],
      ['work', 40],
      ['recover', 20],
      ['work', 40],
      ['recover', 20],
    ]);
    expect(totalDurationMs(t)).toBe((10 + 180) * 1000);
  });

  it('sans exercice : « Minute 1 », « Minute 2 »… ; autre durée : « Intervalle »', () => {
    const a = compileEmom({ ...defaultEmom(), exercises: [], rounds: 2 });
    expect(a.phases.filter((p) => p.kind === 'work').map((p) => p.label)).toEqual(['Minute 1', 'Minute 2']);
    const b = compileEmom({ ...defaultEmom(), exercises: [], rounds: 2, intervalSec: 90 });
    expect(b.phases.filter((p) => p.kind === 'work').map((p) => p.label)).toEqual(['Intervalle 1', 'Intervalle 2']);
    expect(b.labels?.item).toBe('Intervalle');
  });

  it('« Recommencer la série » recommence l’intervalle en cours', () => {
    const t = compileEmom(defaultEmom());
    const third = t.phases[3];
    expect(third?.position.groupStart).toBe(3);
  });

  it('refuse les réglages impossibles', () => {
    expect(validateEmom({ ...defaultEmom(), workSec: 90 })).toHaveLength(1);
    expect(validateEmom({ ...defaultEmom(), rounds: 0 })).toHaveLength(1);
    expect(validateEmom({ ...defaultEmom(), intervalSec: 0, workSec: 0 })).toHaveLength(1);
    expect(validateEmom(defaultEmom())).toEqual([]);
  });

  it('une sauvegarde abîmée est refusée', () => {
    expect(isEmom(defaultEmom())).toBe(true);
    expect(isEmom({ ...defaultEmom(), exercises: [{ id: 'a b', name: 'x' }] })).toBe(false);
    expect(isEmom({ ...defaultEmom(), rounds: 'dix' })).toBe(false);
  });
});

describe('AMRAP', () => {
  it('exemple : un bloc de 12 minutes avec compteur de tours et consigne', () => {
    const t = compileAmrap(defaultAmrap());
    const work = t.phases.filter((p) => p.kind === 'work');
    expect(work).toHaveLength(1);
    expect(work[0]?.durationMs).toBe(720_000);
    expect(work[0]?.note).toBe('5 pompes · 10 squats · 15 abdos');
    expect(work[0]?.position.cycle).toBe(1);
    expect(t.counter).toEqual({ label: 'Tours', unit: 'tour' });
    expect(totalDurationMs(t)).toBe((10 + 720) * 1000);
  });

  it('plusieurs blocs : repos entre les blocs, un numéro de bloc par effort', () => {
    const t = compileAmrap({ ...defaultAmrap(), blocks: 3, durationSec: 300, restBetweenSec: 60 });
    expect(t.phases.map((p) => p.kind)).toEqual(['prepare', 'work', 'rest', 'work', 'rest', 'work']);
    expect(t.phases.filter((p) => p.kind === 'work').map((p) => [p.label, p.position.cycle])).toEqual([
      ['AMRAP, bloc 1', 1],
      ['AMRAP, bloc 2', 2],
      ['AMRAP, bloc 3', 3],
    ]);
    expect(t.labels?.group).toBe('Bloc');
  });

  it('refuse une consigne trop longue et valide les programmes enregistrés', () => {
    expect(validateAmrap({ ...defaultAmrap(), note: 'x'.repeat(301) })).toHaveLength(1);
    expect(isAmrap({ ...defaultAmrap(), note: 5 })).toBe(false);
    const p = { id: 'p1', schemaVersion: 1, name: 'AMRAP', category: 'hiit', mode: 'amrap', data: defaultAmrap(), createdAt: 'a', updatedAt: 'b' };
    expect(isProgram(p)).toBe(true);
    expect(validateProgram(p as never)).toEqual([]);
    expect(totalDurationMs(compileProgram(p as never))).toBeGreaterThan(0);
  });
});

describe('AMRAP : affichage du temps', () => {
  it('par défaut le temps est décroissant : aucune phase ne demande l’affichage croissant', () => {
    expect(compileAmrap(defaultAmrap()).phases.some((p) => p.countUp)).toBe(false);
  });

  it('croissant : seuls les blocs d’effort le demandent, pas la préparation ni le repos', () => {
    const t = compileAmrap({ ...defaultAmrap(), countUp: true, blocks: 2 });
    expect(t.phases.map((p) => [p.kind, p.countUp === true])).toEqual([
      ['prepare', false],
      ['work', true],
      ['rest', false],
      ['work', true],
    ]);
    expect(totalDurationMs(t)).toBe(totalDurationMs(compileAmrap({ ...defaultAmrap(), blocks: 2 })));
  });

  it('un AMRAP enregistré avant ce réglage reste valide ; une valeur absurde est refusée', () => {
    expect(isAmrap(defaultAmrap())).toBe(true);
    expect(isAmrap({ ...defaultAmrap(), countUp: true })).toBe(true);
    expect(isAmrap({ ...defaultAmrap(), countUp: 'oui' })).toBe(false);
  });
});

describe('EMOM : un nom laissé vide garde sa place', () => {
  it('la suite ne se décale pas', () => {
    const exercises = ['Burpees', '', 'Squats'].map((name, i) => ({ id: `x${i}`, name }));
    const t = compileEmom({ ...defaultEmom(), prepareSec: 0, workSec: 60, intervalSec: 60, rounds: 4, exercises });
    expect(t.phases.map((p) => p.label)).toEqual(['Burpees', 'Minute 2', 'Squats', 'Burpees']);
  });
});
