import { useCallback, useRef } from 'react';

const MIN_PX = 40;

/**
 * Plus grande taille de caractères qui tient dans la zone laissée libre (largeur et hauteur) :
 * rien ne peut recouvrir le temps, quelle que soit la taille de l'écran ou la longueur de la consigne.
 * `zone` reçoit la référence renvoyée ; le texte à ajuster est son premier enfant.
 * Recalcul à chaque changement de taille ou de nombre de caractères (chiffres à largeur fixe).
 */
export function useFitText(length: number): (zone: HTMLDivElement | null) => void {
  const observer = useRef<ResizeObserver | null>(null);
  return useCallback(
    (zone: HTMLDivElement | null) => {
      observer.current?.disconnect();
      observer.current = null;
      const text = zone?.firstElementChild;
      if (!zone || !(text instanceof HTMLElement)) return;
      const fit = () => {
        text.style.fontSize = '100px';
        const width = text.offsetWidth;
        if (width === 0) return;
        const size = Math.min(zone.clientHeight / 0.95, (zone.clientWidth * 98) / width);
        text.style.fontSize = `${Math.max(MIN_PX, Math.floor(size))}px`;
      };
      fit();
      if (typeof ResizeObserver !== 'undefined') {
        observer.current = new ResizeObserver(fit);
        observer.current.observe(zone);
      }
    },
    // La longueur du texte est la seule raison de refaire la mesure sans changement de taille.
    [length],
  );
}
