import { isIntensity } from '../engine/timeline';
import { isDistance, isPctVma } from './parVma';
import type {
  AmrapModel,
  CollectifModel, EmomModel, PyramidModel, FreeflowModel, HiitModel, IntervalCycle, IntervalModel, Program, ProgramCategory, ProgramMode, Sequence, StepStyle, TabataModel, TimerModel } from './types';

/**
 * Contrôle de FORME des brouillons relus au démarrage (localStorage).
 * Une sauvegarde abîmée ne doit jamais empêcher l'appli de s'ouvrir
 * (LECONS-TECHNIQUES, « Valider les données chargées ») : si la forme est
 * mauvaise, l'éditeur repart de l'exemple par défaut.
 * Les valeurs hors limites (ex. effort à 0 s) restent acceptées : l'éditeur
 * les signale lui-même.
 */

type Obj = Record<string, unknown>;

const isObj = (v: unknown): v is Obj => typeof v === 'object' && v !== null && !Array.isArray(v);
const isNum = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v);
const isStr = (v: unknown): v is string => typeof v === 'string';
const isId = (v: unknown): v is string => isStr(v) && /^[A-Za-z0-9_-]{1,64}$/.test(v);
const nums = (o: Obj, keys: string[]) => keys.every((k) => isNum(o[k]));
const COLOR = /^#[0-9A-Fa-f]{6}$/;
const countUpOk = (o: Obj) => o.countUp === undefined || typeof o.countUp === 'boolean';

function styleOk(o: Obj): boolean {
  return (
    (o.color === undefined || (isStr(o.color) && COLOR.test(o.color))) &&
    (o.startSound === undefined || isStr(o.startSound)) &&
    (o.endSound === undefined || isStr(o.endSound)) &&
    (o.voice === undefined || isStr(o.voice))
  );
}

const SEQ_KINDS = ['work', 'recover', 'rest', 'transition'];
const STEP_KINDS = ['work', 'recover', 'rest', 'transition', 'station'];

export function isTabata(v: unknown): v is TabataModel {
  return isObj(v) && nums(v, ['prepareSec', 'workSec', 'restSec', 'reps', 'sets', 'restBetweenSetsSec']) && countUpOk(v);
}

function isSequence(v: unknown): v is Sequence {
  return (
    isObj(v) && isId(v.id) && isStr(v.name) && SEQ_KINDS.indexOf(v.kind as string) >= 0 && nums(v, ['workSec', 'recoverSec']) && (v.intensity === undefined || isIntensity(v.intensity)) && (v.pctVma === undefined || isPctVma(v.pctVma)) && (v.workM === undefined || isDistance(v.workM)) && styleOk(v)
  );
}

function isCycle(v: unknown): v is IntervalCycle {
  return isObj(v) && isId(v.id) && Array.isArray(v.sequences) && v.sequences.every(isSequence);
}

export function isInterval(v: unknown): v is IntervalModel {
  return (
    isObj(v) &&
    (v.layout === 'repeat' || v.layout === 'distinct') &&
    nums(v, ['prepareSec', 'repeatCount', 'betweenCyclesSec', 'finalRecoverySec']) &&
    Array.isArray(v.cycles) &&
    v.cycles.length > 0 &&
    v.cycles.every(isCycle)
  );
}

export function isHiit(v: unknown): v is HiitModel {
  return (
    isObj(v) &&
    nums(v, ['prepareSec', 'workSec', 'restSec', 'rounds', 'restBetweenRoundsSec']) &&
    (v.finalRecoverySec === undefined || isNum(v.finalRecoverySec)) &&
    countUpOk(v) &&
    Array.isArray(v.stations) &&
    v.stations.every(
      (s) => isObj(s) && isId(s.id) && isStr(s.name) && (s.workSec === undefined || isNum(s.workSec)) && styleOk(s as StepStyle as Obj),
    )
  );
}

export function isFreeflow(v: unknown): v is FreeflowModel {
  return (
    isObj(v) &&
    nums(v, ['prepareSec', 'rounds', 'restBetweenRoundsSec']) &&
    Array.isArray(v.steps) &&
    v.steps.every(
      (s) => isObj(s) && isId(s.id) && isStr(s.name) && STEP_KINDS.indexOf(s.kind as string) >= 0 && isNum(s.durationSec) && styleOk(s),
    )
  );
}

