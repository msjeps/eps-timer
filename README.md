# EPS TIMER

Application de chronométrage sportif pour l'Éducation Physique et Sportive : rapide, fiable, lisible à 15 mètres et **utilisable entièrement hors connexion**. Livrée en PWA (ordinateur, tablette, smartphone) et en APK Android (tablettes Lenovo de la flotte).

> **Statut : Phase 5 (mes programmes, bibliothèque, échange entre tablettes) terminée — version 0.5.** Prochaine étape : PWA hors ligne (phase 6). Programmes : [docs/PROGRAMMES.md](docs/PROGRAMMES.md) · Sons : [docs/SONS.md](docs/SONS.md) · Phrases à enregistrer : [docs/VOIX.md](docs/VOIX.md). Conception : [docs/CONCEPTION.md](docs/CONCEPTION.md) · Moteur : [docs/MOTEUR.md](docs/MOTEUR.md).

## Développement
Le développement se fait en local (dépôt git sur le Mac). Depuis le 30/11/2026, ce dépôt GitHub sert aussi de **version web de test** : chaque envoi sur `main` construit l'appli et la publie sur GitHub Pages (https://apps.outils-eps.fr/eps-timer/, workflow `.github/workflows/pages.yml`). Elle n'est pas encore utilisable hors connexion (phase 6).

## Fonctionnalités prévues
- 6 modes : Chronomètre (tours), Minuteur, Tabata, Fractionné personnalisé (cycle répété ou cycles différents), HIIT / circuit, Enchaînement libre d'ateliers.
- Moteur temporel indépendant de l'interface, sans dérive (horloge monotone, échéances absolues).
- 15 sons générés localement (Web Audio), programmés à l'avance sur l'horloge audio ; annonces vocales enregistrées ; profils Gymnase / Extérieur / Silencieux modifiables ; son et annonce par séquence.
- Fond de séance aux couleurs de la phase, pour la reconnaître de loin : bleu = préparation, orange = effort, vert = récupération, gris = repos, violet = transition, bleu-vert = récupération finale.
- Mode « Plein écran » sans boutons (vidéoprojecteur, tablette posée).
- Bibliothèque de programmes (athlétisme, Laser Run, Tabata, HIIT, musculation), sauvegarde locale, export/import JSON.

## Technologies
React 19 · TypeScript 5.9 strict · Vite 7 · Vitest 4 (en place) — puis vite-plugin-pwa · IndexedDB (sans bibliothèque, avec copie de secours) · Web Audio API · Capacitor (Android) · Playwright (phases suivantes).

## Installation et lancement
Prérequis : Node.js 24 LTS (sur le Mac : `brew install node@24` puis `brew link --overwrite --force node@24` ; Capacitor 8, prévu en phase 7, demande Node 22 minimum).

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
