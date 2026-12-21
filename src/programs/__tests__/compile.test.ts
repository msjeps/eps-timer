import { describe, expect, it } from 'vitest';
import { FakeClock } from '../../engine/clock';
import type { EngineEvent } from '../../engine/events';
import { SequenceEngine } from '../../engine/sequenceEngine';
import { totalDurationMs, type Timeline } from '../../engine/timeline';
import {
  compileFreeflow,
  compileHiit,
  compileInterval,
  compileProgram,
  compileTabata,
  compileTimer,
  ProgramValidationError,
  validateInterval,
} from '../compile';
import type { HiitModel, IntervalModel, Sequence, TabataModel } from '../types';

const seq = (name: string, workSec: number, recoverSec: number, id = name): Sequence => ({
  id,
  name,
  kind: 'work',
  workSec,
  recoverSec,
});

/** Déroule toute la ligne du temps dans le moteur et renvoie les événements. */
function runAll(t: Timeline): EngineEvent[] {
  const clock = new FakeClock();
  const engine = new SequenceEngine(t, clock);
  const log: EngineEvent[] = [];
  engine.onEvents((e) => log.push(...e));
  engine.start();
  while (engine.getStatus() !== 'completed') {
    clock.advance(250);
    engine.tick();
  }
  return log;
}

describe('Minuteur', () => {
  it('durée simple avec préparation', () => {
    const t = compileTimer({
      hours: 0,
      minutes: 5,
      seconds: 0,
      prepareSec: 10,
      repeatCount: 1,
      restBetweenSec: 0,
      countdownFrom: 5,
    });
    expect(t.phases.map((p) => [p.kind, p.durationMs])).toEqual([
      ['prepare', 10_000],
      ['work', 300_000],
    ]);
    expect(t.phases[1]!.sounds.countdownFrom).toBe(5);
  });

  it('répété 3 fois avec repos', () => {
    const t = compileTimer({
      hours: 0,
      minutes: 1,
      seconds: 0,
      prepareSec: 0,
      repeatCount: 3,
      restBetweenSec: 15,
      countdownFrom: 3,
    });
    expect(t.phases.map((p) => p.kind)).toEqual(['work', 'rest', 'work', 'rest', 'work']);
    expect(t.phases.map((p) => p.position.rep)).toEqual([1, 1, 2, 2, 3]);
    expect(totalDurationMs(t)).toBe(210_000);
  });

  it('refuse une durée nulle', () => {
    expect(() =>
      compileTimer({ hours: 0, minutes: 0, seconds: 0, prepareSec: 0, repeatCount: 1, restBetweenSec: 0, countdownFrom: 3 }),
    ).toThrow(ProgramValidationError);
  });
});

describe('Tabata (exemple du cahier des charges)', () => {
  const model: TabataModel = { prepareSec: 10, workSec: 20, restSec: 10, reps: 8, sets: 3, restBetweenSetsSec: 60 };
  const t = compileTabata(model);

  it('structure : 8 × (20/10) par série, pas de récup après le dernier effort d’une série', () => {
    // 1 préparation + 3 séries × (8 efforts + 7 récups) + 2 pauses entre séries
    expect(t.phases).toHaveLength(1 + 3 * 15 + 2);
    expect(totalDurationMs(t)).toBe((10 + 3 * (8 * 20 + 7 * 10) + 2 * 60) * 1000);
    const firstSet = t.phases.slice(1, 16);
    expect(firstSet.filter((p) => p.kind === 'work')).toHaveLength(8);
    expect(t.phases[16]!.kind).toBe('rest');
    expect(t.phases[16]!.durationMs).toBe(60_000);
  });

  it('positions : série et répétition, recommencer la série', () => {
    const p = t.phases[1 + 15 + 1 + 4]!; // série 2, 3e effort
    expect(p.position).toMatchObject({ cycle: 2, cycleCount: 3, rep: 3, repCount: 8, groupStart: 17 });
    expect(t.phases[17]!.position.rep).toBe(1);
  });

  it('déroulé complet : dernier cycle annoncé une seule fois', () => {
    const log = runAll(t);
    const last = log.filter((e) => e.type === 'cycleStart' && e.isLastCycle);
    expect(last).toHaveLength(1);
    expect(log.filter((e) => e.type === 'programEnd')).toHaveLength(1);
  });
});

