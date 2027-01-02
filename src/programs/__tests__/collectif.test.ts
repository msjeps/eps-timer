import { describe, expect, it } from 'vitest';
import { phaseCues, transitionCue } from '../../audio/cues';
import { defaultProfile } from '../../audio/settings';
import { totalDurationMs } from '../../engine/timeline';
import { compileCollectif, compileProgram, validateCollectif, validateProgram } from '../compile';
import { defaultCollectif } from '../defaults';
import { isCollectif, isProgram } from '../shape';
import { readBook, TECHNIQUE, usedTimeouts, withTimeout } from '../../session/timeouts';

/** Un match réglé : 4 périodes de 5 min, 2 min de pause. */
const match = () => ({ ...defaultCollectif(), prepareSec: 10, periods: 4, playSec: 300, recoverSec: 120 });

/** Ancien format (sans les réglages d'activation), sans rôles ni rotations. */
const base = () => {
  const m = { ...match(), roleA: '', roleB: '', rotation: [] };
  delete m.rotationOn;
  delete m.rolesOn;
  return m;
};

describe('séance collective', () => {
  it('match réglé : 4 périodes de 5 min, 2 min de pause', () => {
    const t = compileCollectif(match());
    expect(totalDurationMs(t)).toBe((10 + 4 * 300 + 3 * 120) * 1000);
    expect(t.phases.filter((p) => p.kind === 'work')).toHaveLength(4);
    expect(t.phases.filter((p) => p.kind === 'recover')).toHaveLength(3);
    expect(t.labels).toEqual({ group: 'Série', item: 'Période', restart: 'la période' });
  });

  it('pas de pause après la dernière période ; l’ancien « Changement » est ajouté à la pause', () => {
    const t = compileCollectif({ ...base(), periods: 3, recoverSec: 60, changeSec: 20 });
    const kinds = t.phases.map((p) => p.kind);
    expect(kinds[kinds.length - 1]).toBe('work');
    expect(t.phases.filter((p) => p.kind === 'recover').map((p) => p.durationMs)).toEqual([80_000, 80_000]);
    expect(kinds).not.toContain('transition');
  });

  it('les noms défilent et le suivant est annoncé', () => {
    const rotation = ['A', 'B'].map((name, i) => ({ id: `x${i}`, name }));
    const t = compileCollectif({ ...base(), periods: 3, rotation, changeSec: 10, recoverSec: 0 });
    const work = t.phases.filter((p) => p.kind === 'work');
    expect(work.map((p) => p.label)).toEqual(['A', 'B', 'A']);
    expect(work[0]?.note).toContain('Ensuite : B');
    const change = t.phases.find((p) => p.kind === 'recover');
    expect(change?.note).toContain('Ensuite : B');
  });

  it('sans nom, l’écran affiche le type de temps, jamais « Effort »', () => {
    const t = compileCollectif({ ...base(), periods: 2 });
    expect(t.phases.filter((p) => p.kind === 'work').map((p) => p.label)).toEqual(['Temps de match', 'Temps de match']);
    expect(t.phases.filter((p) => p.kind !== 'prepare').map((p) => p.kindLabel)).toEqual(['Temps de match', 'Pause', 'Temps de match']);
  });

  it('les rôles s’inversent à chaque période', () => {
    const t = compileCollectif({ ...base(), periods: 3, roleA: 'Attaque', roleB: 'Défense' });
    const notes = t.phases.filter((p) => p.kind === 'work').map((p) => p.note);
    expect(notes[0]).toBe('Équipe 1 : Attaque · Équipe 2 : Défense');
    expect(notes[1]).toBe('Équipe 1 : Défense · Équipe 2 : Attaque');
    expect(notes[2]).toBe(notes[0]);
  });

  it('un seul rôle renseigné : pas de rôles affichés', () => {
    const t = compileCollectif({ ...base(), periods: 1, roleA: 'Attaque', roleB: '' });
    expect(t.phases.find((p) => p.kind === 'work')?.note ?? '').toBe('');
  });

  it('situation : vocabulaire adapté et aucune voix', () => {
    const t = compileCollectif({ ...base(), activity: 'situation', periods: 1 });
    expect(t.phases.find((p) => p.kind === 'work')?.kindLabel).toBe('Temps de situation');
    expect(t.labels?.item).toBe('Situation');
    expect(t.noVoice).toBe(true);
  });

  it('options désactivées : ni rotations ni rôles, même remplis', () => {
    const rotation = [{ id: 'x0', name: 'A' }];
    const t = compileCollectif({ ...base(), rotationOn: false, rolesOn: false, roleA: 'Attaque', roleB: 'Défense', rotation });
    for (const p of t.phases) expect(`${p.label} ${p.note ?? ''}`).not.toMatch(/Attaque|Défense|Ensuite| A /);
  });

  it('aucune annonce vocale, seulement des bips', () => {
    const t = compileCollectif(match());
    const settings = { ...defaultProfile('gymnase'), voiceEnabled: true, voiceCountdown: true };
    for (let i = 0; i < t.phases.length; i++) {
      const cues = phaseCues(t, i, 100_000 * (i + 1), settings);
      expect(cues.every((c) => c.voice === null)).toBe(true);
      expect(cues.some((c) => c.sound !== null)).toBe(true);
    }
    expect(transitionCue(t, -1, 0, 0, settings).voice).toBeNull();
  });

  it('au départ, toutes les durées sont à 00:00 et il faut régler le temps de jeu', () => {
    const d = defaultCollectif();
    expect([d.prepareSec, d.playSec, d.recoverSec, d.timeouts]).toEqual([0, 0, 0, 0]);
    expect(validateCollectif(d)).toEqual(['Réglez la durée de jeu pour démarrer.']);
  });

  it('temps morts : réglages transmis à la séance, noms par défaut, durée obligatoire', () => {
    expect(compileCollectif(match()).tempsMorts).toBeUndefined();
    const t = compileCollectif({ ...match(), timeouts: 2, timeoutSec: 30, teamA: ' Rouges ', teamB: '' });
    expect(t.tempsMorts).toEqual({ parPeriode: 2, dureeMs: 30_000, equipes: ['Rouges', 'Équipe 2'] });
    expect(totalDurationMs(t)).toBe(totalDurationMs(compileCollectif(match())));
    expect(validateCollectif({ ...match(), timeouts: 1, timeoutSec: 0 })).toEqual(['Réglez la durée du temps mort.']);
  });

  it('temps morts : quota par équipe et par période', () => {
    let book = withTimeout([], 2, 1, 1);
    expect([usedTimeouts(book, 2, 1), usedTimeouts(book, 2, 0), usedTimeouts(book, 1, 1)]).toEqual([1, 0, 0]);
    book = withTimeout(book, 2, 1, -1);
    expect(usedTimeouts(book, 2, 1)).toBe(0);
    expect(readBook([[1, -3], 'x'])).toEqual([[1, 0, 0], [0, 0, 0]]);
  });

  it('temps mort technique : seul ou avec ceux des équipes, quota à part', () => {
    const seul = compileCollectif({ ...match(), technicals: 1, technicalSec: 60, technicalNote: ' à 11 points ' }).tempsMorts;
    expect(seul?.parPeriode).toBe(0);
    expect(seul?.technique).toEqual({ parPeriode: 1, dureeMs: 60_000, repere: 'à 11 points' });
    const deux = compileCollectif({ ...match(), timeouts: 2, timeoutSec: 30, technicals: 1, technicalSec: 60 }).tempsMorts;
    expect([deux?.parPeriode, deux?.technique?.parPeriode]).toEqual([2, 1]);
    expect(validateCollectif({ ...match(), technicals: 1 })).toEqual(['Réglez la durée du temps mort technique.']);
    const book = withTimeout([], 1, TECHNIQUE, 1);
    expect([usedTimeouts(book, 1, TECHNIQUE), usedTimeouts(book, 1, 0)]).toEqual([1, 0]);
  });

  it('validation', () => {
    expect(validateCollectif(match())).toEqual([]);
    expect(validateCollectif({ ...match(), periods: 0 })).not.toEqual([]);
    expect(validateCollectif({ ...match(), roleA: 'x'.repeat(31) })).not.toEqual([]);
  });

  it('forme et programme enregistré', () => {
    expect(isCollectif(match())).toBe(true);
    expect(isCollectif({ ...match(), rotation: 'non' })).toBe(false);
    const p = { id: 'p1', schemaVersion: 1 as const, name: 'Match', category: 'autre' as const, mode: 'collectif' as const, data: match(), createdAt: '2026-12-21', updatedAt: '2026-12-21' };
    expect(isProgram(p)).toBe(true);
    expect(validateProgram(p)).toEqual([]);
    expect(totalDurationMs(compileProgram(p))).toBe(1_570_000);
  });
});
