# FIXME — EPS TIMER

Aucun bug (pas encore de code).

## Points techniques à surveiller
- WebView figée des Lenovo P22T : risque d'écran blanc si la cible JS est trop récente.
- PowerVR GE8320 : `linear-gradient` + `border-radius` sur un même élément = invisible. Ne pas utiliser de dégradés.
- `speechSynthesis` absent de la WebView Android : prévoir clips audio / plugin natif.
- Téléchargement de fichier impossible dans la WebView : export JSON via Filesystem + Share.
