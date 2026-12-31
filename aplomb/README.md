# Aplomb (x4)

Le jeu où l'on aligne quatre jetons : seize modes, 136 jetons, 33 grilles, 27 décors et 67 personnages. À deux sur le même téléphone, contre l'ordi (quatre niveaux) ou à distance avec un lien, un code ou un QR code.

Gratuit, sans compte, sans publicité et sans abonnement. Premier jeu de la collection Evolify Arcade.

Version d'origine : l'artefact https://claude.ai/artifact/W842Ki5ixKHR145iq6HdkM (copie du 31 décembre 2026, version `1798679138-32f1`).

## Lancer le jeu

C'est un site statique, sans étape de construction. En local : `python3 -m http.server` dans ce dossier, puis http://localhost:8000.

Le jeu est publié sur https://evolify-artefacts.github.io/evolify-arcade/aplomb/ par `.github/workflows/pages.yml`, à la racine du dépôt.

## Jeu à distance

L'hôte fait autorité et l'invité propose ses coups. Dans Claude, la partie passe par la salle de l'artefact. Sur le web, elle passe par trois relais MQTT publics et gratuits, réglés dans `config.js` : les messages sont chiffrés avec une clé tirée du code du salon, mais ces relais appartiennent à des tiers et n'offrent aucune garantie de disponibilité. Un projet Supabase personnel peut s'y ajouter, facultatif. Le reste du jeu n'a besoin d'aucun service.

## Fichiers

- `js/engine.js`, `js/modes.js` : règles et modes, sans interface
- `js/ai.js`, `js/ai-worker.js` : l'ordi, calculé sur l'appareil
- `js/game.js` : partie, scores, profils et sauvegarde locale
- `js/net.js`, `js/session.js` : jeu à distance
- `js/board.js`, `js/physics.js`, `js/gl.js`, `js/ambient.js` : plateau et animations
- `js/skins*.js`, `js/scenes*.js`, `js/avatars.js`, `js/sound.js` : jetons, décors, personnages et sons, tous dessinés ou synthétisés par le code
- `js/app.js`, `js/ui.js`, `css/` : écrans
- `tests/regles.test.js` : `node tests/regles.test.js`

## Ajoutés pour le web

L'artefact ne contient ni `sw.js` ni les icônes 512. `sw.js` a été écrit ici sur le modèle des autres jeux de la collection, et les icônes 512 sont des agrandissements de `icon-192.png`. `docs/EQUILIBRAGE.md` et `tests/engine.test.js`, cités par le code, restent absents.

## Licences

- Le jeu : MIT, voir `LICENSE`
- React et React DOM : MIT
- htm : Apache 2.0
- qrcode-generator : MIT
- Polices Krona One et Figtree, embarquées dans `css/fonts.css` : SIL Open Font License 1.1
