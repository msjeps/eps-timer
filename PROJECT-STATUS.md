# PROJECT STATUS — EPS TIMER

**Dernière mise à jour : 24/11/2026 — version affichée 0.2**

## Organisation
- Dépôt git local : `~/AndroidStudioProjects/EPS TIMER` (Mac). Pas de push GitHub avant que le projet soit bien avancé.

## État actuel
Phase 2 terminée et testée. Prochaine étape : phase 3 (éditeurs Tabata, fractionné A/B, HIIT, enchaînement libre, aperçu du déroulé), après validation.

## Terminé
- Phase 0 : conception validée le 24/11/2026 ([docs/CONCEPTION.md](docs/CONCEPTION.md)).
- Phase 1 : moteur de temps, chronomètre, compilateurs, 64 tests ([docs/MOTEUR.md](docs/MOTEUR.md)).
- Phase 2 :
  - Accueil : 6 cartes de modes (Chronomètre et Minuteur actifs, les 4 autres signalés « Arrive en phase 3 »), version, pied de page outils-eps, bascule mode clair / sombre (sombre par défaut).
  - Chronomètre : départ / pause / reprise / réinitialisation (confirmée), tours, tour en cours, dernier et meilleur tour, effacement des tours ; grand chiffre mis à jour sans redessiner React ; raccourcis clavier (espace, T).
  - Minuteur : heures / minutes / secondes avec steppers − / +, préparation, bips des dernières secondes (0 à 10), répétitions avec repos ; derniers réglages mémorisés.
  - Écran de séance : fond de la couleur de phase + nom du type (jamais la couleur seule), temps restant géant, temps écoulé, cycle, répétition, total restant, phase suivante, barre de progression ; Pause/Reprendre, Suivant, Recommencer la série, Arrêter (confirmé) ; raccourcis clavier (espace, flèche droite) ; plein écran ; son oui/non.
  - Bouton « Plein écran » (icône quatre coins) : plus aucun bouton, temps encore plus grand, plein écran du navigateur si possible ; deux touchers rapprochés (ou Échap) font revenir les commandes.
  - Fond de séance aux couleurs de la phase, pour la reconnaître de loin : bleu préparation, orange effort, vert récupération, gris repos, violet transition, bleu-vert récupération finale.
  - Reprise après fermeture brutale : « Reprendre la séance interrompue ? » au lancement.
  - Écran allumé (Wake Lock, réacquis au retour et au toucher), sons PROVISOIRES (bips synthétisés, un seul AudioContext ; vrais réglages en phase 4).
  - React ne redessine l'écran de séance qu'une fois par seconde (tablettes lentes).
- Tests : 64 tests unitaires + 8 parcours automatisés dans Chromium (`npm run e2e`) : accueil, thème, chronomètre, minuteur jusqu'à la fin, pause / suivant / affichage élèves / arrêt, reprise après rechargement, tablette 1920×1200 et smartphone portrait, aucune erreur JavaScript.

## En cours
- Rien (attente de validation pour la phase 3).

## Problèmes connus
- Pas encore testé sur une tablette Lenovo P22T réelle (à faire, idéalement dès maintenant via la version web).
- Version exacte de la WebView des tablettes inconnue (D1, non bloquant : cible Chrome 83).
- Voir FIXME.md.

## Dernière étape validée
Phase 1 validée le 24/11/2026. Phase 2 livrée le 24/11/2026, en attente de validation.
