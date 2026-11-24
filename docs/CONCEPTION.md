# EPS TIMER — Dossier de conception (Phase 0)

Date : 24/11/2026 · Statut : **en attente de validation** (aucun code applicatif écrit)

---

## 1. Audit de l'existant

| Élément | Constat |
|---|---|
| Dépôt `msjeps/eps-timer` | Vide : un seul `README.md` de deux lignes, un commit initial. Rien à supprimer, aucune contrainte héritée. |
| Dossier local `AndroidStudioProjects/EPS TIMER` | Vide. |
| Charte `DESIGN-SYSTEM-EPS.md` | **Introuvable** dans le dépôt, dans le dossier EPS TIMER et dans `Outils-eps`. Elle est citée dans `site-wordpress/docs/phase2-homepage/todo-phase2.md` comme « charte des apps, qui ne fixe aucune valeur de couleur ». → À me transmettre (voir décision D0). En attendant, je m'appuie sur la palette mesurée d'outils-eps.fr (marine `#0E2147` / `#1B3572`, orange `#E8520A`). |
| Matériel cible | Fiche `outils-eps-v2/memory/hardware_limitations.md` : flotte de **15 Lenovo TB-X606F (Helio P22T)**, Android 10, **WebView figée version d'usine**, GPU PowerVR GE8320 faible. C'est la contrainte technique la plus forte du projet. |
| Distribution APK habituelle | GitHub Releases (`releases/latest/download/xxx.apk`), lien depuis outils-eps.fr. |

### Leçons déjà apprises sur les tablettes (reprises telles quelles)
- `linear-gradient` + `border-radius` sur le même élément = élément invisible → **aucun dégradé** dans l'interface.
- Polices externes peu fiables → **polices système uniquement** (Roboto sur Android, dont les chiffres ont tous la même largeur : le temps ne « tremble » pas).
- Animations lourdes = saccades → seulement `transform` / `opacity`, et l'affichage du temps ne se redessine que quand le chiffre change.
- IndexedDB signalé « parfois instable » → couche de stockage isolée, avec repli possible sur localStorage (les programmes pèsent quelques Ko).

---

## 2. Architecture technique proposée

```
┌──────────────────────────────────────────────────────────┐
│  Interface React (écrans, éditeurs, affichage élèves)    │  ← ne calcule aucun temps
├──────────────────────────────────────────────────────────┤
│  Pont React  : useSyncExternalStore(engine)              │  ← lit l'état, envoie des commandes
├───────────────┬───────────────────┬──────────────────────┤
│  MOTEUR       │  AUDIO            │  PLATEFORME          │
│  (TS pur)     │  (Web Audio +     │  (Wake Lock, plein   │
│  horloge      │   voix)           │   écran, Capacitor)  │
│  injectable   │  écoute les       │                      │
│               │  événements       │                      │
├───────────────┴───────────────────┴──────────────────────┤
│  Compilateur : programme (Tabata, HIIT, fractionné…)     │
│                → « ligne du temps » plate de phases       │
├──────────────────────────────────────────────────────────┤
│  Stockage : IndexedDB (programmes, réglages) + JSON      │
└──────────────────────────────────────────────────────────┘
```

**Idée clé : un seul moteur pour tous les modes.** Chaque mode (minuteur, Tabata, fractionné, HIIT, enchaînement libre) a son propre éditeur, mais tous produisent la même chose : une liste ordonnée de phases (nom, durée, type, couleur, sons, voix, cycle n°, répétition n°…). Le moteur ne connaît que cette liste. Conséquence : un bug corrigé dans le moteur l'est pour les six modes, et les tests portent sur une seule mécanique. Le chronomètre (mode 1) compte vers le haut sans fin : il a un petit moteur dédié, mais sur la même horloge.

### Pile technique

