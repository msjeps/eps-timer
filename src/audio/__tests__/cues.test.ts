import { describe, expect, it, vi } from 'vitest';
import { compileHiit, compileInterval, compileTabata, compileTimer } from '../../programs/compile';
import { defaultHiit, defaultTabata } from '../../programs/defaults';
import { countdownCues, transitionCue } from '../cues';
import { defaultProfile, isSoundStore, defaultStore, getSoundStore, resetSoundStoreCache, type SoundSettings } from '../settings';
import { exampleInterval } from '../../programs/__tests__/fixtures';

const gym = (): SoundSettings => defaultProfile('gymnase');
const tabata = () => compileTabata(defaultTabata()); // 0 prépa, 1 effort, 2 récup, … 15 effort, 16 pause séries, 17 effort (série 2)…

describe('signaux de changement de phase', () => {
  it('départ : « Préparation » sans son', () => {
    const c = transitionCue(tabata(), -1, 0, 0, gym());
    expect(c.sound).toBeNull();
    expect(c.voice).toBe('preparation');
  });

  it('fin de préparation : son de début d’effort, sans « Go » (le bip suffit)', () => {
    const c = transitionCue(tabata(), 0, 1, 10_000, gym());
    expect(c.sound?.event).toBe('workStart');
    expect(c.sound?.id).toBe('double-bip');
    expect(c.voice).toBeNull();
    expect(c.key).toBe('t:10000:1');
  });

  it('effort → récupération : son de récupération, « Récupération »', () => {
    const c = transitionCue(tabata(), 1, 2, 30_000, gym());
    expect(c.sound?.event).toBe('recoverStart');
    expect(c.voice).toBe('recuperation');
  });

  it('dernier effort d’une série : « fin de cycle » passe avant le repos', () => {
    const t = tabata();
    const i = t.phases.findIndex((p) => p.kind === 'rest');
    const c = transitionCue(t, i - 1, i, 0, gym());
    expect(c.sound?.event).toBe('cycleEnd');
    expect(c.voice).toBe('repos');
  });

  it('nouvelle série : son dédié ; dernière série annoncée', () => {
    const t = tabata();
    const rests = t.phases.map((p, i) => (p.kind === 'rest' ? i : -1)).filter((i) => i >= 0);
    const second = transitionCue(t, rests[0]!, rests[0]! + 1, 0, gym());
    expect(second.sound?.event).toBe('newSet');
    expect(second.voice).toBe('effort');
    const third = transitionCue(t, rests[1]!, rests[1]! + 1, 0, gym());
    expect(third.voice).toBe('derniere-serie');
  });

  it('fin du programme : fanfare et « Fin de séance »', () => {
    const t = tabata();
    const c = transitionCue(t, t.phases.length - 1, null, 0, gym());
    expect(c.sound?.event).toBe('programEnd');
    expect(c.voice).toBe('fin-de-seance');
    expect(c.key).toBe('t:0:fin');
  });

  it('minuteur : le signal de fin seul, sans « Fin de séance »', () => {
    const t = compileTimer({ hours: 0, minutes: 1, seconds: 0, prepareSec: 0, repeatCount: 1, restBetweenSec: 0, countdownFrom: 5 });
    const c = transitionCue(t, 0, null, 0, gym());
    expect(c.sound?.event).toBe('programEnd');
    expect(c.voice).toBeNull();
  });

  it('un événement désactivé laisse la place au suivant dans l’ordre de priorité', () => {
    const s = gym();
    s.events.cycleEnd.enabled = false;
    const t = tabata();
    const i = t.phases.findIndex((p) => p.kind === 'rest');
    expect(transitionCue(t, i - 1, i, 0, s).sound?.event).toBe('recoverStart');
    s.events.recoverStart.enabled = false;
    expect(transitionCue(t, i - 1, i, 0, s).sound?.event).toBe('sequenceEnd');
    s.events.sequenceEnd.enabled = false;
    expect(transitionCue(t, i - 1, i, 0, s).sound).toBeNull();
  });

  it('son et annonce choisis pour une séquence', () => {
    const m = exampleInterval();
    m.cycles[0]!.sequences[0] = { ...m.cycles[0]!.sequences[0]!, startSound: 'sifflet', voice: 'transition' };
    const t = compileInterval(m);
    const c = transitionCue(t, 0, 1, 0, { ...gym(), voiceCountdown: false });
    expect(c.sound?.id).toBe('sifflet');
    expect(c.voice).toBe('transition');
    m.cycles[0]!.sequences[0]!.voice = 'aucune';
    expect(transitionCue(compileInterval(m), 0, 1, 0, gym()).voice).toBeNull();
  });

  it('HIIT : « Atelier suivant » à partir du 2e atelier', () => {
    const t = compileHiit(defaultHiit());
    const stations = t.phases.map((p, i) => (p.kind === 'station' ? i : -1)).filter((i) => i >= 0);
    expect(transitionCue(t, stations[0]! - 1, stations[0]!, 0, { ...gym(), voiceCountdown: false }).voice).toBe('effort');
    expect(transitionCue(t, stations[1]! - 1, stations[1]!, 0, gym()).voice).toBe('atelier-suivant');
  });

  it('voix coupée : aucun clip', () => {
    const c = transitionCue(tabata(), 1, 2, 0, { ...gym(), voiceEnabled: false });
    expect(c.voice).toBeNull();
    expect(c.sound).not.toBeNull();
  });
});

