# FIXME — EPS TIMER

Aucun bug connu (phase 1 : 64 tests verts).

## Points techniques à surveiller
- WebView figée des Lenovo P22T : risque d'écran blanc si la cible JS est trop récente.
- PowerVR GE8320 : `linear-gradient` + `border-radius` sur un même élément = invisible. Ne pas utiliser de dégradés.
- `speechSynthesis` absent de la WebView Android : prévoir clips audio / plugin natif.
- Téléchargement de fichier impossible dans la WebView : export JSON via Filesystem + Share.
- `npm install` échoue sans `legacy-peer-deps` (bogue npm 10 sur les dépendances facultatives de Vitest) : contourné par `.npmrc`. À retirer quand npm sera corrigé.
- Couche audio (phase 4) : ignorer les événements dont `lateMs` dépasse ~300 ms (voir docs/MOTEUR.md §5).
- Sons de la phase 2 PROVISOIRES (`src/audio/provisionalSounds.ts`) : à remplacer par la bibliothèque et les réglages de la phase 4.
- Wake Lock absent avant Chrome 84 : si la WebView des tablettes est plus ancienne, la PWA ne peut pas empêcher la veille (l'APK le fera par `FLAG_KEEP_SCREEN_ON`).
- Plein écran : le retour des commandes par double toucher est testé à la souris dans Chromium, pas encore au doigt sur tablette.
- Éditeurs (phase 3) : le choix du son de début / fin par séquence et l'annonce vocale par étape ne sont pas encore proposés à l'écran (phase 4 : sons et voix). Les noms d'étapes libres ne pourront pas être lus à voix haute avec des clips enregistrés (décision D2) : seules les phrases fixes enregistrées par Nathalie seront annoncées.
- Brouillons des éditeurs dans localStorage en attendant IndexedDB (phase 5).
