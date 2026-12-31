# Inventaire des licences

Le code de Signal est sous licence MIT (voir `LICENSE`). Les textes de licence sont livrés avec le jeu, dans `licences/` et `fonts/`.

## Livré avec le jeu

| Élément | Version | Licence | Où |
|---|---|---|---|
| React et React DOM | 18.3.1 | MIT | `vendor/react.js` |
| qrcode-generator (Kazuhiko Arase) | 1.5.2 | MIT | dans `js/app.js` |
| jsQR (Cosmo Wolfe) | 1.4.0 | Apache-2.0 | `vendor/scan.js`, chargé seulement pour scanner |
| Anybody (The Anybody Project Authors) | Fontsource | SIL OFL 1.1 | `fonts/` |
| Audiowide (Astigmatic) | Fontsource | SIL OFL 1.1 | `fonts/` |
| Limelight (Sorkin Type) | Fontsource | SIL OFL 1.1 | `fonts/` |
| Pixelify Sans (The Pixelify Sans Project Authors) | Fontsource | SIL OFL 1.1 | `fonts/` |
| Playfair Display (The Playfair Display Project Authors) | Fontsource | SIL OFL 1.1 | `fonts/` |
| Reggae One (The Reggae Project Authors) | Fontsource | SIL OFL 1.1 | `fonts/` |
| Rye (Sorkin Type) | Fontsource | SIL OFL 1.1 | `fonts/` |
| Tilt Neon (The Tilt Project Authors) | Fontsource | SIL OFL 1.1 | `fonts/` |

Certaines polices sont réduites aux signes utiles au jeu.

## Créé pour ce jeu

Cartes, dos, tables, personnages, icônes, logo et sons sont dessinés ou calculés par le code du dépôt. Aucune image et aucun son ne viennent d'ailleurs. Les vignettes de `public/apercus/` sont produites par `outils/apercus.mjs` avec ce même code.

## Outils de développement, non livrés

esbuild (MIT), TypeScript (Apache-2.0), Playwright (Apache-2.0, vignettes seulement).

Le Kem's est un jeu traditionnel, sans auteur connu. Les pavillons suivent le code international des signaux maritimes. Les dessins, les personnages et les textes sont propres à Signal. « QR Code » est une marque déposée de DENSO WAVE. Le nom « Signal » est provisoire : c'est aussi celui d'une messagerie connue, et sa disponibilité juridique n'a pas été vérifiée.
