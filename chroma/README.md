# Chroma

Un jeu de défausse où toute la table change de couleur. De deux à huit joueurs : chacun son téléphone, un seul téléphone qui passe de main en main, ou contre des robots. Gratuit, open source, sans compte, sans publicité, sans abonnement.

## Les règles

Au départ, Chroma est **le jeu d'origine**, avec deux souplesses : deux cartes exactement pareilles peuvent se poser ensemble, et celui qui doit annoncer sa dernière carte a une seconde d'avance. C'est le mode Classique, choisi par défaut. Le mode À la lettre suit la notice sans rien changer.

- **Le paquet** : 108 cartes. Quatre familles (Braise, Zeste, Lagon, Minuit), un 0 et deux exemplaires de 1 à 9 dans chacune, deux Gel, deux Demi-tour et deux +2 par famille, quatre Caméléons et quatre +4.
- **Un tour** : sept cartes au départ. On pose la même famille, le même chiffre ou le même pouvoir. Sinon, ou si on préfère, on pioche une carte, et seule celle-là peut être posée ensuite.
- **La première carte** : un pouvoir retourné agit sur le premier joueur. Un Caméléon lui laisse choisir la famille. Un +4 repart dans la pioche.
- **Le +4** : réservé à qui n'a aucune carte de la famille en cours. On peut bluffer ; celui qui doit piocher peut contester. Bluff découvert : le bluffeur pioche 4. Contestation à tort : 6 cartes.
- **« Chroma ! » et « Contre-Chroma ! »** : on annonce sa dernière carte. Sinon, les autres peuvent prendre le joueur de vitesse, jusqu'à ce que le suivant joue : deux cartes de plus. Entre téléphones, l'hôte compare les temps de réaction et non l'ordre d'arrivée.
- **Les points** : le gagnant marque les cartes des autres (valeur du chiffre, 20 pour un pouvoir, 50 pour un Caméléon ou un +4). Premier à 500.

Source des règles : [notice de l'éditeur](https://service.mattel.com/instruction_sheets/53641.pdf). Le nom, les dessins et les textes de Chroma sont originaux.

### Personnaliser

Chaque règle se règle à part : cartes au départ, façon de compter, durée, temps par tour, équipes, pioche jusqu'à pouvoir jouer, obligation de jouer, effet de la première carte, réponses aux +2 et +4, plafond, +4 avec bluff, surveillé ou libre, annonce et cartes d'oubli, fin par un chiffre, un ou deux paquets et nombre de chaque pouvoir. On garde ses règles sous un nom.

### Nos modes

**Écho** (chiffres identiques posés ensemble, riposte et Bouclier, un point par carte), **Réflexe** (Doublé : deux cartes identiques d'un coup ; Rapidité : la même carte que la pile, posée hors de son tour), **Sept et zéro** (le 7 échange deux mains, le 0 les fait tourner), **Express**, **Équipes**, **Tempête** (Écho avec Averse, Troc, Manège et Rapidité). Aucun de ces ajouts n'est actif en Classique.

### Équilibre

`npm run equilibre` fait jouer des robots entre eux, 60 parties par cas. En Classique, une partie en 500 points dure environ 40 à 60 minutes, d'après un temps moyen supposé par coup ; une seule manche prend 4 à 7 minutes. En mode Écho, environ un quart d'heure à quatre. Aucune place à la table n'est nettement avantagée.

## Lancer et modifier

```bash
npm ci
npm run dev        # http://localhost:5202
npm test           # règles, 900 parties de robots, chiffrement, taille des messages
npm run types
npm run build      # écrit dist/
npm run equilibre  # durée et équité, partie par partie
npm run apercus    # redessine vignettes et icônes (npm run dev doit tourner, demande Playwright)
```

`dist/` est un site statique complet, qui marche à la racine d'un domaine comme dans un sous-dossier. En développement, `?essai=60,30,0&qui=lea` relie plusieurs onglets entre eux avec une latence, une irrégularité et des pertes choisies, et `/planche.html` montre toutes les cartes.

## Mettre en ligne

Le jeu est publié sur https://evolify-artefacts.github.io/evolify-arcade/chroma/ par `.github/workflows/pages.yml`, à la racine du dépôt : types, tests, assemblage et publication à chaque envoi. L'adresse est en `https`, ce dont l'appareil photo, le mode hors ligne et la liaison entre téléphones ont besoin.

## Jouer ensemble

Un téléphone est l'hôte. Il tient la partie ; les autres envoient leurs gestes et reçoivent l'état. Trois chemins, choisis tout seuls :

1. **Direct (WebRTC)**, dès que les téléphones le permettent.
2. **Relais publics gratuits** (`public/config.js`), pour se trouver avec un code de six caractères, et en secours. Ce sont des services de tiers, sans garantie : `relays: []` les retire.
3. **Sans serveur**, par deux QR codes : l'invité scanne l'hôte, l'hôte scanne la réponse. Il faut en général être sur le même Wi-Fi. Certains Wi-Fi publics isolent les appareils et l'empêchent.

Une coupure se répare seule. Un joueur qui recharge sa page retrouve sa main, et l'hôte retrouve la partie où elle en était. L'hôte peut confier la place d'un absent à un robot, et un ami en retard prend la place d'un robot à la manche suivante.

### Secret des mains

- Chaque main est chiffrée pour son seul propriétaire (ECDH P-256, AES-GCM). Ni les relais, ni les autres invités ne peuvent la lire. Un test le vérifie. Les mains ne deviennent publiques qu'à la fin de la manche.
- **L'hôte, lui, a tout le jeu dans son téléphone.** Une personne qui sait ouvrir les outils de son navigateur pourrait y lire les mains. Sans serveur, c'est inévitable : l'hôte doit être une personne de confiance.
- Une place appartient à la première clé qui s'y est assise ; personne d'autre ne peut la prendre.

Chaque coup reçu est vérifié par l'hôte avec les mêmes règles que chez soi : un téléphone modifié ne peut pas poser une carte qu'il n'a pas. Rien n'empêche en revanche l'hôte de tricher.

## Organisation

| Dossier | Rôle |
|---|---|
| `src/engine` | règles et robots. Ni écran, ni réseau |
| `src/net` | relais, WebRTC, salle Claude, chiffrement, horloge. Ne connaît pas les cartes |
| `src/scene` | rendu WebGL 2, caméléon, cartes, dos, tables |
| `src/audio` | sons calculés |
| `src/content` | les seize animaux et les robots |
| `src/ui`, `src/app.tsx` | écrans React |
| `src/table.ts` | relie le tout, chez l'hôte comme chez l'invité |

Le jeu fonctionne hors ligne une fois ouvert (seul, ou en direct sur le même Wi-Fi). Il garde profils, réglages et scores sur l'appareil.

`npm run artefact` prépare `dist-artefact/`, la version publiée dans Claude. Elle relie les joueurs par la salle de l'artefact, car WebRTC et les relais y sont bloqués.

## Licence

MIT. Voir [LICENCES.md](LICENCES.md) pour les bibliothèques et les polices.

## Liaisons coupées

Un téléphone qui revient de veille garde souvent une liaison qui semble ouverte mais ne transmet plus rien. Chaque relais renvoie nos propres messages : s'il se tait 3 secondes après un envoi, `bus.ts` ouvre une autre liaison. `hub.ts` refait aussi les liaisons au retour de veille et quand l'hôte se tait. Le bouton « Se reconnecter » refait tout et prend l'état de l'hôte tel quel. Tant qu'un geste n'est pas confirmé, ou que l'hôte ne répond plus, l'écran ne dit jamais « À toi ».
