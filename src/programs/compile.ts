import type { Timeline } from '../engine/timeline';
import { TimelineBuilder } from './builder';
import {
  LIMITS,
  type AmrapModel,
  type CollectifModel,
  type EmomModel,
  type FreeflowModel,
  type HiitModel,
  type IntervalCycle,
  type IntervalModel,
  type Program,
  type PyramidModel,
  type TabataModel,
  type TimerModel,
} from './types';
import { DIST_MAX, DIST_MIN, dureeEffort, isDistance, PCT_DEFAUT, VMA_LENTE_DEFAUT } from './parVma';

/**
 * Compilateurs : transforment chaque modèle de programme en ligne du temps.
 *
 * Conventions communes :
 * - la préparation est hors cycle (cycle 0) ;
 * - les pauses ENTRE cycles / séries / tours sont hors cycle (cycle 0) : ainsi
 *   « fin de cycle » sonne à la fin du dernier effort, et « nouveau cycle » au
 *   début du suivant. Leur `groupStart` pointe sur le cycle qui vient de finir
 *   (« Recommencer la série » pendant la pause refait ce cycle) ;
 * - une durée de 0 s supprime la phase.
 */

export class ProgramValidationError extends Error {
  constructor(readonly errors: string[]) {
    super(errors.join(' '));
    this.name = 'ProgramValidationError';
  }
}

// ----------------------------------------------------------------- validation

function isInt(n: unknown): n is number {
  return typeof n === 'number' && Number.isInteger(n);
}

function checkDuration(errors: string[], label: string, sec: number, allowZero: boolean): void {
  if (!isInt(sec) || sec < 0) {
    errors.push(`${label} : durée invalide.`);
  } else if (sec === 0 && !allowZero) {
    errors.push(`${label} : la durée doit être d'au moins ${LIMITS.minPhaseSec} s.`);
  } else if (sec > LIMITS.maxPhaseSec) {
    errors.push(`${label} : durée limitée à ${LIMITS.maxPhaseSec / 60} min.`);
  }
}

function checkCount(errors: string[], label: string, n: number, min: number, max: number): void {
  if (!isInt(n) || n < min || n > max) errors.push(`${label} : entre ${min} et ${max}.`);
}

function checkItems(errors: string[], label: string, count: number): void {
  if (count < 1) errors.push(`${label} : au moins un élément.`);
  if (count > LIMITS.maxItems) errors.push(`${label} : ${LIMITS.maxItems} au maximum.`);
}

export function validateTimer(m: TimerModel): string[] {
  const e: string[] = [];
  const total = m.hours * 3600 + m.minutes * 60 + m.seconds;
  if (![m.hours, m.minutes, m.seconds].every((v) => isInt(v) && v >= 0) || m.minutes > 59 || m.seconds > 59) {
    e.push('Minuteur : heures, minutes ou secondes invalides.');
  } else if (total < 1) {
    e.push("Minuteur : la durée doit être d'au moins 1 s.");
  } else if (total > LIMITS.maxTimerSec) {
    e.push('Minuteur : 6 h au maximum.');
  }
  checkDuration(e, 'Préparation', m.prepareSec, true);
  checkCount(e, 'Répétitions', m.repeatCount, 1, LIMITS.maxTimerRepeat);
  checkDuration(e, 'Repos entre répétitions', m.restBetweenSec, true);
  checkCount(e, 'Bips de fin', m.countdownFrom, 0, LIMITS.maxCountdown);
  return e;
}

export function validateTabata(m: TabataModel): string[] {
  const e: string[] = [];
  checkDuration(e, 'Préparation', m.prepareSec, true);
  checkDuration(e, 'Effort', m.workSec, false);
  checkDuration(e, 'Récupération', m.restSec, true);
  checkCount(e, 'Répétitions', m.reps, 1, LIMITS.maxItems);
  checkCount(e, 'Séries', m.sets, LIMITS.minCycles, LIMITS.maxCycles);
  checkDuration(e, 'Récupération entre séries', m.restBetweenSetsSec, true);
  return e;
}

