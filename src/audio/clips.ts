/**
 * Annonces vocales. D2 : clips enregistrés par Nathalie, livrés avec l'appli
 * dans public/voix/<id>.mp3. Tant qu'un clip manque, la voix de synthèse de
 * l'appareil le remplace si elle existe hors connexion (ordinateur), sinon rien.
 */
export const CLIPS = [
  { id: 'preparation', text: 'Préparation' },
  { id: 'trois', text: 'Trois' },
  { id: 'deux', text: 'Deux' },
  { id: 'un', text: 'Un' },
  { id: 'go', text: 'Go !' },
  { id: 'effort', text: 'Effort' },
  { id: 'recuperation', text: 'Récupération' },
  { id: 'repos', text: 'Repos' },
  { id: 'transition', text: 'Transition' },
  { id: 'atelier-suivant', text: 'Atelier suivant' },
  { id: 'derniere-serie', text: 'Dernière série' },
  { id: 'fin-de-seance', text: 'Fin de séance' },
] as const;

export type ClipId = (typeof CLIPS)[number]['id'];

export function isClipId(v: unknown): v is ClipId {
  return typeof v === 'string' && CLIPS.some((c) => c.id === v);
}

export function clipText(id: ClipId): string {
  return CLIPS.find((c) => c.id === id)?.text ?? id;
}

/** Valeur du champ `voice` d'une étape qui coupe l'annonce. */
export const VOICE_NONE = 'aucune';
