/** Animation de chaque fiche de test (fichiers de public/schemas, produits par scripts/generer-schemas.py). */
export const SCHEMAS: Record<string, { src: string; alt: string }> = {
  vameval: { src: './schemas/vameval.svg', alt: 'Animation : un tour de piste de 400 mètres depuis la ligne de départ, un bip à chaque plot tous les 20 mètres.' },
  'leger-boucher': { src: './schemas/leger-boucher.svg', alt: 'Animation : un tour de piste de 400 mètres depuis la ligne de départ, un bip à chaque plot tous les 50 mètres.' },
  'luc-leger': { src: './schemas/luc-leger.svg', alt: 'Animation du palier 1 : allers-retours entre deux lignes distantes de 20 mètres, un bip à chaque ligne.' },
  cooper5: { src: './schemas/cooper5.svg', alt: 'Animation : courir 5 minutes le plus loin possible, un bip à chaque minute, puis relever la distance.' },
  cooper6: { src: './schemas/cooper6.svg', alt: 'Animation : courir 6 minutes le plus loin possible, un bip à chaque minute, puis relever la distance.' },
  cooper12: { src: './schemas/cooper12.svg', alt: 'Animation : courir 12 minutes le plus loin possible, un bip à chaque minute, puis relever la distance.' },
  test3624: { src: './schemas/36-24.svg', alt: 'Animation des deux premières courses sur une piste de 400 mètres : 36 secondes à fond le long de plots tous les 10 mètres, puis 24 secondes de marche jusqu’au plot le plus proche, d’où part la course suivante.' },
  gacon: { src: './schemas/gacon.svg', alt: 'Animation des quatre premiers paliers avec quatre plots : 45 secondes du départ au plot 1, 15 secondes de marche au plot 2, retour au départ, puis départ au plot 3, marche au plot 4 et retour au départ.' },
  ift: { src: './schemas/30-15-ift.svg', alt: 'Animation du palier 1 : navettes entre les lignes A (0 m), B (20 m) et C (40 m), un bip à chaque ligne, puis marche jusqu’à la ligne A.' },
};
