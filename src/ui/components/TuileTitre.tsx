import { MenuIcon, type MenuIconName } from './MenuIcon';

/** Famille d'une section : icône + couleur de la tuile (même palette que les cartes de l'accueil). */
type Famille = { icone: MenuIconName; couleur: string };

const FAMILLES: Array<[RegExp, Famille]> = [
  [/corriger|erreur/i, { icone: 'alerte', couleur: 'tabata' }],
  [/nouvelle version/i, { icone: 'maj', couleur: 'chrono' }],
  [/aucun/i, { icone: 'programmes', couleur: 'libre' }],
  [/s[ée]ance en cours/i, { icone: 'lecture', couleur: 'amrap' }],
  [/[ée]changer|transf[ée]rer/i, { icone: 'echange', couleur: 'libre' }],
  [/effort/i, { icone: 'effort', couleur: 'minuteur' }],
  [/pause|r[ée]cup/i, { icone: 'pause', couleur: 'fractionne' }],
  [/pr[ée]par|apr[èe]s la course/i, { icone: 'drapeau', couleur: 'hiit' }],
  [/signaux|annonce|bande-son|son/i, { icone: 'evenements', couleur: 'libre' }],
  [/option|organisation|indicateur|g[ée]n[ée]ral/i, { icone: 'reglages', couleur: 'emom' }],
  [/r[ée]sultat|allure|saisie|vma|test/i, { icone: 'mesure', couleur: 'chrono' }],
  [/effort|travail|intervalle|r[ée]p[ée]tition|s[ée]rie|[ée]tape|exercice|atelier|passage|tour|cycle|jeu|dur[ée]e|temps|chrono/i, { icone: 'effort', couleur: 'minuteur' }],
];

const DEFAUT: Famille = { icone: 'bibliotheque', couleur: 'chrono' };

export function familleDe(titre: string): Famille {
  for (const [re, f] of FAMILLES) if (re.test(titre)) return f;
  return DEFAUT;
}

/** Tuile d'icône en relief placée avant le titre d'une section (décorative). */
export function TuileTitre({ t, icone, couleur }: { t: string; icone?: MenuIconName; couleur?: string }) {
  const f = familleDe(t);
  return (
    <span className={`carte-tuile tuile-${couleur ?? f.couleur}`}>
      <MenuIcon name={icone ?? f.icone} />
    </span>
  );
}
