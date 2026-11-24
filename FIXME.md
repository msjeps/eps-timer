# FIXME — EPS TIMER

Aucun bug connu (phase 1 : 64 tests verts).

## Points techniques à surveiller
- WebView figée des Lenovo P22T : risque d'écran blanc si la cible JS est trop récente.
- PowerVR GE8320 : `linear-gradient` + `border-radius` sur un même élément = invisible. Ne pas utiliser de dégradés.
- `speechSynthesis` absent de la WebView Android : prévoir clips audio / plugin natif.
- Téléchargement de fichier impossible dans la WebView : export JSON via Filesystem + Share.
- `npm install` échoue sans `legacy-peer-deps` (bogue npm 10 sur les dépendances facultatives de Vitest) : contourné par `.npmrc`. À retirer quand npm sera corrigé.
- Couche audio (phase 4) : ignorer les événements dont `lateMs` dépasse ~300 ms (voir docs/MOTEUR.md §5).
