# TODO — EPS TIMER

## Priorité 1 (bloquant)
- [x] Validation de la phase 0 (D2–D5 validées le 24/11/2026 ; D1 version WebView à relever, non bloquant).
- [x] Phase 1 : squelette Vite/TS strict, moteur temporel, compilateurs de programmes, tests Vitest avec horloge simulée (24/11/2026).

## Priorité 2 (MVP)
- [ ] Groupes de VMA (docs/PLAN-GROUPES-VMA.md) : étape 1 faite (0.81, en local) ; 2 effort en distance, 3 écran des VMA, 4 écran de séance, 5 aides et essai.
- [ ] Aides (0.80) : en ligne ; à relire par Nathalie.
- [ ] Temps mort technique (0.79) : en ligne ; à essayer.
- [ ] Temps morts (0.78) : en ligne ; à essayer sur tablette (son de reprise, plein écran).
- [x] Chrono par coureur (0.77) : en ligne, premier retour de Nathalie positif (02/01/2027).
- [ ] Chrono par coureur : essayer avec une classe entière, sur tablette et iPhone (arrivées groupées, annulation, export ouvert dans Sheets).
- [x] Écran « Calculateur simple » (0.75, 02/01/2027).
- [ ] Calculateur simple et accueil en 4 rubriques (0.74, 0.75) : essayer sur tablette.
- [x] Animations agrandies sur iPhone (0.66) : confirmé réglé le 01/01/2027.
- [x] Cases « +1 tour » et « tic » (0.71) : confirmé sur l’appareil de Nathalie le 01/01/2027.
- [ ] Animations des tests (0.63 à 0.67) : regarder sur P22T (fluidité, agrandissement en portrait et paysage) ; valider le départ sur la piste de 400 m.
- [ ] Saisie des résultats (0.69, 0.70) : essayer sur tablette avec une classe (clavier, défilement, export Excel ouvert dans Sheets, données toujours là après fermeture).
- [ ] Comptage des tours : essayer avec une classe entière (la grille défile) et avec l’enceinte.
- [ ] À voir selon l’usage : plusieurs groupes par test (une seule série aujourd’hui) ; « Coureur » aussi dans le suivi en direct (il dit encore « Élève »).
- [x] 30-15 IFT (0.57 à 0.59, en ligne) : écouter la consigne et la bande, essayer avec les trois lignes, comparer si possible au fichier officiel (30-15ift.com) ; voir l’animation sur tablette.
- [ ] Suivi au Gacon et au 30-15 IFT (0.61) : essayer sur tablette (cases, résultats, export). À voir : des allures en % de VIFT (85 à 100 %).
- [ ] Palier entamé (0.58) : essayer la saisie du temps dans les deux calculateurs.
- [x] Audit scientifique, Cooper : vitesse moyenne affichée et avertissement quand la formule passe dessous (0.62).
- [x] Audit scientifique, vocabulaire : « VMA estimée à partir du test Luc Léger » (0.62).
- [x] Audit scientifique, 36/24 : coefficient 100 % coché par défaut (0.62).
- [x] Audit scientifique : notes sur 10 retirées, zones de travail annoncées « repères indicatifs » (0.62). À essayer sur tablette.
- [ ] Calculateur VMI / VIFT : compléter (distances pour 10 à 60 s, temps sur 50, 100, 200 m, lancer une séance). Pour la VIFT, plage 85 à 100 % (Buchheit).
- [x] Après audit (01/12/2026) : confirmer avant de remplacer une séance en cours (0.36).
- [x] Après audit : empêcher un enregistrement avant la fin du chargement des programmes (fait en 0.38).
- [ ] Après audit : mesurer sur P22T « Mes programmes » avec 300 programmes.
- [x] Phase 2 : accueil, chronomètre, minuteur, écran de séance, plein écran, reprise après fermeture, écran allumé (validée le 24/11/2026).
- [ ] Lot E : essayer la 0.40 sur appareil (encoches, commandes écran verrouillé). Départ du Luc Léger à 8 km/h confirmé le 22/12/2026.
- [ ] VMA / VMI (0.55) : relire les textes et essayer sur tablette.
- [ ] Fiches des tests intermittents (0.56) : relire sur tablette ; pendant le Gacon, vérifier l’alternance « Aller » / « Retour ».
- [ ] Consignes parlées (0.54) : les écouter en entier, essayer sur tablette et iPhone (enchaînement consigne puis bande, « Passer la consigne »).
- [ ] Zones travaillées du calculateur de VMA (0.53) : valider le classement des bornes, essayer sur tablette.
- [ ] Aide « ? » par écran (0.52) : relire les textes et essayer sur tablette.
- [ ] Allures de toute la série (0.50) : essayer sur tablette. Import CSV (séries faites sur deux appareils) : non construit, à voir selon l’usage.
- [ ] Suivi en direct : essayer sur tablette, puis photos des élèves (étape 2, après accord droit à l’image).
- [ ] Léger-Boucher : écouter la bande au-delà du palier 3 sur un appareil.
- [ ] Ajouter ESLint (reporté : TypeScript strict fait déjà l'essentiel).
- [x] Deux fenêtres ouvertes sur l'appli : rien n'est écrasé (fait en 0.38).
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
- [x] Phase 6 : PWA hors ligne, mises à jour (30/11/2026).
- [ ] Accueil 0.9 (rendu validé sur captures le 01/12/2026) : le contrôler sur une P22T (reflet, ombres, enfoncement au toucher, largeur en portrait).
- [ ] Essai en mode avion sur une tablette (marche à suivre : docs/HORS-CONNEXION.md).
- [ ] Autres applis de apps.outils-eps.fr : ne supprimer que leurs propres caches.
- [x] Avant la phase 7 : Mac passé de Node 25 à Node 24 LTS (30/11/2026, Homebrew `node@24`).
- [ ] Phase 7 : APK Capacitor, écran allumé, cycle de vie ; export JSON par Filesystem + Share (src/platform/files.ts) et vérifier le choix de fichier à l'import.
- [x] Icône « maskable » (logo réduit sur fond bleu nuit, 30/11/2026).
- [ ] Phase 7 : icônes Android à partir de `icon-maskable-512.png`.
- [x] Mise à la charte outils-eps (30/11/2026, version 0.7).
- [ ] Phase 8 : recette, version stable ; compléter l'aide (lien APK en texte brut, guide professeur).

## Priorité 3 (après MVP)
- [ ] Second écran sur le même ordinateur (BroadcastChannel).
- [ ] Sons garantis en arrière-plan (service Android natif) si besoin réel.
- [ ] Option : verrouiller le mode plein écran par le mot de passe prof (ADMINPROF par défaut, charte §7).

## Extension demandée le 05/12/2026 (à faire AVANT la phase 7, plan à valider)
Décisions de Nathalie : tests en bande-son seule (aucune donnée élève) ; intensités en mots (pas de % VMA).
- [x] − / + à la seconde et durées sur une ligne (20/12/2026, à valider sur P22T : appui long).
- [x] Lot A, fractionné : intensités et vocabulaire série / répétition (20/12/2026).
- [ ] Relire la bibliothèque avec Nathalie pour y ajouter des intensités (VMA courte, seuil…).
- [x] Lot B, fitness : EMOM, AMRAP (20/12/2026, en local ; Tabata et intervalles personnalisés existaient déjà).
- [x] VAMEVAL : bande-son intégrée dans la 0.12 (à essayer sur tablette : calage son / chrono, pause).
- [x] Luc Léger, Léger-Boucher, Cooper, demi-Cooper faits le 20/12/2026, avec la voix de Nathalie (en ligne, à essayer sur tablette, textes de règle à valider).
- [ ] Essayer sur tablette la 0.20 (menu roue crantée).
- [ ] Essayer le mode Pyramidal (0.31) sur tablette et smartphone.
- [ ] Essayer l'AMRAP en « Temps écoulé » (0.30) sur tablette et smartphone.
- [ ] Essayer sur tablette la 0.29 (cartes sans bordure gauche et tuiles colorées, menu Réglages, boutons − / + du calculateur VMA, confirmation « Effacer les tours »).
- [ ] Essayer sur tablette la 0.23 (liste des phrases retirée, avance Bluetooth en secondes, sans volume ni profil Silencieux).
- [ ] Essayer sur tablette la 0.19 (Stop et export CSV du chronomètre, fin du minuteur).
- [x] Chronomètre : temps et tours conservés au rechargement (0.36).
- [x] Sports collectifs : séance collective (périodes, pauses, changement, rotations, rôles ; temps morts retirés en 0.18) faite le 21/12/2026 (en ligne en 0.18, à essayer sur tablette).
- [x] Calculateur de VMA (calcul depuis un test, allures, distance à x %, temps à x %) fait le 21/12/2026 (en ligne, à essayer sur tablette, formules à valider).
- [ ] Notes de fiabilité retirées des tests intermittents (décision du 24/12/2026) ; relire les fiches des tests VMA (`src/programs/fiches.ts`). Essai sur tablette des bandes Gacon et 30-15 IFT (rythme des bips à écouter).
- [ ] Test 36/24 : tableau de comparaison avec le VAMEVAL (`TESTS VMA/Comparatif_VMA_36-24_VAMEVAL.xlsx`, coefficient 0,87 en multiplication) ; compteur de plots saisis à l'écran ? (décision à prendre).
- [ ] Essayer EMOM et AMRAP sur un vrai TB-X606F (la Lenovo branchée au Mac est une TB125FU, trop récente pour juger la fluidité).
- [x] Lot C, tests à paliers : Luc Léger, VAMEVAL, Léger-Boucher, Gacon 45-15, 30-15 IFT, « 36/24 » (protocole à préciser).
- [x] Lot D, tests à durée fixe : demi-Cooper (6 min), Cooper (12 min).
- [x] Avant les lots C et D : fiche de chaque protocole (source, vitesses, paliers, plots, bips) validée par Nathalie.

## Ajustements demandés le 23/12/2026 (dans l'ordre, validation entre chaque)
- [x] G1 : temps montant ou descendant, « Total écoulé », récupération finale du HIIT (0.44, à essayer sur appareil).
- [x] G2 : bips des bandes de tests — bip actuel (A) gardé le 23/12/2026 ; essai en extérieur à faire plus tard (`TESTS VMA/extrait-bips.m4a`, local).
- [x] Nombre d’élèves suivis au choix, de 2 à 18 (0.45, à essayer sur appareil). F1 (listes de classe) abandonné.
- [x] F5 : tableau des allures selon la VMA pour toute la série (0.49, 0.50 ; à essayer sur tablette).
- [ ] G3 : éditeur « Muscu » pour un élève ou un groupe (séries en durée, répétitions ou jusqu'à l'échec ; charge en texte libre ; sans suivi par élève).
- [ ] G4 : ambiance sonore par programme (Réglage général / Gymnase / Extérieur).

## Audit (détail et priorités : AUDIT-SUIVI.md, non versionné)
- [x] Lot A (0.32) et lot B (0.36).
- [ ] Essais 0.36 : appel reçu pendant un Tabata, Tabata écran verrouillé, tablettes Android.
- [x] Lot C : lisibilité de l’écran de séance (0.37).
- [x] Lot D : hors réseau et données (0.38).
- [ ] Essais 0.38 : mise à jour depuis la 0.37, mode avion ensuite, icône iPhone / iPad.
- [ ] Essais 0.37 : lisibilité à 15 m, pause, paysage et portrait, iPhone, iPad et tablette.
