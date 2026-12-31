# Inventaire des licences

Le code de Labyrinth est sous licence MIT (voir `LICENSE`). Les textes de licence sont livrés avec le jeu, dans `licences/` et `fonts/`.

## Livré avec le jeu

| Élément | Version | Licence | Où |
|---|---|---|---|
| React et React DOM | 18.3.1 | MIT | `vendor/react.js` |
| three.js | 0.170.0 | MIT | `vendor/three.js` |
| qrcode-generator (Kazuhiko Arase) | 1.5.2 | MIT | dans `js/app.js` |
| jsQR (Cosmo Wolfe) | 1.4.0 | Apache-2.0 | `vendor/scan.js`, chargé seulement pour scanner |
| MuseoModerno (The MuseoModerno Project Authors) | Fontsource | SIL OFL 1.1 | `fonts/` |
| Instrument Sans (The Instrument Sans Project Authors) | Fontsource | SIL OFL 1.1 | `fonts/` |

Les modules `src/net` viennent d'Overlimit, un autre jeu de la même collection, sous licence MIT.

## Créé pour ce jeu

Univers, coureurs, portes, icônes, logo et sons sont modelés, dessinés ou calculés par le code du dépôt. Aucune image, aucun modèle et aucun son ne viennent d'ailleurs. Les vignettes de `public/img/` sont produites par `outils/apercus.mjs`.

## Outils de développement, non livrés

esbuild (MIT), TypeScript (Apache-2.0), Playwright (Apache-2.0, vignettes seulement).

Labyrinth s'inspire de Quoridor pour l'idée de course et d'obstacles. Les clés, les passerelles, les plaques, les univers, les personnages et les textes sont propres à ce jeu. Il n'est lié ni à Quoridor ni à Gigamic.

« QR Code » est une marque déposée de DENSO WAVE. Le nom « Labyrinth » est provisoire : c'est déjà celui d'un jeu de Ravensburger, et sa disponibilité juridique n'a pas été vérifiée.