function validateCycle(e: string[], cycle: IntervalCycle, label: string): void {
  checkItems(e, `${label} – répétitions`, cycle.sequences.length);
  cycle.sequences.forEach((s, i) => {
    const name = `${label}, répétition ${i + 1}`;
    if (s.kind === 'work' && s.workM !== undefined) {
      if (!isDistance(s.workM)) e.push(`${name} : la distance va de ${DIST_MIN} à ${DIST_MAX} m.`);
    } else if (s.workSec === 0) e.push(`${name} : réglez la durée de l’effort pour démarrer.`);
    else checkDuration(e, `${name} (effort)`, s.workSec, false);
    checkDuration(e, `${name} (récupération)`, s.recoverSec, true);
  });
}

export function validateInterval(m: IntervalModel): string[] {
  const e: string[] = [];
  checkDuration(e, 'Préparation', m.prepareSec, true);
  if (m.layout === 'repeat') {
    checkCount(e, 'Nombre de séries', m.repeatCount, LIMITS.minCycles, LIMITS.maxCycles);
    const first = m.cycles[0];
    if (!first) e.push('Il faut une série.');
    else validateCycle(e, first, 'Série');
  } else {
    checkCount(e, 'Nombre de séries', m.cycles.length, LIMITS.minCycles, LIMITS.maxCycles);
    m.cycles.forEach((c, i) => validateCycle(e, c, `Série ${i + 1}`));
  }
  checkDuration(e, 'Pause entre les séries', m.betweenCyclesSec, true);
  checkDuration(e, 'Récupération finale', m.finalRecoverySec, true);
  return e;
}

export function validateHiit(m: HiitModel): string[] {
  const e: string[] = [];
  checkDuration(e, 'Préparation', m.prepareSec, true);
  checkItems(e, 'Ateliers', m.stations.length);
  const usesCommon = m.stations.some((s) => s.workSec === undefined);
  if (usesCommon) checkDuration(e, 'Durée de travail', m.workSec, false);
  m.stations.forEach((s, i) => {
    if (s.workSec !== undefined) checkDuration(e, `Atelier ${i + 1}`, s.workSec, false);
  });
  checkDuration(e, 'Récupération entre ateliers', m.restSec, true);
  checkCount(e, 'Tours', m.rounds, LIMITS.minCycles, LIMITS.maxCycles);
  checkDuration(e, 'Pause entre tours', m.restBetweenRoundsSec, true);
  if (m.finalRecoverySec !== undefined) checkDuration(e, 'Récupération finale', m.finalRecoverySec, true);
  return e;
}

export function validateFreeflow(m: FreeflowModel): string[] {
  const e: string[] = [];
  checkDuration(e, 'Préparation', m.prepareSec, true);
  checkItems(e, 'Étapes', m.steps.length);
  m.steps.forEach((s, i) => checkDuration(e, `Étape ${i + 1}`, s.durationSec, false));
  checkCount(e, 'Passages', m.rounds, LIMITS.minCycles, LIMITS.maxCycles);
  checkDuration(e, 'Pause entre passages', m.restBetweenRoundsSec, true);
  return e;
}

export function validateEmom(m: EmomModel): string[] {
  const e: string[] = [];
  checkDuration(e, 'Préparation', m.prepareSec, true);
  checkDuration(e, 'Durée d’un intervalle', m.intervalSec, false);
  checkCount(e, 'Nombre d’intervalles', m.rounds, 1, LIMITS.maxEmomRounds);
  if (!isInt(m.workSec) || m.workSec < 0) e.push('Temps de travail : durée invalide.');
  else if (m.workSec > m.intervalSec) e.push('Temps de travail : au plus la durée de l’intervalle.');
  if (m.exercises.length > LIMITS.maxEmomExercises) e.push(`Exercices : ${LIMITS.maxEmomExercises} au maximum.`);
  checkCount(e, 'Bips de fin', m.countdownFrom, 0, LIMITS.maxCountdown);
  return e;
}

/** Durées d'effort de la pyramide, dans l'ordre de la séance (une pyramide). */
export function pyramidWorkSteps(m: PyramidModel): number[] {
  const up: number[] = [];
  for (let i = 0; i < m.levels; i++) up.push(m.baseSec + i * m.stepSec);
  if (m.shape === 'up') return up;
  if (m.shape === 'down') return up.slice().reverse();
  const down = up.slice().reverse();
  // Montante puis descendante : le sommet est joué une fois, ou deux fois de suite.
  return up.concat(m.peakTwice ? down : down.slice(1));
}

