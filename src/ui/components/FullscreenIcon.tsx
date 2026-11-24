/** Icône « plein écran » (quatre coins), dessinée en SVG : le caractère ⛶ manque sur certaines tablettes. */
export function FullscreenIcon({ exit = false }: { exit?: boolean }) {
  const d = exit
    ? 'M9 3v6H3M15 3v6h6M9 21v-6H3M15 21v-6h6'
    : 'M3 9V3h6M21 9V3h-6M3 15v6h6M21 15v6h-6';
  return (
    <svg className="icone-plein-ecran" viewBox="0 0 24 24" width="1.2em" height="1.2em" aria-hidden="true" focusable="false">
      <path d={d} fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
