import { describe, expect, it } from 'vitest';
import { DEFAULT_PHASE_COLORS } from '../../programs/builder';
import { PALETTE } from '../components/ColorChoice';
import { screenColor } from '../screenColors';

function luminance(hex: string): number {
  const [r = 0, g = 0, b = 0] = [1, 3, 5].map((i) => {
    const c = parseInt(hex.slice(i, i + 2), 16) / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}
const ratio = (a: string, b: string) => {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x) as [number, number];
  return (hi + 0.05) / (lo + 0.05);
};

describe('couleurs à l’écran de séance', () => {
  it('texte blanc à 4,5 au moins sur toutes les couleurs', () => {
    for (const color of [...Object.values(DEFAULT_PHASE_COLORS), ...PALETTE.map((p) => p.value)]) {
      expect(ratio('#FFFFFF', screenColor(color)), color).toBeGreaterThanOrEqual(4.5);
    }
  });

  it('effort et récupération se distinguent par la luminosité', () => {
    expect(ratio(screenColor(DEFAULT_PHASE_COLORS.work), screenColor(DEFAULT_PHASE_COLORS.recover))).toBeGreaterThanOrEqual(1.8);
  });
});
