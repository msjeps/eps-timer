import { describe, expect, it } from 'vitest';
import { isProgram } from '../../programs/shape';
import type { Program } from '../../programs/types';
import { buildExport, exportFileName, fileSafe, ImportError, MAX_PROGRAMS, planImport, readImportText } from '../exchange';

function program(id: string, name = `Programme ${id}`, workSec = 20): Program {
  return {
    id,
    schemaVersion: 1,
    name,
    category: 'tabata',
    mode: 'tabata',
    data: { prepareSec: 10, workSec, restSec: 10, reps: 8, sets: 1, restBetweenSetsSec: 60 },
    createdAt: '2026-11-30T10:00:00.000Z',
    updatedAt: '2026-11-30T10:00:00.000Z',
  };
}

const NOW = new Date(2026, 10, 30, 9, 5);

describe('nom des fichiers exportés', () => {
  it('contient la date ET l’heure, sans « : »', () => {
    const name = exportFileName('programmes', NOW);
    expect(name).toBe('EPS-TIMER_programmes_30-11-2026_09h05.json');
    expect(name).not.toContain(':');
  });
  it('nom de programme nettoyé (accents, espaces, signes)', () => {
    expect(fileSafe('VMA 30/30 – 3ᵉB été')).toBe('VMA-30-30-3eB-ete');
    expect(fileSafe('???')).toBe('programme');
    expect(exportFileName('Récup : étirements', NOW)).toBe('EPS-TIMER_Recup-etirements_30-11-2026_09h05.json');
  });
});

describe('export puis import', () => {
  it('aller-retour : les programmes reviennent à l’identique', () => {
    const list = [program('a'), program('b')];
    const entries = readImportText(buildExport(list, NOW));
    expect(entries).toEqual(list);
    expect(entries.every(isProgram)).toBe(true);
  });

  it('accepte une liste brute ou un programme seul, et le BOM', () => {
    expect(readImportText(JSON.stringify([program('a')]))).toHaveLength(1);
    expect(readImportText(`﻿${JSON.stringify(program('a'))}`)).toHaveLength(1);
  });

  it('refuse un fichier qui n’est pas un fichier de programmes', () => {
    expect(() => readImportText('pas du json')).toThrow(ImportError);
    expect(() => readImportText('{"eleves": []}')).toThrow(/ne contient pas/);
    expect(() => readImportText(JSON.stringify({ version: 99, programs: [] }))).toThrow(/plus récente/);
  });

  it('n’écrase jamais : identique = déjà présent, différent = copie « (importé) »', () => {
    const existing = [program('a', 'VMA'), program('b', 'Tabata')];
    const incoming = [program('a', 'VMA'), program('b', 'Tabata', 30), program('c', 'Nouveau'), { id: 'bad' }];
    const plan = planImport(incoming, existing, NOW);
    expect(plan.alreadyThere).toEqual(['VMA']);
    expect(plan.invalid).toBe(1);
    expect(plan.toAdd.map((p) => p.name)).toEqual(['Tabata (importé)', 'Nouveau']);
    expect(plan.toAdd[0]?.id).not.toBe('b');
    expect(plan.toAdd[1]?.id).toBe('c');
    expect(plan.toAdd.every(isProgram)).toBe(true);
  });

  it('un nom long reste valide une fois suffixé', () => {
    const long = 'x'.repeat(60);
    const plan = planImport([program('a', long, 30)], [program('a', long)], NOW);
    expect(plan.toAdd[0]?.name.length).toBeLessThanOrEqual(60);
    expect(isProgram(plan.toAdd[0])).toBe(true);
  });

  it('identifiant dangereux ou mode inconnu : écarté', () => {
    const plan = planImport(
      [{ ...program('a'), id: '<img src=x>' }, { ...program('b'), mode: 'toString' }, { ...program('c'), mode: '__proto__' }],
      [],
      NOW,
    );
    expect(plan.invalid).toBe(3);
  });
});

describe('nombre maximal de programmes', () => {
  const many = (n: number, prefix = 'p') => Array.from({ length: n }, (_, i) => program(`${prefix}${i}`));

  it('accepte un import qui atteint exactement la limite', () => {
    expect(planImport(many(MAX_PROGRAMS), [], NOW).toAdd).toHaveLength(MAX_PROGRAMS);
  });
  it('refuse un fichier au-delà de la limite', () => {
    expect(() => planImport(many(MAX_PROGRAMS + 1), [], NOW)).toThrow(/Trop de programmes/);
  });
  it('refuse un import qui ferait dépasser le total sur l’appareil', () => {
    expect(() => planImport(many(2, 'n'), many(MAX_PROGRAMS - 1), NOW)).toThrow(ImportError);
  });
  it('réimporter des programmes déjà présents reste possible quand la liste est pleine', () => {
    const full = many(MAX_PROGRAMS);
    expect(planImport(full, full, NOW).alreadyThere).toHaveLength(MAX_PROGRAMS);
  });
});