| Rôle | Choix | Pourquoi |
|---|---|---|
| Interface | React 19 + TypeScript strict | Demandé ; adapté à des éditeurs riches. |
| Construction | Vite | Rapide, standard. |
| Navigation | Petite navigation maison par `#/ecran` | Évite une dépendance (react-router) pour ~10 écrans. |
| État global | Aucun outil externe : le moteur est un objet TS « abonnable », lu via `useSyncExternalStore` | Pas de Redux/Zustand nécessaire. |
| PWA | `vite-plugin-pwa` (Workbox) | Manifest, service worker, mise en cache, notification de mise à jour. |
| Stockage | IndexedDB via `idb` (≈ 1 Ko) | Demandé ; `idb` rend l'API lisible et fiable. |
| Sons | Web Audio API, sons **synthétisés** dans le code | Aucun fichier, aucun réseau, son identique partout. |
| Voix | Clips audio préenregistrés + synthèse vocale si disponible | Voir §6 et décision D2. |
| Android | Capacitor (version stable courante) + plugins officiels/communautaires | Demandé. |
| Tests | Vitest (unitaires, horloge simulée) + Playwright (parcours complets, mode hors ligne) | Playwright est déjà disponible dans l'environnement. |

Le CSS sera écrit à la main avec des variables (`--phase-effort`, etc.) : pas de Tailwind ni de bibliothèque de composants, pour garder une appli légère sur les P22T.

---

## 3. Organisation des dossiers

```
eps-timer/
├─ src/
│  ├─ engine/            ← cœur, aucune dépendance à React ni au navigateur
│  │  ├─ clock.ts            horloge (réelle = performance.now, simulée pour les tests)
│  │  ├─ timeline.ts         types Phase / Timeline
│  │  ├─ sequenceEngine.ts   machine à états des programmes
│  │  ├─ stopwatch.ts        chronomètre + tours
│  │  ├─ events.ts           types d'événements (début effort, bip, fin…)
│  │  └─ __tests__/
│  ├─ programs/          ← modèles de chaque mode + compilateurs → Timeline
│  │  ├─ timer.ts  tabata.ts  interval.ts  hiit.ts  freeflow.ts
│  │  ├─ library/            programmes préchargés (athlé, Laser Run, muscu…)
│  │  └─ __tests__/
│  ├─ audio/             ← synthèse des sons, planification, voix, profils
│  ├─ storage/           ← IndexedDB, export/import JSON, migrations de format
│  ├─ platform/          ← Wake Lock, plein écran, visibilité, ponts Capacitor
│  ├─ ui/
│  │  ├─ screens/            Accueil, Chrono, Minuteur, éditeurs, Séance, Affichage élèves, Réglages
│  │  ├─ components/         gros boutons, sélecteur de durée, barre de progression…
│  │  └─ theme/              variables CSS, couleurs de phase
│  └─ main.tsx
├─ public/               ← icônes, clips voix
├─ android/              ← généré par Capacitor (phase 7)
├─ e2e/                  ← tests Playwright
├─ docs/                 ← CONCEPTION.md, MOTEUR.md, SONS.md, APK.md
├─ README.md  PROJECT-STATUS.md  TODO.md  FIXME.md  CLAUDE.md  MEMORY.md
```

---

## 4. Modèles de données (simplifiés)

```ts
type PhaseKind = 'prepare' | 'work' | 'recover' | 'rest' | 'transition' | 'station' | 'cooldown';

interface Phase {                 // une case de la ligne du temps
  id: string;
  kind: PhaseKind;
  label: string;                  // « Sprint », « Gainage », « Récupération »
  durationMs: number;
  color: string;                  // couleur de phase (+ libellé : jamais la couleur seule)
  sounds: { start?: SoundId; end?: SoundId; countdownFrom?: number };
  voice?: string;                 // annonce facultative
  position: {                     // ce qui s'affiche « Cycle 2/4 · Répétition 3/8 »
    cycle: number; cycleCount: number;
    rep: number;   repCount: number;
    groupStart: number;           // index de début de la série → « Recommencer la série »
  };
}

interface Program {               // ce qui est enregistré dans IndexedDB
  id: string; schemaVersion: 1;
  name: string; category: 'athletisme' | 'laser-run' | 'tabata' | 'hiit' | 'musculation' | 'autre';
  mode: 'timer' | 'tabata' | 'interval' | 'hiit' | 'freeflow';
  data: TimerModel | TabataModel | IntervalModel | HiitModel | FreeflowModel;
  createdAt: string; updatedAt: string; favorite?: boolean;
}

interface IntervalModel {         // mode 4 « fractionné »
  prepareSec: number;
  layout: 'repeat' | 'distinct';  // A = un cycle répété / B = cycles différents
  repeatCount: number;            // 1..15 (layout A)
  cycles: { name?: string; sequences: Sequence[] }[];   // 1..15 (layout B)
  betweenCyclesSec: number;
  finalRecoverySec?: number;
}
interface Sequence { name: string; kind: PhaseKind; workSec: number; recoverSec: number;
                     color: string; startSound?: SoundId; endSound?: SoundId; }
```

