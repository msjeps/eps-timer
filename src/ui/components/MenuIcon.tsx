/** Icônes du menu « Réglages », dessinées en SVG (les emojis manquent sur certaines tablettes). */
const TRACES = {
  programmes: 'M6 3h12v18l-6-4-6 4z',
  bibliotheque: 'M4 4h4v16H4zM10 4h4v16h-4zM16 5l3.5-1 3 15.5-3.5 1z',
  sons: 'M4 9h4l5-4v14l-5-4H4zM16 9a4 4 0 0 1 0 6M18.5 6.5a8 8 0 0 1 0 11',
  aide: 'M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20zM9.2 9a3 3 0 1 1 4.2 2.8c-.9.4-1.4 1-1.4 2.2M12 17.5v.1',
  clair: 'M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8zM12 2v3M12 19v3M2 12h3M19 12h3M4.9 4.9L7 7M17 17l2.1 2.1M4.9 19.1L7 17M17 7l2.1-2.1',
  sombre: 'M20 14.5A8.5 8.5 0 1 1 9.5 4a7 7 0 0 0 10.5 10.5z',
  installer: 'M12 3v12M7 10l5 5 5-5M4 20h16',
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
