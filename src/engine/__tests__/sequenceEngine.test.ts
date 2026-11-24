import { describe, expect, it } from 'vitest';
import { FakeClock } from '../clock';
import type { EngineEvent } from '../events';
import { SequenceEngine, SKIP_GRACE_MS } from '../sequenceEngine';
import { ofType, tl, types } from './helpers';

/** Moteur + horloge simulée + journal de tous les événements émis. */
function setup(timeline = tl([{ kind: 'prepare', sec: 10 }, { sec: 20 }, { kind: 'recover', sec: 10 }])) {
  const clock = new FakeClock();
  const engine = new SequenceEngine(timeline, clock);
  const log: EngineEvent[] = [];
  engine.onEvents((e) => log.push(...e));
  /** Avance l'horloge par petits pas, comme le ferait l'affichage. */
  const run = (ms: number, step = 16) => {
    let left = ms;
    while (left > 0) {
      const d = Math.min(step, left);
      clock.advance(d);
      engine.tick();
      left -= d;
    }
  };
  return { clock, engine, log, run };
}

describe('états de départ', () => {
  it('est inactif avant le démarrage', () => {
    const { engine } = setup();
    const s = engine.getSnapshot();
    expect(s.status).toBe('idle');
    expect(s.index).toBe(-1);
    expect(s.totalRemainingMs).toBe(40_000);
    expect(s.nextPhase?.kind).toBe('prepare');
    expect(engine.tick()).toEqual([]);
  });

  it('démarre en préparation puis passe en effort', () => {
    const { engine, log, run } = setup();
    engine.start();
    expect(engine.getStatus()).toBe('preparing');
    expect(types(log)).toEqual(['started', 'phaseStart']);
    run(10_000);
    expect(engine.getStatus()).toBe('running');
    expect(engine.getSnapshot().phase?.durationMs).toBe(20_000);
  });

  it('démarre directement en « running » sans préparation', () => {
    const { engine } = setup(tl([{ sec: 5 }]));
    engine.start();
    expect(engine.getStatus()).toBe('running');
  });

  it('un programme vide se termine immédiatement', () => {
    const { engine, log } = setup(tl([]));
    engine.start();
    expect(engine.getStatus()).toBe('completed');
    expect(types(log)).toEqual(['started', 'programEnd']);
  });

  it('ignore les commandes impossibles', () => {
    const { engine } = setup();
    expect(engine.pause()).toEqual([]);
    expect(engine.resume()).toEqual([]);
    expect(engine.skip()).toEqual([]);
    expect(engine.restartGroup()).toEqual([]);
    expect(engine.stop()).toEqual([]);
    engine.start();
    expect(engine.start()).toEqual([]);
    expect(engine.resume()).toEqual([]);
  });
});

describe('précision et absence de dérive', () => {
  it('les débuts de phase tombent exactement sur les échéances, quel que soit le rythme des ticks', () => {
    const phases = Array.from({ length: 120 }, (_, i) => ({ sec: 15 + (i % 4) * 15 })); // ~1 h
    const { engine, log, clock } = setup(tl(phases));
    engine.start();
    // Ticks irréguliers (de 1 à 97 ms) pendant toute la séance.
    let k = 0;
    while (engine.getStatus() !== 'completed') {
      clock.advance(1 + ((k++ * 37) % 97));
      engine.tick();
    }
    const starts = ofType(log, 'phaseStart');
    expect(starts).toHaveLength(120);
    let expected = 0;
    starts.forEach((e, i) => {
      expect(e.at).toBe(expected);
      expected += phases[i]!.sec * 1000;
    });
    expect(ofType(log, 'programEnd')[0]!.at).toBe(expected);
  });

  it('le temps restant est recalculé à partir de l’échéance', () => {
    const { engine, clock } = setup(tl([{ sec: 30 }]));
    engine.start();
    clock.advance(12_345);
    engine.tick();
    const s = engine.getSnapshot();
    expect(s.phaseRemainingMs).toBe(17_655);
    expect(s.phaseElapsedMs).toBe(12_345);
    expect(s.phaseProgress).toBeCloseTo(12_345 / 30_000);
  });

  it('enchaîne des phases très courtes avec des ticks plus lents que les phases', () => {
    const { engine, log, run } = setup(tl(Array.from({ length: 10 }, () => ({ sec: 1, countdownFrom: 0 }))));
    engine.start();
    run(10_000, 700);
    expect(engine.getStatus()).toBe('completed');
    const starts = ofType(log, 'phaseStart').map((e) => e.at);
    expect(starts).toEqual([0, 1000, 2000, 3000, 4000, 5000, 6000, 7000, 8000, 9000]);
    expect(ofType(log, 'phaseEnd')).toHaveLength(10);
  });
});

