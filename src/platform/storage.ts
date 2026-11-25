/**
 * Accès sûr à localStorage : ne lève jamais d'exception (navigation privée,
 * quota plein, WebView restreinte). Les programmes iront dans IndexedDB en
 * phase 5 ; ici on ne garde que de petits réglages et la séance en cours.
 */

export const KEYS = {
  theme: 'epstimer_theme',
  session: 'epstimer_session',
  timerSettings: 'epstimer_timer_settings',
  soundOn: 'epstimer_sound_on',
  soundSettings: 'epstimer_sound_settings',
  draftTabata: 'epstimer_draft_tabata',
  draftInterval: 'epstimer_draft_interval',
  draftHiit: 'epstimer_draft_hiit',
  draftFreeflow: 'epstimer_draft_freeflow',
} as const;

export function readJson<T>(key: string): T | null {
  try {
    const raw = window.localStorage.getItem(key);
    return raw === null ? null : (JSON.parse(raw) as T);
  } catch {
    return null;
  }
}

export function writeJson(key: string, value: unknown): boolean {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
}

export function remove(key: string): void {
  try {
    window.localStorage.removeItem(key);
  } catch {
    /* rien à faire */
  }
}
