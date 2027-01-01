# Annonces vocales : phrases à enregistrer (décision D2)

Les annonces sont des clips enregistrés par Nathalie, livrés avec l'appli dans `public/voix/`.
Tant qu'un clip manque, la voix de synthèse de l'appareil le remplace **si** une voix française
est installée hors connexion (ordinateur) ; sinon la phrase reste muette (tablettes Android).

## Les 12 phrases

| Fichier | Phrase | Quand |
|---|---|---|
| `preparation.mp3` | « Préparation » | au départ, si une préparation est prévue |
| `trois.mp3` | « Trois » | 3 s avant la fin de la préparation |
| `deux.mp3` | « Deux » | 2 s avant |
| `un.mp3` | « Un » | 1 s avant |
| `go.mp3` | « Go ! » | plus annoncé en fin de préparation depuis le 30/11/2026 (le bip suffit) ; reste au choix dans « Sons » d'une étape |
| `effort.mp3` | « Effort » | début d'un effort (et du 1er atelier d'un tour) |
| `recuperation.mp3` | « Récupération » | début d'une récupération |
| `repos.mp3` | « Repos » | pause entre séries / cycles / tours |
| `transition.mp3` | « Transition » | étape de type transition |
| `atelier-suivant.mp3` | « Atelier suivant » | HIIT : à partir du 2e atelier d'un tour |
| `derniere-serie.mp3` | « Dernière série » | début de la dernière série / du dernier cycle |
| `fin-de-seance.mp3` | « Fin de séance » | fin du programme |

Dans les éditeurs, chaque séquence / atelier / étape peut aussi choisir une de ces phrases, ou aucune.
La séance collective n’utilise aucune de ces phrases, et le minuteur n’annonce pas « Fin de séance » (docs/SONS.md).
Les noms tapés librement (« Gainage »…) ne sont pas lus : des clips enregistrés ne peuvent dire que des phrases fixes.

## Comment enregistrer

- Un fichier par phrase, nommé comme ci-dessus (le nom compte, pas le format : `.m4a` du téléphone, `.wav`, `.mp3` acceptés).
- Pièce calme, téléphone à 20-30 cm, voix forte et dynamique, comme sur le terrain.
- Phrases courtes et sèches : « Trois », « Deux », « Un » en moins d'une demi-seconde chacun.
- Pas besoin de couper les blancs : ils sont retirés à la conversion.

## Conversion (faite par Claude)

Les enregistrements bruts restent dans le dossier local `sons/` (non versionné). Le script
`scripts/convertir-voix.py` produit `public/voix/<id>.mp3` :

```bash
python3 scripts/convertir-voix.py sons public/voix /tmp/voix-travail
```

Pour chaque fichier : filtre des graves (< 80 Hz), repérage de la parole (trames à moins de 24 dB
du maximum, premier bloc seulement : un bruit isolé en fin d'enregistrement est ignoré), coupe
30 ms avant et 80 ms après, fondus courts, volume perçu identique pour toutes les phrases (-14 LUFS, mesure EBU R128, crêtes limitées à -1 dB : écart mesuré ≤ 0,2 LU), mono 44,1 kHz, MP3 128 kb/s.
Le MP3 est lu partout (navigateurs, ancienne WebView des P22T). Le blanc de début est retiré
parce que les annonces sont programmées à l'instant près : un blanc retarderait la voix.

État au 30/11/2026 : les 12 phrases sont enregistrées et installées (0,4 à 1,1 s chacune), au même volume perçu ; « go » réenregistré et validé le 30/11/2026. Pour refaire une phrase : remplacer le fichier dans `sons/` puis relancer le script.
Pour en refaire une : la réenregistrer sous le même nom dans `sons/`, relancer le script.

## Consignes des tests (0.54)
Consignes parlées facultatives des tests à bande-son : texte dans `TESTS VMA/consignes-a-enregistrer.txt`, fichiers fabriqués par `TESTS VMA/generer-consignes.py` dans `public/tests-vma/`, choix selon la vitesse de départ dans `src/programs/consignes.ts`.

01/01/2027 (0.59) : phrase ajoutée à la consigne du 30-15 IFT (`TESTS VMA/ligne-milieu.m4a`) : « Il y a trois lignes : au départ, à vingt mètres et à quarante mètres. À chaque bip, vous devez être à la ligne suivante. » Depuis la 0.60, le 30-15 IFT a une consigne par vitesse de départ (`IFT3015_consigne.m4a` à 8 km/h, puis `IFT3015_8.5` à `IFT3015_10`). Après un changement de consigne, reporter sa durée dans `consignes.ts`.
