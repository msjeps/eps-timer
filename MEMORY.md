# MEMORY — EPS TIMER

Faits à retenir entre les sessions de travail.

- 24/11/2026 : Phase 0 rédigée (docs/CONCEPTION.md). Phase 0 validée le 24/11. D2 voix = clips enregistrés par Nathalie ; D3 APK = procédure habituelle sur le Mac ; D4 durées modifiables seulement avant la séance ; D5 police système grasse tabular-nums pour les chiffres géants (Courier New ailleurs). D1 (version WebView) toujours inconnue.
- Dépôt de départ vide (README seul).
- Instructions communes et charte : ~/AndroidStudioProjects/CLAUDE.md, DESIGN-SYSTEM-EPS.md, LECONS-TECHNIQUES.md, .claude/agents/ (sur le Mac). Lues le 24/11/2026.
- Précédent React + Capacitor 8 sur la flotte : EPSetVIDEO.
- CLAUDE.md de l'app : non versionné (convention), gardé dans le dossier local EPS TIMER.
- Flotte cible : 15 Lenovo TB-X606F (P22T), Android 10, WebView figée (détails : Outils-eps/outils-eps-v2/memory/hardware_limitations.md sur le Mac).
- APK des autres applis distribués via GitHub Releases (`releases/latest/download/…apk`).
- 24/11/2026 : règle Git — travail et commits en local dans ~/AndroidStudioProjects/EPS TIMER ; pas de push GitHub avant que le projet soit bien avancé (décision de Nathalie).
- 24/11/2026 : Phase 1 terminée (moteur src/engine, compilateurs src/programs, 64 tests verts). Versions : React 19.3, TS 5.9.3, Vite 7.3.8, Vitest 4.1.12 (Vite 8 / TS 7 écartés : trop récents). Passage manuel absorbé si la phase vient de changer (< 500 ms).
- 24/11/2026 : Phase 2 terminée (version 0.2). Écrans dans src/ui/screens, pilote de séance src/session/sessionController.ts (boucle rAF + réveil sur nextDeadline, sauvegarde localStorage `epstimer_session`). Parcours navigateur : `npm run e2e` (Playwright déjà présent dans l'environnement cloud). Sons provisoires en attendant la phase 4.
- 24/11/2026 : Phase 2 validée après retouches demandées par Nathalie : boutons de séance plus grands ; « Affichage élèves » → bouton « Plein écran » (icône SVG quatre coins, fusionné avec le plein écran du navigateur). Fond de séance aux couleurs de phase CONSERVÉ (elle l'apprécie ; expliquer les choix visuels plutôt que de les laisser implicites).
- 24/11/2026 : Phase 3 terminée (version 0.3). Éditeurs dans src/ui/editors (StepCard commun), brouillons localStorage `epstimer_draft_*` vérifiés par src/programs/shape.ts, exemples dans src/programs/defaults.ts, aperçu src/ui/screens/PreviewScreen.tsx, lancement src/ui/launch.ts. Pas de <select> ni de <input type=color> (WebView) : boutons de choix et pastilles.
- 25/11/2026 : Phase 3 validée (après retouche : cartes d'étape teintées avec bordure complète, sans liseré gauche). Phase 4 terminée (version 0.4) : src/audio (cues.ts pur + cueScheduler.ts programme sur l'horloge audio 1,5 s à l'avance), réglages `epstimer_sound_settings`, écran #/sons. Clips de voix attendus dans public/voix/<id>.mp3 (liste docs/VOIX.md), conversion ffmpeg.
- 30/11/2026 : Nathalie demande un envoi sur GitHub pour tester la PWA sur les tablettes avant l'APK : `main` poussé, GitHub Pages par GitHub Actions (`.github/workflows/pages.yml`). Réglage unique côté GitHub : Settings > Pages > Source = GitHub Actions.
- 30/11/2026 : phase 4 validée. Volume des voix uniformisé (-14 LUFS, script scripts/convertir-voix.py). Phase 5 terminée (version 0.5) : programmes dans IndexedDB + copie localStorage `epstimer_programmes_secours` (src/storage), lien éditeur ↔ programme `epstimer_lien_<mode>`, bibliothèque src/programs/library.ts, échange JSON src/storage/exchange.ts. Pas de dépendance `idb` (décision : 60 lignes suffisent).
- 30/11/2026 : les 12 phrases de Nathalie (dossier local sons/, .m4a, non versionné) sont converties par scripts/convertir-voix.py dans public/voix/*.mp3 et chargées par l'appli (12 sur 12).
- 30/11/2026 : Mac passé à Node 24.22.3 LTS (Homebrew `node@24`, lié de force ; npm 11.19.1). L'ancienne formule `node` (25) a été désinstallée le 30/11/2026. Contrôle après un `brew upgrade` : `node -v` doit répondre v24. Playwright n'est pas dans le projet : sur le Mac, l'installer dans un dossier à part et lancer `NODE_PATH=<dossier>/node_modules node e2e/smoke.mjs` après `npm run build`. 125 tests unitaires et 24 parcours e2e OK sous Node 24.
