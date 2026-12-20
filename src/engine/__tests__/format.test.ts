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

describe('saisie directe des durées', () => {
  it('lit les écritures courantes', async () => {
    const { parseDurationInput: p } = await import('../format');
    expect(p('1:30')).toBe(90);
    expect(p('1.30')).toBe(90);
    expect(p('1,30')).toBe(90);
    expect(p('1 30')).toBe(90);
    expect(p('1m30')).toBe(90);
    expect(p('2 min')).toBe(120);
    expect(p('2:')).toBe(120);
    expect(p('45')).toBe(45);
    expect(p('45s')).toBe(45);
    expect(p('90')).toBe(90);
    expect(p('130')).toBe(90);
    expect(p('1000')).toBe(600);
    expect(p(' 0:05 ')).toBe(5);
    expect(p('1:05:00')).toBe(3900);
    expect(p('10500')).toBe(3900);
    expect(p('12345')).toBe(5025);
  });

  it('refuse ce qui est illisible ou ambigu', async () => {
    const { parseDurationInput: p } = await import('../format');
    expect(p('')).toBeNull();
    expect(p('abc')).toBeNull();
    expect(p('1:75')).toBeNull();
    expect(p('175')).toBeNull();
    expect(p('-5')).toBeNull();
    expect(p('1234567')).toBeNull();
    expect(p('16000')).toBeNull();
    expect(p('1:75:00')).toBeNull();
  });

  it('affiche les durées des champs de réglage', async () => {
    const { formatDurationField: f } = await import('../format');
    expect(f(0)).toBe('00:00');
    expect(f(36)).toBe('00:36');
    expect(f(300)).toBe('05:00');
    expect(f(3900)).toBe('1:05:00');
    expect(f(86399)).toBe('23:59:59');
  });

  it('affiche les durées courtes', async () => {
    const { formatDurationShort: f } = await import('../format');
    expect(f(0)).toBe('0:00');
    expect(f(5)).toBe('0:05');
    expect(f(90)).toBe('1:30');
    expect(f(3600)).toBe('1:00:00');
    expect(f(3725)).toBe('1:02:05');
  });
});
