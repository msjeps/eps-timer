import { describe, expect, it } from 'vitest';
import { formatCountdown, formatDurationLabel, formatElapsed, formatStopwatch } from '../format';

describe('affichage des temps', () => {
  it('compte à rebours arrondi à la seconde supérieure', () => {
    expect(formatCountdown(28_400)).toBe('00:29');
    expect(formatCountdown(28_000)).toBe('00:28');
    expect(formatCountdown(1)).toBe('00:01');
    expect(formatCountdown(0)).toBe('00:00');
    expect(formatCountdown(-50)).toBe('00:00');
    expect(formatCountdown(3_600_000)).toBe('1:00:00');
  });

  it('temps écoulé arrondi à l’inférieur', () => {
    expect(formatElapsed(2_900)).toBe('00:02');
    expect(formatElapsed(61_000)).toBe('01:01');
  });

  it('chronomètre aux dixièmes et centièmes', () => {
    expect(formatStopwatch(62_345)).toBe('01:02.34');
    expect(formatStopwatch(62_345, 1)).toBe('01:02.3');
  });

  it('libellé de durée', () => {
    expect(formatDurationLabel(90_000)).toBe('1 min 30 s');
    expect(formatDurationLabel(45_000)).toBe('45 s');
    expect(formatDurationLabel(3_600_000)).toBe('1 h');
    expect(formatDurationLabel(0)).toBe('0 s');
  });
});
