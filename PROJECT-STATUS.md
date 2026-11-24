# PROJECT STATUS — EPS TIMER

**Dernière mise à jour : 24/11/2026 — version affichée 0.3**

## Organisation
- Dépôt git local : `~/AndroidStudioProjects/EPS TIMER` (Mac). Pas de push GitHub avant que le projet soit bien avancé.

## État actuel
Phase 3 terminée et testée (version 0.3). Prochaine étape : phase 4 (sons, voix, profils), après validation.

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
- Phase 3 :
  - Les 6 cartes de l'accueil sont actives.
  - Tabata : effort, récupération, répétitions, séries, récupération entre séries, préparation (exemple 20/10 × 8 × 3).
  - Fractionné : « Un cycle répété » (1 à 15 fois) ou « Cycles différents » (1 à 15 cycles) ; séquences avec nom, type (effort, récupération, repos, transition), durée, récupération après, couleur ; ajouter, dupliquer, monter, descendre, supprimer (séquences et cycles) ; pause entre cycles, récupération finale facultative. Exemple du cahier des charges proposé.
  - HIIT / Circuit : ateliers nommés, durée commune ou propre à chaque atelier, récupération entre ateliers, tours, pause entre tours (exemple gainage / squats / burpees / corde).
  - Enchaînement libre : étapes de 5 types (effort, récupération, repos, transition, atelier), nom, durée, couleur, passages.
  - Saisie des durées : − / + (5 s, puis 15 s après 1 min, 30 s après 5 min) ou saisie directe (« 1:30 », « 130 », « 90 »).
  - Suppression rattrapable (bandeau « Annuler » 8 s) ; « Revenir à l'exemple » confirmé.
  - Aperçu du déroulé : chaque phase avec heure de début, type, nom et durée, regroupée par cycle ; durée totale, temps d'effort, heure de fin estimée.
  - Réglages de chaque éditeur gardés d'une fois sur l'autre (brouillon vérifié au démarrage : une sauvegarde abîmée ramène l'exemple au lieu de bloquer l'appli).
  - Pas de menu déroulant natif (peu fiable dans la WebView des tablettes) : boutons de choix et pastilles de couleur.
- Tests : 78 tests unitaires (dont les exemples du cahier des charges, la saisie des durées, le contrôle des brouillons) + 17 parcours automatisés dans Chromium. Phase 2 : 64 tests unitaires + 8 parcours automatisés dans Chromium (`npm run e2e`) : accueil, thème, chronomètre, minuteur jusqu'à la fin, fond coloré par phase / pause / suivant / plein écran / arrêt, reprise après rechargement, tablette 1920×1200 et smartphone portrait, aucune erreur JavaScript.

## En cours
- Rien (attente de validation pour la phase 4).

## Problèmes connus
- Pas encore testé sur une tablette Lenovo P22T réelle (à faire, idéalement dès maintenant via la version web).
- Version exacte de la WebView des tablettes inconnue (D1, non bloquant : cible Chrome 83).
- Voir FIXME.md.

## Dernière étape validée
Phase 2 validée le 24/11/2026 (après retouches : boutons de séance agrandis, « Affichage élèves » renommé « Plein écran »). Phase 3 livrée le 24/11/2026, en attente de validation.
