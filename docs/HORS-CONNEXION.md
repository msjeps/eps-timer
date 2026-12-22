# Installation, hors connexion, mises à jour (phase 6)

## Pour l'utilisatrice
1. **Une première fois avec le Wi-Fi** : ouvrir https://apps.outils-eps.fr/eps-timer/ et attendre « Prête à fonctionner hors connexion. » en bas de l'accueil.
2. **Installer** : bouton « Installer l'application » (Chrome, quand il le propose) ; sinon menu ⋮ → « Ajouter à l'écran d'accueil ». iPad : Partager → « Sur l'écran d'accueil ».
3. **En cours** : plus besoin de réseau (modes, programmes, sons, 12 annonces vocales).
4. **Mise à jour** : avec le Wi-Fi, l'accueil affiche « Nouvelle version prête » → « Mettre à jour ». Bouton « Rechercher une mise à jour » (accueil et Réglages) pour forcer la vérification. Jamais de rechargement tout seul, et le bouton est bloqué pendant une séance. Sans appui, la nouvelle version s'active après fermeture complète de l'appli.
5. **« Pas prête hors connexion »** : des fichiers manquent. Se connecter au Wi-Fi et laisser l'accueil ouvert : réparation automatique. Ne jamais « vider les données du site » (les programmes seraient effacés).

## iPhone et iPad
L'icône installée a son propre rangement, distinct de Safari : l'ouvrir une première fois en Wi-Fi, et importer les programmes saisis dans Safari. Sans installation, Safari peut effacer les données après 7 jours sans visite. L'accueil (encart qu'on peut fermer), « Mes programmes » et l'Aide le rappellent. Une page web ne peut pas ouvrir « Sur l'écran d'accueil » elle-même : l'encart montre l'icône « Partager ».

## Piège : origine partagée avec les autres applis
Toutes les applis de `apps.outils-eps.fr` partagent le même Cache Storage. Au 30/11/2026, les service workers des autres applis suppriment **tous** les caches sauf le leur quand ils se mettent à jour : le cache d'EPS TIMER peut donc disparaître. Parade ici : vérification à chaque retour sur l'appli et réparation si le réseau est là. Hors connexion, rien ne peut réparer : la vraie correction est dans les autres applis (ne supprimer que les caches portant leur propre préfixe). **Avant un cours, vérifier le message « Prête » sur chaque tablette.** L'APK (phase 7) n'est pas concerné.

## Fonctionnement
- `src/sw/precache.ts` (logique pure, testée) et `src/sw/sw.ts` (service worker).
- `scripts/vite-sw.ts` : à la construction, inscrit dans `dist/sw.js` la liste de tous les fichiers et leur empreinte ; le nom du cache (`eps-timer-…`) change dès qu'un fichier change : **rien à incrémenter à la main**.
- Installation « tout ou rien », téléchargement sans cache HTTP (GitHub Pages garde les fichiers 10 minutes).
- Chaque fichier reçu doit avoir l'empreinte prévue à la construction : une page périmée ou un portail Wi-Fi est refusé, l'ancienne version reste (sinon : écran blanc).
- Mise à jour : les fichiers inchangés sont recopiés depuis l'ancien cache, seuls les autres sont téléchargés (et un essai interrompu reprend où il en était). Progression affichée sur l'accueil.
- « Prête » est recontrôlé à chaque retour sur l'accueil.
- Cache d'abord ; on ne supprime que les caches `eps-timer-*`.
- La réparation applique le même contrôle d'empreinte (pas de mélange de versions).
- `src/pwa/offline.ts` : enregistrement, état, recherche de mise à jour (retour sur l'appli, retour du réseau, toutes les heures), installation. Désactivé en développement et dans une appli Capacitor.
- Manifeste : `public/manifest.webmanifest` (plein écran, icône « maskable » `icon-maskable-512.png`).
- Décision : **pas de `vite-plugin-pwa`** (prévu en phase 0). Un service worker maison était nécessaire pour la réparation ; le reste tient en une centaine de lignes.

## Tests
`npm run e2e` : `e2e/pwa.mjs` coupe réellement le serveur (rechargement, voix, enregistrement, séance), vide les caches, interrompt une première installation et simule une nouvelle publication.

## À vérifier sur tablette (mode avion)
Wi-Fi → ouvrir → « Prête » → installer → mode avion → fermer complètement → rouvrir → lancer une séance avec annonces.
