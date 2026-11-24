import { describe, expect, it } from 'vitest';
import { insertAfter, moveItem, removeItem, replaceItem } from '../useDraft';

describe('manipulation des listes des éditeurs', () => {
  const l = ['a', 'b', 'c'];
  it('déplace sans modifier la liste d’origine', () => {
    expect(moveItem(l, 0, 1)).toEqual(['b', 'a', 'c']);
    expect(moveItem(l, 2, 1)).toEqual(['a', 'c', 'b']);
    expect(moveItem(l, 0, -1)).toBe(l);
    expect(moveItem(l, 2, 3)).toBe(l);
    expect(l).toEqual(['a', 'b', 'c']);
  });
  it('duplique (insère après), remplace, supprime', () => {
    expect(insertAfter(l, 0, 'x')).toEqual(['a', 'x', 'b', 'c']);
    expect(insertAfter(l, 2, 'x')).toEqual(['a', 'b', 'c', 'x']);
    expect(replaceItem(l, 1, 'x')).toEqual(['a', 'x', 'c']);
    expect(removeItem(l, 1)).toEqual(['a', 'c']);
    expect(l).toEqual(['a', 'b', 'c']);
  });
});
