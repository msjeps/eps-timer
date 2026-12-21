import { describe, expect, it } from 'vitest';
import { totalDurationMs } from '../../engine/timeline';
import { compileCollectif, compileProgram, validateCollectif, validateProgram } from '../compile';
import { defaultCollectif } from '../defaults';
import { isCollectif, isProgram } from '../shape';

const base = () => ({ ...defaultCollectif(), roleA: '', roleB: '', rotation: [] });

describe('séance collective', () => {
  it('exemple : 4 périodes de 5 min, un temps mort d’1 min, 2 min de récupération', () => {
    const t = compileCollectif(defaultCollectif());
    expect(totalDurationMs(t)).toBe((10 + 4 * (300 + 60) + 3 * 120) * 1000);
    expect(t.phases.filter((p) => p.kind === 'work')).toHaveLength(8);
    expect(t.phases.filter((p) => p.kind === 'recover')).toHaveLength(3);
    expect(t.phases.filter((p) => p.label === 'Temps mort')).toHaveLength(4);
    expect(t.labels).toEqual({ group: 'Série', item: 'Période' });
  });

  it('le temps de jeu est partagé autour des temps morts, sans rien perdre', () => {
    const t = compileCollectif({ ...base(), periods: 1, playSec: 301, timeouts: 2, timeoutSec: 30 });
    const play = t.phases.filter((p) => p.kind === 'work').map((p) => p.durationMs / 1000);
    expect(play).toHaveLength(3);
    expect(play.reduce((a, b) => a + b, 0)).toBe(301);
  });

  it('pas de récupération ni de changement après la dernière période', () => {
    const t = compileCollectif({ ...base(), periods: 3, timeouts: 0, recoverSec: 60, changeSec: 20 });
    const kinds = t.phases.map((p) => p.kind);
    expect(kinds[kinds.length - 1]).toBe('work');
    expect(kinds.filter((k) => k === 'recover')).toHaveLength(2);
    expect(kinds.filter((k) => k === 'transition')).toHaveLength(2);
  });

  it('les noms défilent et le suivant est annoncé', () => {
    const rotation = ['A', 'B'].map((name, i) => ({ id: `x${i}`, name }));
    const t = compileCollectif({ ...base(), periods: 3, timeouts: 0, rotation, changeSec: 10, recoverSec: 0 });
    const work = t.phases.filter((p) => p.kind === 'work');
    expect(work.map((p) => p.label)).toEqual(['A', 'B', 'A']);
    expect(work[0]?.note).toContain('Ensuite : B');
    const change = t.phases.find((p) => p.kind === 'transition');
    expect(change?.note).toContain('Prochaine : B');
  });

  it('sans nom, les périodes sont numérotées', () => {
    const t = compileCollectif({ ...base(), periods: 2, timeouts: 0 });
    expect(t.phases.filter((p) => p.kind === 'work').map((p) => p.label)).toEqual(['Période 1', 'Période 2']);
  });

  it('les rôles s’inversent à chaque période', () => {
    const t = compileCollectif({ ...base(), periods: 3, timeouts: 0, roleA: 'Attaque', roleB: 'Défense' });
    const notes = t.phases.filter((p) => p.kind === 'work').map((p) => p.note);
    expect(notes[0]).toBe('Équipe 1 : Attaque · Équipe 2 : Défense');
    expect(notes[1]).toBe('Équipe 1 : Défense · Équipe 2 : Attaque');
    expect(notes[2]).toBe(notes[0]);
  });

  it('un seul rôle renseigné : pas de rôles affichés', () => {
    const t = compileCollectif({ ...base(), periods: 1, timeouts: 0, roleA: 'Attaque', roleB: '' });
    expect(t.phases.find((p) => p.kind === 'work')?.note ?? '').toBe('');
  });

  it('validation', () => {
    expect(validateCollectif(defaultCollectif())).toEqual([]);
    expect(validateCollectif({ ...defaultCollectif(), periods: 0 })).not.toEqual([]);
    expect(validateCollectif({ ...defaultCollectif(), timeouts: 4 })).not.toEqual([]);
    expect(validateCollectif({ ...defaultCollectif(), timeouts: 1, timeoutSec: 0 })).not.toEqual([]);
    expect(validateCollectif({ ...defaultCollectif(), playSec: 1, timeouts: 2, timeoutSec: 10 })).not.toEqual([]);
    expect(validateCollectif({ ...defaultCollectif(), roleA: 'x'.repeat(31) })).not.toEqual([]);
  });

  it('forme et programme enregistré', () => {
    expect(isCollectif(defaultCollectif())).toBe(true);
    expect(isCollectif({ ...defaultCollectif(), rotation: 'non' })).toBe(false);
    const p = { id: 'p1', schemaVersion: 1 as const, name: 'Match', category: 'autre' as const, mode: 'collectif' as const, data: defaultCollectif(), createdAt: '2026-12-21', updatedAt: '2026-12-21' };
    expect(isProgram(p)).toBe(true);
    expect(validateProgram(p)).toEqual([]);
    expect(totalDurationMs(compileProgram(p))).toBe(1_810_000);
  });
});
