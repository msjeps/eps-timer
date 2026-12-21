import type { ProgramCategory, ProgramMode } from './types';

/** Noms affichés des catégories et des modes. */
export const CATEGORY_LABELS: Record<ProgramCategory, string> = {
  athletisme: 'Athlétisme',
  'laser-run': 'Laser Run',
  tabata: 'Tabata',
  hiit: 'HIIT / circuit',
  musculation: 'Musculation',
  autre: 'Autre',
};

export const MODE_LABELS: Record<ProgramMode, string> = {
  timer: 'Minuteur',
  tabata: 'Tabata',
  interval: 'Fractionné',
  hiit: 'HIIT / circuit',
  freeflow: 'Enchaînement libre',
  emom: 'EMOM',
  amrap: 'AMRAP',
  pyramid: 'Pyramidal',
  collectif: 'Séance collective',
};

/** Catégorie proposée par défaut quand on enregistre depuis un mode. */
export const DEFAULT_CATEGORY: Record<ProgramMode, ProgramCategory> = {
  timer: 'autre',
  tabata: 'tabata',
  interval: 'athletisme',
  hiit: 'hiit',
  freeflow: 'autre',
  emom: 'hiit',
  amrap: 'hiit',
  pyramid: 'hiit',
  collectif: 'autre',
};

/** Écran d'édition de chaque mode. */
export const MODE_ROUTES: Record<ProgramMode, string> = {
  timer: '#/minuteur',
  tabata: '#/tabata',
  interval: '#/fractionne',
  hiit: '#/hiit',
  freeflow: '#/libre',
  emom: '#/emom',
  amrap: '#/amrap',
  pyramid: '#/pyramidal',
  collectif: '#/collectif',
};
