/* AFTER. — cartes dynamiques : des phrases dont une partie change, tirée de listes écrites à la main.
   Une valeur : français|anglais|étiquettes. Étiquettes : un chiffre = son poids (pour équilibrer), s1 à s5 = intensité osée,
   +mot = ce qu'elle apporte, -mot = ce qu'elle refuse. Deux valeurs dont l'une refuse ce que l'autre apporte ne sortent jamais ensemble (engine.js, accord).
   Une trame : id|paquet|français|anglais|7 intensités|sujets|variable principale. La carte n'est nouvelle que si cette variable-là l'est. */
(function () {
  const V = s => s.trim().split('\n').map(l => { const f = l.split('|'), t = (f[2] || '').split(' ').filter(Boolean); return Object.assign([f[0], f[1]], { poids: +(t.find(x => /^\d$/.test(x)) || 0), s: +((t.find(x => /^s\d$/.test(x)) || 's0')[1]), plus: t.filter(x => x[0] === '+').map(x => x.slice(1)), moins: t.filter(x => x[0] === '-').map(x => x.slice(1)) }); });
  const M = {};
  M.CONTRE = V(`ta mère reçoit une notification chaque fois que tu mens|your mum gets a notification every time you lie|2
tu dois tutoyer tous les policiers, à vie|you must call every police officer “mate”, for life|1
quelqu’un ici touche le double et ne te dira jamais qui|someone here gets double and will never tell you who|2
tu ne peux plus jamais dire « je ne sais pas »|you can never say “I don’t know” again|1
ton ex touche la même somme, et te remercie en public|your ex gets the same amount, and thanks you in public|2
tout ce que tu achètes s’affiche dans le groupe de discussion|everything you buy gets posted in the group chat|2
tu dois écouter les conseils de tes parents jusqu’au bout, chaque dimanche|you must listen to all your parents’ advice, to the end, every Sunday|1
la personne à ta gauche choisit ton métier pendant un an|the person on your left picks your job for a year|3
tu ne peux plus jamais prendre de photo|you can never take a photo again|1
chaque personne que tu embrasses connaît ton nombre d’ex|everyone you kiss knows how many exes you have|2 s1
ton historique de recherche est public une heure par an, sans prévenir|your search history goes public one hour a year, without warning|3
tu arrives en retard partout, de quarante minutes, pour toujours|you’re forty minutes late for everything, forever|2
tu dois raconter ta pire honte à chaque nouveau collègue|you must tell every new colleague your worst humiliation|2
un inconnu perd son travail à cause de toi, et il le sait|a stranger loses their job because of you, and they know it|3
tu ne peux plus jamais avoir le dernier mot|you can never have the last word again|1
ton nom devient une insulte dans un petit pays|your name becomes an insult in a small country|1
tu perds un ami d’ici, tiré au sort|you lose one friend from this table, picked at random|3
tu vis un an sans porte à la salle de bains|you live for a year with no bathroom door|2
tes messages partent toujours avec une faute humiliante|your messages always go out with one humiliating typo|1
on joue un air triste chaque fois que tu entres dans une pièce|sad music plays every time you walk into a room|1
tu dois dire bonjour à chaque pigeon|you must say hello to every pigeon|1
ton meilleur ami devient plus riche que toi et insupportable|your best friend becomes richer than you, and unbearable|2
tu ne sauras jamais ce qu’on a dit de toi à l’instant|you’ll never find out what was just said about you|1
tu portes la même tenue à tous les mariages de ta vie|you wear the same outfit to every wedding for the rest of your life|1
tu dois avouer cette somme et ta façon de la gagner à chaque premier date|you must declare this sum, and how you got it, on every first date|2
une statue ratée de toi trône dans ta ville natale|a terrible statue of you stands in your home town|1
tes parents lisent tous tes messages de l’année|your parents read all your messages from this year|3
tu ne peux plus jamais quitter une soirée avant la fin|you can never leave a party early again|2
ta voix intérieure devient audible dix minutes par jour|your inner voice becomes audible for ten minutes a day|3
tu ne ressens plus aucune satisfaction quand tu as raison|you never again feel any satisfaction at being right|2
la moitié de tes souvenirs de vacances disparaît|half of your holiday memories disappear|3
tu deviens l’unique contact d’urgence de toutes les personnes ici|you become the sole emergency contact for everyone here|2
tu dois rappeler chacun de tes ex pour son anniversaire|you must call each of your exes on their birthday|2
la personne que tu détestes le plus devient ton voisin de palier|the person you hate most becomes your next-door neighbour|3
tu ne feras plus jamais l’amour ailleurs que dans le noir complet|you’ll only ever have sex in total darkness|2 s3
tes partenaires te laissent une évaluation écrite, à vie|your partners leave a written review, for life|3 s3`);
  M.SOMME = V(`300 €|€300
900 €|€900
2 500 €|€2,500
6 000 €|€6,000
15 000 €|€15,000
40 000 €|€40,000
100 000 €|€100,000
250 000 €|€250,000
700 000 €|€700,000
2 millions d’euros|€2 million
6 millions d’euros|€6 million`);
  M.PLUS = V(`Gagner 12 000 € par mois|Earn €12,000 a month|3 +argent
Une beauté qui arrête les conversations|Looks that stop conversations|3 +corps
Le grand amour, garanti|True love, guaranteed|3 +amour
Une célébrité mondiale|Worldwide fame|2 +public
Ne plus jamais travailler|Never work again|3 +travail +argent
Lire dans les pensées|Read minds|3 +secret
Ne plus jamais avoir honte|Never feel shame again|2 +honte
Une mémoire parfaite|A perfect memory|2 +memoire
Avoir toujours la bonne réplique|Always have the perfect comeback|2 +parole
Dormir trois heures et être en pleine forme|Sleep three hours and feel amazing|2 +sommeil
Un appartement immense et gratuit, à vie|A huge flat, rent-free, for life|3 +maison
Que tout le monde te trouve drôle|Everyone finds you funny|2 +parole +public
Ne plus jamais tomber malade|Never be ill again|3 +corps
Savoir quand on te ment|Know when you’re being lied to|2 +secret
Remonter le temps de dix secondes, une fois par jour|Go back ten seconds in time, once a day|2 +memoire
Une vie sexuelle spectaculaire|A spectacular sex life|2 +lit s3`);
  M.PLUSB = M.PLUS;
  M.MOINS = V(`tes amis te supportent de moins en moins|your friends can stand you less and less|3 -public
ton ex raconte ta vie dans un podcast|your ex narrates your life on a podcast|2 +public
tu dois vivre à cinq minutes de tes parents|you have to live five minutes from your parents|1
tu ne peux jamais le dire à personne|you can never tell anyone|1 -public -maison -corps
tu perds tous tes cheveux demain|you lose all your hair tomorrow|2
tu pleures une fois par jour, sans raison, en public|you cry once a day, for no reason, in public|2 -honte
tu ne peux plus jamais voyager|you can never travel again|2
ton partenaire s’ennuie avec toi|your partner is bored with you|3 -amour -lit
tu dis toujours la vérité quand on te la demande|you always tell the truth when asked|2
tu oublies les prénoms de tout le monde|you forget everyone’s name|1 -memoire
une personne que tu détestes reçoit la même chose|someone you hate gets the same thing|2 -amour
tu ne ris plus jamais|you never laugh again|3 -parole
tu dois tout recommencer dans une ville inconnue|you have to start over in a city you don’t know|2 -maison
tu sens toujours légèrement l’oignon|you always smell faintly of onion|2
ta famille est persuadée que tu as triché|your family is convinced you cheated|1 -lit
tu dors séparément de la personne que tu aimes, à vie|you sleep apart from the one you love, for life|2 -sommeil -lit
tu n’as plus le droit au moindre secret|you’re no longer allowed a single secret|3 -secret
tu passes chaque Noël avec tes beaux-parents|you spend every Christmas with your in-laws|1`);
  M.MOINSB = M.MOINS;
  M.ACTE = V(`rejoindre une secte|join a cult|+secte
simuler sa propre mort|fake their own death|+mort
témoigner contre nous au tribunal|testify against us in court|+justice
se marier à Las Vegas|get married in Las Vegas|+mariage
changer de nom et de pays|change their name and country|+fuite
se présenter à la présidentielle|run for president|+pouvoir
adopter un sixième chat|adopt a sixth cat
faire chanter toute sa famille|blackmail their entire family|+famille
se faire interner une semaine|check into a clinic for a week|+repos
écrire ses mémoires et tout balancer|write their memoirs and tell all|+secret
pirater le téléphone d’un ami|hack a friend’s phone|+secret
séduire un juge|seduce a judge|+justice +drague s1
annuler son mariage le matin même|call off their own wedding that morning|+mariage
prendre un otage, très poliment|take a hostage, very politely|+justice
se convertir à une religion inconnue|convert to an unknown religion|+secte
porter plainte contre son meilleur ami|sue their best friend|+justice
vendre un organe, le moins utile|sell an organ, the least useful one|+corps
coucher avec un parfait inconnu|sleep with a total stranger|+drague s3`);
  M.MOTIF = V(`pour une réduction de 10 %|for a 10% discount|-pouvoir
pour échapper à un anniversaire|to get out of a birthday party
pour rendre son ex malade|to make an ex sick with envy
pour avoir une bonne histoire à raconter|for a good story to tell
parce que le buffet avait l’air bien|because the buffet looked good|-fuite -corps
pour avoir raison dans une dispute|to win an argument
par flemme d’expliquer la vérité|because explaining the truth was too much effort
pour gagner douze abonnés|to gain twelve followers
parce qu’une voyante l’a dit|because a psychic said so
pour ne pas rendre 40 €|to avoid paying back €40
parce que personne n’a osé dire non|because nobody dared say no
pour qu’on prenne enfin de ses nouvelles|so that people would finally check in
pour récupérer un pull|to get a jumper back|-corps
pour impressionner quelqu’un qui n’a rien remarqué|to impress someone who never even noticed`);
  M.QUI = V(`ta mère|your mum|+famille
ton patron|your boss|+travail
ton ex le plus rancunier|your most bitter ex|+ex
ta future belle-famille|your future in-laws|+famille
la personne à ta droite|the person on your right|+ici
ton pire ennemi|your worst enemy
ton premier amour|your first love|+ex
une star du théâtre|a famous stage actor
un juge|a judge
tes futurs enfants devenus adultes|your future grown-up children|+enfant`);
  M.QUOI = V(`toutes tes notes de téléphone|every note on your phone
ton historique de recherche des cinq dernières années|your last five years of search history
tes relevés bancaires, à voix haute|your bank statements, out loud
tout ce que tu as écrit sur tes amis d’ici|everything you’ve written about your friends here|-ici
tes brouillons jamais envoyés|the drafts you never sent
ton journal intime, ou celui que tu aurais dû tenir|your diary, or the one you should have kept
les messages où tu fais semblant d’être d’accord|the messages where you pretend to agree
tes conversations de rupture, en entier|your break-up conversations, in full|-ex
tes messages les plus chauds|your steamiest messages|s3 -enfant
la vraie raison de tes trois dernières absences|the real reason for your last three no-shows`);
  M.LIEU = V(`dans un casino|in a casino
dans une crèche|in a nursery
au tribunal|in a courtroom
dans un spa naturiste|in a nudist spa|s1
dans une banque|in a bank
à l’église du village|in the village church
dans un zoo|in a zoo
chez les parents de son ex|in an ex’s parents’ house
dans un magasin de matelas|in a mattress shop
dans une maison de retraite|in a retirement home
à l’ambassade de Suisse|in the Swiss embassy
dans un magasin de meubles en kit|in a flat-pack furniture shop
dans une salle d’accouchement|in a delivery room
dans un monastère|in a monastery
dans un studio de télé en direct|in a live TV studio
aux urgences|in A&E`);
  M.FORMAT = V(`un avis trois étoiles|a three-star review
une petite annonce honnête|an honest classified ad
une notice avec effets secondaires|a leaflet full of side effects
un avertissement sanitaire|a health warning
un avis de recherche que personne n’a pris au sérieux|a missing person notice nobody took seriously
un rapport de police|a police report
une lettre de recommandation qui fait peur|a worrying letter of recommendation
une dépêche de dernière minute|a breaking news alert
une critique de film|a film review
un poème de rupture|a break-up poem`);
  M.ROLE = V(`comme coloc|as a flatmate|+maison
comme témoin de mariage|as best man or maid of honour
comme patron|as a boss
comme parent|as a parent
comme passager en voiture|as a car passenger
comme complice de crime|as a partner in crime
comme beau-fils ou belle-fille|as a son- or daughter-in-law
comme otage|as a hostage
comme coup d’un soir|as a one-night stand|s3`);
  M.SECRETDE = V(`a un deuxième téléphone, et il sonne|has a second phone, and it’s ringing
te fait suivre depuis trois mois|has had you followed for three months
a écrit un roman où tu as le mauvais rôle|has written a novel in which you’re the villain
gagne cinq fois plus que ce qu’on croit|earns five times more than we all thought
a déjà divorcé deux fois, sans prévenir personne|has already been divorced twice, without telling anyone
a gardé tous tes messages dans un classeur|has kept all your messages in a binder
connaît ton plus gros secret depuis le début|has known your biggest secret all along
sort avec ton ex depuis un an|has been dating your ex for a year
a inventé la moitié de ses souvenirs|made up half of those memories
a prêté serment dans une secte|has sworn an oath to a cult
a parlé de toi à la police|has talked to the police about you
a fait assurer ta vie|has taken out life insurance on you
n’a jamais aimé une seule de tes blagues|has never liked a single one of your jokes
a prévenu ta famille avant toi|told your family before telling you
a parié sur la fin de ton couple|placed a bet on your relationship ending
a rêvé de toi, et le rêve avait un scénario|dreamt about you, and the dream had a plot|s2`);
  M.IMPREVU = V(`on lui annonçait sa propre mort à la télé|the TV news announced {A}’s own death
on lui confiait un bébé et un aéroport|someone handed over a baby and an airport to run
un fantôme emménageait dans sa chambre|a ghost moved into the bedroom
son ex devenait chef de l’État|an ex became head of state
tout le monde pouvait lire son historique pendant une heure|everyone could read that search history for an hour
on lui demandait de dire la vérité à un mariage|someone asked for the truth at a wedding
la police sonnait pour « juste une question »|the police rang the bell for “just one question”
son sosie devenait célèbre pour quelque chose d’ignoble|a lookalike became famous for something vile
un inconnu l’attendait à la gare avec une pancarte et un avocat|a stranger was waiting at the station with a sign and a lawyer
on lui apprenait une fortune et cinq demi-frères|news arrived of a fortune and five half-brothers
le pilote de l’avion demandait qui sait piloter|the pilot asked if anyone knew how to fly a plane
on lui rendait tout l’argent prêté, en pièces|every loan ever made was repaid, in coins
son enterrement était complet, mais pour quelqu’un d’autre|the funeral was packed, but for somebody else
on l’élisait pape par erreur|the cardinals elected {A} pope by mistake`);
  const TRAMES = `
tr01|yesno|Tu touches {SOMME}, mais {CONTRE}. Tu signes ?|You get {SOMME}, but {CONTRE}. Do you sign?|4032100|ar|CONTRE
tr02|wyr|{PLUS}, mais {MOINS}##{PLUSB}, mais {MOINSB}|{PLUS}, but {MOINS}##{PLUSB}, but {MOINSB}|3132100||PLUS
tr03|who|Qui pourrait {ACTE}, juste {MOTIF} ?|Who could {ACTE}, just {MOTIF}?|5042000||ACTE
tr04|price|Pour combien laisses-tu {QUI} lire {QUOI} ?|How much to let {QUI} read {QUOI}?|4154000|sc|QUOI
tr05|fill|{A} n’a plus le droit de mettre un pied {LIEU} depuis…|{A} is banned from ever setting foot {LIEU} again, ever since…|5032000||LIEU
tr06|judge|Rédige {FORMAT} sur {A} {ROLE}.|Write {FORMAT} about {A} {ROLE}.|5042000||FORMAT
tr07|truth|Tu découvres que {A} {SECRETDE}. Que fais-tu dans l’heure ?|You discover that {A} {SECRETDE}. What do you do within the hour?|4043000|sc|SECRETDE
tr08|court|{A~est accusé~est accusée~est accusé·e} d’avoir voulu {ACTE}, juste {MOTIF}. {B} a des preuves.|{A} stands accused of wanting to {ACTE}, just {MOTIF}. {B} has evidence.|5032010||ACTE
tr09|clash|{A} veut {ACTE}, juste {MOTIF}. {B} a vingt secondes pour l’en empêcher.|{A} wants to {ACTE}, just {MOTIF}. {B} has twenty seconds to stop it.|5032013||ACTE
tr10|judge|Que ferait {A} si {IMPREVU} ?|What would {A} do if {IMPREVU}?|5032000||IMPREVU
tr11|five|Cite trois raisons de ne jamais laisser {A} {LIEU}.|Name three reasons never to leave {A} {LIEU}.|5032012||LIEU
tr12|action|Flash info : {A} vient de {ACTE}, juste {MOTIF}. Annonce-le comme au journal de 20 h. {A} dément.|Newsflash: {A} has decided to {ACTE}, just {MOTIF}. Announce it like a newsreader. {A} denies everything.|5032021||ACTE
tr13|coin|Qui ici serait capable de {ACTE} ?|Who here would be capable of choosing to {ACTE}?|4043000||ACTE
tr14|guess|Combien de temps {A} tiendrait {LIEU}, et comment ça finit ?|How long would {A} last {LIEU}, and how does it end?|5032000||LIEU`;
  window.AFTER_MODELES = { VARS: M, TRAMES };
})();
