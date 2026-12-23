/**
 * Repères des zones de travail selon le % de VMA (module pur).
 * Textes et couleurs repris du tableur « reperes_vma_filieres_eps_lycee-v4 », onglet 1.
 *
 * Les plages du tableur se touchent (75, 90, 100… figurent sur deux lignes) :
 * le classement suit les couleurs de son onglet 2 (75 → endurance fondamentale,
 * 85 → capacité aérobie haute, 90, 100 et 110 → la zone qui se termine là).
 */

export interface Zone {
  /** Plage de % de VMA (colonne A). */
  plage: string;
  /** Plus grand % de la zone. */
  max: number;
  /** Filière énergétique dominante (colonne B). */
  filiere: string;
  /** Qualité ou zone travaillée, vocabulaire EPS (colonne C). */
  zone: string;
  /** Intensité perçue (colonne D). */
  intensite: string;
  /** % de la fréquence cardiaque maximale (colonne F). */
  fcm: string;
  /** Couleur de fond (pastel, à associer à un texte foncé). */
  couleur: string;
}

export const ZONES: readonly Zone[] = [
  { plage: '< 65 %', max: 64, filiere: 'Aérobie', zone: 'Récupération / Échauffement', intensite: 'Très faible à faible', fcm: '60 – 70 %', couleur: '#e6fffa' },
  { plage: '65 – 75 %', max: 75, filiere: 'Aérobie', zone: 'Endurance fondamentale (capacité aérobie basse)', intensite: 'Modérée / Aisée', fcm: '70 – 80 %', couleur: '#ebf8ff' },
  { plage: '75 – 85 %', max: 84, filiere: 'Aérobie', zone: 'Endurance active (capacité aérobie moyenne)', intensite: 'Soutenue', fcm: '80 – 88 %', couleur: '#f0fff4' },
  { plage: '85 – 90 %', max: 90, filiere: 'Aérobie (+ début de participation lactique, zone de seuil)', zone: 'Capacité aérobie haute (allure seuil / 10 km)', intensite: 'Forte / Difficile', fcm: '88 – 92 %', couleur: '#fefcbf' },
  { plage: '90 – 100 %', max: 100, filiere: 'Aérobie maximale (+ contribution anaérobie lactique)', zone: 'Puissance aérobie (VMA longue à moyenne)', intensite: 'Très intense', fcm: '92 – 98 %', couleur: '#feebc8' },
  { plage: '100 – 110 %', max: 110, filiere: 'Mixte : puissance aérobie + anaérobie lactique', zone: 'Puissance maximale aérobie (VMA courte)', intensite: 'Quasi-maximale', fcm: '98 – 100 % (sur effort de plus d’1 min)', couleur: '#fed7d7' },
  { plage: '110 – 130 % (20 s à 2 min)', max: 130, filiere: 'Anaérobie lactique', zone: 'Capacité / Puissance lactique (effort type 400 m / 600 m)', intensite: 'Maximale soutenue', fcm: '~ 100 %', couleur: '#fbb6ce' },
  { plage: '> 130 % (moins de 7 à 10 s)', max: Infinity, filiere: 'Anaérobie alactique', zone: 'Vitesse pure / Explosivité (sprint court)', intensite: 'Supra-maximale (explosive)', fcm: 'non pertinent (effort trop bref)', couleur: '#e9d8fd' },
];

export function zoneDe(pct: number): Zone {
  return ZONES.find((z) => pct <= z.max) ?? (ZONES[ZONES.length - 1] as Zone);
}