/** Récupération qui suit un effort de `workSec`, selon la règle choisie. */
export function pyramidRecovery(m: PyramidModel, workSec: number): number {
  if (m.recoveryMode === 'equal') return workSec;
  if (m.recoveryMode === 'ratio') return Math.round((workSec * m.recoverPercent) / 100);
  return m.recoverSec;
}

export function validatePyramid(m: PyramidModel): string[] {
  const e: string[] = [];
  checkDuration(e, 'Préparation', m.prepareSec, true);
  checkDuration(e, 'Effort de départ', m.baseSec, false);
  checkCount(e, 'Nombre de paliers', m.levels, 1, LIMITS.maxPyramidLevels);
  checkDuration(e, 'Ajout à chaque palier', m.stepSec, m.levels <= 1);
  if (e.length === 0) {
    const steps = pyramidWorkSteps(m);
    if (steps.length > LIMITS.maxItems) e.push(`Efforts par pyramide : ${LIMITS.maxItems} au maximum (réduis le nombre de paliers).`);
    else if (Math.max(...steps) > LIMITS.maxPhaseSec) e.push(`Effort du sommet : durée limitée à ${LIMITS.maxPhaseSec / 60} min.`);
  }
  if (m.recoveryMode === 'fixed') checkDuration(e, 'Récupération', m.recoverSec, true);
  if (m.recoveryMode === 'ratio') checkCount(e, 'Part de récupération (%)', m.recoverPercent, 10, 200);
  checkCount(e, 'Nombre de pyramides', m.cycles, LIMITS.minCycles, LIMITS.maxCycles);
  checkDuration(e, 'Pause entre les pyramides', m.restBetweenCyclesSec, true);
  checkCount(e, 'Bips de fin', m.countdownFrom, 0, LIMITS.maxCountdown);
  return e;
}

/** Pause entre deux périodes, ancien « Changement » compris. */
export function pauseSec(m: CollectifModel): number {
  return m.recoverSec + (m.changeSec ?? 0);
}

/** Noms des deux équipes, avec le nom par défaut s'ils sont vides. */
export function teamNames(m: CollectifModel): [string, string] {
  return [(m.teamA ?? '').trim() || 'Équipe 1', (m.teamB ?? '').trim() || 'Équipe 2'];
}

export function validateCollectif(m: CollectifModel): string[] {
  const e: string[] = [];
  checkDuration(e, 'Préparation', m.prepareSec, true);
  checkCount(e, 'Nombre de périodes', m.periods, 1, LIMITS.maxCollectifPeriods);
  if (m.playSec === 0) e.push('Réglez la durée de jeu pour démarrer.');
  else checkDuration(e, 'Durée de jeu d’une période', m.playSec, false);
  checkDuration(e, 'Pause entre les périodes', pauseSec(m), true);
  checkCount(e, 'Temps morts par équipe', m.timeouts ?? 0, 0, LIMITS.maxTimeouts);
  if ((m.timeouts ?? 0) > 0) {
    if (!m.timeoutSec) e.push('Réglez la durée du temps mort.');
    else checkDuration(e, 'Durée du temps mort', m.timeoutSec, false);
  }
  checkCount(e, 'Temps morts techniques', m.technicals ?? 0, 0, LIMITS.maxTimeouts);
  if ((m.technicals ?? 0) > 0) {
    if (!m.technicalSec) e.push('Réglez la durée du temps mort technique.');
    else checkDuration(e, 'Durée du temps mort technique', m.technicalSec, false);
  }
  if ((m.technicalNote ?? '').length > LIMITS.maxTechnicalNote) e.push(`Repère du temps mort technique : ${LIMITS.maxTechnicalNote} caractères au maximum.`);
  if (teamNames(m).some((n) => n.length > LIMITS.maxTeamName)) e.push(`Noms d’équipe : ${LIMITS.maxTeamName} caractères au maximum.`);
  if (m.rotation.length > LIMITS.maxRotation) e.push(`Noms qui défilent : ${LIMITS.maxRotation} au maximum.`);
  if (m.roleA.length > LIMITS.maxRoleLength || m.roleB.length > LIMITS.maxRoleLength) e.push(`Rôles : ${LIMITS.maxRoleLength} caractères au maximum.`);
  checkCount(e, 'Bips de fin', m.countdownFrom, 0, LIMITS.maxCountdown);
  return e;
}