describe('bips de décompte', () => {
  it('émet 3, 2, 1 une seule fois chacun, à la bonne seconde, avant la fin de phase', () => {
    const { engine, log, run } = setup(tl([{ sec: 10 }, { sec: 10 }]));
    engine.start();
    run(10_000, 5);
    const cds = ofType(log, 'countdown').filter((e) => e.index === 0);
    expect(cds.map((e) => [e.secondsLeft, e.at])).toEqual([
      [3, 7000],
      [2, 8000],
      [1, 9000],
    ]);
    const t = types(log);
    expect(t.indexOf('phaseEnd')).toBeGreaterThan(t.lastIndexOf('countdown'));
  });

  it('respecte le nombre de bips choisi', () => {
    const { engine, log, run } = setup(tl([{ sec: 10, countdownFrom: 5 }]));
    engine.start();
    run(10_000);
    expect(ofType(log, 'countdown').map((e) => e.secondsLeft)).toEqual([5, 4, 3, 2, 1]);
  });

  it('ne bipe pas avant le début d’une phase trop courte', () => {
    const { engine, log, run } = setup(tl([{ sec: 2 }]));
    engine.start();
    run(2_000);
    expect(ofType(log, 'countdown').map((e) => e.secondsLeft)).toEqual([1]);
  });

  it('nextDeadline annonce le prochain bip puis la fin', () => {
    const { engine, clock } = setup(tl([{ sec: 10 }]));
    engine.start();
    expect(engine.nextDeadline()).toBe(7000);
    clock.advance(7000);
    engine.tick();
    expect(engine.nextDeadline()).toBe(8000);
    clock.advance(2500);
    engine.tick();
    expect(engine.nextDeadline()).toBe(10_000);
  });
});

describe('pause et reprise', () => {
  it('conserve exactement le temps restant et reprend sans redémarrer la phase', () => {
    const { engine, clock, log, run } = setup(tl([{ sec: 20 }, { sec: 10 }]));
    engine.start();
    run(7_500);
    engine.pause();
    expect(engine.getStatus()).toBe('paused');
    expect(engine.getSnapshot().pausedFrom).toBe('running');
    clock.advance(600_000); // 10 min de pause
    engine.tick();
    expect(engine.getSnapshot().phaseRemainingMs).toBe(12_500);
    engine.resume();
    expect(engine.getStatus()).toBe('running');
    expect(ofType(log, 'phaseStart')).toHaveLength(1); // pas de nouveau départ
    run(12_500);
    const second = ofType(log, 'phaseStart')[1]!;
    expect(second.index).toBe(1);
    expect(second.at).toBe(7_500 + 600_000 + 12_500);
  });

  it('aucun bip pendant la pause, les bips restants sonnent après la reprise', () => {
    const { engine, clock, log, run } = setup(tl([{ sec: 10 }]));
    engine.start();
    run(7_500); // bip « 3 » déjà passé
    engine.pause();
    clock.advance(5_000);
    engine.tick();
    expect(ofType(log, 'countdown').map((e) => e.secondsLeft)).toEqual([3]);
    engine.resume();
    run(2_500);
    expect(ofType(log, 'countdown').map((e) => e.secondsLeft)).toEqual([3, 2, 1]);
  });

  it('une pause pile sur une échéance traite d’abord la fin de phase', () => {
    const { engine, clock, log } = setup(tl([{ sec: 5 }, { sec: 5 }]));
    engine.start();
    clock.advance(5_000); // aucun tick entre-temps
    engine.pause();
    expect(ofType(log, 'phaseEnd')).toHaveLength(1);
    const s = engine.getSnapshot();
    expect(s.index).toBe(1);
    expect(s.phaseRemainingMs).toBe(5_000);
  });

  it('pause pendant la préparation : on revient en préparation', () => {
    const { engine, run } = setup();
    engine.start();
    run(3_000);
    engine.pause();
    expect(engine.getSnapshot().pausedFrom).toBe('preparing');
    engine.resume();
    expect(engine.getStatus()).toBe('preparing');
  });
});

