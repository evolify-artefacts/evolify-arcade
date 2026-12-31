# Fleet

La bataille navale entre amis, en 3D : autour d'un seul téléphone, chacun le sien, ou seul contre le téléphone. Gratuit, open source, sans compte, sans publicité, sans abonnement. Un jeu d'Evolify Arcade.

## Ce qu'on y trouve

- Le jeu de base : la bataille navale d'origine, grille de 10 × 10, cinq navires (5, 4, 3, 3 et 2 cases), un tir par tour, touché, coulé. Vérifiées sur [regles-du-jeu.net](https://www.regles-du-jeu.net/regles-du-jeu-de-la-bataille-navale/) et sur la [notice Hasbro reprise par la New Mexico State University](https://www.cs.nmsu.edu/~bdu/TA/487/brules.htm).
- Ce jeu de base se personnalise : grille de 6 à 12 cases, un à dix navires de une à six cases, contact ou case d'écart, un à cinq tirs par tour, touché on rejoue, naufrages annoncés ou secrets, temps par tour, qui commence. « Règles d'origine » remet tout en place.
- Quatre modes ajoutés, à part : Salve (un tir par navire à flot), Sonar (trois sondages), Gros temps (rochers et orage prévisible), Express (8 × 8, touché on rejoue). Ils se règlent aussi, et le jeu retient les réglages de chacun.
- Deux familles de bateaux, au choix dès le lancement : droits, comme à l'origine, ou variés, avec dix formes en angle, en T, en zigzag, en croix, en U ou sur deux lignes, de trois à huit cases, dessinées dans chaque univers (`src/scene/flottes/formes.ts`). Elles se choisissent aussi une par une.
- « Tourner » fait un quart de tour, « Retourner » donne l'image en miroir.
- La mer d'en face n'est dessinée que lorsqu'on y tire. On ne peut revenir voir que sa propre flotte.
- Placement au doigt : on glisse pour déplacer, on touche pour tourner, « Mélanger » pour une flotte au hasard. Une position impossible s'affiche en rouge et le navire revient à sa place.
- Douze univers, chacun avec sa mer, ses cinq navires modelés et texturés, son projectile, ses gerbes et ses sons : marine, pirates, sous-marins, espace, néon, créatures marines, steampunk, cahier d'école, banquise, estampe japonaise, vikings sur la lave, heure du bain.
- Dix-huit personnages en 3D à choisir. Vingt gammes, vingt-quatre motifs et treize matières (laque, acier riveté, bois, cuir, rouille…), qui habillent la flotte et le portrait de chaque joueur dans tous les univers.
- Trois adversaires automatiques locaux, qui ne reçoivent que ce qu'un humain verrait.
- Reprise de la partie, journal des tirs, historique et relecture tir par tir.
- Quatre niveaux d'animations, mer vivante débrayable, vue du dessus, sons et vibrations réglables.
- Fonctionne hors ligne une fois ouvert, et s'installe sur l'écran d'accueil.

## Lancer et modifier

```bash
npm ci
npm run dev      # http://localhost:5210
npm test         # règles, robots, empreinte, liaison
npm run types
npm run build    # écrit dist/
```

`dist/` est un site statique complet, qui marche à la racine d'un domaine comme dans un sous-dossier. `npm run artefact` prépare la version pour Claude dans `dist-artefact/`.

## Mettre en ligne

Le jeu est publié sur https://evolify-artefacts.github.io/evolify-arcade/fleet/ par `.github/workflows/pages.yml`, à la racine du dépôt : types, tests, assemblage et publication à chaque envoi. L'adresse est en `https`, ce dont l'appareil photo, le mode hors ligne et la liaison entre téléphones ont besoin.

## Organisation du code

