# Inventaire des licences

Le code d'Eclipse est sous licence MIT (voir `LICENSE`). Les textes de licence des bibliothèques sont copiés dans `dist/licences/` à chaque assemblage.

## Livré avec le jeu

| Élément | Version | Licence | Où |
|---|---|---|---|
| React et React DOM | 18.3.1 | MIT | `vendor/react.js` |
| qrcode-generator (Kazuhiko Arase) | voir `package.json` | MIT | dans `js/app.js` |
| jsQR (Cosmo Wolfe) | voir `package.json` | Apache-2.0 | `vendor/scan.js`, chargé seulement pour scanner |
| Jost (The Jost Project Authors) | Fontsource | SIL OFL 1.1 | `fonts/`, licence jointe |

## Créé pour ce jeu

Jetons, plateaux, ciels, portraits, icônes, sons et logo sont calculés ou dessinés par le code du dépôt. Aucune image et aucun son ne viennent d'ailleurs. Les vignettes de `public/img/` sont des photos de la scène, prises par `outils/apercus.mjs`.

## Outils de développement, non livrés

esbuild (MIT), TypeScript (Apache-2.0), Playwright (Apache-2.0, vignettes seulement).

« QR Code » est une marque déposée de DENSO WAVE. « Othello » est une marque déposée : le jeu n'emploie ce mot que pour situer ses règles. Le nom « Eclipse » est provisoire : sa disponibilité juridique n'a pas été vérifiée.