describe('passage manuel à la phase suivante', () => {
  it('émet seulement le début de la phase suivante, sans fin ni bips de l’ancienne', () => {
    const { engine, log, run } = setup(tl([{ sec: 20 }, { sec: 10 }, { sec: 10 }]));
    engine.start();
    run(5_000);
    log.length = 0;
    engine.skip();
    expect(types(log)).toEqual(['skipped', 'phaseStart']);
    run(9_000);
    expect(ofType(log, 'phaseStart')).toHaveLength(1);
    expect(ofType(log, 'countdown').every((e) => e.index === 1)).toBe(true);
    expect(engine.getSnapshot().phaseRemainingMs).toBe(1_000);
  });

  it('un appui juste après une transition naturelle ne saute pas une phase de plus', () => {
    const { engine, clock, log } = setup(tl([{ sec: 5 }, { sec: 5 }, { sec: 5 }]));
    engine.start();
    clock.advance(5_000 + SKIP_GRACE_MS - 100); // la phase 0 est finie, l'écran n'a pas encore suivi
    engine.skip();
    expect(engine.getSnapshot().index).toBe(1);
    expect(ofType(log, 'skipped')).toHaveLength(0);
    expect(ofType(log, 'phaseStart').map((e) => e.index)).toEqual([0, 1]);
  });

  it('en pause : change de phase, reste en pause, le signal de début sonne à la reprise', () => {
    const { engine, log, run } = setup(tl([{ sec: 20 }, { kind: 'recover', sec: 10 }]));
    engine.start();
    run(3_000);
    engine.pause();
    log.length = 0;
    engine.skip();
    expect(engine.getStatus()).toBe('paused');
    expect(engine.getSnapshot().index).toBe(1);
    expect(engine.getSnapshot().phaseRemainingMs).toBe(10_000);
    expect(ofType(log, 'phaseStart')).toHaveLength(0);
    engine.resume();
    expect(ofType(log, 'phaseStart').map((e) => e.index)).toEqual([1]);
    engine.pause();
    engine.resume();
    expect(ofType(log, 'phaseStart')).toHaveLength(1); // pas de double signal
  });

  it('sur la dernière phase, termine le programme', () => {
    const { engine, log } = setup(tl([{ sec: 20 }]));
    engine.start();
    engine.skip();
    expect(engine.getStatus()).toBe('completed');
    expect(ofType(log, 'programEnd')).toHaveLength(1);
    expect(engine.skip()).toEqual([]);
  });
});

describe('recommencer la série', () => {
  const cycles = tl([
    { kind: 'prepare', sec: 10 },
    { sec: 20, cycle: 1, cycleCount: 2, groupStart: 1 },
    { kind: 'recover', sec: 10, cycle: 1, cycleCount: 2, groupStart: 1 },
    { kind: 'rest', sec: 60, groupStart: 1 },
    { sec: 20, cycle: 2, cycleCount: 2, groupStart: 4 },
    { kind: 'recover', sec: 10, cycle: 2, cycleCount: 2, groupStart: 4 },
  ]);

  it('revient à la première phase du cycle en cours, durée complète', () => {
    const { engine, log, run } = setup(cycles);
    engine.start();
    run(10_000 + 20_000 + 4_000); // dans la récup du cycle 1
    log.length = 0;
    engine.restartGroup();
    const s = engine.getSnapshot();
    expect(s.index).toBe(1);
    expect(s.phaseRemainingMs).toBe(20_000);
    expect(types(log)).toEqual(['restarted', 'cycleStart', 'phaseStart']);
  });

  it('pendant la pause entre cycles, refait le cycle qui vient de finir', () => {
    const { engine, run } = setup(cycles);
    engine.start();
    run(10_000 + 30_000 + 5_000);
    expect(engine.getSnapshot().index).toBe(3);
    engine.restartGroup();
    expect(engine.getSnapshot().index).toBe(1);
  });

  it('en pause, reste en pause sur la première phase de la série', () => {
    const { engine, log, run } = setup(cycles);
    engine.start();
    run(10_000 + 25_000);
    engine.pause();
    log.length = 0;
    engine.restartGroup();
    expect(engine.getStatus()).toBe('paused');
    expect(engine.getSnapshot().index).toBe(1);
    expect(ofType(log, 'phaseStart')).toHaveLength(0);
    engine.resume();
    expect(types(log).slice(-2)).toEqual(['cycleStart', 'phaseStart']);
  });
});

