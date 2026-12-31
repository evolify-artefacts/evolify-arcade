# Bluff

Le jeu des dés menteurs (Perudo, Dudo) en 3D, pour deux à huit personnes. Jeu 9 d'Evolify Arcade. Gratuit, sans compte, sans publicité, sans serveur à payer.

## Jouer

- **Chacun son téléphone** : un téléphone invite (QR code ou code de six caractères), les autres rejoignent. Le téléphone sert de gobelet.
- **Un seul téléphone** : il passe de main en main et recouvre les dés avant chaque changement.
- **Contre des robots** : un à sept, trois niveaux.

**Perudo** est le jeu de base, sans rien d'ajouté ; c'est lui qui est choisi au départ. « Personnaliser le Perudo » permet de changer chaque règle : dés, jokers, ouverture, valeur, temps, défis hors de son tour, « Pile ! », dés perdus, qui ouvre, palifico, durée. On peut garder ses règles sous un nom, ou revenir aux règles d'origine.

Modes ajoutés, à part : Pile, Express (trois dés, vingt secondes par tour, perte selon l'écart), Dix manches, À voix haute.

## Les règles suivies

1. Chacun a cinq dés cachés. À son tour, on annonce une quantité et une valeur pour **toute la table**, ou on conteste.
2. Une annonce monte la quantité, ou garde la quantité et monte la valeur.
3. Les 1 sont des jokers. On ne peut pas ouvrir avec eux. Pour passer aux jokers, on divise la quantité par deux (arrondi au-dessus) ; pour en revenir, il faut le double plus un.
4. « Menteur ! » : on compte. Si l'annonce est atteinte, celui qui conteste perd un dé ; sinon, c'est celui qui a annoncé. Le perdant ouvre la suite, ou son voisin s'il est éliminé.
5. Palifico : la première fois que quelqu'un tombe à un dé, il ouvre une manche sans jokers où la valeur ne change plus.

Hors du jeu de base :

6. « Pile ! » (« calza », facultatif aussi dans la notice) : tout le monde sauf l'auteur de l'annonce peut la dire exacte. Juste : un dé récupéré, sans dépasser le nombre de départ. Faux : un dé perdu.

Sources comparées : [regles-du-jeu.net](https://www.regles-du-jeu.net/regles-perudo/) et la [notice du Perudo d'Asmodee](https://www.magasindejouets.fr/img/cms/regles/asmodee/regles-du-jeu-perudo.pdf). Les usages varient : c'est pourquoi la valeur libre, les jokers, le palifico et « Pile ! » sont des réglages. La perte selon l'écart, le format en manches et le chronomètre sont des variantes. Au bout du temps, le jeu fait la plus petite surenchère possible, ou conteste s'il n'y en a pas.

## Le hasard

Les dés sont tirés dans `src/engine/rules.ts` avec `crypto.getRandomValues`, sans biais, **avant** toute animation. Secouer plus ou moins fort ne change rien. Les dés qui roulent dans le gobelet sont une simulation d'ambiance.

## Confidentialité et triche

- Chaque téléphone ne reçoit que ses propres dés, chiffrés pour lui (ECDH P-256, AES-GCM). Ceux des autres n'arrivent qu'à la révélation.
- Le téléphone qui invite tient la partie : **il connaît tous les dés**. Quelqu'un qui modifie le programme sur ce téléphone pourrait les lire ou les truquer. C'est la limite d'un jeu sans serveur : jouez entre personnes de confiance.
- L'hôte vérifie chaque geste reçu. Un invité ne peut ni jouer hors de son tour, ni faire une annonce interdite.

## Liaison entre téléphones

- **Dans Claude** : la salle de l'artefact. Chaque ami doit pouvoir ouvrir l'artefact avec son compte.
- **Sur le web** : relais MQTT publics pour se trouver (messages chiffrés avec le code), puis WebRTC direct. Ces relais sont gratuits et sans garantie ; ils se changent dans `public/config.js`.
- **Sans serveur** : deux QR codes échangés, puis WebRTC direct. Certains réseaux d'entreprise ou mobiles le bloquent, faute de relais TURN.

Un téléphone qui se recharge retrouve la partie. Si quelqu'un disparaît, l'hôte peut confier sa place à un robot. Si l'hôte ferme le jeu, la partie attend son retour.

## Développer

```
npm install
npm run dev        # http://localhost:5209
npm test && npm run types
npm run build      # dist/
npm run apercus    # vignettes et icônes, après npm run build -- --dev (demande Playwright)
npm run artefact   # dist-artefact/, la version publiée dans Claude
```

`src/engine` : règles, robots, format réseau (sans écran). `src/table.ts` : le fil d'une partie. `src/scene` : rendu 3D, physique, gobelets, matières, tables. `src/audio` : sons synthétisés. `src/net` : liaison. `src/ui` : écrans. `src/content` : personnages et matières.

### Mettre en ligne

Le jeu est publié sur https://evolify-artefacts.github.io/evolify-arcade/bluff/ par `.github/workflows/pages.yml`, à la racine du dépôt : types, tests, assemblage et publication à chaque envoi. L'adresse est en `https`, ce dont l'appareil photo, le mode hors ligne et la liaison entre téléphones ont besoin.

## Limites connues

- La fluidité n'est pas mesurée sur de vrais téléphones. Le jeu baisse seul sa définition s'il ralentit, et « Animations » règle le reste.
- La vue Claude bloque l'appareil photo, le mouvement du téléphone et le mode hors ligne : on secoue au doigt et on entre le code à la main.
- La disponibilité juridique du nom « Bluff » n'est pas vérifiée.

## Sur un téléphone partagé

Les dés se recouvrent avant chaque changement de main, et aussi quand le jeu passe en arrière-plan : il redemande alors à qui est le tour. Glisser le doigt sur la table la fait tourner sans jamais montrer ce qu'il y a sous un gobelet.

## Liaisons coupées

Un téléphone qui revient de veille garde souvent une liaison qui semble ouverte mais ne transmet plus rien. Chaque relais renvoie nos propres messages : s'il se tait 3 secondes après un envoi, `bus.ts` ouvre une autre liaison. `hub.ts` refait aussi les liaisons au retour de veille ou du réseau, et quand l'hôte se tait. Le bouton « Se reconnecter » refait tout et prend l'état de l'hôte tel quel. Tant que la liaison est coupée ou qu'un geste n'est pas confirmé, l'écran ne propose jamais de jouer.
