import { describe, expect, it } from 'vitest';
import { lapsCsv } from '../lapsCsv';

describe('export des temps intermédiaires', () => {
  it('BOM, point-virgule, virgule décimale et temps total', () => {
    const csv = lapsCsv([{ number: 1, lapMs: 62_340, totalMs: 62_340 }], 75_000);
    expect(csv.charCodeAt(0)).toBe(0xfeff);
    expect(csv).toContain('1;01:02,34;01:02,34;62,34;62,34');
    expect(csv).toContain('Total;;01:15,00;;75,00');
  });
});