export function validateAmrap(m: AmrapModel): string[] {
  const e: string[] = [];
  checkDuration(e, 'Préparation', m.prepareSec, true);
  checkDuration(e, 'Durée du bloc', m.durationSec, false);
  checkCount(e, 'Nombre de blocs', m.blocks, LIMITS.minCycles, LIMITS.maxCycles);
  checkDuration(e, 'Repos entre les blocs', m.restBetweenSec, true);
  if (typeof m.note !== 'string' || m.note.length > LIMITS.maxNoteLength) e.push(`Consigne : ${LIMITS.maxNoteLength} caractères au maximum.`);
  checkCount(e, 'Bips de fin', m.countdownFrom, 0, LIMITS.maxCountdown);
  return e;
}

function ensureValid(errors: string[]): void {
  if (errors.length > 0) throw new ProgramValidationError(errors);
}

// ----------------------------------------------------------------- compilateurs

export function compileTimer(m: TimerModel, name = 'Minuteur'): Timeline {
  ensureValid(validateTimer(m));
  const b = new TimelineBuilder(name, { group: 'Série', item: 'Répétition' });
  b.add('prepare', undefined, m.prepareSec);
  const duration = m.hours * 3600 + m.minutes * 60 + m.seconds;
  let lastStart = 0;
  for (let i = 1; i <= m.repeatCount; i++) {
    lastStart = b.nextIndex;
    const pos = { cycle: 1, cycleCount: 1, rep: i, repCount: m.repeatCount };
    b.add('work', 'Minuteur', duration, { ...pos, countdownFrom: m.countdownFrom });
    if (i < m.repeatCount) b.add('rest', 'Repos', m.restBetweenSec, { ...pos, groupStart: lastStart });
  }
  return { ...b.build(), plainEnd: true };
}

export function compileTabata(m: TabataModel, name = 'Tabata'): Timeline {
  ensureValid(validateTabata(m));
  const b = new TimelineBuilder(name, { group: 'Série', item: 'Répétition' });
  b.add('prepare', undefined, m.prepareSec);
  for (let s = 1; s <= m.sets; s++) {
    const setStart = b.nextIndex;
    for (let r = 1; r <= m.reps; r++) {
      const pos = { cycle: s, cycleCount: m.sets, rep: r, repCount: m.reps, groupStart: setStart };
      b.add('work', 'Effort', m.workSec, { ...pos, ...(m.countUp ? { countUp: true } : {}) });
      if (r < m.reps) b.add('recover', 'Récupération', m.restSec, pos);
    }
    if (s < m.sets) {
      b.add('rest', 'Récupération entre séries', m.restBetweenSetsSec, {
        cycleCount: m.sets,
        repCount: m.reps,
        groupStart: setStart,
      });
    }
  }
  return { ...b.build(), showElapsed: true };
}

export function compileInterval(m: IntervalModel, name = 'Fractionné', vmaLente = VMA_LENTE_DEFAUT): Timeline {
  ensureValid(validateInterval(m));
  const first = m.cycles[0];
  const cycles: IntervalCycle[] =
    m.layout === 'repeat' && first ? Array.from({ length: m.repeatCount }, () => first) : m.cycles;
  const b = new TimelineBuilder(name, { group: 'Série', item: 'Répétition' });
  b.add('prepare', undefined, m.prepareSec);
  cycles.forEach((cycle, ci) => {
    const c = ci + 1;
    const cycleStart = b.nextIndex;
    const count = cycle.sequences.length;
    cycle.sequences.forEach((seq, si) => {
      const pos = { cycle: c, cycleCount: cycles.length, rep: si + 1, repCount: count, groupStart: cycleStart };
      const style = {
        ...(seq.color !== undefined ? { color: seq.color } : {}),
        ...(seq.startSound !== undefined ? { startSound: seq.startSound } : {}),
        ...(seq.endSound !== undefined ? { endSound: seq.endSound } : {}),
        ...(seq.voice !== undefined ? { voice: seq.voice } : {}),
        ...(seq.intensity !== undefined ? { intensity: seq.intensity } : {}),
        ...(seq.pctVma !== undefined && seq.kind === 'work' ? { pctVma: seq.pctVma } : {}),
        // En distance, le chrono monte : chacun le compare à son temps.
        ...(seq.workM !== undefined && seq.kind === 'work' ? { distanceM: seq.workM, pctVma: seq.pctVma ?? PCT_DEFAUT, countUp: true } : {}),
      };
      b.add(seq.kind, seq.name, dureeEffort(seq, vmaLente), { ...pos, ...style });
      // En fin de série, la pause remplace la récupération ; après le tout dernier effort, rien.
      const endOfSeries = si === count - 1;
      if (!endOfSeries || (c < cycles.length && m.betweenCyclesSec === 0)) b.add('recover', 'Récupération', seq.recoverSec, pos);
    });
    if (c < cycles.length) {
      b.add('rest', 'Pause entre les séries', m.betweenCyclesSec, { cycleCount: cycles.length, groupStart: cycleStart });
    }
  });
  b.add('cooldown', undefined, m.finalRecoverySec);
  return b.build();
}

