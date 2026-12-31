# Checkmate

Les échecs entre amis, en 3D : autour d'un seul téléphone, ou chacun le sien. Gratuit, open source, sans compte, sans publicité, sans abonnement.

## Ce qu'on y trouve

- Les règles complètes : roque, prise en passant, promotion au choix, échec, mat, pat, matériel insuffisant, triple répétition et 50 coups (à réclamer), quintuple répétition et 75 coups (automatiques).
- Échecs classiques par défaut : règles officielles, position officielle. L'écran de préparation y revient à chaque ouverture.
- Trois modes à part, choisis exprès : Chess960, Roi de la colline, Trois échecs.
- Partie personnalisable : handicap (pion, cavalier, tour ou dame), reprise de coup, pièce touchée pièce jouée, confirmation, promotion directe, aides affichées, horloge réglable joueur par joueur.
- Page « Les règles » : chaque pièce à essayer sur un petit échiquier, coups spéciaux rejoués, ouverte depuis « S'entraîner » ou le menu de partie.
- Un coup refusé est expliqué (roi en échec, pièce clouée, pièce bloquée). Un doigt qui glisse un peu reste un toucher.
- Style personnalisable : pièces et matière par camp, couleurs des pièces, des cases et du cadre, taille des pièces, effet de prise et de victoire, douze styles à garder.
- 80 exercices de mat à solution unique, un échiquier libre, trois parties de légende.
- 10 formes de pièces, 23 matières, 19 plateaux et 18 décors, à mélanger librement.
- Reprise de la partie en cours, historique, export PGN.
- Fonctionne hors ligne une fois ouvert, et s'installe sur l'écran d'accueil.

## Lancer et modifier

```bash
npm ci
npm run dev      # http://localhost:5199
npm test         # règles, horloge, exercices, liaison
npm run types
npm run build    # écrit dist/
```

`dist/` est un site statique complet, qui marche à la racine d'un domaine comme dans un sous-dossier.

## Mettre en ligne

Le jeu est publié sur https://evolify-artefacts.github.io/evolify-arcade/checkmate/ par `.github/workflows/pages.yml`, à la racine du dépôt : types, tests, assemblage et publication à chaque envoi. L'adresse est en `https`, ce dont l'appareil photo, le mode hors ligne et la liaison entre téléphones ont besoin.

## Organisation du code

| Dossier | Rôle | Dépend de |
|---|---|---|
| `src/engine/` | règles (`chess.ts`), partie et horloge (`game.ts`) | rien |
| `src/content/` | exercices, parties de légende, portraits | rien |
| `src/scene/` | plateau 3D, pièces, matières, décors, animations | three.js |
| `src/audio/` | sons calculés et vibrations | rien |
| `src/net/` | liaison entre deux appareils, sans rapport avec les échecs | rien |
| `src/store.ts` | profils, réglages, historique (stockage local) | rien |
| `src/table.ts` | relie partie, scène, sons et liaison | les précédents |
| `src/envoi.ts` | coups serrés pour l’envoi | rien |
| `src/ui/`, `src/app.tsx` | écrans | React |

`src/net/` et `src/audio/` sont prévus pour être repris tels quels dans d'autres jeux.

## Jouer à deux téléphones

Le téléphone qui invite est l'**hôte** : il garde la partie, vérifie chaque coup et envoie l'état complet. L'autre ne fait que proposer ses coups. Si un message se perd, le suivant répare tout.

Trois chemins existent :

1. **Avec un code ou un seul QR code.** Les deux téléphones se trouvent grâce à des relais de messages publics et gratuits (EMQX, HiveMQ, Mosquitto). Tout ce qui y passe est chiffré (AES-GCM) avec une clé tirée du code de la partie. Dès que possible, la liaison passe en direct par WebRTC. Sinon, elle reste sur les relais.
2. **Sans serveur de messages, avec deux QR codes.** L'ami scanne l'invitation, l'hôte scanne la réponse, puis les téléphones se parlent directement par WebRTC. Un serveur STUN public (Google) aide à trouver l'adresse, sauf si on vide `stun` dans `config.js`. Il reste alors le même Wi-Fi.
3. **Dans Claude.** Les vues d'artefact interdisent WebRTC et les relais. Le jeu utilise la « salle » partagée de l'artefact, et la partie se rejoint avec le code.

Les relais sont facultatifs. Vider `relays` dans `public/config.js` les retire : il reste la liaison directe.

### Limites à connaître

- Les relais publics n'offrent aucune garantie de service. Pour un usage important, installer son propre relais MQTT et mettre son adresse dans `config.js`.
- La liaison directe échoue sur certains réseaux mobiles ou d'entreprise. Il faudrait un serveur TURN, payant ou à héberger. Le jeu ne le cache pas : il propose de passer sur le même Wi-Fi.
- Un téléphone qui revient de veille garde souvent une liaison qui semble ouverte mais ne transmet plus rien. Un relais renvoie nos propres messages : s'il se tait trois secondes après un envoi, `bus.ts` ouvre une autre liaison. `link.ts` refait aussi les liaisons au retour de veille ou du réseau, et quand l'autre se tait. Le bouton « Se reconnecter » refait tout et reprend l'état de l'hôte. Tant que la liaison est coupée, personne ne joue, l'horloge s'arrête et l'écran ne dit pas « À toi ». Une liaison sans serveur ne se renoue qu'avec de nouveaux QR codes.
- L'hôte fait autorité. Un hôte qui modifierait le code de son jeu pourrait tricher. Aux échecs tout est visible, donc rien n'est secret, mais ce mode est fait pour des amis, pas pour un classement.
- Quiconque a le code peut lire la partie. Le premier arrivé prend la place, les suivants sont refusés.
- Avec un code, une partie interrompue se reprend depuis l'accueil, page rechargée comprise. Avec deux QR codes, il faut refaire l'échange, mais la position est gardée tant que l'hôte n'a pas fermé le jeu.

## Vie privée et secrets

Profils, réglages et parties restent dans le stockage local de l'appareil. Aucune mesure d'audience. Le dépôt ne contient ni clé, ni mot de passe, ni identifiant de compte.

## Régénérer les contenus

- `node outils/vignettes.cjs` refait les vignettes (Playwright et le serveur de `npm run dev` doivent être disponibles).
- `outils/exercices.ts` refait la liste d'exercices.

## Licence

MIT. Voir `LICENSE` et `LICENCES.md`.