describe('décompte des dernières secondes', () => {
  it('3 bips avant la fin d’un effort de 20 s', () => {
    const cues = countdownCues(tabata(), 1, 30_000, gym());
    expect(cues.map((c) => c.at)).toEqual([27_000, 28_000, 29_000]);
    expect(cues.every((c) => c.sound?.event === 'lastSeconds' && c.voice === null)).toBe(true);
  });

  it('préparation : « trois, deux, un » au lieu des bips', () => {
    const cues = countdownCues(tabata(), 0, 10_000, gym());
    expect(cues.map((c) => c.voice)).toEqual(['trois', 'deux', 'un']);
    expect(cues.every((c) => c.sound === null)).toBe(true);
  });

  it('préparation en extérieur (5 s) : 2 bips puis « trois, deux, un »', () => {
    const cues = countdownCues(tabata(), 0, 10_000, defaultProfile('exterieur'));
    expect(cues.map((c) => (c.voice ? c.voice : c.sound?.event))).toEqual(['prepCountdown', 'prepCountdown', 'trois', 'deux', 'un']);
  });

  it('jamais de bip avant le début d’une phase courte', () => {
    const t = compileTimer({ hours: 0, minutes: 0, seconds: 2, prepareSec: 0, repeatCount: 1, restBetweenSec: 0, countdownFrom: 5 });
    expect(countdownCues(t, 0, 2000, gym()).map((c) => c.at)).toEqual([1000]);
  });

  it('le minuteur garde son propre nombre de bips', () => {
    const t = compileTimer({ hours: 0, minutes: 1, seconds: 0, prepareSec: 0, repeatCount: 1, restBetweenSec: 0, countdownFrom: 8 });
    expect(countdownCues(t, 0, 60_000, gym())).toHaveLength(8);
  });


  it('clés différentes après une pause (échéance déplacée)', () => {
    const a = countdownCues(tabata(), 1, 30_000, gym()).map((c) => c.key);
    const b = countdownCues(tabata(), 1, 34_000, gym()).map((c) => c.key);
    expect(a.some((k) => b.indexOf(k) >= 0)).toBe(false);
  });
});

describe('réglages sonores', () => {
  it('ancien réglage « Silencieux » : retour en Gymnase sans perdre les profils modifiés', () => {
    const old = defaultStore();
    old.profiles.exterieur.beepMs = 400;
    const saved = { ...old, active: 'silencieux', profiles: { ...old.profiles, silencieux: {} } };
    vi.stubGlobal('window', { localStorage: { getItem: () => JSON.stringify(saved), setItem: () => undefined } });
    resetSoundStoreCache();
    expect(getSoundStore().active).toBe('gymnase');
    expect(getSoundStore().profiles.exterieur.beepMs).toBe(400);
    vi.unstubAllGlobals();
    resetSoundStoreCache();
  });

  it('les profils d’origine sont valides', () => {
    expect(isSoundStore(JSON.parse(JSON.stringify(defaultStore())))).toBe(true);
  });
  it('une sauvegarde abîmée est refusée', () => {
    const s = defaultStore() as unknown as { profiles: { gymnase: { beepMs: number; events: { workStart: { sound: string } } } } };
    s.profiles.gymnase.beepMs = 9000;
    expect(isSoundStore(s)).toBe(false);
    const t = defaultStore() as unknown as { profiles: { gymnase: { events: { workStart: { sound: string } } } } };
    t.profiles.gymnase.events.workStart.sound = 'inconnu';
    expect(isSoundStore(t)).toBe(false);
    expect(isSoundStore({ v: 1, active: 'plage' })).toBe(false);
  });
});
