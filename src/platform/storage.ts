/**
 * Accès sûr à localStorage : ne lève jamais d'exception (navigation privée,
 * quota plein, WebView restreinte). Les programmes enregistrés sont dans
 * IndexedDB (src/storage) ; ici : petits réglages, brouillons, séance en cours
 * et la copie de secours des programmes.
 */

export const KEYS = {
  theme: 'epstimer_theme',
  session: 'epstimer_session',
  stopwatch: 'epstimer_chrono',
  distanceStopwatch: 'epstimer_chrono_distance',
  /** Chrono par coureur : prénoms et temps de la course (données d'élèves, jamais envoyées). */
  groupStopwatch: 'epstimer_chrono_groupe',
  timerSettings: 'epstimer_timer_settings',
  /** Pas des boutons − / + des durées : 1, 5 ou 15 secondes. */
  durationStep: 'epstimer_duration_step',
  soundOn: 'epstimer_sound_on',
  soundSettings: 'epstimer_sound_settings',
  draftTabata: 'epstimer_draft_tabata',
  draftInterval: 'epstimer_draft_interval2',
  draftHiit: 'epstimer_draft_hiit',
  draftFreeflow: 'epstimer_draft_freeflow',
  draftEmom: 'epstimer_draft_emom',
  draftAmrap: 'epstimer_draft_amrap',
  draftPyramid: 'epstimer_draft_pyramid',
  draftCollectif: 'epstimer_draft_collectif2',
  /** Encart « Installer sur iPhone ou iPad » fermé après lecture. */
  appleNoticeClosed: 'epstimer_encart_apple_ferme',
  /** Calculateur de VMA : dernière VMA, pourcentage, distance et durée saisis (aucune donnée d'élève). */
  vmaCalc: 'epstimer_vma_calculateur',
  vma3624: 'epstimer_vma_3624',
  /** Calculateur simple : vitesse, distance et temps saisis (aucune donnée d'élève). */
  simpleCalc: 'epstimer_calcul_simple',
  /** Calculateur de VMI : test, valeur et coefficient saisis (aucune donnée d'élève). */
  vmiCalc: 'epstimer_vmi_calculateur',
  /** Tests à paliers suivis en direct : prénoms et temps relevés (données d'élèves, jamais envoyées). */
  suivi: 'epstimer_suivi',
  /** Réglages des allures de série (aucune donnée d'élève). */
  allures: 'epstimer_allures',
  /** VMA la plus lente de la classe (efforts en distance). */
  vmaLente: 'epstimer_vma_lente',
  /** VMA de la classe et prénoms (données d’élèves, jamais envoyées). */
  classeVma: 'epstimer_classe_vma',
  /** Copie de secours de « Mes programmes » (la base principale est IndexedDB). */
  programsMirror: 'epstimer_programmes_secours',
  /** Programmes abîmés écartés au chargement (gardés, jamais effacés). */
  programsRejected: 'epstimer_programmes_rejetes',
  /** Programme ouvert dans chaque éditeur : epstimer_lien_<mode>. */
  editorLinkPrefix: 'epstimer_lien_',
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
