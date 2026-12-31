# Inventaire des licences

Le code de Midnight est sous licence MIT (voir `LICENSE`). Les textes de licence sont livrés avec le jeu, dans `licences/` et `fonts/`.

## Livré avec le jeu

| Élément | Version | Licence | Où |
|---|---|---|---|
| React et React DOM | 18.3.1 | MIT | `vendor/react.js` |
| qrcode-generator (Kazuhiko Arase) | 2.0.4 | MIT | dans `js/app.js` |
| jsQR (Cosmo Wolfe) | 1.4.0 | Apache-2.0 | `vendor/scan.js`, chargé seulement pour scanner |
| Grenze Gotisch, Alegreya Sans, Federo, Metamorphous, Krona One, Tektur, Pirata One, Rye | Fontsource | SIL OFL 1.1 | `fonts/` |

Les modules `src/net` et `src/audio/core.ts` viennent d'Incognito, un autre jeu de la même collection, sous licence MIT.

## Les sons enregistrés

**Le conteur** (`voix/loup.mp3` et un fichier par univers) est une voix de synthèse, produite une fois pour toutes avec Supertonic 2 (Supertone Inc., voix M5, modèle sous licence OpenRAIL-M, code MIT) par `outils/voix/conteur.py`, puis relue par Whisper (OpenAI, MIT). Le modèle n'est pas livré : seuls les enregistrements le sont, et la licence du modèle laisse leur usage libre, en demandant de dire qu'ils sont faits par une machine, ce que fait cette page. Elle interdit d'en faire un usage nuisible, comme tromper quelqu'un ou imiter une personne réelle.

**Les bêtes** (`voix/bruits.mp3`) sont des enregistrements publiés sur Freesound sous **CC0 1.0** (domaine public), mélangés par `outils/voix/bruits.sh`. Aucune mention n'est obligatoire ; merci quand même à :

| Son | Auteur | Source |
|---|---|---|
| Hurlement, loup 1 | Kingcornz | https://freesound.org/s/378334/ |
| Hurlement, loup 2 | taure | https://freesound.org/s/380156/ |
| Hurlement, loup 3 | NaturesTemper | https://freesound.org/s/398430/ |
| Grondement | quadraslayer | https://freesound.org/s/398908/ |
| Attaque | qubodup | https://freesound.org/s/442815/ |
| Mastication | ProductionNow | https://freesound.org/s/234237/ |
| Chair | ThefitzyG | https://freesound.org/s/414296/ |
| Chouette | Breviceps | https://freesound.org/s/465697/ |
| Coq | jsbarrett | https://freesound.org/s/200339/ |

Trouvés dans les paquets libres `game-sound-effects` (npm) et `halloween-soundboard` (GitHub), qui notent la licence de chaque fichier.

## Créé pour ce jeu

Silhouettes, rôles, décors, volets, icônes, logo, musique et autres bruitages sont dessinés, composés ou calculés par le code du dépôt. Les textes ont été écrits pour ce jeu. Aucune image ne vient d'ailleurs.

## Outils de développement, non livrés

esbuild (MIT), TypeScript (Apache-2.0), Playwright (Apache-2.0, icônes et vignettes seulement), sherpa-onnx (Apache-2.0) et ffmpeg pour les enregistrements.

Midnight appartient à la famille des jeux de rôles cachés, comme Mafia et Loup-Garou. Il n'est lié ni aux Loups-garous de Thiercelieux ni à un autre éditeur ; le mode de base reprend les règles et les noms de cartes connus du Loup-Garou, mais les dessins et les textes sont propres à ce jeu.

« QR Code » est une marque déposée de DENSO WAVE. Le nom « Midnight » est provisoire : sa disponibilité juridique n'a pas été vérifiée.
