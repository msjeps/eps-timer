import { describe, expect, it } from 'vitest';
import { trackPosition } from '../../audio/trackPlayer';
import { totalDurationMs } from '../../engine/timeline';
import { INTERMITTENT, STEPPED_TESTS, compileCooper, compileGacon, compileIft, distanceGacon, deroulementIft, compileSteppedTest, compileTest3624, compileVameval, vamevalSpeed, dureePalier } from '../tests';

describe('test VMA 36/24', () => {
  const t = compileTest3624();
  it('10 courses de 36 s, 9 marches de 24 s, pas de marche après la dernière', () => {
    const run = t.phases.filter((p) => p.kind === 'work');
    const walk = t.phases.filter((p) => p.kind === 'recover');
    expect(run).toHaveLength(10);
    expect(run.every((p) => p.durationMs === 36_000)).toBe(true);
    expect(walk).toHaveLength(9);
    expect(walk.every((p) => p.durationMs === 24_000)).toBe(true);
    expect(t.phases[t.phases.length - 1]?.kind).toBe('work');
  });
  it('durée : 10 s de préparation + 10 × 36 s + 9 × 24 s', () => {
    expect(totalDurationMs(t)).toBe((10 + 360 + 216) * 1000);
  });
  it('numérote les courses de 1 à 10', () => {
    expect(t.phases.filter((p) => p.kind === 'work').map((p) => p.position.rep)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);
    expect(t.labels).toEqual({ group: 'Test', item: 'Course' });
  });
});

describe('VAMEVAL (bande-son)', () => {
  it('sans consigne : décompte de 9 s, palier 1 de 2 min, 24 paliers d’1 min, 40 s de fin = durée du fichier (1609 s)', () => {
    const t = compileVameval(false);
    const work = t.phases.filter((p) => p.kind === 'work');
    expect(work).toHaveLength(25);
    expect(work[0]?.durationMs).toBe(120_000);
    expect(work.slice(1).every((p) => p.durationMs === 60_000)).toBe(true);
    expect(totalDurationMs(t)).toBe(1_609_000);
    expect(t.tracks).toEqual([{ url: './tests-vma/VAMEVAL_2_test.m4a', startMs: 0 }]);
  });
  it('vitesses : 8 km/h au palier 1, +0,5 km/h par palier, 20 km/h au palier 25', () => {
    const w = compileVameval(false).phases.filter((p) => p.kind === 'work');
    expect(w[0]?.label).toContain('8 km/h');
    expect(w[1]?.label).toBe('Palier 2 : 8,5 km/h');
    expect(w[24]?.label).toBe('Palier 25 : 20 km/h');
    expect(vamevalSpeed(25)).toBe(20);
  });
  it('avec consigne : elle passe d’abord, le fichier du test démarre après elle', () => {
    const t = compileVameval(true);
    expect(t.phases[0]?.label).toBe('Consigne');
    expect(totalDurationMs(t)).toBe(1_609_000 + 47_790);
    expect(t.tracks).toEqual([
      { url: './tests-vma/VAMEVAL_1_consigne.m4a', startMs: 0 },
      { url: './tests-vma/VAMEVAL_2_test.m4a', startMs: 47_790 },
    ]);
  });
  it('le palier 1 commence au signal de départ (9 s après le début du fichier)', () => {
    const t = compileVameval(false);
    let start = 0;
    for (const p of t.phases) {
      if (p.kind === 'work') break;
      start += p.durationMs;
    }
    expect(start).toBe(9_000);
  });
});

describe('Luc Léger, Léger-Boucher, Cooper', () => {
  it('Luc Léger : 26 paliers d’1 min de 8 à 20,5 km/h, durée = fichier (bande de 1579 s)', () => {
    const t = compileSteppedTest(STEPPED_TESTS['luc-leger']);
    const w = t.phases.filter((p) => p.kind === 'work');
    expect(w).toHaveLength(26);
    expect(w[0]?.label).toBe('Palier 1 : 8 km/h');
    expect(w[25]?.label).toBe('Palier 26 : 20,5 km/h');
    expect(totalDurationMs(t)).toBe(1_580_000);
    expect(t.tracks).toEqual([{ url: './tests-vma/LUCLEGER_test.m4a', startMs: 0 }]);
  });
  it('Léger-Boucher : 17 paliers d’environ 2 min de 8 à 24 km/h, durée = fichier (bande de 2132,5 s)', () => {
    const t = compileSteppedTest(STEPPED_TESTS['leger-boucher']);
    const w = t.phases.filter((p) => p.kind === 'work');
    expect(w).toHaveLength(17);
    expect(w.every((p) => p.durationMs >= 120_000 && p.durationMs <= 135_000)).toBe(true);
    expect(w[16]?.label).toBe('Palier 17 : 24 km/h');
    expect(Math.abs(totalDurationMs(t) - 2_133_000)).toBeLessThan(20);
  });
  it('Cooper 12 min et demi-Cooper 6 min : préparation 10 s, un seul effort, 3 s de fin', () => {
    expect(totalDurationMs(compileCooper(12))).toBe((10 + 720 + 3) * 1000);
    expect(totalDurationMs(compileCooper(6))).toBe((10 + 360 + 3) * 1000);
    expect(compileCooper(6).phases.filter((p) => p.kind === 'work')).toHaveLength(1);
    expect(compileCooper(6).tracks).toEqual([{ url: './tests-vma/COOPER_6_test.m4a', startMs: 0 }]);
    expect(compileCooper(12).tracks).toEqual([{ url: './tests-vma/COOPER_12_test.m4a', startMs: 0 }]);
  });
});

