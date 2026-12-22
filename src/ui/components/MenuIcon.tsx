/** Icônes du menu « Réglages », dessinées en SVG (les emojis manquent sur certaines tablettes). */
const TRACES = {
  programmes: 'M6 3h12v18l-6-4-6 4z',
  bibliotheque: 'M4 4h4v16H4zM10 4h4v16h-4zM16 5l3.5-1 3 15.5-3.5 1z',
  sons: 'M4 9h4l5-4v14l-5-4H4zM16 9a4 4 0 0 1 0 6M18.5 6.5a8 8 0 0 1 0 11',
  aide: 'M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20zM9.2 9a3 3 0 1 1 4.2 2.8c-.9.4-1.4 1-1.4 2.2M12 17.5v.1',
  clair: 'M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8zM12 2v3M12 19v3M2 12h3M19 12h3M4.9 4.9L7 7M17 17l2.1 2.1M4.9 19.1L7 17M17 7l2.1-2.1',
  sombre: 'M20 14.5A8.5 8.5 0 1 1 9.5 4a7 7 0 0 0 10.5 10.5z',
  installer: 'M12 3v12M7 10l5 5 5-5M4 20h16',
  partager: 'M12 15V3M8 7l4-4 4 4M8 10H6v11h12V10h-2',
  profil: 'M12 3a4 4 0 1 0 0 8 4 4 0 0 0 0-8zM4 21a8 8 0 0 1 16 0',
  reglages: 'M4 7h10M18 7h2M4 17h2M10 17h10M16 4v6M8 14v6',
  voix: 'M12 3a3 3 0 0 0-3 3v6a3 3 0 0 0 6 0V6a3 3 0 0 0-3-3zM5 11a7 7 0 0 0 14 0M12 18v3',
  evenements: 'M6 8a6 6 0 0 1 12 0c0 7 3 8 3 8H3s3-1 3-8zM10 20a2 2 0 0 0 4 0',
  alerte: 'M12 3l10 18H2zM12 10v5M12 18v.1',
  lecture: 'M7 4l13 8-13 8z',
  echange: 'M7 7h13l-3-3M17 17H4l3 3',
  pause: 'M7 4h3v16H7zM14 4h3v16h-3z',
  drapeau: 'M5 21V4M5 4h12l-2 4 2 4H5',
  mesure: 'M5 20V12M12 20V5M19 20v-9',
  effort: 'M13 2L4 14h7l-1 8 9-12h-7z',
  maj: 'M20 11a8 8 0 0 0-14.5-3.5M5 3v5h5M4 13a8 8 0 0 0 14.5 3.5M19 21v-5h-5',
};

export type MenuIconName = keyof typeof TRACES;

export function MenuIcon({ name }: { name: MenuIconName }) {
  return (
    <svg viewBox="0 0 24 24" width="28" height="28" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={TRACES[name]} />
    </svg>
  );
}