export function isTimer(v: unknown): v is TimerModel {
  return isObj(v) && nums(v, ['hours', 'minutes', 'seconds', 'prepareSec', 'repeatCount', 'restBetweenSec', 'countdownFrom']);
}

export function isEmom(v: unknown): v is EmomModel {
  return (
    isObj(v) &&
    nums(v, ['prepareSec', 'intervalSec', 'rounds', 'workSec', 'countdownFrom']) &&
    countUpOk(v) &&
    Array.isArray(v.exercises) &&
    v.exercises.every((e) => isObj(e) && isId(e.id) && isStr(e.name))
  );
}

export function isCollectif(v: unknown): v is CollectifModel {
  return (
    isObj(v) &&
    nums(v, ['prepareSec', 'periods', 'playSec', 'recoverSec', 'countdownFrom']) &&
    [v.changeSec, v.timeouts, v.timeoutSec, v.technicals, v.technicalSec].every((n) => n === undefined || isNum(n)) &&
    [v.teamA, v.teamB, v.technicalNote].every((n) => n === undefined || isStr(n)) &&
    (v.activity === undefined || v.activity === 'match' || v.activity === 'situation') &&
    (v.rotationOn === undefined || typeof v.rotationOn === 'boolean') &&
    (v.rolesOn === undefined || typeof v.rolesOn === 'boolean') &&
    isStr(v.roleA) &&
    isStr(v.roleB) &&
    Array.isArray(v.rotation) &&
    v.rotation.every((e) => isObj(e) && isId(e.id) && isStr(e.name))
  );
}

export function isAmrap(v: unknown): v is AmrapModel {
  return isObj(v) && nums(v, ['prepareSec', 'durationSec', 'blocks', 'restBetweenSec', 'countdownFrom']) && isStr(v.note) && countUpOk(v);
}

export function isPyramid(v: unknown): v is PyramidModel {
  return (
    isObj(v) &&
    nums(v, ['prepareSec', 'baseSec', 'stepSec', 'levels', 'recoverSec', 'recoverPercent', 'cycles', 'restBetweenCyclesSec', 'countdownFrom']) &&
    countUpOk(v) &&
    (v.shape === 'up' || v.shape === 'down' || v.shape === 'updown') &&
    (v.recoveryMode === 'fixed' || v.recoveryMode === 'equal' || v.recoveryMode === 'ratio') &&
    typeof v.peakTwice === 'boolean'
  );
}

const MODES: Record<ProgramMode, (v: unknown) => boolean> = {
  timer: isTimer,
  tabata: isTabata,
  interval: isInterval,
  hiit: isHiit,
  freeflow: isFreeflow,
  emom: isEmom,
  amrap: isAmrap,
  pyramid: isPyramid,
  collectif: isCollectif,
};

export const CATEGORIES: ProgramCategory[] = ['athletisme', 'laser-run', 'tabata', 'hiit', 'musculation', 'autre'];

/** Longueur maximale d'un nom de programme. */
export const MAX_NAME = 60;

/**
 * Forme d'un programme enregistré ou importé : identifiant sûr (inséré dans
 * l'interface), nom, catégorie et mode connus, données conformes au mode.
 */
export function isProgram(v: unknown): v is Program {
  if (!isObj(v)) return false;
  const check = isStr(v.mode) && Object.prototype.hasOwnProperty.call(MODES, v.mode) ? MODES[v.mode as ProgramMode] : undefined;
  return (
    isId(v.id) &&
    v.schemaVersion === 1 &&
    isStr(v.name) &&
    v.name.trim().length > 0 &&
    v.name.length <= MAX_NAME &&
    CATEGORIES.indexOf(v.category as ProgramCategory) >= 0 &&
    isStr(v.createdAt) &&
    isStr(v.updatedAt) &&
    (v.favorite === undefined || typeof v.favorite === 'boolean') &&
    check !== undefined &&
    check(v.data) === true
  );
}
