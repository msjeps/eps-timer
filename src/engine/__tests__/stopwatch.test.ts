import { describe, expect, it } from 'vitest';
import { FakeClock } from '../clock';
import { Stopwatch } from '../stopwatch';

function setup() {
  const clock = new FakeClock();
  return { clock, sw: new Stopwatch(clock) };
}

describe('chronomètre', () => {
  it('mesure le temps écoulé à partir de l’horloge, sans dérive', () => {
    const { clock, sw } = setup();
    sw.start();
    for (let i = 0; i < 1000; i++) {
      clock.advance(17);
      sw.tick();
    }
    expect(sw.getSnapshot().elapsedMs).toBe(17_000);
  });

  it('pause, reprise : le temps de pause n’est pas compté', () => {
    const { clock, sw } = setup();
    sw.start();
    clock.advance(5_000);
    sw.pause();
    clock.advance(60_000);
    expect(sw.elapsed()).toBe(5_000);
    sw.resume();
    clock.advance(2_500);
    expect(sw.elapsed()).toBe(7_500);
  });

  it('temps intermédiaires : liste, dernier et meilleur', () => {
    const { clock, sw } = setup();
    sw.start();
    clock.advance(62_000);
    sw.lap();
    clock.advance(58_500);
    sw.lap();
    clock.advance(61_000);
    sw.lap();
    const s = sw.getSnapshot();
    expect(s.laps.map((l) => l.lapMs)).toEqual([62_000, 58_500, 61_000]);
    expect(s.laps.map((l) => l.totalMs)).toEqual([62_000, 120_500, 181_500]);
    expect(s.lastLap?.number).toBe(3);
    expect(s.bestLap?.number).toBe(2);
  });

  it('pas de tour en pause ni à l’arrêt', () => {
    const { clock, sw } = setup();
    expect(sw.lap()).toBeNull();
    sw.start();
    clock.advance(1_000);
    sw.pause();
    expect(sw.lap()).toBeNull();
  });

  it('effacer les tours garde le chronomètre et le départ du tour en cours', () => {
    const { clock, sw } = setup();
    sw.start();
    clock.advance(10_000);
    sw.lap();
    clock.advance(3_000);
    sw.clearLaps();
    expect(sw.getSnapshot().laps).toHaveLength(0);
    expect(sw.getSnapshot().status).toBe('running');
    expect(sw.getSnapshot().currentLapMs).toBe(3_000);
    clock.advance(2_000);
    const lap = sw.lap();
    expect(lap).toEqual({ number: 1, lapMs: 5_000, totalMs: 15_000 });
  });

  it('réinitialiser remet tout à zéro', () => {
    const { clock, sw } = setup();
    sw.start();
    clock.advance(4_000);
    sw.lap();
    sw.reset();
    const s = sw.getSnapshot();
    expect(s.status).toBe('idle');
    expect(s.elapsedMs).toBe(0);
    expect(s.laps).toHaveLength(0);
  });
});

describe('arrêt', () => {
  it('fige le temps et enregistre le dernier tour', () => {
    const { clock, sw } = setup();
    sw.start();
    clock.advance(4_000);
    sw.lap();
    clock.advance(6_000);
    sw.stop();
    clock.advance(30_000);
    sw.resume();
    expect(sw.getSnapshot().status).toBe('stopped');
    expect(sw.elapsed()).toBe(10_000);
    expect(sw.getSnapshot().laps.map((l) => l.lapMs)).toEqual([4_000, 6_000]);
  });

  it('Stop juste après « Tour » : pas de tour parasite', () => {
    const { clock, sw } = setup();
    sw.start();
    clock.advance(4_000);
    sw.lap();
    clock.advance(40);
    sw.stop();
    expect(sw.getSnapshot().laps).toHaveLength(1);
    expect(sw.elapsed()).toBe(4_040);
  });

  it('sans tour : aucun tour ajouté ; depuis la pause, le temps de pause est exclu', () => {
    const { clock, sw } = setup();
    sw.start();
    clock.advance(3_000);
    sw.pause();
    clock.advance(9_000);
    sw.stop();
    expect(sw.elapsed()).toBe(3_000);
    expect(sw.getSnapshot().laps).toEqual([]);
    sw.reset();
    sw.start();
    expect(sw.getSnapshot().status).toBe('running');
  });
});

describe('reste et annulation du « Stop »', () => {
  it('un reste court n’est ni le meilleur ni le dernier tour', () => {
    const { clock, sw } = setup();
    sw.start();
    clock.advance(40_000);
    sw.lap();
    clock.advance(1_600);
    sw.stop();
    const s = sw.getSnapshot();
    expect(s.laps[1]?.partial).toBe(true);
    expect(s.bestLap?.number).toBe(1);
    expect(s.lastLap?.number).toBe(1);
  });

  it('annuler le « Stop » : le temps repart sans perte et sans tour ajouté', () => {
    const { clock, sw } = setup();
    sw.start();
    clock.advance(4_000);
    sw.lap();
    clock.advance(6_000);
    sw.stop();
    clock.advance(2_000);
    sw.undoStop();
    expect(sw.getSnapshot().status).toBe('running');
    expect(sw.elapsed()).toBe(12_000);
    expect(sw.getSnapshot().laps).toHaveLength(1);
  });
});