export function compileHiit(m: HiitModel, name = 'HIIT'): Timeline {
  ensureValid(validateHiit(m));
  const b = new TimelineBuilder(name, { group: 'Tour', item: 'Atelier' });
  b.add('prepare', undefined, m.prepareSec);
  const n = m.stations.length;
  for (let r = 1; r <= m.rounds; r++) {
    const roundStart = b.nextIndex;
    m.stations.forEach((st, i) => {
      const pos = { cycle: r, cycleCount: m.rounds, rep: i + 1, repCount: n, groupStart: roundStart };
      const style = {
        ...(st.color !== undefined ? { color: st.color } : {}),
        ...(st.startSound !== undefined ? { startSound: st.startSound } : {}),
        ...(st.endSound !== undefined ? { endSound: st.endSound } : {}),
        ...(st.voice !== undefined ? { voice: st.voice } : {}),
      };
      b.add('station', st.name || `Atelier ${i + 1}`, st.workSec ?? m.workSec, { ...pos, ...style, ...(m.countUp ? { countUp: true } : {}) });
      if (i < n - 1) b.add('recover', 'Récupération', m.restSec, pos);
    });
    if (r < m.rounds) {
      b.add('rest', 'Pause entre les tours', m.restBetweenRoundsSec, {
        cycleCount: m.rounds,
        repCount: n,
        groupStart: roundStart,
      });
    }
  }
  b.add('cooldown', undefined, m.finalRecoverySec ?? 0);
  return { ...b.build(), showElapsed: true };
}

export function compileFreeflow(m: FreeflowModel, name = 'Enchaînement libre'): Timeline {
  ensureValid(validateFreeflow(m));
  const b = new TimelineBuilder(name, { group: 'Passage', item: 'Étape' });
  b.add('prepare', undefined, m.prepareSec);
  const n = m.steps.length;
  for (let r = 1; r <= m.rounds; r++) {
    const roundStart = b.nextIndex;
    m.steps.forEach((st, i) => {
      const style = {
        ...(st.color !== undefined ? { color: st.color } : {}),
        ...(st.startSound !== undefined ? { startSound: st.startSound } : {}),
        ...(st.endSound !== undefined ? { endSound: st.endSound } : {}),
        ...(st.voice !== undefined ? { voice: st.voice } : {}),
      };
      b.add(st.kind, st.name, st.durationSec, {
        cycle: r,
        cycleCount: m.rounds,
        rep: i + 1,
        repCount: n,
        groupStart: roundStart,
        ...style,
      });
    });
    if (r < m.rounds) {
      b.add('rest', 'Pause entre passages', m.restBetweenRoundsSec, { cycleCount: m.rounds, groupStart: roundStart });
    }
  }
  return b.build();
}