describe('Fractionné – cycles différents (exemple du cahier des charges)', () => {
  const model: IntervalModel = {
    prepareSec: 15,
    layout: 'distinct',
    repeatCount: 1,
    cycles: [
      { id: 'c1', sequences: [seq('Course', 30, 30, 'a'), seq('Course', 45, 20, 'b'), seq('Course', 60, 60, 'c')] },
      { id: 'c2', sequences: [seq('Course', 45, 30, 'd'), seq('Course', 60, 60, 'e')] },
      { id: 'c3', sequences: [seq('Course', 60, 60, 'f')] },
    ],
    betweenCyclesSec: 120,
    finalRecoverySec: 0,
  };

  it('respecte des cycles de longueurs et durées différentes', () => {
    const t = compileInterval(model);
    expect(totalDurationMs(t)).toBe((15 + 185 + 120 + 135 + 120 + 60) * 1000);
    const cyclesOfWork = t.phases.filter((p) => p.kind === 'work').map((p) => `${p.position.cycle}.${p.position.rep}/${p.position.repCount}`);
    expect(cyclesOfWork).toEqual(['1.1/3', '1.2/3', '1.3/3', '2.1/2', '2.2/2', '3.1/1']);
    expect(t.phases.filter((p) => p.label === 'Pause entre les séries')).toHaveLength(2);
  });

  it('déroulé : fin de cycle à la fin du dernier effort, pas après la pause', () => {
    const log = runAll(compileInterval(model));
    const ends = log.filter((e) => e.type === 'cycleEnd').map((e) => e.at / 1000);
    expect(ends).toEqual([15 + 185, 15 + 185 + 120 + 135, 635]);
  });
});

describe('Fractionné – répétition d’un cycle', () => {
  const model: IntervalModel = {
    prepareSec: 0,
    layout: 'repeat',
    repeatCount: 5,
    cycles: [{ id: 'c', sequences: [seq('Sprint', 30, 30)] }, { id: 'ignoré', sequences: [seq('X', 999, 0)] }],
    betweenCyclesSec: 0,
    finalRecoverySec: 300,
  };

  it('répète le premier cycle N fois, ignore les autres, ajoute la récupération finale', () => {
    const t = compileInterval(model);
    expect(t.phases.filter((p) => p.label === 'Sprint')).toHaveLength(5);
    expect(t.phases.some((p) => p.label === 'X')).toBe(false);
    expect(t.phases[t.phases.length - 1]!.kind).toBe('cooldown');
    expect(totalDurationMs(t)).toBe((5 * 30 + 4 * 30 + 300) * 1000);
  });

  it('limite à 15 cycles', () => {
    expect(validateInterval({ ...model, repeatCount: 16 })).toHaveLength(1);
    expect(validateInterval({ ...model, layout: 'distinct', cycles: Array.from({ length: 16 }, (_, i) => ({ id: `${i}`, sequences: [seq('a', 10, 0)] })) })).toHaveLength(1);
  });

  it('une récupération à 0 s ne crée pas de phase', () => {
    const t = compileInterval({ ...model, cycles: [{ id: 'c', sequences: [seq('A', 20, 0), seq('B', 20, 10)] }], repeatCount: 2, finalRecoverySec: 0 });
    expect(t.phases.map((p) => p.label)).toEqual(['A', 'B', 'Récupération', 'A', 'B']);
  });

  it('garde couleur, sons et annonce personnalisés', () => {
    const t = compileInterval({
      ...model,
      repeatCount: 1,
      cycles: [{ id: 'c', sequences: [{ ...seq('Sprint', 20, 0), kind: 'transition', color: '#123456', startSound: 'gong', voice: 'Allez' }] }],
    });
    expect(t.phases[0]).toMatchObject({ kind: 'transition', color: '#123456', sounds: { start: 'gong' }, voice: 'Allez' });
  });
});