describe('cycles', () => {
  it('annonce début et fin de cycle, et signale le dernier cycle', () => {
    const t = tl([
      { kind: 'prepare', sec: 5 },
      { sec: 10, cycle: 1, cycleCount: 2 },
      { kind: 'recover', sec: 5, cycle: 1, cycleCount: 2 },
      { kind: 'rest', sec: 30 },
      { sec: 10, cycle: 2, cycleCount: 2 },
    ]);
    const { engine, log, run } = setup(t);
    engine.start();
    run(60_000, 50);
    const starts = ofType(log, 'cycleStart');
    expect(starts.map((e) => [e.cycle, e.isLastCycle, e.at])).toEqual([
      [1, false, 5_000],
      [2, true, 50_000],
    ]);
    expect(ofType(log, 'cycleEnd').map((e) => [e.cycle, e.at])).toEqual([
      [1, 20_000],
      [2, 60_000],
    ]);
  });
});

describe('interruptions et rattrapage', () => {
  it('franchit plusieurs phases d’un coup, dans l’ordre, sans retard cumulé', () => {
    const { engine, clock, log } = setup(tl([{ sec: 10 }, { sec: 10 }, { sec: 10 }, { sec: 30 }]));
    engine.start();
    clock.advance(37_000); // appli « gelée » 37 s
    const events = engine.tick();
    expect(ofType(events, 'phaseStart').map((e) => [e.index, e.at, e.lateMs])).toEqual([
      [1, 10_000, 27_000],
      [2, 20_000, 17_000],
      [3, 30_000, 7_000],
    ]);
    const s = engine.getSnapshot();
    expect(s.index).toBe(3);
    expect(s.phaseRemainingMs).toBe(23_000);
    // événements dans l'ordre chronologique
    const ats = events.map((e) => e.at);
    expect([...ats].sort((a, b) => a - b)).toEqual(ats);
    expect(log.filter((e) => e.type === 'phaseEnd')).toHaveLength(3);
  });

  it('une interruption plus longue que le programme le termine proprement', () => {
    const { engine, clock, log } = setup();
    engine.start();
    clock.advance(3_600_000);
    engine.tick();
    expect(engine.getStatus()).toBe('completed');
    expect(ofType(log, 'programEnd')[0]!.at).toBe(40_000);
    expect(engine.tick()).toEqual([]);
  });
});

describe('fin, arrêt, nouvelle séance', () => {
  it('fin de programme : un seul événement, état final cohérent', () => {
    const { engine, log, run } = setup();
    engine.start();
    run(45_000);
    expect(ofType(log, 'programEnd')).toHaveLength(1);
    const s = engine.getSnapshot();
    expect(s.status).toBe('completed');
    expect(s.totalRemainingMs).toBe(0);
    expect(s.programProgress).toBe(1);
  });

  it('arrêter remet à l’état inactif', () => {
    const { engine, run } = setup();
    engine.start();
    run(15_000);
    engine.stop();
    expect(engine.getSnapshot().status).toBe('idle');
    expect(engine.getSnapshot().totalRemainingMs).toBe(40_000);
  });

  it('une nouvelle séance a un nouveau numéro, et tous les identifiants sont uniques', () => {
    const { engine, log, run } = setup();
    engine.start();
    run(45_000);
    engine.start();
    run(45_000);
    expect(new Set(log.map((e) => e.runId))).toEqual(new Set([1, 2]));
    expect(new Set(log.map((e) => e.id)).size).toBe(log.length);
  });
});

