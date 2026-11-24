# EPS TIMER

Application de chronométrage sportif pour l'Éducation Physique et Sportive : rapide, fiable, lisible à 15 mètres et **utilisable entièrement hors connexion**. Livrée en PWA (ordinateur, tablette, smartphone) et en APK Android (tablettes Lenovo de la flotte).

> **Statut : Phase 0 (conception) terminée, en attente de validation.** Aucun code applicatif n'est encore écrit. Voir [docs/CONCEPTION.md](docs/CONCEPTION.md).

## Développement
Le développement se fait en local (dépôt git sur le Mac). Ce dépôt GitHub sera mis à jour quand le projet sera bien avancé.

## Fonctionnalités prévues
- 6 modes : Chronomètre (tours), Minuteur, Tabata, Fractionné personnalisé (cycle répété ou cycles différents), HIIT / circuit, Enchaînement libre d'ateliers.
- Moteur temporel indépendant de l'interface, sans dérive (horloge monotone, échéances absolues).
- Sons générés localement (Web Audio), annonces vocales, profils Gymnase / Extérieur / Silencieux.
- Affichage élèves plein écran (vidéoprojecteur, tablette posée).
- Bibliothèque de programmes (athlétisme, Laser Run, Tabata, HIIT, musculation), sauvegarde locale, export/import JSON.

## Technologies
React · TypeScript strict · Vite · vite-plugin-pwa · IndexedDB (idb) · Web Audio API · Capacitor (Android) · Vitest · Playwright.

## Installation et lancement
*(disponible à partir de la phase 1)*

## Génération PWA / APK
*(documentée en phases 6 et 7, voir docs/APK.md)*

## Architecture générale
Résumé dans [docs/CONCEPTION.md](docs/CONCEPTION.md) §2 : un compilateur transforme chaque programme en « ligne du temps » de phases, lue par un moteur unique ; l'audio et l'interface ne font qu'écouter le moteur.
