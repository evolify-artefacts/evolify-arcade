# Inventaire des licences

Le code de Checkmate est sous licence MIT (voir `LICENSE`).

Les textes de licence des bibliothèques sont copiés dans `dist/licences/` à chaque assemblage.

## Livré avec le jeu

| Élément | Version | Licence | Où |
|---|---|---|---|
| React et React DOM | 18.3.1 | MIT | `vendor/react.js` |
| three.js | 0.170.0 | MIT | `vendor/three.js` |
| qrcode-generator (Kazuhiko Arase) | voir `package.json` | MIT | dans `js/app.js` |
| jsQR (Cosmo Wolfe) | voir `package.json` | Apache-2.0 | `vendor/scan.js`, chargé seulement pour scanner |
| Staatliches (The Staatliches Authors) | Fontsource | SIL OFL 1.1 | `fonts/`, licence jointe |
| Schibsted Grotesk (The Schibsted-Grotesk Project Authors) | Fontsource | SIL OFL 1.1 | `fonts/`, licence jointe |

## Créé pour ce jeu

Pièces, plateaux, matières, décors, portraits, icônes, sons et logo sont calculés ou dessinés par le code du dépôt. Aucune image, aucun modèle 3D et aucun son ne viennent d'ailleurs. Les vignettes de `public/img/` sont des photos de la scène 3D, prises par `outils/vignettes.cjs`.

Les exercices sont produits par `outils/exercices.ts`. Les trois parties de légende (1851, 1852, 1858) appartiennent au domaine public.

## Outils de développement, non livrés

esbuild (MIT), TypeScript (Apache-2.0), chess.js (BSD-2-Clause, sert d'arbitre dans les tests), Playwright (Apache-2.0, vignettes seulement).

« QR Code » est une marque déposée de DENSO WAVE. Le nom « Checkmate » est provisoire : sa disponibilité juridique n'a pas été vérifiée.