describe('HIIT (exemple du cahier des charges)', () => {
  const model: HiitModel = {
    prepareSec: 10,
    stations: [
      { id: '1', name: 'Gainage', workSec: 40 },
      { id: '2', name: 'Squats', workSec: 30 },
      { id: '3', name: 'Burpees' },
      { id: '4', name: 'Corde à sauter', workSec: 45 },
    ],
    workSec: 30,
    restSec: 20,
    rounds: 3,
    restBetweenRoundsSec: 60,
  };

  it('noms d’ateliers, durées propres ou commune, récup entre ateliers', () => {
    const t = compileHiit(model);
    const round1 = t.phases.slice(1, 8);
    expect(round1.map((p) => [p.label, p.durationMs / 1000])).toEqual([
      ['Gainage', 40],
      ['Récupération', 20],
      ['Squats', 30],
      ['Récupération', 20],
      ['Burpees', 30],
      ['Récupération', 20],
      ['Corde à sauter', 45],
    ]);
    expect(totalDurationMs(t)).toBe((10 + 3 * (145 + 60) + 2 * 60) * 1000);
    expect(t.phases[8]!.label).toBe('Pause entre les tours');
  });
});

describe('Enchaînement libre', () => {
  it('suit exactement la liste des étapes', () => {
    const t = compileFreeflow({
      prepareSec: 0,
      steps: [
        { id: '1', name: 'Course', kind: 'work', durationSec: 90 },
        { id: '2', name: 'Arrivée au pas de tir', kind: 'transition', durationSec: 10 },
        { id: '3', name: 'Tir', kind: 'station', durationSec: 50 },
        { id: '4', name: 'Repos', kind: 'rest', durationSec: 30 },
      ],
      rounds: 2,
      restBetweenRoundsSec: 0,
    });
    expect(t.phases.map((p) => p.kind)).toEqual(['work', 'transition', 'station', 'rest', 'work', 'transition', 'station', 'rest']);
    expect(t.phases[5]!.position).toMatchObject({ cycle: 2, rep: 2, groupStart: 4 });
  });

  it('refuse une étape de 0 s et une liste vide', () => {
    expect(() => compileFreeflow({ prepareSec: 0, steps: [], rounds: 1, restBetweenRoundsSec: 0 })).toThrow(ProgramValidationError);
    expect(() =>
      compileFreeflow({ prepareSec: 0, steps: [{ id: '1', name: 'A', kind: 'work', durationSec: 0 }], rounds: 1, restBetweenRoundsSec: 0 }),
    ).toThrow(/Étape 1/);
  });
});

describe('Programme enregistré', () => {
  it('compileProgram aiguille vers le bon compilateur et garde le nom', () => {
    const t = compileProgram({
      id: 'x',
      schemaVersion: 1,
      name: 'Tabata 20/10',
      category: 'tabata',
      createdAt: '',
      updatedAt: '',
      mode: 'tabata',
      data: { prepareSec: 10, workSec: 20, restSec: 10, reps: 8, sets: 1, restBetweenSetsSec: 0 },
    });
    expect(t.name).toBe('Tabata 20/10');
    expect(totalDurationMs(t)).toBe(240_000);
  });

  it('les identifiants de phase sont uniques (sauvegarde de séance fiable)', () => {
    const t = compileInterval({
      prepareSec: 5,
      layout: 'repeat',
      repeatCount: 3,
      cycles: [{ id: 'c', sequences: [seq('A', 20, 10)] }],
      betweenCyclesSec: 30,
      finalRecoverySec: 0,
    });
    expect(new Set(t.phases.map((p) => p.id)).size).toBe(t.phases.length);
  });
});
