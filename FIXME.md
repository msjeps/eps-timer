# FIXME — EPS TIMER

Aucun bug connu (voir les limites ci-dessous).

## Points techniques à surveiller
- Commandes écran verrouillé / casque (0.40) : tests à bande-son seulement, jamais essayées sur appareil.
- Minuteur limité à 6 h (0.40) : un programme enregistré plus long apparaît « à corriger ».
- Écran verrouillé : le temps est rattrapé au retour (0.36). La bande-son du VAMEVAL reste audible sur iPhone ; les bips de synthèse (Tabata, minuteur) ne sont pas garantis.
- Veille : si l'heure de l'appareil est avancée à la main pendant qu'une séance est en arrière-plan, l'écart est compté comme une veille.
- Cache hors ligne effaçable par les autres applis de la même adresse (docs/HORS-CONNEXION.md) : réparé au retour du réseau seulement.
- Consignes iPhone / iPad et progression du téléchargement vérifiées dans Chromium seulement (agent utilisateur simulé).
- Passage de la 0.37 à la 0.38 : la progression ne s’affichera qu’à partir de la mise à jour suivante (la page ouverte est encore l’ancienne).
- Hors connexion et installation testés dans Chromium sur Mac, pas encore sur P22T ni sur iPad.
- WebView figée des Lenovo P22T : risque d'écran blanc si la cible JS est trop récente.
- PowerVR GE8320 : `linear-gradient` + `border-radius` sur un même élément = invisible. Ne pas utiliser de dégradés.
- `speechSynthesis` absent de la WebView Android : prévoir clips audio / plugin natif.
- Téléchargement de fichier impossible dans la WebView : export JSON via Filesystem + Share.
- `npm install` échoue sans `legacy-peer-deps` (bogue npm 10 sur les dépendances facultatives de Vitest) : contourné par `.npmrc`. À retirer quand npm sera corrigé.
- Wake Lock absent avant Chrome 84 : si la WebView des tablettes est plus ancienne, la PWA ne peut pas empêcher la veille (l'APK le fera par `FLAG_KEEP_SCREEN_ON`).
- Plein écran : le retour des commandes par double toucher est testé à la souris dans Chromium, pas encore au doigt sur tablette.
- Les noms d'étapes libres (« Gainage »…) ne sont pas lus à voix haute : des clips enregistrés ne peuvent dire que des phrases fixes (D2).
- Sons testés dans Chromium (tests automatiques + programmation vérifiée par tests unitaires) ; pas encore écoutés en gymnase ni sur P22T.
- Brouillons des éditeurs dans localStorage (volontaire : petits et relus à chaque ouverture) ; les programmes enregistrés sont dans IndexedDB + copie de secours.
- Export JSON : téléchargement classique dans le navigateur, partage sur iPhone/iPad ; ne marchera pas tel quel dans l'APK (phase 7 : Filesystem + Share).
- Import : sur certaines tablettes Android, le sélecteur de fichiers peut griser les .json venant de Drive (type inconnu) : aucun filtre de type n'est imposé pour l'éviter.

- 23/12/2026 (corrigé) : le parcours « deux onglets » échouait par moments parce que le test comptait les programmes avant la fin de leur chargement. L’appli n’était pas en cause.
- 30-15 IFT (0.57) : bande reconstruite d’après le protocole de Buchheit (0,7 s par demi-tour ajoutée après la ligne), pas copiée du fichier officiel : le placement des bips autour des demi-tours peut différer légèrement. Les VIFT relevées avec les versions 0.16 à 0.56 ne sont pas comparables.
- 30-15 IFT : la VIFT de l’appli compte le palier entamé (choix de Nathalie), la VIFT publiée seulement les paliers entiers.
- Animations des tests : textes petits sur un téléphone en portrait, même agrandies (tourner le téléphone).
- Animation agrandie : SVG placé dans la page à cause de Safari (traînées avec `<img>`) ; ne le faire qu’avec les fichiers livrés avec l’appli.
- Saisie des résultats : une seule série par test ; sans « Effacer », les tours d’un nouveau groupe s’ajoutent aux anciens.
- Comptage des tours : sur l’appareil qui fait tourner le test seulement ; un second toucher dans les 3 s est ignoré (un tour de 50 m dure bien plus).
- Son des tours : coupé avec « Son : inactif » ; peut l’être par le mode silencieux de l’iPhone ; pas de vibration sur iPhone.
- 30-15 IFT : `deroulementIft` (tests.ts) et la bande (`generer-bandes-voix.py`) font le même calcul en double : les modifier ensemble.
- 30-15 IFT (0.60) : à un départ de 8,5 à 10 km/h, la bande saute les premiers paliers ; le démarrage n’a pas été écouté sur appareil.
- Suivi (0.61) : comme sur les autres tests, un élève relevé au tout début du palier 1 obtient 7,5 km/h.
- Sports à sets (volley, badminton) : la séance collective exige une durée de jeu ; un set finit au score, il faut alors une durée large puis « Suivant ».
- Temps morts (0.78) : si l’appli est fermée pendant un temps mort, la séance reprend en pause et le temps mort reste compté. Son non vérifié sur un vrai appareil.
- Chrono par coureur (0.77) : une seule course à la fois, à exporter avant « Nouvelle course » ; sur un même appareil seulement. Un second toucher sur la même case dans la seconde qui suit est ignoré. Arrivées groupées avec une classe entière : pas encore essayées (la grille peut défiler).