Le champ `schemaVersion` permet de faire évoluer le format sans casser les programmes déjà enregistrés ni les fichiers JSON échangés entre tablettes.

---

## 5. Le moteur temporel

### Principe : on ne compte pas, on mesure
Le moteur ne fait **jamais** « −1 seconde toutes les secondes ». Il retient des **échéances** sur une horloge monotone (`performance.now()`, qui ne recule jamais, même si l'heure de la tablette change) :

- Phase en cours qui tourne : `finPrévue = instant de fin de la phase`.
- Temps restant affiché = `finPrévue − maintenant` (recalculé à chaque image).
- Fin de phase : la phase suivante se termine à `finPrévue + duréeSuivante`, calculé à partir de l'échéance **précédente**, pas de l'instant où l'écran s'est rafraîchi. Il n'y a donc aucune dérive cumulée, même sur 45 minutes.

### Machine à états

```
 idle ──démarrer──► preparing ──fin prépa──► running ──dernière phase──► completed
                       │  ▲                    │  ▲
                 pause │  │ reprendre    pause │  │ reprendre
                       ▼  │                    ▼  │
                      paused (mémorise l'état d'origine et le temps restant exact)
 arrêter (avec confirmation) : depuis n'importe quel état → idle
```

| Commande | Comportement |
|---|---|
| Pause | Mémorise `resteMs` exact ; plus aucun son planifié n'est joué. |
| Reprendre | `finPrévue = maintenant + resteMs` : la phase continue, elle ne redémarre pas. |
| Étape suivante | Passe à la phase suivante ; joue **seulement** le signal de début de la nouvelle phase (pas le signal de fin de l'ancienne, pas ses bips restants). |
| Recommencer la série | Revient à `groupStart` de la phase en cours (cycle en fractionné, tour en HIIT, série en Tabata). |
| Modifier la durée (en séance) | Pour la phase en cours : nouveau reste = nouvelle durée − temps déjà écoulé (minimum 0 → fin immédiate). L'écran affiche « Nouveau temps restant : 00:42 » pendant 2 s. |
| Fin | Signal de fin de programme, état `completed`, écran de fin. |

### Rattrapage après interruption
Si l'appli n'a pas été rafraîchie pendant 50 s (onglet masqué, tablette ralentie), le moteur franchit **toutes** les phases dont l'échéance est passée, dans l'ordre, et se retrouve au bon endroit. Les événements correspondants sont marqués « en retard » : la couche audio ne joue pas une rafale de vieux bips, seulement l'annonce de la phase actuelle. Un bandeau signale « 2 phases écoulées pendant l'interruption ».

### Événements et anti-doublon
Le moteur émet des événements (`phaseStart`, `phaseEnd`, `countdownTick` (3-2-1), `cycleEnd`, `seriesStart`, `programEnd`). Chaque événement a une **clé unique** (n° de séance + n° de phase + type + seconde). Un événement déjà émis ne l'est jamais une seconde fois, même si l'écran se rafraîchit deux fois au même moment ou si l'on appuie sur « suivant » pile à la fin d'une phase.

### Qui fait avancer le moteur ?
Le moteur n'a pas de minuterie interne : il expose `tick(maintenant)`. Dans l'appli, `tick` est appelé par `requestAnimationFrame` (affichage) et par un `setTimeout` calé sur la prochaine échéance (filet de sécurité). Dans les tests, c'est une **horloge simulée** qu'on avance de « 45 minutes » en une milliseconde.

### Affichage
- Compte à rebours : arrondi **au supérieur** (on voit 00:01 jusqu'au bout, 00:00 = fin).
- Chronomètre : arrondi à l'inférieur, au 1/10 ou 1/100 s.
- React ne redessine le grand chiffre **que lorsqu'il change** (1 fois/s pour un compte à rebours) : essentiel pour les P22T.

### Plan de tests du moteur (phase 1)
États et transitions, préparation, effort/récup, fin de séquence, fin de cycle, cycles répétés (A), cycles différents (B), pause/reprise (y compris pause pile sur une échéance), avance manuelle (aucun doublon), recommencer la série, modification de durée (plus courte que l'écoulé, plus longue), fin de programme, rattrapage de plusieurs phases, phases très courtes enchaînées, absence de dérive sur 1 h simulée.

---

## 6. Sons, voix : ce qui marche et ce qui coince

### Sons (fiable)
- Sons **générés par le code** (oscillateurs + enveloppes) : bip court, bip long, double bip, sifflet, gong, buzzer, cloche, « 3-2-1-top ». Fréquences et timbres très différents pour être reconnus dans un gymnase bruyant.
- **Planification anticipée** : au lieu de jouer le bip « quand l'écran s'en aperçoit », la couche audio programme chaque bip dans l'horloge audio, 1 à 2 s à l'avance. Résultat : le bip tombe à l'instant exact même si la tablette rame. En cas de pause/saut, les bips programmés sont annulés.
- Réglages : volume, son par événement, durée et nombre de bips, secondes concernées (ex. 5-4-3-2-1 ou 3-2-1), activation par événement, bouton « tester ». Profils Gymnase / Extérieur / Silencieux, modifiables.

### Limites à connaître
1. **Premier appui obligatoire** : navigateurs et Android interdisent le son avant un geste. Le bouton « Démarrer » sert à débloquer l'audio (transparent pour l'utilisatrice).
2. **Volume** : le volume réglé dans l'appli ne dépasse jamais le volume de la tablette. Dans l'APK, les touches volume pilotent bien le volume « média ».
3. **Enceinte Bluetooth** : elle ajoute 0,1 à 0,3 s de retard. Je prévois un réglage « compensation de latence » (les bips sont joués un peu en avance).
4. **Synthèse vocale** :
   - Sur ordinateur, `speechSynthesis` marche, mais **certaines voix (« Google français ») exigent Internet**. Je filtrerai pour n'utiliser que les voix installées localement.
   - **Dans l'APK Android, la WebView ne propose pas `speechSynthesis`**. Il faut un plugin natif (moteur de synthèse vocale Android), qui dépend de la présence d'une voix française téléchargée sur la tablette : non garanti sur la flotte.
   - → Solution robuste : **clips audio préenregistrés** pour les phrases fixes (« Préparation », « Trois, deux, un, go ! », « Effort », « Récupération », « Dernière série », « Fin de séance ») livrés avec l'appli ; synthèse vocale seulement pour les noms libres (ateliers), quand elle existe. Voir D2.

### Arrière-plan et veille : ce que je ne promets pas
- **Écran allumé** : Wake Lock dans le navigateur (Chrome ≥ 84, Edge ; absent des vieilles WebView) et, dans l'APK, maintien natif de l'écran allumé pendant une séance. C'est la vraie protection.
- **Appli en arrière-plan / écran éteint** : le **temps reste exact** (il est recalculé au retour), mais les **sons ne sont pas garantis** (Android et les navigateurs ralentissent ou gèlent les applis cachées). Garantir des bips appli fermée demanderait un service Android natif complet : hors périmètre du MVP, à rediscuter si besoin réel.

---

## 7. Android et contraintes de la flotte P22T

- **Point critique : la version de la WebView figée** des tablettes. Si elle est ancienne (Chrome 70-80), une appli construite « à la moderne » peut afficher un **écran blanc**. Je règle donc Vite sur une cible JavaScript prudente (ES2019) et je vérifie que React et les plugins tiennent sur cette cible. J'ai besoin du numéro de version exact (D1).
- Capacitor exige une WebView ≥ 60 environ : a priori bon pour Android 10.
- **Export JSON dans l'APK** : le classique « télécharger un fichier » ne marche pas dans une WebView. Il faut les plugins Capacitor *Filesystem* + *Share* (enregistrer / envoyer par Drive, mail, Bluetooth). Prévu.
- Plugins envisagés : `@capacitor/app` (cycle de vie : pause/reprise de l'appli), `@capacitor-community/keep-awake` (écran allumé), `@capacitor/filesystem`, `@capacitor/share`, éventuellement `@capacitor-community/text-to-speech`.
- Pas de compte Google, pas de Play Store : APK signé, distribué comme les autres applis (GitHub Releases).

---

## 8. Affichage élèves (vidéoprojecteur, tablette posée)

- **MVP** : écran « Affichage élèves » plein écran dans l'appli : temps géant (≈ 60-70 % de la hauteur), nom et type de phase (texte + couleur, jamais la couleur seule), cycle/répétition, barre de progression, aucun bouton visible. Un appui long ou un double appui fait réapparaître les commandes.
- **Étape suivante (gratuite techniquement)** : sur un **même ordinateur** relié au vidéoprojecteur, une 2ᵉ fenêtre « élèves » pilotée depuis la fenêtre « prof » via `BroadcastChannel` : aucune connexion réseau, fonctionne hors ligne.
- Pilotage d'une tablette depuis une autre : nécessiterait un réseau local, donc **hors MVP**.

---

## 9. Dépendances prévues (volontairement peu nombreuses)

| Paquet | Usage | Phase |
|---|---|---|
| react, react-dom | interface | 2 |
| idb | IndexedDB lisible | 5 |
| vite, @vitejs/plugin-react, typescript | construction | 1 |
| vitest | tests moteur | 1 |
| vite-plugin-pwa | PWA, hors ligne | 6 |
| @playwright/test | tests de bout en bout, mode avion simulé | 2/6 |
| @capacitor/core, /cli, /android, /app, /filesystem, /share | APK | 7 |
| @capacitor-community/keep-awake | écran allumé (APK) | 7 |
| eslint (+ typescript-eslint) | qualité du code | 1 |

Pas de bibliothèque d'interface, d'icônes en police, de glisser-déposer (le déplacement d'une séquence se fait par gros boutons ▲ ▼, plus fiable au doigt), ni de gestion d'état.

---

## 10. Étapes de développement

| Phase | Contenu | Validation |
|---|---|---|
| 0 | Audit et conception (ce document) | ton accord |
| 1 | Squelette Vite/TS + moteur + compilateurs + tests (horloge simulée) | tests verts, rapport de couverture |
| 2 | Accueil (6 cartes), Chronomètre, Minuteur, écran de séance, plein écran, affichage élèves | démo en ligne de test, essai sur ordi et tablette |
| 3 | Éditeurs : Tabata, Fractionné (A et B), HIIT, Enchaînement libre, aperçu du déroulé | essai des exemples du cahier des charges |
| 4 | Sons, voix, profils, panneau de réglages, compensation Bluetooth | essai en gymnase |
| 5 | Mes programmes, bibliothèque préchargée, export/import JSON | transfert entre 2 tablettes |
| 6 | PWA : installation, hors ligne, mises à jour | test en mode avion |
| 7 | Capacitor, écran allumé, cycle de vie, APK de test | installation sur une P22T |
| 8 | Recette complète, corrections, documentation, version stable | ta validation terrain |

Un commit par étape significative, docs (README, PROJECT-STATUS, TODO, FIXME) mises à jour à chaque phase.

---

## 11. Décisions qui ont besoin de ton accord

| # | Question | Recommandation |
|---|---|---|
| D0 | Me transmettre `DESIGN-SYSTEM-EPS.md` (introuvable). | Le déposer dans le dossier `EPS TIMER` ou dans la conversation. Sans lui, je pars sur marine/orange d'outils-eps.fr, en thème sombre comme demandé. |
| D1 | Version de la WebView des P22T. | Sur une tablette : Paramètres › Applications › (afficher les applis système) › *Android System WebView* › numéro de version. En attendant : cible prudente ES2019. |
| D2 | Source des annonces vocales. | **Clips préenregistrés** pour les 6 phrases fixes + synthèse vocale facultative pour les noms d'ateliers. Les clips peuvent être enregistrés avec ta voix (plus parlant pour les élèves) ou générés une fois pour toutes par une voix de synthèse libre de droits. |
| D3 | Où fabriquer l'APK. | **GitHub Actions** : l'APK est construit automatiquement et déposé dans les *Releases*, comme tes autres applis, sans rien installer. Alternative : Android Studio sur ton Mac. Il faudra une clé de signature dédiée (gardée dans les secrets GitHub). |
| D4 | Modification des durées pendant une séance. | MVP : **phase en cours uniquement** (boutons −10 s / +10 s et saisie). Modifier tout le reste du programme en pleine séance complique beaucoup pour un usage rare : on arrête et on édite. |

Choix pris sans te solliciter (réversibles) : navigation sans bibliothèque, sons synthétisés, ▲▼ au lieu du glisser-déposer, chemin de publication relatif (l'appli marchera aussi bien sur GitHub Pages que sur apps.outils-eps.fr).
