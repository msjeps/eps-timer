import { describe, expect, it } from 'vitest';
import { compileTabata } from '../../programs/compile';
import { defaultTabata } from '../../programs/defaults';
import { FakeClock } from '../clock';
import { SequenceEngine } from '../sequenceEngine';
import { Stopwatch } from '../stopwatch';

describe('veille de l’appareil (horloge monotone figée)', () => {
  it('la séance rattrape le temps passé écran verrouillé', () => {
    const clock = new FakeClock();
    const engine = new SequenceEngine(compileTabata(defaultTabata()), clock);
    engine.start();
    clock.advance(5000);
    engine.tick();
    const before = engine.getSnapshot().totalRemainingMs;
    clock.sleep(60_000);
    expect(clock.resync()).toBe(60_000);
    engine.tick();
    expect(engine.getSnapshot().totalRemainingMs).toBe(before - 60_000);
    expect(clock.resync()).toBe(0); // pas compté deux fois
  });

  it('un petit écart ou une heure reculée ne change rien', () => {
    const clock = new FakeClock();
    const jumps: number[] = [];
    clock.onJump((ms) => jumps.push(ms));
    const t = clock.now();
    clock.shiftWall(800);
    expect(clock.resync()).toBe(0);
    clock.shiftWall(-3_600_000);
    expect(clock.resync()).toBe(0);
    expect(clock.now()).toBe(t);
    expect(jumps).toEqual([]);
  });

  it('en pause, la veille ne consomme pas de temps', () => {
    const clock = new FakeClock();
    const s = new Stopwatch(clock);
    s.start();
    clock.advance(2000);
    s.pause();
    clock.sleep(60_000);
    clock.resync();
    expect(s.elapsed()).toBe(2000);
  });
});

describe('chronomètre conservé après un rechargement', () => {
  const reload = (from: Stopwatch, clock: FakeClock) => {
    const saved = JSON.parse(JSON.stringify(from.serialize()));
    clock.restartMonotonic();
    const next = new Stopwatch(clock);
    expect(next.restore(saved)).toBe(true);
    return next;
  };

  it('en marche : temps et tours conservés, temps fermé ajouté', () => {
    const clock = new FakeClock();
    const s = new Stopwatch(clock);
    s.start();
    clock.advance(10_000);
    s.lap();
    clock.advance(1000);
    const saved = s;
    const snapshot = JSON.parse(JSON.stringify(saved.serialize()));
    clock.advance(4000);
    clock.restartMonotonic();
    const next = new Stopwatch(clock);
    expect(next.restore(snapshot)).toBe(true);
    expect(next.getSnapshot().status).toBe('running');
    expect(next.elapsed()).toBe(15_000);
    expect(next.getSnapshot().laps).toEqual([{ number: 1, lapMs: 10_000, totalMs: 10_000 }]);
  });

  it('arrêté ou en pause : à l’identique', () => {
    const clock = new FakeClock();
    const s = new Stopwatch(clock);
    s.start();
    clock.advance(3000);
    s.stop();
    const next = reload(s, clock);
    expect(next.getSnapshot().status).toBe('stopped');
    expect(next.elapsed()).toBe(3000);
  });

  it('refuse une sauvegarde abîmée', () => {
    const s = new Stopwatch(new FakeClock());
    expect(s.restore(null)).toBe(false);
    expect(s.restore({ v: 1, status: 'running', elapsedMs: 'x' })).toBe(false);
    expect(s.getSnapshot().status).toBe('idle');
  });
});
