import { describe, expect, it } from 'vitest';
import { chronoGroupeCsv, places } from '../../programs/chronoGroupe';
import { FakeClock } from '../clock';
import { GroupStopwatch } from '../groupStopwatch';

function setup(depart: 'ensemble' | 'individuel' = 'ensemble') {
  const clock = new FakeClock();
  const g = new GroupStopwatch(clock);
  g.lancer(depart, ['Léa', 'Tom', 'Zoé']);
  return { clock, g, temps: () => g.getSnapshot().coureurs.map((c) => c.temps) };
}

describe('chronomètre par coureur', () => {
  it('départ commun : chaque case arrête son coureur, la course finit au dernier', () => {
    const { clock, g, temps } = setup();
    clock.advance(10_000);
    expect(g.toucher(1)).toBe('arrivee');
    clock.advance(2_500);
    g.toucher(0);
    expect(g.getSnapshot().status).toBe('running');
    clock.advance(1_000);
    g.toucher(2);
    expect(temps()).toEqual([12_500, 10_000, 13_500]);
    expect(g.getSnapshot().status).toBe('ended');
  });

  it('départs un par un : premier toucher départ, deuxième arrivée', () => {
    const { clock, g, temps } = setup('individuel');
    expect(g.toucher(0)).toBe('depart');
    clock.advance(5_000);
    g.toucher(1);
    clock.advance(5_000);
    g.toucher(0);
    clock.advance(1_000);
    g.toucher(1);
    expect(temps()).toEqual([10_000, 6_000, null]);
    expect(g.getSnapshot().status).toBe('running');
  });

  it('double toucher ignoré, au départ comme à l’arrivée', () => {
    const { clock, g, temps } = setup('individuel');
    g.toucher(0);
    clock.advance(300);
    expect(g.toucher(0)).toBe('ignore');
    clock.advance(9_700);
    g.toucher(0);
    clock.advance(300);
    expect(g.toucher(0)).toBe('ignore');
    clock.advance(2_000);
    expect(g.toucher(0)).toBe('arrive');
    expect(temps()[0]).toBe(10_000);
  });

  it('le temps est celui où le doigt s’est posé', () => {
    const { clock, g, temps } = setup();
    clock.advance(8_000);
    const pose = g.now();
    clock.advance(120);
    g.toucher(0, pose);
    expect(temps()[0]).toBe(8_000);
  });

  it('annuler ou reprendre : le temps repart sans rien perdre', () => {
    const { clock, g, temps } = setup();
    clock.advance(10_000);
    g.toucher(0);
    clock.advance(1_000);
    g.toucher(1);
    g.annuler();
    expect(temps()).toEqual([10_000, null, null]);
    g.reprendre(0);
    clock.advance(4_000);
    g.toucher(0);
    expect(temps()[0]).toBe(15_000);
  });

  it('terminer : les non-arrivés restent sans temps, et cela s’annule', () => {
    const { clock, g, temps } = setup();
    clock.advance(10_000);
    g.toucher(0);
    g.terminer();
    clock.advance(5_000);
    expect(g.toucher(1)).toBe('ignore');
    expect(g.getSnapshot().status).toBe('ended');
    g.annuler();
    g.toucher(1);
    expect(temps()).toEqual([10_000, 15_000, null]);
  });

  it('effacer un départ donné par erreur (départs un par un seulement)', () => {
    const { clock, g } = setup('individuel');
    g.toucher(0);
    g.toucher(1);
    clock.advance(3_000);
    g.effacer(0);
    expect(g.getSnapshot().coureurs[0]!.debut).toBeNull();
    g.annuler();
    expect(g.getSnapshot().coureurs[1]!.debut).toBeNull();
    const e = setup().g;
    e.effacer(0);
    expect(e.getSnapshot().coureurs[0]!.debut).not.toBeNull();
  });

  it('appli fermée puis rouverte : les temps continuent', () => {
    const { clock, g } = setup();
    clock.advance(10_000);
    g.toucher(0);
    const garde = JSON.parse(JSON.stringify(g.serialize()));
    clock.advance(20_000);
    clock.restartMonotonic(5);
    const h = new GroupStopwatch(clock);
    expect(h.restore(garde)).toBe(true);
    h.toucher(1);
    expect(h.getSnapshot().coureurs.map((c) => c.temps)).toEqual([10_000, 30_000, null]);
    h.annuler();
    h.annuler();
    expect(h.getSnapshot().coureurs[0]!.temps).toBeNull();
    expect(new GroupStopwatch(clock).restore({ v: 1, coureurs: [{}] })).toBe(false);
  });

  it('classement avec ex æquo, CSV dans l’ordre de la liste', () => {
    const coureurs = [
      { nom: 'Léa', debut: 0, temps: 65_438 },
      { nom: '=Tom', debut: 0, temps: 61_204 },
      { nom: 'Zoé', debut: 0, temps: 61_209 },
      { nom: 'Ali', debut: 0, temps: null },
    ];
    expect(places(coureurs)).toEqual([3, 1, 1, null]);
    const csv = chronoGroupeCsv({ lanceLe: new Date(2027, 0, 2, 9, 5).getTime(), depart: 'ensemble', activite: '400 m', coureurs }).split('\r\n');
    expect(csv[0]).toBe('\uFEFFDate;Activité;Départ;Coureur;Temps;Temps en secondes;Classement');
    expect(csv[1]).toBe('02/01/2027 09:05;400 m;Tous ensemble;Léa;01:05,43;65,43;3');
    expect(csv[2]).toContain(";'=Tom;01:01,20;61,20;1");
    expect(csv[4]).toBe('02/01/2027 09:05;400 m;Tous ensemble;Ali;;;');
  });
});
