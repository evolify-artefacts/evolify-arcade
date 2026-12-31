# Inventaire des licences

Le code d'Overlimit est sous licence MIT (voir `LICENSE`). Les textes de licence sont livrés avec le jeu, dans `licences/` et `fonts/`.

## Livré avec le jeu

| Élément | Version | Licence | Où |
|---|---|---|---|
| React et React DOM | 18.3.1 | MIT | `vendor/react.js` |
| qrcode-generator (Kazuhiko Arase) | 2.0.4 | MIT | dans `js/app.js` |
| jsQR (Cosmo Wolfe) | 1.4.0 | Apache-2.0 | `vendor/scan.js`, chargé seulement pour scanner |
| Unbounded (The Unbounded Project Authors) | Fontsource | SIL OFL 1.1 | `fonts/` |
| Hanken Grotesk (The Hanken Grotesk Project Authors) | Fontsource | SIL OFL 1.1 | `fonts/` |
| Dela Gothic One (The Dela Gothic Project Authors) | Fontsource | SIL OFL 1.1 | `fonts/` |
| Rubik Mono One (The Rubik Project Authors) | Fontsource | SIL OFL 1.1 | `fonts/` |
| Limelight (Sorkin Type) | Fontsource | SIL OFL 1.1 | `fonts/` |
| Saira Stencil One (The Saira Stencil Project Authors) | Fontsource | SIL OFL 1.1 | `fonts/` |
| Silkscreen (The Silkscreen Project Authors) | Fontsource | SIL OFL 1.1 | `fonts/` |

Certaines polices sont réduites aux signes utiles au jeu.

Les modules `src/net` et une partie du rendu WebGL viennent de Chroma, un autre jeu de la même collection, sous licence MIT.

## Créé pour ce jeu

Cartes, dos, enceintes, fonds, personnages, icônes, logo, musique et sons sont dessinés ou calculés par le code du dépôt. Aucune image et aucun son ne viennent d'ailleurs. Les vignettes de `public/apercus/` sont produites par `outils/apercus.mjs` avec ce même code.

## Outils de développement, non livrés

esbuild (MIT), TypeScript (Apache-2.0), Playwright (Apache-2.0, vignettes seulement).

Overlimit est un jeu de prise de risque (« stop ou encore »), une famille de jeux ancienne. Le jeu de base suit les règles de Flip 7 ; les dessins, les textes, les noms de cartes et la mise en scène sont propres à Overlimit, qui n'utilise ni la marque, ni le logo, ni les visuels de Flip 7. Les cinq voies, le multiplicateur et les atouts de nos modes sont inventés pour ce jeu. Il n'est lié ni à Flip 7 ni à ses éditeurs.

« QR Code » est une marque déposée de DENSO WAVE. Le nom « Overlimit » est provisoire : sa disponibilité juridique n'a pas été vérifiée.
