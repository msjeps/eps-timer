# PROJECT STATUS — EPS TIMER

**Dernière mise à jour : 24/11/2026**

## Organisation
- Dépôt git local : `~/AndroidStudioProjects/EPS TIMER` (Mac). Pas de push GitHub avant que le projet soit bien avancé.

## État actuel
Phase 1 (moteur de temps) terminée et testée. Prochaine étape : phase 2 (accueil, chronomètre, minuteur, écran de séance, plein écran, affichage élèves), après validation.

## Terminé
- Phase 0 : conception validée le 24/11/2026 ([docs/CONCEPTION.md](docs/CONCEPTION.md)).
- Phase 1 :
  - Squelette Vite 7 + React 19 + TypeScript strict + Vitest 4, cible de build Chrome 83.
  - Moteur de séance `SequenceEngine` : états idle / preparing / running / paused / completed, pause/reprise exactes, phase suivante sans doublon, recommencer la série, rattrapage après interruption, bips de décompte, événements de cycle, sauvegarde/reprise après fermeture brutale ([docs/MOTEUR.md](docs/MOTEUR.md)).
  - Chronomètre avec tours (dernier, meilleur, effacement).
  - Compilateurs : minuteur (répétable), Tabata, fractionné (cycle répété A / cycles différents B), HIIT, enchaînement libre, avec validation en français.
  - 64 tests automatisés, tous verts, horloge simulée (une séance d'1 h testée en quelques millisecondes).

## En cours
- Rien (attente de validation pour la phase 2).

## Problèmes connus
- Version exacte de la WebView des tablettes inconnue (D1, non bloquant : cible Chrome 83).
- Voir FIXME.md.

## Dernière étape validée
Phase 0 (conception) validée le 24/11/2026. Phase 1 livrée le 24/11/2026, en attente de validation.
