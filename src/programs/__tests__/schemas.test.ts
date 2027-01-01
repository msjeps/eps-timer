import { existsSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { FICHES } from '../fiches';
import { SCHEMAS } from '../schemas';

describe('animations des fiches de tests', () => {
  it('chaque fiche a son animation, et le fichier existe', () => {
    for (const id of Object.keys(FICHES)) {
      expect(SCHEMAS[id], id).toBeDefined();
      expect(existsSync(`public/${SCHEMAS[id]!.src.slice(2)}`), id).toBe(true);
    }
  });
});
