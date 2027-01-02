import { KEYS, readJson, writeJson } from '../platform/storage';
import { lireClasse, vmaLenteDe, type Classe } from '../programs/classe';
import { lireVmaLente } from '../programs/parVma';

export const chargerClasse = () => lireClasse(readJson(KEYS.classeVma));
export const enregistrerClasse = (c: Classe) => writeJson(KEYS.classeVma, c);

/** VMA qui fixe la durée des efforts en distance : celle de la classe, sinon le réglage à la main. */
export const vmaLenteActuelle = () => vmaLenteDe(chargerClasse()) ?? lireVmaLente(readJson(KEYS.vmaLente));