export function compileEmom(m: EmomModel, name = 'EMOM'): Timeline {
  ensureValid(validateEmom(m));
  const b = new TimelineBuilder(name, { group: 'Série', item: m.intervalSec === 60 ? 'Minute' : 'Intervalle' });
  b.add('prepare', undefined, m.prepareSec);
  // Une ligne sans nom garde sa place : la suite ne se décale pas.
  const names = m.exercises.map((x) => x.name.trim());
  const named = names.some((n) => n !== '');
  const unit = m.intervalSec === 60 ? 'Minute' : 'Intervalle';
  const work = m.workSec > 0 && m.workSec < m.intervalSec ? m.workSec : m.intervalSec;
  for (let i = 1; i <= m.rounds; i++) {
    const start = b.nextIndex;
    const label = (named && names[(i - 1) % names.length]) || `${unit} ${i}`;
    const pos = { cycle: 1, cycleCount: 1, rep: i, repCount: m.rounds, groupStart: start };
    // Les bips des dernières secondes sonnent à la fin de CHAQUE intervalle : c'est le signal du suivant.
    const lastOfInterval = work === m.intervalSec;
    b.add('work', label, work, { ...pos, ...(m.countUp ? { countUp: true } : {}), ...(lastOfInterval ? { countdownFrom: m.countdownFrom } : {}) });
    if (!lastOfInterval) b.add('recover', 'Repos', m.intervalSec - work, { ...pos, countdownFrom: m.countdownFrom });
  }
  return { ...b.build(), showElapsed: true };
}

/** Rotations activées ? Les anciens programmes (sans le réglage) les activent s'ils ont des noms. */
export function rotationEnabled(m: CollectifModel): boolean {
  return m.rotationOn ?? m.rotation.some((x) => x.name.trim() !== '');
}

/** Rôles activés ? Les anciens programmes (sans le réglage) les activent si les deux sont remplis. */
export function rolesEnabled(m: CollectifModel): boolean {
  return m.rolesOn ?? (m.roleA.trim() !== '' && m.roleB.trim() !== '');
}

export function compileCollectif(m: CollectifModel, name = 'Séance collective'): Timeline {
  ensureValid(validateCollectif(m));
  const situation = m.activity === 'situation';
  const item = situation ? 'Situation' : 'Période';
  const playLabel = situation ? 'Temps de situation' : 'Temps de match';
  const b = new TimelineBuilder(name, { group: 'Série', item, restart: situation ? 'la situation' : 'la période' });
  b.add('prepare', undefined, m.prepareSec);
  const all = rotationEnabled(m) ? m.rotation.map((x) => x.name.trim()) : [];
  const rot = all.some((n) => n !== '') ? all : []; // un nom vide garde sa place
  const a = m.roleA.trim();
  const c = m.roleB.trim();
  const [t1, t2] = teamNames(m);
  const roles = rolesEnabled(m) && a !== '' && c !== '';
  const nameOf = (p: number) => (rot.length > 0 ? (rot[(p - 1) % rot.length] as string) : '');
  /** Rôles de la période p : ils s'inversent à chaque période. */
  const roleNote = (p: number) => (!roles ? '' : p % 2 === 1 ? `${t1} : ${a} · ${t2} : ${c}` : `${t1} : ${c} · ${t2} : ${a}`);
  const join = (...parts: string[]) => parts.filter((s) => s !== '').join(' — ');
  const countdownFrom = m.countdownFrom;
  for (let p = 1; p <= m.periods; p++) {
    const start = b.nextIndex;
    const pos = { cycle: 1, cycleCount: 1, rep: p, repCount: m.periods, groupStart: start };
    const nextName = p < m.periods ? nameOf(p + 1) : '';
    const note = join(roleNote(p), nextName !== '' ? `Ensuite : ${nextName}` : '');
    b.add('work', nameOf(p) || playLabel, m.playSec, { ...pos, countdownFrom, note, kindLabel: playLabel });
    if (p < m.periods) {
      const upcoming = join(nameOf(p + 1) !== '' ? `Ensuite : ${nameOf(p + 1)}` : '', roleNote(p + 1));
      const between = { cycleCount: 1, groupStart: start, countdownFrom, note: upcoming };
      b.add('recover', 'Pause', pauseSec(m), { ...between, kindLabel: 'Pause' });
    }
  }
  const tl: Timeline = { ...b.build(), noVoice: true };
  const parPeriode = m.timeouts ?? 0;
  const techniques = m.technicals ?? 0;
  if (parPeriode === 0 && techniques === 0) return tl;
  const technique = techniques > 0 ? { parPeriode: techniques, dureeMs: (m.technicalSec ?? 0) * 1000, repere: (m.technicalNote ?? '').trim() } : undefined;
  return { ...tl, tempsMorts: { parPeriode, dureeMs: (m.timeoutSec ?? 0) * 1000, equipes: [t1, t2], ...(technique ? { technique } : {}) } };
}