describe('Test de 5 min, Gacon 45-15, 30-15 IFT', () => {
  it('test de 5 min : préparation 10 s, 300 s, 3 s de fin, bande COOPER_5', () => {
    expect(totalDurationMs(compileCooper(5))).toBe((10 + 300 + 3) * 1000);
    expect(compileCooper(5).tracks).toEqual([{ url: './tests-vma/COOPER_5_test.m4a', startMs: 0 }]);
  });
  it('Gacon : 29 paliers de 45 s + 15 s de 8 à 22 km/h, durée = bande de 1753 s', () => {
    const t = compileGacon();
    const w = t.phases.filter((p) => p.kind === 'work');
    expect(INTERMITTENT.paliers).toBe(29);
    expect(w).toHaveLength(29);
    expect(w.every((p) => p.durationMs === 45_000)).toBe(true);
    expect(t.phases.filter((p) => p.kind === 'recover').every((p) => p.durationMs === 15_000)).toBe(true);
    expect(w[0]?.label).toBe('Palier 1 : 8 km/h');
    expect(w[28]?.label).toBe('Palier 29 : 22 km/h');
    expect(totalDurationMs(t)).toBe(1_753_000);
    expect(t.tracks).toEqual([{ url: './tests-vma/GACON_test.m4a', startMs: 0 }]);
  });
  it('Gacon : 100 m au palier 1, +6,25 m par palier', () => {
    expect(distanceGacon(1)).toBe(100);
    expect(distanceGacon(2)).toBeCloseTo(106.25, 6);
    expect(distanceGacon(29)).toBeCloseTo(275, 6);
  });
  it('30-15 IFT : lignes tous les 20 m et demi-tours de 0,7 s (exemples de Buchheit)', () => {
    const d = deroulementIft();
    // 8,5 km/h depuis A : 69,2 m ; 11,5 km/h : environ 91 m.
    expect(d[1]!.distanceM).toBeCloseTo((8.5 / 3.6) * 29.3, 6);
    expect(d[7]!.distanceM).toBeCloseTo((11.5 / 3.6) * 28.6, 6);
    expect(d[0]!.depart).toBe('A');
    d.slice(1).forEach((p, i) => expect(p.depart).toBe(d[i]!.arrivee));
    // Premier palier : B à 9 s, C à 18 s, puis demi-tour et B à 27,7 s.
    expect(d[0]!.bipsSec.map((s) => Math.round(s * 10) / 10)).toEqual([9, 18, 27.7]);
    expect(d[0]!.arrivee).toBe('A');
  });

  it('30-15 IFT : 29 paliers de 30 s + 15 s, durée = bande de 1318 s, traversée de 40 m', () => {
    const t = compileIft();
    const w = t.phases.filter((p) => p.kind === 'work');
    expect(w).toHaveLength(29);
    expect(w.every((p) => p.durationMs === 30_000)).toBe(true);
    expect(totalDurationMs(t)).toBe(1_318_000);
    expect(t.tracks).toEqual([{ url: './tests-vma/IFT3015_test.m4a', startMs: 0 }]);
  });
});

describe('départ à une vitesse choisie', () => {
  // Les bips du fichier : un tous les `plot` mètres depuis le signal de départ.
  const distanceA = (kmh: (palier: number) => number, sec: (palier: number) => number, t: number) => {
    let d = 0;
    for (let p = 1; t > 0; p++) {
      const dt = Math.min(t, sec(p));
      d += (kmh(p) / 3.6) * dt;
      t -= dt;
    }
    return d;
  };

  it.each([
    ['VAMEVAL', 20, 9, (depuis: number) => compileVameval(false, depuis), vamevalSpeed, (p: number) => (p === 1 ? 120 : 60)],
    ['Luc Léger', 20, 10, (depuis: number) => compileSteppedTest(STEPPED_TESTS['luc-leger'], depuis), (p: number) => 8 + 0.5 * (p - 1), () => 60],
    ['Léger-Boucher', 50, 10, (depuis: number) => compileSteppedTest(STEPPED_TESTS['leger-boucher'], depuis), (p: number) => 8 + (p - 1), (p: number) => dureePalier(STEPPED_TESTS['leger-boucher'], 8 + (p - 1))],
  ] as const)('%s : premier bip un plot après le départ, fin du palier alignée sur le fichier', (_nom, plot, depart, compile, kmh, sec) => {
    for (let depuis = 2; depuis <= 3; depuis++) {
      const t = compile(depuis);
      const track = t.tracks![0]!;
      const departMs = depart * 1000;
      const intervalle = plot / (kmh(depuis) / 3.6);
      const fichier = trackPosition(track, departMs + intervalle * 1000).seconds - depart;
      const plots = distanceA(kmh, sec, fichier) / plot;
      expect(Math.abs(plots - Math.round(plots))).toBeLessThan(0.001);
      const palier = t.phases.find((p) => p.kind === 'work')!;
      expect(palier.position.cycle).toBe(depuis);
      let finFichier = 0;
      for (let p = 1; p <= depuis; p++) finFichier += sec(p);
      expect(trackPosition(track, departMs + palier.durationMs).seconds - depart).toBeCloseTo(finFichier, 1);
      expect(trackPosition(track, departMs + intervalle * 1000).silent).toBe(false);
    }
  });
});

describe('30-15 IFT : vitesse de départ', () => {
  it('à 10 km/h : palier 5, ligne A, la bande saute 4 paliers de 45 s', () => {
    const t = compileIft(5);
    expect(t.phases[1]!.label).toBe('Palier 5 : 10 km/h');
    expect(t.tracks?.[0]?.jump).toEqual({ atMs: 11_400, shiftMs: 180_000 });
    expect(deroulementIft().slice(0, 5).map((p) => p.depart)).toEqual(['A', 'A', 'A', 'A', 'A']);
  });
});
