# EPS TIMER

Application de chronométrage sportif pour l'Éducation Physique et Sportive : rapide, fiable, lisible à 15 mètres et **utilisable entièrement hors connexion**. Livrée en PWA (ordinateur, tablette, smartphone) et en APK Android (tablettes Lenovo de la flotte).

> **Statut : Phase 2 (interface, chronomètre, minuteur, écran de séance) terminée — version 0.2.** Les éditeurs Tabata, fractionné, HIIT et enchaînement libre arrivent en phase 3. Conception : [docs/CONCEPTION.md](docs/CONCEPTION.md) · Moteur : [docs/MOTEUR.md](docs/MOTEUR.md).

## Développement
Le développement se fait en local (dépôt git sur le Mac). Ce dépôt GitHub sera mis à jour quand le projet sera bien avancé.

## Fonctionnalités prévues
- 6 modes : Chronomètre (tours), Minuteur, Tabata, Fractionné personnalisé (cycle répété ou cycles différents), HIIT / circuit, Enchaînement libre d'ateliers.
- Moteur temporel indépendant de l'interface, sans dérive (horloge monotone, échéances absolues).
- Sons générés localement (Web Audio), annonces vocales, profils Gymnase / Extérieur / Silencieux.
- Fond de séance aux couleurs de la phase, pour la reconnaître de loin : bleu = préparation, orange = effort, vert = récupération, gris = repos, violet = transition, bleu-vert = récupération finale.
- Mode « Plein écran » sans boutons (vidéoprojecteur, tablette posée).
- Bibliothèque de programmes (athlétisme, Laser Run, Tabata, HIIT, musculation), sauvegarde locale, export/import JSON.

## Technologies
React 19 · TypeScript 5.9 strict · Vite 7 · Vitest 4 (en place) — puis vite-plugin-pwa · IndexedDB (idb) · Web Audio API · Capacitor (Android) · Playwright (phases suivantes).

## Installation et lancement
Prérequis : Node.js 20 ou plus récent.

```bash
npm install          # installe les dépendances (.npmrc : legacy-peer-deps)
npm test             # lance les tests (moteur, chronomètre, compilateurs)
npm run typecheck    # vérification TypeScript stricte
npm run dev          # serveur de développement
npm run build        # version de production dans dist/ (cible Chrome 83)
npm run e2e          # parcours complets dans Chromium (nécessite Playwright installé)
```

## Génération PWA / APK
*(documentée en phases 6 et 7, voir docs/APK.md)*

## Architecture générale
Résumé dans [docs/CONCEPTION.md](docs/CONCEPTION.md) §2 : un compilateur transforme chaque programme en « ligne du temps » de phases, lue par un moteur unique ; l'audio et l'interface ne font qu'écouter le moteur.
