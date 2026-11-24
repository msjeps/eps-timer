# TODO — EPS TIMER

## Priorité 1 (bloquant)
- [x] Validation de la phase 0 (D2–D5 validées le 24/11/2026 ; D1 version WebView à relever, non bloquant).
- [x] Phase 1 : squelette Vite/TS strict, moteur temporel, compilateurs de programmes, tests Vitest avec horloge simulée (24/11/2026).

## Priorité 2 (MVP)
- [ ] Phase 2 : accueil, chronomètre, minuteur, écran de séance, plein écran, affichage élèves ; brancher le moteur (requestAnimationFrame + réveil sur `nextDeadline()`), la sauvegarde de séance (`serialize`/`restore`) et le Wake Lock.
- [ ] Phase 2 : ajouter ESLint (non installé en phase 1 pour limiter les dépendances ; TypeScript strict fait déjà l'essentiel).
- [ ] Phase 3 : éditeurs Tabata, Fractionné (A/B), HIIT, Enchaînement libre, aperçu du déroulé.
- [ ] Phase 4 : sons, voix (clips à enregistrer par Nathalie : liste des phrases et format à lui fournir), profils, réglages, compensation Bluetooth.
- [ ] Phase 5 : mes programmes, bibliothèque, export/import JSON.
- [ ] Phase 6 : PWA hors ligne, mises à jour.
- [ ] **Avant la phase 7 : passer le Mac de Node 25 (non LTS) à Node 24 LTS** avant toute construction d'APK (demandé par Nathalie le 24/11/2026).
- [ ] Phase 7 : APK Capacitor, écran allumé, cycle de vie.
- [ ] Phase 8 : recette, version stable.

## Priorité 3 (après MVP)
- [ ] Second écran sur le même ordinateur (BroadcastChannel).
- [ ] Sons garantis en arrière-plan (service Android natif) si besoin réel.
- [ ] Option : verrouiller l'affichage élèves par le mot de passe prof (ADMINPROF par défaut, charte §7).
