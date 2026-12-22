/**
 * Couleurs de phase à l'écran. Les programmes gardent leurs couleurs d'origine (échanges JSON) :
 * seul l'affichage est assombri, pour un texte blanc lisible en plein soleil. L'effort reste clair
 * et la récupération très foncée : les deux se distinguent même sans voir les couleurs.
 */
const SCREEN: Record<string, string> = {
  '#E8520A': '#C2440A', // orange (effort)
  '#1E9E5A': '#0B4A29', // vert (récupération)
  '#0E8F8F': '#085258', // bleu-vert (récupération finale)
  '#6B7280': '#4B5563', // gris (repos)
};

export function screenColor(color: string): string {
  return SCREEN[color.toUpperCase()] ?? color;
}
