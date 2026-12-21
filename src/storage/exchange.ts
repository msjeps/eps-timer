import { newId } from '../programs/defaults';
import { isProgram, MAX_NAME } from '../programs/shape';
import type { Program } from '../programs/types';

/**
 * Échange de programmes entre tablettes : fichier JSON exporté, puis importé
 * sur l'autre appareil (Drive, mail, Bluetooth, clé USB…).
 * Règle d'import : on n'écrase JAMAIS un programme existant sans le dire.
 * - même identifiant et même contenu : « déjà présent », rien ne change ;
 * - même identifiant mais contenu différent : ajouté comme copie « (importé) ».
 */

export const EXPORT_TYPE = 'EPS TIMER programmes';
export const EXPORT_VERSION = 1;
/** Garde-fou : un fichier de programmes pèse quelques Ko. */
export const MAX_IMPORT_BYTES = 2 * 1024 * 1024;

/**
 * Nombre maximal de programmes après un import : au-delà, « Mes programmes »
 * deviendrait lent sur les tablettes. Largement au-dessus d'un usage réel.
 */
export const MAX_PROGRAMS = 300;
const TOO_MANY = `Trop de programmes : ${MAX_PROGRAMS} au maximum par appareil. Rien n’a été importé.`;

export interface ExportFile {
  type: typeof EXPORT_TYPE;
  version: typeof EXPORT_VERSION;
  exportedAt: string;
  programs: Program[];
}

const pad = (n: number) => (n < 10 ? `0${n}` : String(n));

/** Partie lisible d'un nom de fichier : lettres sans accents, chiffres et tirets. */
export function fileSafe(text: string): string {
  const plain = text
    .normalize('NFKD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^A-Za-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
  return plain.slice(0, 40) || 'programme';
}

/**
 * Nom de tout fichier exporté (un seul endroit, convention du workspace) :
 * EPS-TIMER_<objet>_jj-mm-aaaa_HHhMM.json — date ET heure, jamais de « : ».
 */
export function exportFileName(subject: string, date: Date, extension = 'json'): string {
  const d = `${pad(date.getDate())}-${pad(date.getMonth() + 1)}-${date.getFullYear()}`;
  const t = `${pad(date.getHours())}h${pad(date.getMinutes())}`;
  return `EPS-TIMER_${fileSafe(subject)}_${d}_${t}.${extension}`;
}

export function buildExport(programs: Program[], date: Date): string {
  const file: ExportFile = { type: EXPORT_TYPE, version: EXPORT_VERSION, exportedAt: date.toISOString(), programs };
  return JSON.stringify(file, null, 2);
}

export interface ImportPlan {
  /** Programmes à ajouter (déjà renommés / ré-identifiés si besoin). */
  toAdd: Program[];
  /** Noms des programmes déjà présents à l'identique. */
  alreadyThere: string[];
  /** Nombre d'entrées illisibles écartées. */
  invalid: number;
}

export class ImportError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'ImportError';
  }
}

export const TOO_BIG = 'Fichier trop gros : ce n’est pas un fichier de programmes EPS TIMER.';

/** Lit le texte d'un fichier : export EPS TIMER, liste de programmes ou programme seul. */
export function readImportText(text: string): unknown[] {
  if (text.length > MAX_IMPORT_BYTES) throw new ImportError(TOO_BIG);
  let data: unknown;
  try {
    data = JSON.parse(text.replace(/^﻿/, ''));
  } catch {
    throw new ImportError('Fichier illisible : ce n’est pas un fichier JSON.');
  }
  if (Array.isArray(data)) return data;
  if (typeof data === 'object' && data !== null) {
    const o = data as Record<string, unknown>;
    if (Array.isArray(o.programs)) {
      if (typeof o.version === 'number' && o.version > EXPORT_VERSION) {
        throw new ImportError('Ce fichier vient d’une version plus récente d’EPS TIMER : mettez l’appli à jour.');
      }
      return o.programs;
    }
    if ('mode' in o && 'data' in o) return [o];
  }
  throw new ImportError('Ce fichier ne contient pas de programmes EPS TIMER.');
}

const sameContent = (a: Program, b: Program) =>
  a.mode === b.mode && a.name === b.name && a.category === b.category && JSON.stringify(a.data) === JSON.stringify(b.data);

function copyName(name: string): string {
  const suffix = ' (importé)';
  return name.slice(0, MAX_NAME - suffix.length) + suffix;
}

/** Décide quoi ajouter, sans rien modifier (le résultat est montré avant d'être appliqué). */
export function planImport(entries: unknown[], existing: Program[], now: Date): ImportPlan {
  if (entries.length > MAX_PROGRAMS) throw new ImportError(TOO_MANY);
  const plan: ImportPlan = { toAdd: [], alreadyThere: [], invalid: 0 };
  const byId: Record<string, Program> = {};
  existing.forEach((p) => {
    byId[p.id] = p;
  });
  const stamp = now.toISOString();
  for (const entry of entries) {
    if (!isProgram(entry)) {
      plan.invalid += 1;
      continue;
    }
    const current = byId[entry.id];
    if (current && sameContent(current, entry)) {
      plan.alreadyThere.push(entry.name);
      continue;
    }
    const program: Program = current
      ? { ...entry, id: newId('p'), name: copyName(entry.name), updatedAt: stamp }
      : { ...entry };
    byId[program.id] = program;
    plan.toAdd.push(program);
  }
  if (plan.toAdd.length > 0 && existing.length + plan.toAdd.length > MAX_PROGRAMS) throw new ImportError(TOO_MANY);
  return plan;
}
