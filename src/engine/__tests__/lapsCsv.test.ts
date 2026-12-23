import { describe, expect, it } from 'vitest';
import { lapsCsv, lapsXlsx } from '../lapsCsv';

describe('export des temps intermédiaires', () => {
  it('BOM, point-virgule, virgule décimale et temps total', () => {
    const csv = lapsCsv([{ number: 1, lapMs: 62_340, totalMs: 62_340 }], 75_000);
    expect(csv.charCodeAt(0)).toBe(0xfeff);
    expect(csv).toContain('1;01:02,34;01:02,34;62,34;62,34');
    expect(csv).toContain('Total;;01:15,00;;75,00');
  });
});

describe('export : date, activité et nom', () => {
  it('en tête du fichier, sans séparateur ni formule venant de la saisie', () => {
    const csv = lapsCsv([], 1000, { date: new Date(2026, 11, 22, 9, 5), activity: 'Demi-fond;400 m', name: '=Groupe A' });
    expect(csv).toContain('Date;22/12/2026 09:05\r\n');
    expect(csv).toContain('Activité;Demi-fond 400 m\r\n');
    expect(csv).toContain("Nom;'=Groupe A\r\n");
  });
});

describe('export Excel', () => {
  // Zip non compressé : le contenu des feuilles est lisible tel quel.
  const texte = (o: Uint8Array) => new TextDecoder().decode(o);
  it('accents en UTF-8, durées en fraction de jour, saisie jamais lue comme formule ni balise', () => {
    const f = texte(lapsXlsx([{ number: 1, lapMs: 62_345, totalMs: 62_345 }], 75_000, { date: new Date(2026, 11, 23, 10, 0), name: '=<Élève>' }));
    expect(f.startsWith('PK')).toBe(true);
    expect(f).toContain('=&lt;Élève&gt;');
    expect(f).not.toContain('<f>');
    expect(f).toContain(`<v>${62_340 / 86_400_000}</v>`);
    expect(f).toContain('<v>62.34</v>');
  });
});
