# TODO — EPS TIMER

## Priorité 1 (bloquant)
- [x] Validation de la phase 0 (D2–D5 validées le 24/11/2026 ; D1 version WebView à relever, non bloquant).
- [x] Phase 1 : squelette Vite/TS strict, moteur temporel, compilateurs de programmes, tests Vitest avec horloge simulée (24/11/2026).

## Priorité 2 (MVP)
- [x] Phase 2 : accueil, chronomètre, minuteur, écran de séance, plein écran, reprise après fermeture, écran allumé (validée le 24/11/2026).
- [ ] Ajouter ESLint (reporté : TypeScript strict fait déjà l'essentiel).
- [ ] Deux fenêtres ouvertes sur l'appli : détecter via l'événement `storage` et cesser d'écrire dans la 2ᵉ (convention LECONS-TECHNIQUES).
- [ ] Essai sur une vraie tablette P22T : lisibilité à 15 m, double toucher du mode plein écran, fluidité.
- [x] Phase 3 : éditeurs Tabata, Fractionné (A/B), HIIT, Enchaînement libre, aperçu du déroulé (24/11/2026).
- [x] Phase 4 : sons, voix, profils, réglages, compensation Bluetooth (25/11/2026).
- [x] 12 clips de Nathalie convertis et installés dans public/voix/ (30/11/2026).
- [ ] Écouter le calage des annonces (« trois, deux, un, go ») sur une P22T.
- [ ] Essai en gymnase : distinction des sons, volume, avance Bluetooth avec l'enceinte du collège.
- [x] Phase 5 : mes programmes, bibliothèque, export/import JSON (30/11/2026).
- [ ] Essai réel de transfert de programmes entre 2 tablettes (fichier par Drive ou Bluetooth), avec la version web de test https://apps.outils-eps.fr/eps-timer/.
- [ ] Relever la version de Chrome / WebView des tablettes pendant l'essai (décision D1).
- [ ] Relire la bibliothèque avec Nathalie (durées et noms des 14 programmes types).
- [ ] Phase 6 : PWA hors ligne, mises à jour (mettre les clips public/voix/*.mp3 dans le cache hors ligne ; déclarer `icon-192.png` et `icon-512.png` dans le manifeste).
- [ ] **Avant la phase 7 : passer le Mac de Node 25 (non LTS) à Node 24 LTS** avant toute construction d'APK (demandé par Nathalie le 24/11/2026).
- [ ] Phase 7 : APK Capacitor, écran allumé, cycle de vie ; export JSON par Filesystem + Share (src/platform/files.ts) et vérifier le choix de fichier à l'import.
- [ ] Phases 6-7 : icônes « maskable » / Android : réduire le logo sur fond bleu nuit (il touche trop les bords pour être découpé en rond).
- [ ] Phase 8 : recette, version stable.

## Priorité 3 (après MVP)
- [ ] Second écran sur le même ordinateur (BroadcastChannel).
- [ ] Sons garantis en arrière-plan (service Android natif) si besoin réel.
- [ ] Option : verrouiller le mode plein écran par le mot de passe prof (ADMINPROF par défaut, charte §7).
