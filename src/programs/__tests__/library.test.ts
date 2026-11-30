import { describe, expect, it } from 'vitest';
import { totalDurationMs } from '../../engine/timeline';
import { compileProgram, validateProgram } from '../compile';
import { LIBRARY } from '../library';
import { isProgram } from '../shape';

describe('bibliothèque préchargée', () => {
  it('chaque programme est valide, se compile et a une durée', () => {
    for (const { program } of LIBRARY) {
      expect(isProgram(program), program.name).toBe(true);
      expect(validateProgram(program), program.name).toEqual([]);
      expect(totalDurationMs(compileProgram(program)), program.name).toBeGreaterThan(0);
    }
  });
  it('identifiants uniques, préfixés « lib- »', () => {
    const ids = LIBRARY.map((e) => e.program.id);
    expect(new Set(ids).size).toBe(ids.length);
    expect(ids.every((id) => id.indexOf('lib-') === 0)).toBe(true);
  });
  it('couvre les six catégories', () => {
    const cats = new Set(LIBRARY.map((e) => e.program.category));
    expect(cats.size).toBe(6);
  });
  it('VMA 30-30 dure 2 × 8 min + 3 min + préparation', () => {
    const e = LIBRARY.find((x) => x.program.id === 'lib-vma-30-30');
    expect(e).toBeDefined();
    if (e) expect(totalDurationMs(compileProgram(e.program))).toBeGreaterThanOrEqual((15 + 16 * 60 + 180 - 30) * 1000);
  });
});
