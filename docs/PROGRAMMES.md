# Mes programmes, bibliothèque, échange entre tablettes (phase 5)

## Ce que l'on peut faire
- **Enregistrer** depuis n'importe quel mode (Minuteur, Tabata, Fractionné, Pyramidal, HIIT, EMOM, AMRAP, Séance collective, Enchaînement libre) : bandeau en haut de l'éditeur, nom + catégorie.
- Le bandeau indique le programme ouvert et « Modifications non enregistrées » dès qu'un réglage change. « Enregistrer » met à jour le programme, « Enregistrer une copie » en crée un nouveau.
- **Mes programmes** (roue crantée de l’accueil) : Démarrer, Modifier (ouvre l'éditeur), favori (★, en tête de liste), et sous « Plus » : Aperçu du déroulé, Renommer (nom et catégorie), Dupliquer, Exporter ce programme, Supprimer (confirmé). Tri : favoris puis ordre alphabétique ; filtres par catégorie quand il y en a plusieurs.
- **Bibliothèque** : 23 programmes types (VMA 30-30, 45-15, pyramides, course en durée, test de Cooper, Laser Run, Tabata, circuits, EMOM, AMRAP, musculation, étirements), en lecture seule : Démarrer, Modifier (ouvre l'éditeur comme modèle, sans le lier), Copier dans Mes programmes.
- Ouvrir un programme dans un éditeur qui contient un réglage non enregistré demande confirmation (rien n'est perdu sans prévenir).
- « Revenir à l'exemple » dans un éditeur détache le programme ouvert (on repart d'un réglage neuf).

## Échange entre tablettes
(À l’écran : « Sauvegarder ou transférer ».)
1. Tablette A : Mes programmes → **Exporter tout** (ou « Plus » → Exporter ce programme).
   Fichier `EPS-TIMER_programmes_30-11-2026_18h22.json` (date ET heure, convention du workspace ; un seul programme : `EPS-TIMER_<nom>_…json`).
2. Envoyer le fichier (Drive, mail, Bluetooth, clé USB).
3. Tablette B : Mes programmes → **Importer un fichier**. Un résumé s'affiche avant d'importer.

Règles d'import : un programme déjà présent à l'identique est ignoré ; un programme de même identifiant mais modifié est ajouté en copie « (importé) » ; **rien n'est jamais écrasé**. Les entrées illisibles sont ignorées et comptées ; un fichier qui n'est pas un fichier EPS TIMER est refusé avec un message clair. Un fichier d'une version plus récente de l'appli est refusé (« mettez l'appli à jour »). Limite : **300 programmes par appareil** (`MAX_PROGRAMS`) ; un import qui la dépasserait est refusé en entier, comme un fichier de plus de 2 Mo.

## Où sont rangés les programmes (décision technique)
- Base principale : **IndexedDB** (`eps-timer` / `donnees` / clé `programmes`), la liste entière en un bloc avec un numéro de version.
- Copie de secours : **localStorage** `epstimer_programmes_secours`, écrite en même temps. IndexedDB est réputée « parfois instable » sur les tablettes : au démarrage, l'appli garde la copie la plus récente des deux et remet l'autre à jour. Si IndexedDB ne répond pas (4 s), l'appli continue sur la copie de secours et l'affiche.
- Un enregistrement attend la fin du chargement, puis s'applique à la dernière liste enregistrée : rien n'est effacé si on touche « Enregistrer » très tôt, ou si deux onglets sont ouverts (l'autre onglet se met à jour à l'écran).
- Un programme abîmé est écarté au démarrage, **gardé à part** (`epstimer_programmes_rejetes`), jamais effacé ; l'écran le signale.
- `navigator.storage.persist()` est demandé au premier enregistrement.
- Pas de bibliothèque `idb` (prévue en phase 0) : lire et écrire un bloc tient en 60 lignes, une dépendance de moins.
- Dans l'APK (phase 7), l'export passera par les plugins Capacitor Filesystem + Share (la WebView ignore les téléchargements) : tout passe par `src/platform/files.ts`.

## Code
- `src/storage/programStore.ts` : les deux copies, sans React ni navigateur (testé avec des supports en mémoire).
- `src/storage/backends.ts` : IndexedDB et localStorage réels.
- `src/storage/exchange.ts` : nom des fichiers, export, lecture et plan d'import.
- `src/programs/library.ts` : bibliothèque ; `src/programs/labels.ts` : noms des catégories et des modes.
- `src/ui/programs.ts` : lien avec l'interface ; `src/ui/components/ProgramBar.tsx` : bandeau des éditeurs ; écrans `ProgramsScreen.tsx`, `LibraryScreen.tsx`.
