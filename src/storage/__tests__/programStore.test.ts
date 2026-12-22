import { describe, expect, it } from 'vitest';
import type { Program } from '../../programs/types';
import { ProgramStore, type Snapshot, type SnapshotBackend } from '../programStore';

function program(id: string, name = `Programme ${id}`): Program {
  return {
    id,
    schemaVersion: 1,
    name,
    category: 'tabata',
    mode: 'tabata',
    data: { prepareSec: 10, workSec: 20, restSec: 10, reps: 8, sets: 1, restBetweenSetsSec: 60 },
    createdAt: '2026-11-30T10:00:00.000Z',
    updatedAt: '2026-11-30T10:00:00.000Z',
  };
}

/** Support en mémoire ; `broken` simule une IndexedDB qui ne répond plus. */
class Memory implements SnapshotBackend {
  value: unknown = null;
  broken = false;
  writes = 0;
  constructor(initial: unknown = null) {
    this.value = initial;
  }
  async read() {
    if (this.broken) throw new Error('panne');
    return this.value === null ? null : JSON.parse(JSON.stringify(this.value));
  }
  async write(s: Snapshot) {
    if (this.broken) throw new Error('panne');
    this.writes += 1;
    this.value = JSON.parse(JSON.stringify(s));
  }
}

const snap = (rev: number, programs: unknown[]) => ({ rev, savedAt: '2026-11-30T10:00:00.000Z', programs });

describe('ProgramStore', () => {
  it('démarre vide, enregistre dans les deux copies', async () => {
    const base = new Memory();
    const secours = new Memory();
    const store = new ProgramStore(base, secours);
    expect(await store.load()).toEqual({ source: 'vide', rejected: 0 });
    expect(await store.put(program('a'))).toBe(true);
    expect(store.list().map((p) => p.id)).toEqual(['a']);
    expect((base.value as Snapshot).programs).toHaveLength(1);
    expect((secours.value as Snapshot).rev).toBe(1);
  });

  it('remplace un programme de même identifiant, supprime', async () => {
    const store = new ProgramStore(new Memory(), new Memory());
    await store.load();
    await store.put(program('a'));
    await store.put(program('b'));
    await store.put(program('a', 'Renommé'));
    expect(store.list().map((p) => p.name)).toEqual(['Renommé', 'Programme b']);
    await store.remove('a');
    expect(store.list().map((p) => p.id)).toEqual(['b']);
  });

  it('IndexedDB en panne : continue sur la copie de secours', async () => {
    const base = new Memory(snap(3, [program('a')]));
    base.broken = true;
    const secours = new Memory(snap(3, [program('a')]));
    const store = new ProgramStore(base, secours);
    expect((await store.load()).source).toBe('secours');
    expect(store.isPrimaryOk()).toBe(false);
    expect(await store.put(program('b'))).toBe(true);
    expect((secours.value as Snapshot).programs).toHaveLength(2);
  });

  it('IndexedDB vidée : restaurée depuis la copie de secours', async () => {
    const base = new Memory(null);
    const secours = new Memory(snap(5, [program('a'), program('b')]));
    const store = new ProgramStore(base, secours);
    expect((await store.load()).source).toBe('secours');
    expect(store.isPrimaryOk()).toBe(true);
    expect((base.value as Snapshot).programs).toHaveLength(2);
    expect((base.value as Snapshot).rev).toBe(5);
  });

  it('garde la copie la plus récente', async () => {
    const base = new Memory(snap(7, [program('a'), program('b')]));
    const secours = new Memory(snap(6, [program('a')]));
    const store = new ProgramStore(base, secours);
    expect((await store.load()).source).toBe('base');
    expect(store.list()).toHaveLength(2);
    expect((secours.value as Snapshot).rev).toBe(7);
  });

  it('programme abîmé : écarté, gardé à part, les autres restent', async () => {
    const kept: unknown[] = [];
    const bad = { ...program('x'), data: { workSec: 'vingt' } };
    const base = new Memory(snap(2, [program('a'), bad, program('a')]));
    const store = new ProgramStore(base, new Memory(), { keepRejected: (items) => kept.push(...items) });
    expect(await store.load()).toEqual({ source: 'base', rejected: 2 });
    expect(store.list().map((p) => p.id)).toEqual(['a']);
    expect(kept).toHaveLength(2);
    // la base est nettoyée
    expect((base.value as Snapshot).programs).toHaveLength(1);
  });

  it('contenu illisible : l’appli démarre quand même', async () => {
    const store = new ProgramStore(new Memory('n’importe quoi'), new Memory({ rev: 'x' }));
    expect(await store.load()).toEqual({ source: 'vide', rejected: 0 });
    expect(store.list()).toEqual([]);
  });

  it('les écritures se suivent dans l’ordre', async () => {
    const base = new Memory();
    const store = new ProgramStore(base, new Memory());
    await store.load();
    const a = store.put(program('a'));
    const b = store.put(program('b'));
    const c = store.remove('a');
    await Promise.all([a, b, c]);
    expect((base.value as Snapshot).rev).toBe(3);
    expect((base.value as Snapshot).programs.map((p) => p.id)).toEqual(['b']);
  });

  it('les deux copies en panne : l’enregistrement est signalé comme raté', async () => {
    const base = new Memory();
    const secours = new Memory();
    const store = new ProgramStore(base, secours);
    await store.load();
    base.broken = true;
    secours.broken = true;
    expect(await store.put(program('a'))).toBe(false);
  });

  it('prévient l’écran à chaque changement', async () => {
    const store = new ProgramStore(new Memory(), new Memory());
    let calls = 0;
    store.subscribe(() => calls++);
    await store.load();
    await store.put(program('a'));
    expect(calls).toBe(2);
  });

  it('enregistrement avant la fin du chargement : les anciens programmes restent', async () => {
    const base = new Memory(snap(4, [program('a'), program('b')]));
    const secours = new Memory(snap(4, [program('a'), program('b')]));
    const store = new ProgramStore(base, secours);
    void store.load();
    expect(await store.put(program('c'))).toBe(true);
    expect((base.value as Snapshot).programs.map((p) => p.id)).toEqual(['a', 'b', 'c']);
    expect(store.list()).toHaveLength(3);
  });

  it('deux onglets : aucun enregistrement n’efface celui de l’autre', async () => {
    const base = new Memory(snap(1, [program('a')]));
    const secours = new Memory(snap(1, [program('a')]));
    const one = new ProgramStore(base, secours);
    const two = new ProgramStore(base, secours);
    await one.load();
    await two.load();
    await one.put(program('b'));
    await two.put(program('c'));
    expect((base.value as Snapshot).programs.map((p) => p.id)).toEqual(['a', 'b', 'c']);
    await one.remove('a');
    expect((secours.value as Snapshot).programs.map((p) => p.id)).toEqual(['b', 'c']);
    await two.refresh();
    expect(two.list().map((p) => p.id)).toEqual(['b', 'c']);
  });
});
