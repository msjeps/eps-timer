import { beforeEach, describe, expect, it, vi } from 'vitest';

/** Faux lecteur audio : on enregistre ce qui est programmé, et quand. */
const played: { what: string; when: number; cancelled: boolean; target: number }[] = [];
const ctx = { currentTime: 100 };
/** Instant (horloge du moteur) où le son est programmé. */
const now = { ms: 0 };
/** Instant visé, ramené sur l'horloge du moteur. */
const target = (when: number) => now.ms + (when - ctx.currentTime) * 1000;
vi.mock('../player', () => ({
  audioReady: () => ctx,
  scheduleSound: (id: string, when: number) => {
    const rec = { what: id, when, cancelled: false, target: target(when) };
    played.push(rec);
    return { handle: { cancel: () => (rec.cancelled = true) }, length: 0.3 };
  },
  scheduleClip: (id: string, when: number) => {
    const rec = { what: `voix:${id}`, when, cancelled: false, target: target(when) };
    played.push(rec);
    return { cancel: () => (rec.cancelled = true) };
  },
}));

const { CueScheduler } = await import('../cueScheduler');
const { compileTabata } = await import('../../programs/compile');
const { defaultTabata } = await import('../../programs/defaults');
const { FakeClock } = await import('../../engine/clock');
const { SequenceEngine } = await import('../../engine/sequenceEngine');
const { defaultProfile } = await import('../settings');

function setup(settings = defaultProfile('gymnase')) {
  const clock = new FakeClock();
  const timeline = compileTabata(defaultTabata());
  const engine = new SequenceEngine(timeline, clock);
  let enabled = true;
  const sched = new CueScheduler(timeline, () => settings, () => enabled, () => clock.now());
  engine.onEvents((e) => sched.onEvents(e));
  const step = (ms: number) => {
    // Avance par petites images comme requestAnimationFrame.
    for (let t = 0; t < ms; t += 50) {
      clock.advance(50);
      now.ms = clock.now();
      engine.tick();
      sched.update({ status: engine.getStatus(), index: engine.getSnapshot().index, phaseEndsAt: engine.phaseEndsAt() });
    }
  };
  return { clock, engine, sched, step, setEnabled: (v: boolean) => (enabled = v) };
}

beforeEach(() => {
  played.length = 0;
});

describe('programmation des sons d’une séance', () => {
  it('le départ annonce la préparation, puis « trois, deux, un » et le bip de départ, à l’avance', () => {
    const { engine, step } = setup();
    engine.start();
    expect(played.map((p) => p.what)).toEqual(['voix:preparation']);
    step(9000);
    expect(played.map((p) => p.what)).toEqual(['voix:preparation', 'voix:trois', 'voix:deux', 'voix:un', 'double-bip']);
    // Bip de départ programmé avant l'échéance, pas joué en retard.
    const go = played.find((p) => p.what === 'double-bip');
    expect(go?.when).toBeGreaterThan(ctx.currentTime);
  });

  it('chaque signal n’est programmé qu’une fois sur toute une séance', () => {
    const { engine, step } = setup();
    engine.start();
    step(820_000 + 1000);
    expect(engine.getStatus()).toBe('completed');
    const work = played.filter((p) => p.what === 'double-bip' || p.what === 'montee').length;
    expect(work).toBe(24); // 3 séries × 8 efforts
    expect(played.filter((p) => p.what === 'fanfare')).toHaveLength(1);
    expect(played.filter((p) => p.what === 'voix:fin-de-seance')).toHaveLength(1);
    expect(played.filter((p) => p.what === 'voix:derniere-serie')).toHaveLength(1);
  });

  it('la pause annule les sons prévus ; la reprise les reprogramme au bon moment', () => {
    const { engine, sched, step, clock } = setup();
    engine.start();
    step(9800); // les signaux de fin de préparation sont programmés
    const before = played.filter((p) => !p.cancelled).length;
    engine.pause();
    sched.update({ status: engine.getStatus(), index: 0, phaseEndsAt: engine.phaseEndsAt() });
    expect(played.filter((p) => p.what === 'double-bip' && p.cancelled)).toHaveLength(1);
    clock.advance(5000);
    engine.resume();
    step(400);
    expect(played.filter((p) => p.what === 'double-bip' && !p.cancelled)).toHaveLength(1);
    expect(played.filter((p) => !p.cancelled).length).toBe(before);
  });

  it('« Suivant » : les sons prévus de l’ancienne phase sont annulés, le nouveau départ sonne tout de suite', () => {
    const { engine, step } = setup();
    engine.start();
    step(11_000); // effort 1 en cours depuis 1 s
    played.length = 0;
    step(15_000); // 26 s : le bip de 27 s est programmé
    const scheduledBips = played.filter((p) => p.what === 'bip');
    expect(scheduledBips.length).toBeGreaterThan(0);
    engine.skip();
    step(50);
    expect(scheduledBips.some((p) => !p.cancelled && p.when > ctx.currentTime)).toBe(false);
    expect(played.some((p) => p.what === 'voix:recuperation' && !p.cancelled)).toBe(true);
  });

  it('son coupé : rien n’est programmé', () => {
    const { engine, step, setEnabled } = setup();
    setEnabled(false);
    engine.start();
    step(15_000);
    expect(played).toHaveLength(0);
  });

  it('compensation Bluetooth : les sons partent en avance', () => {
    const s = { ...defaultProfile('gymnase'), latencyMs: 200 };
    const { engine, step } = setup(s);
    engine.start();
    step(9000);
    const go = played.find((p) => p.what === 'double-bip')!;
    // Échéance de la préparation : 10 s après le départ ; le son part 200 ms plus tôt.
    expect(go.target).toBeCloseTo(10_000 - 200, 0);
  });

  it('après une veille, les sons en attente sont annulés et ceux à venir reprogrammés', () => {
    const { engine, sched, step } = setup();
    engine.start();
    step(9800); // le bip de départ est programmé, pas encore joué
    sched.flush();
    expect(played.filter((p) => p.what === 'double-bip').every((p) => p.cancelled)).toBe(true);
    step(50);
    expect(played.filter((p) => p.what === 'double-bip' && !p.cancelled)).toHaveLength(1);
    expect(played.filter((p) => p.what === 'voix:preparation')).toHaveLength(1);
  });
});