| Dossier | Rôle | Dépend de |
|---|---|---|
| `src/engine/` | grille, placement, îlots et orage (`rules.ts`), bataille et vérification (`battle.ts`), robots (`bot.ts`) | rien |
| `src/content/` | jeu de base et modes, camouflages, personnages (`avatars.ts`) | règles |
| `src/scene/` | mer (`sea.ts`), navires (`ships.ts`, modèles dans `flottes/`), matières calculées (`matter.ts`), gerbes et mots en relief (`show.ts`), univers (`worlds.ts`), particules (`fx.ts`), caméra et animations (`stage.ts`) | three.js |
| `src/audio/` | sons calculés et vibrations | rien |
| `src/net/` | liaison entre deux appareils, sans rapport avec la bataille navale | rien |
| `src/store.ts` | profils, réglages, historique (stockage local) | rien |
| `src/table.ts` | relie partie, scène, sons et liaison | les précédents |
| `src/ui/`, `src/app.tsx` | écrans | React |

Ajouter un univers : cinq navires dans `src/scene/flottes/`, leurs noms dans `src/scene/ships.ts`, une entrée dans `src/scene/worlds.ts`. Puis `node outils/build.mjs --dev && npm run apercus` refait les vignettes (demande Playwright).

## Jouer à deux téléphones

Chaque téléphone garde sa propre flotte. Il ne publie que deux listes : les tirs qu'il envoie et les réponses qu'il donne (à l'eau, touché, coulé). Les deux téléphones rejouent ces listes et arrivent au même état. Si un message se perd, le suivant répare tout.

Trois chemins existent :

1. **Avec un code ou un seul QR code.** Les deux téléphones se trouvent grâce à des relais de messages publics et gratuits (EMQX, HiveMQ, Mosquitto). Tout ce qui y passe est chiffré (AES-GCM) avec une clé tirée du code de la partie. Dès que possible, la liaison passe en direct par WebRTC. Sinon, elle reste sur les relais.
2. **Sans serveur de messages, avec deux QR codes.** L'ami scanne l'invitation, l'hôte scanne la réponse, puis les téléphones se parlent directement par WebRTC. Un serveur STUN public (Google) aide à trouver l'adresse, sauf si on vide `stun` dans `config.js`. Il reste alors le même Wi-Fi.
3. **Dans Claude.** Les vues d'artefact interdisent WebRTC et les relais. Le jeu utilise la « salle » partagée de l'artefact, et la partie se rejoint avec le code.

Les relais sont facultatifs. Vider `relays` dans `public/config.js` les retire : il reste la liaison directe.

### Secret et triche

- **Rien de secret ne circule.** La position des navires ne quitte pas le téléphone avant la fin. Un navire n'est dévoilé que lorsqu'il coule.
- **La flotte est scellée.** Avant le premier tir, chaque téléphone publie l'empreinte SHA-256 de sa flotte, mêlée à un nombre au hasard. À la fin, il dévoile les deux. L'autre téléphone recalcule l'empreinte et rejoue toutes les réponses : un navire déplacé ou une réponse fausse s'affiche.
- **Ce qui reste possible.** Quelqu'un qui modifie le code de son jeu peut mentir pendant la partie : cela se voit à la fin, pas avant. Il peut aussi quitter pour ne rien dévoiler. Ce mode est fait pour des amis, pas pour un classement.
- **Sur un seul téléphone**, chacun place sa flotte derrière un écran. Pendant la bataille, seuls les tirs sont visibles : aucune flotte ne s'affiche avant la fin, puisque les deux joueurs regardent le même écran.

### Limites à connaître

- Les relais publics n'offrent aucune garantie de service. Pour un usage important, installer son propre relais MQTT et mettre son adresse dans `config.js`.
- La liaison directe échoue sur certains réseaux mobiles ou d'entreprise. Il faudrait un serveur TURN, payant ou à héberger. Le jeu ne le cache pas : il propose de passer sur le même Wi-Fi.
- Quiconque a le code peut lire les messages de la partie. Le premier arrivé prend la place, les suivants sont refusés.
- Avec un code, une partie interrompue se reprend depuis l'accueil, page rechargée comprise. Avec deux QR codes, une page rechargée met fin à la partie.

## Vie privée et secrets

Profils, réglages et parties restent dans le stockage local de l'appareil. Aucune mesure d'audience. Le dépôt ne contient ni clé, ni mot de passe, ni identifiant de compte.

## Licence

MIT. Voir `LICENSE` et `LICENCES.md`.
