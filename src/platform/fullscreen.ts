/** Plein écran (avec préfixe webkit pour les anciennes WebView). */

interface FsDocument {
  webkitFullscreenElement?: Element | null;
  webkitExitFullscreen?: () => Promise<void> | void;
}
interface FsElement {
  webkitRequestFullscreen?: () => Promise<void> | void;
}

export function isFullscreen(): boolean {
  const d = document as Document & FsDocument;
  return !!(d.fullscreenElement || d.webkitFullscreenElement);
}

export function fullscreenSupported(): boolean {
  const el = document.documentElement as HTMLElement & FsElement;
  return typeof el.requestFullscreen === 'function' || typeof el.webkitRequestFullscreen === 'function';
}

export async function toggleFullscreen(): Promise<void> {
  const d = document as Document & FsDocument;
  const el = document.documentElement as HTMLElement & FsElement;
  try {
    if (isFullscreen()) {
      if (d.exitFullscreen) await d.exitFullscreen();
      else if (d.webkitExitFullscreen) await d.webkitExitFullscreen();
    } else if (el.requestFullscreen) {
      await el.requestFullscreen();
    } else if (el.webkitRequestFullscreen) {
      await el.webkitRequestFullscreen();
    }
  } catch {
    /* refusé par le navigateur : rien de grave */
  }
}

export function onFullscreenChange(cb: () => void): () => void {
  document.addEventListener('fullscreenchange', cb);
  document.addEventListener('webkitfullscreenchange', cb);
  return () => {
    document.removeEventListener('fullscreenchange', cb);
    document.removeEventListener('webkitfullscreenchange', cb);
  };
}

/** Appli ouverte depuis son icône (sans barre d'adresse). */
export function isInstalled(): boolean {
  const n = navigator as Navigator & { standalone?: boolean };
  return n.standalone === true || window.matchMedia('(display-mode: standalone), (display-mode: fullscreen)').matches;
}