function pyramidLabel(sec: number): string {
  const min = Math.floor(sec / 60);
  const s = sec % 60;
  if (min === 0) return `${s} s`;
  return s === 0 ? `${min} min` : `${min} min ${String(s).padStart(2, '0')}`;
}

export function compilePyramid(m: PyramidModel, name = 'Pyramidal'): Timeline {
  ensureValid(validatePyramid(m));
  const steps = pyramidWorkSteps(m);
  const b = new TimelineBuilder(name, { group: 'Pyramide', item: 'Palier', restart: 'la pyramide' });
  b.add('prepare', undefined, m.prepareSec);
  for (let c = 1; c <= m.cycles; c++) {
    const start = b.nextIndex;
    steps.forEach((work, i) => {
      const pos = { cycle: c, cycleCount: m.cycles, rep: i + 1, repCount: steps.length, groupStart: start };
      b.add('work', `Effort ${pyramidLabel(work)}`, work, { ...pos, countdownFrom: m.countdownFrom, ...(m.countUp ? { countUp: true } : {}) });
      // Après le dernier effort d'une pyramide, la pause entre pyramides remplace la récupération ; après le tout dernier, rien.
      const lastOfPyramid = i === steps.length - 1;
      if (!lastOfPyramid || (c < m.cycles && m.restBetweenCyclesSec === 0)) b.add('recover', 'Récupération', pyramidRecovery(m, work), pos);
    });
    if (c < m.cycles) b.add('rest', 'Pause entre les pyramides', m.restBetweenCyclesSec, { cycleCount: m.cycles, groupStart: start });
  }
  return { ...b.build(), showElapsed: true };
}

export function compileAmrap(m: AmrapModel, name = 'AMRAP'): Timeline {
  ensureValid(validateAmrap(m));
  const b = new TimelineBuilder(name, { group: 'Bloc', item: 'Tour' }, { label: 'Tours', unit: 'tour' });
  b.add('prepare', undefined, m.prepareSec);
  for (let k = 1; k <= m.blocks; k++) {
    const start = b.nextIndex;
    b.add('work', m.blocks > 1 ? `AMRAP, bloc ${k}` : 'AMRAP', m.durationSec, {
      cycle: k,
      cycleCount: m.blocks,
      groupStart: start,
      countdownFrom: m.countdownFrom,
      note: m.note,
      ...(m.countUp ? { countUp: true } : {}),
    });
    if (k < m.blocks) b.add('rest', 'Repos entre les blocs', m.restBetweenSec, { cycleCount: m.blocks, groupStart: start });
  }
  return { ...b.build(), showElapsed: true };
}

/** Compile n'importe quel programme enregistré. */
export function compileProgram(p: Program, vmaLente?: number): Timeline {
  switch (p.mode) {
    case 'timer':
      return compileTimer(p.data, p.name);
    case 'tabata':
      return compileTabata(p.data, p.name);
    case 'interval':
      return compileInterval(p.data, p.name, vmaLente);
    case 'hiit':
      return compileHiit(p.data, p.name);
    case 'freeflow':
      return compileFreeflow(p.data, p.name);
    case 'emom':
      return compileEmom(p.data, p.name);
    case 'amrap':
      return compileAmrap(p.data, p.name);
    case 'pyramid':
      return compilePyramid(p.data, p.name);
    case 'collectif':
      return compileCollectif(p.data, p.name);
  }
}

/** Erreurs de validation d'un programme (liste vide = valide). */
export function validateProgram(p: Program): string[] {
  switch (p.mode) {
    case 'timer':
      return validateTimer(p.data);
    case 'tabata':
      return validateTabata(p.data);
    case 'interval':
      return validateInterval(p.data);
    case 'hiit':
      return validateHiit(p.data);
    case 'freeflow':
      return validateFreeflow(p.data);
    case 'emom':
      return validateEmom(p.data);
    case 'amrap':
      return validateAmrap(p.data);
    case 'pyramid':
      return validatePyramid(p.data);
    case 'collectif':
      return validateCollectif(p.data);
  }
}
