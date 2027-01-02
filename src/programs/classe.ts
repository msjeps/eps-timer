/**
 * Les VMA présentes dans la classe, reprises d’un test ou choisies à la main.
 * Données d’élèves : gardées sur l’appareil, jamais dans un programme. Module pur.
 */
import { arrondirVma } from './parVma';
import { dateFr, mesureDe, type Passation } from './suivi';

export const VMA_MAX_CLASSE = 16;
/** VMA proposées au toucher. */
export const VMA_CHOIX = Array.from({ length: 27 }, (_, i) => 7 + i / 2);

export interface LigneClasse {
  vma: number;
  /** Vide pour une VMA choisie à la main. */
  noms: string[];
}

export interface Classe {
  /** Par VMA croissante, sans doublon. */
  lignes: LigneClasse[];
  /** D’où viennent les VMA reprises (test et date). */
  source: string;
}

export const CLASSE_VIDE: Classe = { lignes: [], source: '' };

/** Le Test de 5 min donne une vitesse moyenne ; Gacon et 30-15 IFT, une VMI ou une VIFT. */
export const donneUneVma = (test: string) => mesureDe(test) === 'VMA' && test !== 'Test de 5 min';

const parVma = (a: LigneClasse, b: LigneClasse) => a.vma - b.vma;

/** Classe tirée de tests ; un coureur nommé deux fois garde son passage le plus récent. */
export function classeDepuis(passations: readonly Passation[]): Classe {
  const choisies = passations.filter((p) => donneUneVma(p.test) && Object.keys(p.arrets).length > 0).sort((a, b) => a.id - b.id);
  const coureurs = new Map<string, { nom: string; vma: number }>();
  for (const p of choisies) {
    p.noms.forEach((nom, i) => {
      const a = p.arrets[i];
      if (!a || !(a.vma > 0)) return;
      // Sans prénom, « Coureur 3 » n’est pas la même personne d’un test à l’autre.
      const cle = /^Coureur \d+$/.test(nom) ? `${p.id}:${i}` : nom.toLowerCase();
      coureurs.set(cle, { nom, vma: arrondirVma(a.vma) });
    });
  }
  const lignes: LigneClasse[] = [];
  coureurs.forEach(({ nom, vma }) => {
    const l = lignes.find((x) => x.vma === vma);
    if (l) l.noms.push(nom);
    else lignes.push({ vma, noms: [nom] });
  });
  const source = choisies.map((p) => `${p.test === 'Luc Léger' ? 'Luc Léger (VMA estimée)' : p.test}, ${dateFr(p.id)}`).join(' ; ');
  return { lignes: lignes.sort(parVma), source };
}

/** Ajoute la VMA, ou l’enlève avec ses coureurs. Au-delà de 16, rien n’est ajouté. */
export function basculerVma(c: Classe, vma: number): Classe {
  if (c.lignes.some((l) => l.vma === vma)) return { ...c, lignes: c.lignes.filter((l) => l.vma !== vma) };
  if (c.lignes.length >= VMA_MAX_CLASSE) return c;
  return { ...c, lignes: [...c.lignes, { vma, noms: [] }].sort(parVma) };
}

export const vmaLenteDe = (c: Classe): number | undefined => c.lignes[0]?.vma;
export const nombreCoureurs = (c: Classe) => c.lignes.reduce((t, l) => t + l.noms.length, 0);

/** Relecture de l’appareil : toute valeur inattendue est écartée. */
export function lireClasse(v: unknown): Classe {
  const c = v as Partial<Classe> | null;
  if (!c || !Array.isArray(c.lignes)) return CLASSE_VIDE;
  const lignes = c.lignes
    .filter((l) => l && typeof l.vma === 'number' && l.vma > 0 && l.vma < 30 && Array.isArray(l.noms))
    .map((l) => ({ vma: l.vma, noms: l.noms.filter((n) => typeof n === 'string') }))
    .sort(parVma);
  return { lignes, source: typeof c.source === 'string' ? c.source : '' };
}
