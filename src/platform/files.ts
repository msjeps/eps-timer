/**
 * Enregistrer / ouvrir un fichier.
 * - Navigateur et PWA Android : lien de téléchargement.
 * - iPhone / iPad : feuille de partage (le téléchargement n'enregistre rien
 *   dans une appli installée : LECONS-TECHNIQUES, CO EPS).
 * - APK (phase 7) : ce module sera branché sur les plugins Capacitor
 *   Filesystem + Share, car la WebView ignore les liens de téléchargement.
 */

export type SaveResult = 'enregistre' | 'partage' | 'annule';

function isIos(): boolean {
  const ua = navigator.userAgent || '';
  return /iPad|iPhone|iPod/.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
}

function download(name: string, blob: Blob): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = name;
  a.style.display = 'none';
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
}

/** Nom d'un export : date et heure, pour qu'un second export n'écrase pas le premier. */
export function nomExport(prefixe: string, ext: string, d = new Date()): string {
  const deux = (n: number) => String(n).padStart(2, '0');
  return `${prefixe}_${deux(d.getDate())}-${deux(d.getMonth() + 1)}-${d.getFullYear()}_${deux(d.getHours())}h${deux(d.getMinutes())}.${ext}`;
}

export function saveTextFile(name: string, text: string, type = 'application/json'): Promise<SaveResult> {
  return saveFile(name, text, type);
}

export async function saveFile(name: string, data: BlobPart, type: string): Promise<SaveResult> {
  const blob = new Blob([data], { type });
  if (isIos() && typeof File === 'function' && typeof navigator.canShare === 'function') {
    const file = new File([blob], name, { type });
    if (navigator.canShare({ files: [file] })) {
      try {
        await navigator.share({ files: [file] });
        return 'partage';
      } catch (e) {
        if (e instanceof Error && e.name === 'AbortError') return 'annule';
        // autre refus : on retombe sur le téléchargement
      }
    }
  }
  download(name, blob);
  return 'enregistre';
}

/** Lit un fichier choisi par l'utilisateur (File.text() absent des vieux navigateurs : FileReader). */
export function readFileText(file: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(typeof reader.result === 'string' ? reader.result : '');
    reader.onerror = () => reject(reader.error ?? new Error('Lecture impossible'));
    reader.readAsText(file, 'utf-8');
  });
}
