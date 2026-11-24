import { KEYS, readJson, writeJson } from './storage';

export type Theme = 'sombre' | 'clair';

/** Thème sombre par défaut (cahier des charges), mode clair au choix. */
export function loadTheme(): Theme {
  return readJson<Theme>(KEYS.theme) === 'clair' ? 'clair' : 'sombre';
}

export function applyTheme(theme: Theme): void {
  document.body.classList.toggle('mode-sombre', theme === 'sombre');
  writeJson(KEYS.theme, theme);
}
