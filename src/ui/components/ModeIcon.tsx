/**
 * Icônes des six modes de l'accueil, dessinées en SVG (pas d'emoji : rendu inégal sur les tablettes).
 * Traits simples, épais et arrondis : lisibles en petit et légers pour le GPU des tablettes.
 * Chaque dessin évoque le fonctionnement du mode :
 * - chrono : chronomètre à poussoir (temps qui monte) ;
 * - minuteur : sablier (temps qui s'écoule jusqu'à zéro) ;
 * - tabata : barres hautes (effort) et basses (récupération) en alternance ;
 * - fractionne : flèches de cycle (cycles répétés) ;
 * - hiit : haltère (ateliers d'un circuit) ;
 * - libre : étapes de formes différentes reliées les unes aux autres ;
 * - emom : règle graduée (intervalles réguliers) ;
 * - amrap : flèche de boucle avec un « + » (tours à compter) ;
 * - pyramide : trois barres de hauteur croissante puis décroissante.
 */
export type ModeIconName = 'chrono' | 'minuteur' | 'tabata' | 'fractionne' | 'hiit' | 'libre' | 'emom' | 'amrap' | 'pyramide' | 'collectif' | 'tests' | 'calcul';

const TRAIT = {
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 2.2,
  strokeLinecap: 'round',
  strokeLinejoin: 'round',
} as const;

function Dessin({ name }: { name: ModeIconName }) {
  switch (name) {
    case 'chrono':
      return (
        <>
          <circle cx="12" cy="13.5" r="7.5" {...TRAIT} />
          <path d="M10 2.5h4M12 2.5v3.5M18.2 6.6l1.6-1.6M12 13.5V9.2M12 13.5l2.8 1.8" {...TRAIT} />
        </>
      );
    case 'minuteur':
      return (
        <>
          <path d="M5.5 2.5h13M5.5 21.5h13" {...TRAIT} />
          <path d="M7 2.5c0 5 5 6.2 5 9.5s-5 4.5-5 9.5M17 2.5c0 5-5 6.2-5 9.5s5 4.5 5 9.5" {...TRAIT} />
          <path d="M9 19.6c0-1.6 3-2.8 3-2.8s3 1.2 3 2.8z" fill="currentColor" />
        </>
      );
    case 'tabata':
      return (
        <>
          <rect x="1" y="4" width="4.2" height="16" rx="1" fill="currentColor" />
          <rect x="6.6" y="14" width="2.2" height="6" rx="0.8" fill="currentColor" />
          <rect x="10.2" y="4" width="4.2" height="16" rx="1" fill="currentColor" />
          <rect x="15.8" y="14" width="2.2" height="6" rx="0.8" fill="currentColor" />
          <rect x="19.4" y="4" width="3.6" height="16" rx="1" fill="currentColor" />
        </>
      );
    case 'fractionne':
      return (
        <>
          <path d="M19.5 10.5A7.8 7.8 0 0 0 5.6 7.4M4.5 13.5a7.8 7.8 0 0 0 13.9 3.1" {...TRAIT} />
          <path d="M5.2 3.4v4.4h4.4M18.8 20.6v-4.4h-4.4" {...TRAIT} />
        </>
      );
    case 'hiit':
      return (
        <>
          <path d="M8 12h8M1.8 12h1.4M20.8 12h1.4" {...TRAIT} />
          <rect x="3.6" y="7" width="4.4" height="10" rx="1.4" {...TRAIT} />
          <rect x="16" y="7" width="4.4" height="10" rx="1.4" {...TRAIT} />
        </>
      );
    case 'emom':
      return (
        <>
          <path d="M2.5 17h19" {...TRAIT} />
          <path d="M2.5 11.5v5.5M8.7 11.5v5.5M14.9 11.5v5.5M21.1 11.5v5.5" {...TRAIT} />
          <path d="M5.6 6.2h12.8M15.4 3.4l3 2.8-3 2.8" {...TRAIT} />
        </>
      );
    case 'amrap':
      return (
        <>
          <path d="M20 12a8 8 0 1 1-2.6-5.9" {...TRAIT} />
          <path d="M20.2 3.6v4.6h-4.6" {...TRAIT} />
          <path d="M12 8.6v6.8M8.6 12h6.8" {...TRAIT} />
        </>
      );
    case 'pyramide':
      return (
        <>
          <path d="M2.5 21h19" {...TRAIT} />
          <rect x="3.6" y="15" width="3.6" height="6" rx="0.8" fill="currentColor" />
          <rect x="8.4" y="9.5" width="3.6" height="11.5" rx="0.8" fill="currentColor" />
          <rect x="13.2" y="3" width="3.6" height="18" rx="0.8" fill="currentColor" />
          <rect x="18" y="12" width="2.8" height="9" rx="0.8" fill="currentColor" />
        </>
      );
    case 'collectif':
      return (
        <>
          <circle cx="7" cy="8" r="3.2" {...TRAIT} />
          <circle cx="17" cy="8" r="3.2" {...TRAIT} />
          <path d="M2.5 20c0-3.4 2.2-5.6 4.5-5.6s4.5 2.2 4.5 5.6M12.5 20c0-3.4 2.2-5.6 4.5-5.6s4.5 2.2 4.5 5.6" {...TRAIT} />
        </>
      );
    case 'tests':
      return (
        <>
          <path d="M4 21V3.5" {...TRAIT} />
          <path d="M4 4.5h13l-2.6 4 2.6 4H4" {...TRAIT} />
        </>
      );
    case 'calcul':
      return (
        <>
          <rect x="4.5" y="2.8" width="15" height="18.4" rx="2.5" {...TRAIT} />
          <path d="M8 7.8h8M8.5 12.5h1.5M14 12.5h1.5M8.5 16.5h1.5M14 16.5h1.5" {...TRAIT} />
        </>
      );
    case 'libre':
      return (
        <>
          <circle cx="4.2" cy="12" r="3" {...TRAIT} />
          <rect x="9" y="9" width="6" height="6" rx="0.8" {...TRAIT} />
          <path d="M7.2 12H9M15 12h1.6M16.6 7.6 22.6 12l-6 4.4z" {...TRAIT} />
        </>
      );
  }
}

export function ModeIcon({ name }: { name: ModeIconName }) {
  return (
    <svg className="icone-mode" viewBox="0 0 24 24" width="32" height="32" aria-hidden="true" focusable="false">
      <Dessin name={name} />
    </svg>
  );
}
