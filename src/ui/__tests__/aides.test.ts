import { describe, expect, it } from 'vitest';
import { AIDES, aidePause } from '../aides';
import { RUBRIQUES } from '../rubriques';

describe('aides d’écran', () => {
  it('chaque rubrique et chaque carte lançable a son aide', () => {
    const routes = RUBRIQUES.flatMap((r) => [r.route, ...r.entrees.flatMap((e) => (e.route ? [e.route] : []))]);
    expect(routes.filter((r) => !AIDES[r])).toEqual([]);
  });
  it('en pause, un test à allure imposée ne propose pas de sauter', () => {
    expect(aidePause(true, false).join(' ')).not.toContain('Suivant');
    expect(aidePause(false, false).join(' ')).toContain('Suivant');
    expect(aidePause(true, true).join(' ')).toContain('Annuler l’arrêt');
  });
});
