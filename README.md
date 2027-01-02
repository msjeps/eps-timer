# EPS TIMER

Application de chronométrage sportif pour l'Éducation Physique et Sportive : rapide, fiable, lisible à 15 mètres et **utilisable entièrement hors connexion**. Livrée en PWA (ordinateur, tablette, smartphone). L’APK Android pour les tablettes Lenovo de la flotte n’est pas encore faite (phase 7).

> **Statut : Phase 6 (installation, hors connexion, mises à jour) terminée. Version 0.79 sur la version web de test : temps morts, dont technique, dans la séance collective. Version 0.77 sur la version web de test (chrono par coureur, accueil en quatre rubriques, calculateur simple, animation dans chaque fiche de test, saisie des résultats de 1 à 36 coureurs, comptage des tours)** (menu « Réglages » par la roue crantée ; chronomètre avec « Stop » et export Excel ou CSV des temps ; séance collective sans voix, en temps de match ou de situation ; tests VMA et VMI / VIFT ; calculateur VMA / VMI). Détail des versions : [PROJECT-STATUS.md](PROJECT-STATUS.md). Prochaine étape : APK Android (phase 7). Hors connexion : [docs/HORS-CONNEXION.md](docs/HORS-CONNEXION.md). Programmes : [docs/PROGRAMMES.md](docs/PROGRAMMES.md) · Sons : [docs/SONS.md](docs/SONS.md) · Phrases à enregistrer : [docs/VOIX.md](docs/VOIX.md). Conception : [docs/CONCEPTION.md](docs/CONCEPTION.md) · Moteur : [docs/MOTEUR.md](docs/MOTEUR.md).

## Développement
Le développement se fait en local (dépôt git sur le Mac). Depuis le 30/11/2026, ce dépôt GitHub sert aussi de **version web de test** : chaque envoi sur `main` construit l'appli et la publie sur GitHub Pages (https://apps.outils-eps.fr/eps-timer/, workflow `.github/workflows/pages.yml`). Elle s'installe et fonctionne hors connexion (à partir de la version 0.6).

## Fonctionnalités
- 9 modes : Chronomètre (tours), Minuteur, Tabata, Fractionné personnalisé (série répétée ou séries différentes, avec intensités), HIIT / circuit, EMOM, AMRAP (avec compteur de tours), Pyramidal (paliers qui montent et descendent), Enchaînement libre d'ateliers.
- Accueil en quatre rubriques : Chronométrer (chronomètre, chrono par coureur, minuteur, sports collectifs), Programmer, Tester, Calculer.
- Chrono par coureur : 1 à 36 cases, départ tous ensemble ou un par un, temps arrêté en touchant la case, annulation, classement, export Excel ou CSV.
- Tests physiques avec fiche et bande-son : tests VMA (VAMEVAL, Léger-Boucher, Luc Léger, Cooper, demi-Cooper, 5 min) et VMI / VIFT (36/24, Gacon 45-15, 30-15 IFT), avec suivi de 1 à 18 coureurs sur les tests à paliers (VAMEVAL, Léger-Boucher, Luc Léger, Gacon, 30-15 IFT), saisie des résultats de 1 à 36 coureurs (tours comptés au toucher pendant la course) pour Cooper, demi-Cooper, 5 min et 36/24, allures de toute la série et export Excel ou CSV ; calculateur simple (vitesse, distance, temps, allure au km), calculateur de VMA et calculateur de VMI / VIFT (dernier palier validé + temps couru dans le palier entamé). Le 30-15 IFT se court sur trois lignes (0, 20 et 40 m), avec un départ au choix de 8 à 10 km/h. Chaque fiche de test a son animation, agrandie au toucher. Prénoms et résultats restent sur l’appareil.
- Aide générale, et bouton « ? » sur les écrans de préparation et en séance en pause. Liste complète des fonctionnalités : [docs/FONCTIONNALITES.md](docs/FONCTIONNALITES.md).
- Moteur temporel indépendant de l'interface, sans dérive (horloge monotone, échéances absolues).
- 15 sons générés localement (Web Audio), programmés à l'avance sur l'horloge audio ; annonces vocales enregistrées ; profils Gymnase / Extérieur modifiables ; son et annonce par séquence.
- Fond de séance aux couleurs de la phase, pour la reconnaître de loin : bleu = préparation, orange = effort, vert = récupération, gris = repos, violet = transition, bleu-vert = récupération finale.
- Mode « Plein écran » sans boutons (vidéoprojecteur, tablette posée).
- Bibliothèque de programmes (athlétisme, Laser Run, Tabata, HIIT, musculation), sauvegarde locale, export/import JSON.

## Technologies
React 19 · TypeScript 5.9 strict · Vite 7 · Vitest 4 (en place) — service worker maison · IndexedDB (sans bibliothèque, avec copie de secours) · Web Audio API · Capacitor (Android, prévu en phase 7) · Playwright (parcours navigateur).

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

Animations des fiches de tests (`public/schemas/`, sauf le 30-15 IFT, écrit à la main) :

```bash
python3 scripts/generer-schemas.py
```

## Génération PWA / APK
PWA : [docs/HORS-CONNEXION.md](docs/HORS-CONNEXION.md). APK : phase 7 (docs/APK.md à écrire).

## Architecture générale
Résumé dans [docs/CONCEPTION.md](docs/CONCEPTION.md) §2 : un compilateur transforme chaque programme en « ligne du temps » de phases, lue par un moteur unique ; l'audio et l'interface ne font qu'écouter le moteur.