describe('temps total', () => {
  it('calcule temps total restant et écoulé', () => {
    const { engine, run } = setup();
    engine.start();
    run(15_000);
    const s = engine.getSnapshot();
    expect(s.totalDurationMs).toBe(40_000);
    expect(s.totalRemainingMs).toBe(25_000);
    expect(s.totalElapsedMs).toBe(15_000);
  });

  it('après un passage manuel, le temps total restant ne compte plus la phase sautée', () => {
    const { engine, run } = setup();
    engine.start();
    run(2_000);
    engine.skip();
    expect(engine.getSnapshot().totalRemainingMs).toBe(30_000);
  });
});

describe('abonnement (interface)', () => {
  it('prévient l’interface et garde le même instantané entre deux mises à jour', () => {
    const { engine, clock } = setup();
    let calls = 0;
    const unsubscribe = engine.subscribe(() => calls++);
    engine.start();
    const a = engine.getSnapshot();
    clock.advance(100);
    expect(engine.getSnapshot()).toBe(a); // pas recalculé sans tick
    engine.tick();
    expect(engine.getSnapshot()).not.toBe(a);
    expect(calls).toBe(2);
    unsubscribe();
    engine.tick();
    expect(calls).toBe(2);
  });
});

describe('reprise après fermeture de l’appli', () => {
  it('reprend une séance en cours en décomptant le temps passé appli fermée', () => {
    const t = tl([{ sec: 30 }, { sec: 30 }]);
    const { engine, clock, run } = setup(t);
    engine.start();
    run(10_000);
    const saved = engine.serialize();
    // L'appli est tuée, rouverte 5 s plus tard ; l'horloge monotone repart à 0.
    clock.advance(5_000);
    clock.restartMonotonic(0);
    const revived = new SequenceEngine(t, clock);
    expect(revived.restore(saved)).toBe(true);
    expect(revived.getStatus()).toBe('running');
    expect(revived.getSnapshot().phaseRemainingMs).toBe(15_000);
  });

  it('rattrape les phases écoulées pendant la fermeture, sans rejouer les vieux bips', () => {
    const t = tl([{ sec: 10 }, { sec: 30 }]);
    const { engine, clock } = setup(t);
    engine.start();
    const saved = engine.serialize();
    clock.advance(20_000);
    const revived = new SequenceEngine(t, clock);
    revived.restore(saved);
    const events = revived.tick();
    expect(ofType(events, 'countdown')).toHaveLength(0);
    expect(revived.getSnapshot().index).toBe(1);
    expect(revived.getSnapshot().phaseRemainingMs).toBe(20_000);
  });

  it('reprend en pause si l’heure de la tablette a reculé', () => {
    const t = tl([{ sec: 30 }]);
    const { engine, clock, run } = setup(t);
    engine.start();
    run(10_000);
    const saved = engine.serialize();
    clock.shiftWall(-3_600_000);
    const revived = new SequenceEngine(t, clock);
    revived.restore(saved);
    expect(revived.getStatus()).toBe('paused');
    expect(revived.getSnapshot().phaseRemainingMs).toBe(20_000);
  });

  it('reprend une pause à l’identique', () => {
    const t = tl([{ sec: 30 }]);
    const { engine, clock, run } = setup(t);
    engine.start();
    run(4_000);
    engine.pause();
    const saved = engine.serialize();
    clock.advance(999_000);
    const revived = new SequenceEngine(t, clock);
    revived.restore(saved);
    expect(revived.getStatus()).toBe('paused');
    expect(revived.getSnapshot().phaseRemainingMs).toBe(26_000);
    revived.resume();
    expect(revived.getStatus()).toBe('running');
  });

  it('refuse une sauvegarde qui ne correspond pas au programme', () => {
    const { engine } = setup(tl([{ sec: 30 }]));
    engine.start();
    const saved = engine.serialize();
    const other = new SequenceEngine(tl([{ sec: 31 }]), new FakeClock());
    expect(other.restore(saved)).toBe(false);
    expect(other.getStatus()).toBe('idle');
  });
});
