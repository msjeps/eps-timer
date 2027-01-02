import { useSyncExternalStore } from 'react';
import { compileProgram } from '../programs/compile';
import { lireVmaLente } from '../programs/parVma';
import { newId } from '../programs/defaults';
import { MODE_ROUTES } from '../programs/labels';
import type { Program, ProgramCategory, ProgramMode } from '../programs/types';
import { KEYS, readJson, remove, writeJson } from '../platform/storage';
import { askPersistentStorage, indexedDbBackend, localStorageBackend } from '../storage/backends';
import { ProgramStore, type LoadReport } from '../storage/programStore';
import { openPreview, startProgram } from './launch';
import { noterOrigine } from './rubriques';
import { currentRoute, navigate } from './router';

/**
 * Lien entre l'interface et « Mes programmes » : la liste enregistrée,
 * l'ouverture d'un programme dans son éditeur, le lancement direct.
 */

export const programStore = new ProgramStore(indexedDbBackend(), localStorageBackend(KEYS.programsMirror), {
  keepRejected: (items) => {
    const previous = readJson<unknown[]>(KEYS.programsRejected) ?? [];
    writeJson(KEYS.programsRejected, previous.concat(items));
  },
});

// Un autre onglet a enregistré : la liste affichée suit.
if (typeof window !== 'undefined') {
  window.addEventListener('storage', (e) => {
    if (e.key === KEYS.programsMirror) void programStore.refresh();
  });
}

let lastReport: LoadReport | null = null;

/** Chargement unique au démarrage de l'appli. */
export function loadPrograms(): Promise<LoadReport> {
  return programStore.load().then((r) => {
    lastReport = r;
    return r;
  });
}

export function loadReport(): LoadReport | null {
  return lastReport;
}

export interface ProgramsView {
  loaded: boolean;
  programs: Program[];
  /** false : IndexedDB ne répond pas, la copie de secours prend le relais. */
  primaryOk: boolean;
}

let view: ProgramsView = { loaded: false, programs: [], primaryOk: true };
programStore.subscribe(() => {
  view = { loaded: programStore.isLoaded(), programs: programStore.list(), primaryOk: programStore.isPrimaryOk() };
});

export function usePrograms(): ProgramsView {
  return useSyncExternalStore(
    (l) => programStore.subscribe(l),
    () => view,
  );
}

// ----------------------------------------------------------------- création, copie

export function createProgram(mode: ProgramMode, data: Program['data'], name: string, category: ProgramCategory): Program {
  const now = new Date().toISOString();
  return { id: newId('p'), schemaVersion: 1, name: name.trim(), category, mode, data, createdAt: now, updatedAt: now } as Program;
}

/** Copie indépendante (nouvel identifiant), par ex. depuis la bibliothèque. */
export function copyProgram(p: Program, name = p.name): Program {
  const now = new Date().toISOString();
  const copy = { ...p, id: newId('p'), name, createdAt: now, updatedAt: now };
  delete copy.favorite;
  return JSON.parse(JSON.stringify(copy)) as Program;
}

/** Enregistre (true) ou signale l'échec (false). Demande au navigateur de garder les données. */
export async function saveProgram(p: Program): Promise<boolean> {
  askPersistentStorage();
  return programStore.put(p);
}

// ----------------------------------------------------------------- éditeurs

/** Programme ouvert dans un éditeur : son identité et l'état enregistré (pour « modifié »). */
export interface EditorLink {
  id: string;
  name: string;
  category: ProgramCategory;
  /** Données telles qu'enregistrées (JSON) : différent du brouillon = modifications non enregistrées. */
  saved: string;
}

const DRAFT_KEYS: Record<ProgramMode, string> = {
  timer: KEYS.timerSettings,
  tabata: KEYS.draftTabata,
  interval: KEYS.draftInterval,
  hiit: KEYS.draftHiit,
  freeflow: KEYS.draftFreeflow,
  emom: KEYS.draftEmom,
  amrap: KEYS.draftAmrap,
  pyramid: KEYS.draftPyramid,
  collectif: KEYS.draftCollectif,
};

const linkKey = (mode: ProgramMode) => `${KEYS.editorLinkPrefix}${mode}`;

export function readLink(mode: ProgramMode): EditorLink | null {
  const l = readJson<EditorLink>(linkKey(mode));
  return l && typeof l.id === 'string' && typeof l.name === 'string' && typeof l.saved === 'string' ? l : null;
}

export function writeLink(mode: ProgramMode, link: EditorLink | null): void {
  if (link) writeJson(linkKey(mode), link);
  else remove(linkKey(mode));
}

/**
 * L'éditeur de ce mode contient-il un réglage qu'on perdrait en ouvrant un
 * autre programme ? (brouillon modifié, pas enregistré). Le minuteur n'a
 * qu'un réglage simple : jamais de question pour lui.
 */
export function editorHasUnsavedWork(mode: ProgramMode): boolean {
  if (mode === 'timer') return false;
  let raw: string | null = null;
  try {
    raw = window.localStorage.getItem(DRAFT_KEYS[mode]);
  } catch {
    return false;
  }
  if (raw === null) return false; // exemple jamais touché
  const link = readLink(mode);
  return !link || link.saved !== raw || !programStore.get(link.id);
}

/**
 * Ouvre un programme dans son éditeur. `linked` : les enregistrements
 * suivants mettront ce programme à jour (Mes programmes) ; sinon c'est un
 * modèle de départ (Bibliothèque).
 */
export function openInEditor(p: Program, linked: boolean): void {
  writeJson(DRAFT_KEYS[p.mode], p.data);
  writeLink(p.mode, linked ? { id: p.id, name: p.name, category: p.category, saved: JSON.stringify(p.data) } : null);
  noterOrigine(MODE_ROUTES[p.mode], currentRoute() === '#/apercu' ? '#/programmes' : currentRoute());
  navigate(MODE_ROUTES[p.mode]);
}

/** VMA la plus lente réglée sur cet appareil (efforts en distance). */
const vmaLenteEnregistree = () => lireVmaLente(readJson(KEYS.vmaLente));

export function startSaved(p: Program, returnTo: string): void {
  startProgram(compileProgram(p, vmaLenteEnregistree()), { title: p.name, returnTo });
}

export function previewSaved(p: Program, returnTo: string): void {
  // « Modifier » dans l'aperçu ouvre ce programme dans son éditeur.
  openPreview(compileProgram(p, vmaLenteEnregistree()), { title: p.name, returnTo }, p);
}
