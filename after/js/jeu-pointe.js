/* AFTER. — cartes du jeu « Coupable idéal ». Une ligne : id|français|anglais|7 intensités (humour, spicy, physique, gêne, dossiers, action, chaos)|sujets|variante */
(function (R) {
R.point = `
gp02|Parmi les filles, celle qui a déjà fini toute seule pendant que l’autre ronflait.|Out of the women, the one who has finished the job herself while the other person snored.|5544002|se,gf
gp03|Parmi les mecs, celui qui a déjà sorti une règle pour se mesurer. Et arrondi.|Out of the men, the one who has got a ruler out to measure himself. And rounded up.|5444002|se,gm
gp07|Parmi les mecs, celui qui serait le meilleur coup d’un soir et le pire petit ami.|Out of the men, the one who’d be the best one-night stand and the worst boyfriend.|5443003|se,am,gm
gp10|Parmi les filles, celle qui regarde du porno avec des goûts très, très précis.|Out of the women, the one who watches porn and has very, very specific tastes.|4443002|se,gf
gp11|Parmi les mecs, celui qui pourrait pleurer juste après l’amour.|Out of the men, the one who might cry straight after sex.|4324102|se,em,gm
gp16|Parmi les filles, celle qui a déjà embrassé quelqu’un juste pour énerver une autre personne.|Out of the women, the one who has snogged somebody purely to wind somebody else up.|4243002|am,gf
gp17|Parmi les mecs, celui qui s’épile en secret. Il va nous dire où.|Out of the men, the one who secretly waxes. He’s about to tell us where.|5234002|ph,sc,gm
gp18|Parmi les filles, celle avec qui une nuit serait une erreur géniale.|Out of the women, the one who’d be a brilliant mistake for one night.|3443003|se,gf
gp19|Parmi les mecs, celui qui trouve le clitoris du premier coup.|Out of the men, the one who finds the clitoris first time.|5444003|se,gm
gp21|Parmi les mecs, celui qui croit avoir une touche ici ce soir.|Out of the men, the one who thinks he’s in with a chance here tonight.|5244003|am,gm
gp25|La personne qui a brisé le plus de cœurs, l’air de rien.|The person who has broken the most hearts and acts like it’s nothing.|1134403|am,em
pt06|La personne qui pourrait avoir un plan à trois et nous le raconter au petit-déjeuner.|Who could have a threesome and tell us about it over breakfast.|5443002|se
pt10|La personne qui a déjà recouché avec son ex cette année.|Who has slept with an ex this year.|5443002|se,ex
pt12|La personne qui donnerait des consignes au lit comme un moniteur d’auto-école.|Who gives instructions in bed like a driving instructor.|5333002|se
pt13|La personne qui a déjà embrassé quelqu’un de cette pièce.|Who has kissed someone in this room.|4244002|am
pt15|La personne qui regarde encore les photos de son ex à 2 h du matin.|Who still looks at their ex’s photos at 2 am.|4134002|ex
pt19|La personne qui serait la plus nulle en strip-tease, avec le plus de confiance.|Who’d be the worst at stripping, with the most confidence.|5343002|se
pt32|La personne qui dit du mal de nous si bien qu’on aurait envie d’écouter.|The person who slags us off so well we’d actually want to listen.|3054002|
pt33|La personne qui balancerait tout le groupe à la police en moins de cinq minutes.|Who’d give up the whole group to the police in under five minutes.|5042002|
pt34|La personne qui a déjà lu le téléphone de quelqu’un d’autre en cachette.|Who has secretly gone through someone else’s phone.|3044002|re
pt35|La personne la plus radine. Celle qui a déjà divisé un parking en trois.|The stingiest person. The one who once split a parking fee three ways.|4054002|ar
pt36|La personne qui doit de l’argent à quelqu’un ici et regarde ailleurs en ce moment.|The person who owes someone here money and is looking away right now.|4044002|ar
pt37|La personne que tes parents te demanderaient de ne plus jamais inviter.|The person your parents would ask you never to invite again.|4043002|fa
pt38|La personne qui ferait le pire conjoint, avec un excellent service après-vente.|The person who’d make the worst spouse, with excellent customer service.|4154002|am
pt39|La personne qui divorcera deux fois. De la même personne.|The person who’ll get divorced twice. From the same person.|5143002|am
pt42|La personne qui disparaîtrait avec la cagnotte et enverrait une carte postale.|The person who’d vanish with the group fund and send a postcard.|5043002|ar
pt48|La personne qui a le pire goût en amour. La table peut citer un prénom.|The person with the worst taste in partners. The table may name one name.|4144002|am
wk001|La personne qui répond « bien reçu » sans avoir lu.|Who replies “noted” without reading it.|5030002|wk
wk002|La personne qui a déjà dormi en réunion, les yeux ouverts.|Who has slept through a meeting with their eyes open.|5022002|wk
wk004|La personne qui a ajouté une réunion pour préparer une autre réunion.|Who has booked a meeting to prepare for another meeting.|5030002|wk
wk005|La personne qui dit « on en reparle offline » et n’en reparle jamais.|Who says “let’s take this offline” and never mentions it again.|5020002|wk
wk006|La personne qui finira par diriger la boîte. On lui sourit dès ce soir.|Who’ll end up running the company. Start being nice tonight.|4020002|wk
wk007|La personne qui mange le plat des autres dans le frigo du bureau.|Who eats other people’s lunch from the office fridge.|5032002|wk
wk009|La personne qui pourrait démissionner par mail un lundi à 8 h 02.|Who could resign by email at 8:02 on a Monday.|5030002|wk
wk010|La personne qu’on appelle quand tout est cassé.|Who you call when everything’s broken.|2000202|wk
wk013|La personne qui sait tout avant tout le monde. On veut ses sources.|Who knows everything first. Name your sources.|4031002|wk
wk014|La personne qui ferait le pire patron, avec les meilleures intentions.|Who’d be the worst boss with the best intentions.|5032002|wk
wk015|La personne qui a déjà pleuré à cause d’un tableur.|Who has cried over a spreadsheet.|5022102|wk
wk016|La personne qui rend tes lundis supportables.|Who makes your Mondays bearable.|2000302|wk
wk018|La personne qui partirait en premier si on gagnait tous au loto.|Who’d be out the door first if we all won the lottery.|4020002|wk
zg003|La personne dont on a tous parlé en son absence. Cette semaine.|The person we’ve all talked about behind their back. This week.|3055000|sc
zg004|La personne qui pleurerait le plus fort à ton enterrement, pour qu’on la regarde.|The person who’d cry loudest at your funeral, so people would look at them.|5043000|
zg005|La personne que tu appellerais en dernier en cas de gros problème.|The person you’d call last if you were in real trouble.|5044000|
zg007|La personne qui finira dans « Faites entrer l’accusé », et qui trouvera l’acteur mal choisi.|The person who’ll end up on a true-crime show and complain about the casting.|5041000|
zg008|La personne qui en sait trop sur les autres, et qui sourit en ce moment.|The person who knows too much about everyone, and is smiling right now.|4043000|sc
zg015|La personne qui a un crush ici et croit que ça ne se voit pas.|The person with a crush on someone here who thinks nobody’s noticed.|4244000|am,sc
zg018|La personne à ne jamais laisser seule avec ta grand-mère et un chéquier.|The person never to leave alone with your gran and a chequebook.|5042000|fa,ar
zg026|La personne qui a déjà raconté ton secret « à une seule personne ».|The person who’s already told your secret “to just one person”.|3054000|sc
zg027|La personne qui serait le pire parent de cette table, mais dont tous les enfants rêveraient.|The person who’d be the worst parent here, and the one every kid would want.|5042000|fa
zg029|La personne qui décrocherait son téléphone en plein acte.|The person who’d answer their phone in the middle of sex.|5333000|se
zg033|La personne qui aime le plus ce groupe, sans jamais le dire.|The person who loves this group the most, and never says so.|0011400|em
zg035|La personne qui te vole tes blagues, et les raconte mieux.|The person who steals your jokes, and tells them better.|4032000|
zg038|La personne qui serait encore là si tu perdais tout demain.|The person who’d still be there if you lost everything tomorrow.|0011500|em
ya005|La personne qui a un ex dont on parle encore à voix basse.|The person with an ex we still whisper about.|4143000|ex
ya015|La personne qui serait virée de Koh-Lanta le premier soir, à l’unanimité.|The person who’d be voted off a survival show on night one, unanimously.|5042000|
po001|La personne qui a mis quelqu’un d’ici en sourdine. Sûr et certain.|The person who’s muted someone here. No doubt about it.|4054002|re
po002|La personne qui croit draguer discrètement. On voit tout.|The person who thinks they flirt subtly. We can see everything.|5144002|am
po004|La personne avec le plus gros ego, et la plus petite liste d’exploits.|The person with the biggest ego and the shortest list of achievements.|5054002|
po005|La personne qui te ferait du chantage avec une vidéo, puis en rigolerait.|The person who’d blackmail you with a video, then laugh about it.|5054002|re
po006|La personne qui simulerait pour ne pas rater sa série.|The person who’d fake it so they don’t miss their show.|5434002|se
po007|La personne la plus insupportable quand elle tombe amoureuse.|The most unbearable person when they’re in love.|5154002|am
po008|La personne qui a changé en se mettant en couple. En pire.|The person who changed when they got into a relationship. For the worse.|4154002|am
po009|La personne dont les parents mériteraient une médaille, ou au moins une sieste.|The person whose parents deserve a medal, or at least a nap.|5054002|fa
po010|La personne qui mériterait un procès. Un petit. Mais un procès.|The person who deserves to be put on trial. A small trial. But a trial.|5053002|
po011|La personne la pire à avoir au-dessus de toi. Dans un train couchette, bien sûr.|The worst person to have on top of you. In a bunk bed, obviously.|5344002|se
po013|La personne qui ferait un malaise si on lisait ses messages à voix haute.|The person who’d faint if we read their messages out loud.|5055002|re,sc
po014|La personne qui te laisserait dans l’incendie pour sauver son téléphone.|The person who’d leave you in the fire to save their phone.|5053002|re
po015|La personne qui a déjà imaginé une nuit avec toi. Sois honnête.|The person who’s already imagined a night with you. Be honest.|4455002|se
po016|La personne qui crie pareil pour une araignée et pour un orgasme.|The person who screams the same way for a spider and an orgasm.|5434002|se
po017|La personne qui dit « la jalousie, moi ? Jamais » avec la mâchoire serrée.|The person who says “me, jealous? Never” through gritted teeth.|5154002|am
po018|La personne qui coûterait le plus cher à épouser.|The person who’d cost the most to marry.|5143002|am,ar
po020|La personne que tu pourrais embrasser si la lumière s’éteignait trois secondes.|The person you might kiss if the lights went out for three seconds.|3255002|am
po021|La personne à qui tu ne laisserais ni ton enfant, ni ton chien, ni ta plante.|The person you wouldn’t trust with your child, your dog or your plant.|5043002|fa
po023|La personne qui se ferait virer d’une orgie pour bavardage.|The person who’d get thrown out of an orgy for chatting.|5434002|se
po024|La personne qui parle le plus de sexe, et qui en a le moins.|The person who talks about sex the most and has it the least.|5455002|se
po025|La personne qui se regarde dans toutes les vitres. Caméras de surveillance comprises.|The person who checks themselves out in every window. Security cameras included.|5043002|ph
po026|La personne qui a un truc à avouer, là, tout de suite. Regardez sa tête.|The person with something to confess, right now. Look at their face.|5044002|sc
po027|La personne qui serait un très bon coup et une très mauvaise idée.|The person who’d be great in bed and a terrible idea.|4454002|se
po028|La personne que tu trouvais insupportable au début. Raconte ce qui a changé, si ça a changé.|The person you couldn’t stand at first. Tell us what changed, if it did.|4055002|
po029|Parmi les mecs, celui qui met plus de temps que les filles dans la salle de bains.|Out of the guys, the one who takes longer in the bathroom than the women.|5143002|ph,gm
po030|Parmi les filles, celle qui pourrait mettre tous les mecs d’ici au tapis.|Out of the women, the one who could floor every guy here.|5143012|gf
po031|Parmi les mecs, celui qui ment sur sa taille. N’importe laquelle.|Out of the guys, the one who lies about his size. Any size.|5444002|se,gm
po032|Parmi les filles, celle qui a fait pleurer un homme, puis a repris du dessert.|Out of the women, the one who’s made a man cry, then had seconds of dessert.|5154002|am,gf
zpo01|La personne qui négocierait l’héritage pendant l’enterrement. Près du cercueil, pour l’ambiance.|The person who’d negotiate the inheritance during the funeral. Next to the coffin, for atmosphere.|5042000|fa,ar|radin
zpo02|La personne qui rejoindrait une secte pour la réduction « premier mois offert ».|The person who’d join a cult because the first month is free.|5031000|ar|radin
zpo03|La personne qui transformerait son divorce en formation en ligne à 990 €.|The person who’d turn their divorce into a €990 online course.|5042000|am,ar|louche
zpo04|La personne qui nous dénoncerait tous contre une remise de peine. Même petite. Même sans procès.|The person who’d hand us all over for a reduced sentence. Even a small one. Even with no trial.|5042000||traitre
zpo05|La personne dont le documentaire Netflix commencerait par : « On n’a rien vu venir. »|The person whose Netflix documentary would open with: “We never saw it coming.”|5042000||louche
zpo06|La personne qui réclamerait son cadeau de mariage après le divorce. Avec le ticket.|The person who’d ask for their wedding gift back after the divorce. With the receipt.|5042000|am,ar|radin
zpo07|La personne qui voterait pour un dictateur parce qu’il promet la retraite à 25 ans.|The person who’d vote for a dictator because he promised retirement at 25.|5042000||froid
zpo08|La personne qui déclencherait une crise diplomatique avec un seul emoji.|The person who’d start a diplomatic crisis with a single emoji.|5031000|re|cata
zpo09|La personne à qui tu confierais ta vie, mais certainement pas ton code de carte.|The person you’d trust with your life, but never with your PIN.|4032000|ar|radin
zpo10|La personne qui ferait payer l’entrée à son propre anniversaire. Et vendrait des places VIP.|The person who’d charge entry to their own birthday. And sell VIP tickets.|5042000|ar|radin
zpo11|La personne qui ment à son psy pour avoir l’air plus intéressante.|The person who lies to their therapist to seem more interesting.|5043000|sc|menteur
zpo12|La personne qui se disputerait avec un enfant de huit ans, et irait chercher des sources.|The person who’d argue with an eight-year-old, then go and find sources.|5031000||ego
zpo13|La personne qui mènerait une double vie pendant dix ans, puis se ferait prendre à cause d’une carte de fidélité.|The person who’d live a double life for ten years, then get caught because of a loyalty card.|5042000|sc|menteur
zpo14|La personne qui pleurerait à ton mariage pour de très mauvaises raisons.|The person who’d cry at your wedding for all the wrong reasons.|4154000|am|drame
zpo15|La personne qui dirait « sans vouloir te vexer » avant de détruire une vie entière.|The person who’d say “no offence” before destroying an entire life.|5043000||froid
zpo16|La personne qui a l’air d’écouter, là, mais qui n’a aucune idée du sujet.|The person who looks like they’re listening right now but has no idea what we’re on about.|5032000||menteur
zpo17|La personne qui ferait une remarque sur la déco pendant sa propre garde à vue.|The person who’d comment on the decor while under arrest.|5031000||ego
zpo18|La personne qui raconterait ton accouchement comme si c’était le sien.|The person who’d tell the story of you giving birth as if they’d done it.|5042000|fa|ego
zpo19|La personne qui deviendrait insupportable après dix abonnés de plus.|The person who’d become unbearable after gaining ten followers.|5043000|re|ego
zpo20|La personne qui aurait déjà signé le contrat du diable, puis demandé ce qu’il y avait dedans.|The person who’d have signed the devil’s contract already, then asked what was in it.|5032000||cata
zpo21|La personne qui sauverait la soirée, et nous le rappellerait jusqu’en 2040.|The person who’d save the evening and remind us about it until 2040.|4031100||ego
zpo22|La personne qui ferait une minute de silence, mais avec une notification au milieu.|The person whose phone would go off during a minute’s silence.|5032000|re|cata
zpo23|La personne qui a une dent contre quelqu’un ici. Regarde qui évite les regards.|The person holding a grudge against someone here. See who’s avoiding eye contact.|3055000||drame
zpo24|La personne qui se ferait élire maire par accident, puis réélire par peur.|The person who’d be elected mayor by accident, then re-elected out of fear.|5032000||louche
zpo25|La personne qui aurait vendu les autres dès la première heure sur une île déserte.|The person who’d have sold out the others within an hour on a desert island.|5043000||traitre
zpo26|La personne qui demanderait l’addition séparée au restaurant de son propre mariage.|The person who’d ask for separate bills at their own wedding dinner.|5042000|ar,am|radin
zpo27|La personne dont le « j’arrive » veut dire « je cherche une serviette ».|The person whose “on my way” means “looking for a towel”.|5022000||menteur
zpo28|La personne qui réussirait à se faire bannir d’un cimetière.|The person who could get banned from a cemetery.|5042000||cata
zpo29|La personne qui ferait un excellent témoin de moralité, à condition d’être payée.|The person who’d make an excellent character witness, provided they were paid.|5042000|ar|louche
zpo30|La personne qui te ferait la morale, puis demanderait si tu peux lui avancer 50 €.|The person who’d lecture you, then ask to borrow 50 quid.|5043000|ar|radin
zpo31|La personne qui a sauvé plus de soirées qu’elle n’en a gâché. De justesse.|The person who’s saved more parties than they’ve ruined. Just about.|3022200||coeur
zpo32|La personne qui s’inventerait une cousine malade pour finir sa série.|The person who’d invent a sick cousin to finish their show.|5032000||menteur
zpo33|La personne qui trouverait un moyen de toucher les droits sur ta mort.|The person who’d find a way to earn royalties on your death.|5043000|ar|louche
zpo34|La personne qui tomberait amoureuse du cambrioleur « parce qu’il écoutait vraiment ».|The person who’d fall for the burglar because “he really listened”.|5143000|am|amour
zpo35|La personne qui raconte ses ruptures en saisons.|The person who tells their break-ups in seasons.|5143000|am,ex|amour
zpo36|La personne qui coucherait avec quelqu’un pour sa piscine, puis demanderait s’il y a un jacuzzi.|The person who’d sleep with someone for their pool, then ask if there’s a hot tub.|5432000|se,ar
zpo37|La personne avec le profil de rencontre le plus mensonger. Photos de 2016 comprises.|The person with the most dishonest dating profile. Including the photos from 2016.|5153000|am,re|menteur
zpo38|La personne la plus dangereuse quand elle dit « non mais je suis très calme, là ».|The person who’s most dangerous when saying “no, I’m actually very calm”.|5043000||drame
zpo39|Désigne la personne avec qui tu ferais un casse. Un seul choix, pour la vie.§Mauvaise nouvelle : quelqu’un a parlé avant même le casse. {T}, tout le monde te regarde. Ta défense ?|Point at the person you’d rob a bank with. One choice, for life.§Bad news: somebody talked before the robbery even started. {T}, everyone’s looking at you. Your defence?|4042000||coeur
zpo40|Désigne la personne la plus digne de confiance ici.§Parfait. {T} garde donc le secret suivant : chacun lui avoue en trois mots pourquoi il a hésité.|Point at the most trustworthy person here.§Perfect. {T} will now hold our secrets: everyone gives them, in three words, the reason they hesitated.|2033200|em|coeur
zpo41|Désigne ton binôme idéal pour fuir une invasion de zombies.§Il n’y a qu’une place dans la voiture. {T}, tu l’offres à qui, et que dis-tu aux autres par la fenêtre ?|Point at your ideal partner in a zombie invasion.§There’s only one seat in the car. {T}, who gets it, and what do you tell the others through the window?|5032000||coeur
zpo42|Désigne la personne qui mérite un cadeau ce soir.§Le cadeau : {T} peut supprimer une règle, un gage ou une rancune. Tout de suite.|Point at the person who deserves a gift tonight.§The gift: {T} may cancel one rule, one forfeit or one grudge. Right now.|2011200||coeur
zpo43|Désigne la personne qui serait la plus belle en photo de mariage.§C’est la photo utilisée par la police. {T}, qu’est-ce qui s’est passé au dessert ?|Point at the person who’d look best in a wedding photo.§It’s the photo the police are using. {T}, what happened during dessert?|5132000|am|louche
zpo44|Désigne la personne que tu voudrais dans ton équipe pour un quiz.§Le thème, c’est ta vie. {T}, réponds à une question sur la personne à ta gauche. Elle juge.|Point at who you’d want on your quiz team.§The subject is your lives. {T}, answer one question about the person on your left. They’ll be judging.|3022200||coeur
`;
R.who = `
q13|Qui pourrait écrire à son ex juste après avoir dit « j’ai tourné la page » ?|Who could text their ex right after saying “I’ve moved on”?|3122000|ex
q42|Qui pourrait être en couple depuis des mois sans l’avoir dit à personne ?|Who could be dating someone for months without telling anyone?|2222000|am,sc
q101|Qui pourrait envoyer un sexto à son propriétaire, puis enchaîner sur la chaudière ?|Who could accidentally sext their landlord, then follow up about the boiler?|5414000|se,re
q102|Qui pourrait débriefer sa nuit avec des slides et une partie « axes d’amélioration » ?|Who could debrief last night with slides and an “areas for improvement” section?|5422000|se
q104|Qui pourrait rompre par vocal de neuf minutes sans jamais prononcer le mot « rupture » ?|Who could dump someone in a nine-minute voice note without ever getting to the point?|4233000|am
q105|Qui pourrait demander « on est quoi, nous ? » avant le dessert du premier date ?|Who could ask “so, what are we?” before dessert on a first date?|4223000|am
q201|Qui pourrait envoyer une demande de remboursement pour trois chips ?|Who could send you a payment request for three crisps?|5031000|ar
q202|Qui pourrait prendre la défense de ton ex « par souci d’équilibre » ?|Who could take your ex’s side “for balance”?|4142000|ex
q206|Qui pourrait claquer la porte du groupe WhatsApp, puis demander à revenir ?|Who could storm out of the group chat, then ask to be added back?|5042000|re
q208|Qui garde sûrement des captures d’écran de nous tous, « au cas où » ?|Who’s definitely keeping screenshots of all of us, “just in case”?|4042000|re,sc
q209|Qui triche aux jeux de société, puis se vexe quand on le remarque ?|Who cheats at board games, then gets offended when we notice?|4041001|
q214|Qui pourrait manger ton plat dans le frigo, puis critiquer l’assaisonnement ?|Who could eat your leftovers, then give you notes on the seasoning?|5040000|
q219|Entre {A} et {B}, qui a la pire influence sur l’autre ?|Between {A} and {B}, who’s the worse influence on the other?|4141001|
q220|Parmi {A}, {B} et {C}, qui demanderait le divorce en premier après une semaine de camping ?|Out of {A}, {B} and {C}, who’d file for divorce first after a week of camping?|5131001|
q319|Qui a déjà stalké quelqu’un jusqu’aux photos de sa grand-mère en 2011 ?|Who’s stalked someone all the way back to their gran’s photos from 2011?|5033000|re
qw318|Qui raconte sûrement nos pires histoires à d’autres amis, sans même changer les prénoms ?|Who’s definitely telling our worst stories to other friends without even changing the names?|3042000|sc
qw322|Qui a sûrement eu une histoire avec quelqu’un qu’on connaît tous, sans jamais le dire ?|Who has definitely had a thing with someone we all know and never said a word?|2333000|ex,sc
qw327|Entre {A} et {B}, qui lirait le journal intime de l’autre sans hésiter ?|Between {A} and {B}, who’d read the other’s diary without a second thought?|4142001|sc
qw332|La maison brûle. Parmi {A}, {B} et {C}, qui sauve son téléphone avant les deux autres ?|The house is on fire. Out of {A}, {B} and {C}, who saves their phone before the other two?|4041001|re
qw334|Qui attendrait le lendemain de ta rupture pour te dire « franchement, bon débarras » ?|Who’d wait until the day after your break-up to tell you “honestly, good riddance”?|4143000|ex,am
qw335|Qui a sûrement un classement secret de ses amis, avec des notes ?|Who definitely has a secret ranking of their friends, with scores?|4042001|
qw336|Qui pourrait traverser la ville avec une soupe parce que ton « ça va » sonnait faux ?|Who could cross town with soup because your “I’m fine” sounded a bit off?|1100400|em
qw339|Entre {A} et {B}, qui pleurerait le plus fort au mariage de l’autre ?|Between {A} and {B}, who’d sob the loudest at the other’s wedding?|3112301|am,em
q402|Qui sera la personne gênante du repas de Noël dans vingt ans, avec un discours prêt ?|Who’ll be the embarrassing one at Christmas dinner in twenty years, speech at the ready?|5041000|fa
q403|Qui se ferait annuler dès son premier jour de célébrité, pour un message de 2013 ?|Who’d get cancelled on day one of being famous, over a post from 2013?|5042000|re
q407|Qui pourrait partir en humanitaire uniquement pour la photo de profil ?|Who could go volunteering abroad purely for the profile picture?|5041000|re
q408|Qui pourrait expliquer le féminisme à une femme pendant quarante minutes ?|Who could explain feminism to a woman for forty minutes?|5041000|
q412|Qui pourrait insulter un bébé, seul à seul, dans l’ascenseur ?|Who could insult a baby when they’re alone together in a lift?|5031000|
q415|Qui pourrait épouser un milliardaire de 94 ans par « amour véritable » ?|Who could marry a 94-year-old billionaire for “true love”?|5141000|am,ar
q419|Qui pourrait finir au lit avec le père ou la mère de quelqu’un ici ?|Who could end up in bed with the mum or dad of someone here?|5443000|se,fa
hw08|Qui pourrait finir au bord du lit, sur son téléphone, pendant son propre plan à trois ?|Who could end up on their phone at the edge of the bed during their own threesome?|5533002|se
hw11|Entre {A} et {B}, qui prend les commandes au lit ?|Between {A} and {B}, who takes charge in bed?|4444002|se
hw12|Un seul lit pour {A} et {B}, toute la nuit. Qui se rapproche en premier ?|One bed for {A} and {B}, all night. Who moves closer first?|4444002|se
hw14|Qui pourrait rencontrer ses beaux-parents à poil, un matin, dans leur cuisine ?|Who could meet their in-laws for the first time stark naked in their kitchen?|5434002|se,fa
hw23|Qui pourrait séduire le nouveau partenaire de son ex, juste pour voir ?|Who could seduce their ex’s new partner, just to see if they still can?|4454002|se,ex
wk022|Qui pourrait mettre toute la boîte en copie d’un mail contre le patron ?|Who could cc the entire company on an email about the boss?|5033002|wk
wk023|Qui pourrait venir travailler un jour férié et s’en rendre compte à midi ?|Who could come in on a bank holiday and only notice at noon?|5021002|wk
wk025|Qui pourrait négocier une augmentation et ressortir avec une plante verte ?|Who could ask for a raise and walk out with a pot plant?|5021002|wk
wk026|Qui pourrait lancer sa boîte et nous embaucher à moitié prix ?|Who could start a company and hire us at half price?|4020002|wk
wk027|Qui pourrait laisser son micro ouvert et devenir une légende ?|Who could leave their mic on and become a legend?|5032002|wk
wk029|Qui pourrait garder le même mug sale pendant tout un trimestre ?|Who could keep the same dirty mug for an entire quarter?|5023002|wk
zh013|Qui trahirait {A} le plus vite ? Annoncez aussi le prix.|Who’d betray {A} fastest? Say the price too.|4053000|ar
zh014|Qui a le plus besoin d’entendre la vérité ce soir ?|Who most needs to hear the truth tonight?|1054300|
zh025|Qui a le plus de choses à se faire pardonner ce mois-ci ?|Who has the most to apologise for this month?|3054000|
zh027|Qui se remettrait le plus vite de ta disparition, avec un nouveau canapé ?|Who’d get over your disappearance fastest, with a new sofa?|4054100|em
yb103|Qui pourrait annoncer sa propre mort, juste pour voir qui pleure ?|Who could announce their own death just to see who cries?|5042000|
yb112|Qui pourrait partir en vacances avec son ex « parce que c’était déjà payé » ?|Who could go on holiday with an ex “because it was already paid for”?|5243000|ex,ar
yb123|Qui dirigerait la prison au bout d’une semaine, directeur compris ?|Who’d be running the prison within a week, governor included?|5033000|
pq001|Qui a déjà menti ce soir, et très mal ?|Who’s already lied tonight, and badly?|5044000|sc
pq002|Qui pourrait coucher avec ton ex, puis te demander des conseils ?|Who could sleep with your ex, then ask you for tips?|5455002|se,ex
pq004|Qui ferait payer l’apéro à ses propres parents ?|Who’d charge their own parents for drinks?|5042000|ar,fa
pq005|Qui pourrait pleurer pendant l’amour et accuser la poussière ?|Who could cry during sex and blame the dust?|5435002|se
pq006|Qui embrasserait son reflet si on quittait la pièce cinq minutes ?|Who’d snog their own reflection if we left the room for five minutes?|5144000|ph
pq008|Qui finira un jour en garde à vue, en slip, avec une bonne explication ?|Who’ll end up at the police station one day, in their pants, with a good explanation?|5044000|
pq009|Qui aurait un faux compte pour se dire du bien ?|Who’d run a fake account to say nice things about themselves?|5043000|re
pq010|Qui se marierait surtout pour la liste de cadeaux ?|Who’d get married mainly for the gift list?|5142000|am,ar
pq011|Qui pourrait te piquer ton partenaire et t’expliquer que c’est un service ?|Who could steal your partner and explain it was a favour?|5254001|am
pq012|Qui a l’air très sage, et ne l’est absolument pas ?|Who looks like an angel, and absolutely isn’t?|3243001|sc
pq014|Qui est devenu pire depuis qu’on se connaît ? Et à cause de qui ?|Who’s got worse since we met? And whose fault is it?|5055000|
pq015|Entre {A} et {B}, qui a le plus besoin d’un psy, et de toute urgence ?|Out of {A} and {B}, who needs a therapist more urgently?|5054001|em
pq016|Entre {A} et {B} en couple, qui tromperait l’autre en premier ?|If {A} and {B} were a couple, who’d cheat first?|4354001|am
pq017|Qui a une relation beaucoup trop intense avec sa mère ?|Who has a far too intense relationship with their mum?|5054000|fa
pq019|Qui boude encore pour un truc d’il y a deux ans ?|Who’s still sulking about something from two years ago?|5054000|
pq021|Qui survivrait au plan à trois, mais pas à la conversation du lendemain ?|Who’d survive the threesome but not the chat the next day?|5444002|se
pq023|Qui pourrait envoyer une photo nue au groupe WhatsApp des voisins ?|Who could send a nude to the neighbours’ group chat?|5445002|se,re
pq024|Qui se ferait larguer et demanderait un remboursement ?|Who’d get dumped and ask for a refund?|5143000|am,ar
pq025|Qui dirait « c’est pas ce que tu crois », alors que c’est exactement ce que tu crois ?|Who’d say “it’s not what you think” when it’s exactly what you think?|5244000|am
pq026|Qui lirait ton journal intime et corrigerait les fautes ?|Who’d read your diary and correct the spelling?|5043000|sc
pq028|Film d’horreur : qui d’ici sacrifies-tu pour gagner quatre secondes ?|Horror film: who here do you sacrifice to buy yourself four seconds?|5053000|
pq029|Qui ferait fuir ta belle-famille en moins d’un quart d’heure ?|Who’d scare off your in-laws in under fifteen minutes?|5044000|fa
pq030|Qui demanderait « t’es où ? » en étant déjà au lit avec quelqu’un d’autre ?|Who’d text “where are you?” while already in bed with someone else?|5444002|se,re
pq031|Qui ici ne sera jamais riche, mais vivra comme si ?|Who here will never be rich, but will live like it?|5042000|ar
pq032|Qui a la vie amoureuse la plus fatigante à écouter ?|Whose love life is the most exhausting to hear about?|5155000|am
zqi01|Qui pourrait finir poursuivi en justice par sa famille entière, chien compris ?|Who could end up being sued by their entire family, dog included?|5042000|fa|louche
zqi02|Qui vendrait une formation à 2 000 € sur un sujet découvert la veille ?|Who’d sell a €2,000 course on something they discovered yesterday?|5032000|ar|louche
zqi03|Qui ferait le pire parent d’élève sur WhatsApp, avec des vocaux à 6 h 40 ?|Who’d be the worst parent on the school WhatsApp, with voice notes at 6:40 am?|5032000|fa,re|drame
zqi04|Qui deviendrait odieux dix minutes après avoir gagné au Loto ?|Who’d become awful ten minutes after winning the lottery?|5043000|ar|ego
zqi05|Qui serait banni d’une télé-réalité pendant la vidéo de présentation ?|Who’d be kicked off a reality show during their intro video?|5042000|re|cata
zqi06|Qui aurait une deuxième famille dans une autre ville, avec le même prénom de chien ?|Who’d have a second family in another town, with a dog of the same name?|5143000|am,sc|menteur
zqi07|Qui enverrait un faire-part de décès avec une faute, puis « lol » ?|Who’d send out a death announcement with a typo, then add “lol”?|5042000||cata
zqi08|Qui rirait à l’enterrement, puis dirait « il aurait adoré » sans le connaître ?|Who’d laugh at the funeral, then say “he would have loved that” without ever having met him?|5042000||froid
zqi09|Qui pourrait devenir célèbre pour une raison dont sa mère ne parlera jamais ?|Who could become famous for something their mum will never discuss?|5143000|fa|cata
zqi10|Qui serait le pire otage du monde, au point d’être rendu contre remboursement ?|Who’d be such a terrible hostage that they’d be returned for a refund?|5042000||drame
zqi11|Qui sortirait avec quelqu’un pour sa maison de vacances et pleurerait surtout la maison ?|Who’d date someone for their holiday home and mourn the home after the break-up?|5143000|am,ar|radin
zqi12|Qui ferait le pire patron, avec un babyfoot et des larmes dans les toilettes ?|Who’d be the worst boss, with table football and people crying in the loos?|5043000|tr|ego
zqi13|Qui prendrait la parole à un enterrement « juste pour deux minutes » et finirait par parler de son ex ?|Who’d speak at a funeral “just for two minutes” and end up talking about their ex?|5143000|ex|ego
zqi14|Qui appellerait un avocat avant d’appeler les secours ?|Who’d call a lawyer before calling an ambulance?|5042000||louche
zqi15|Qui survivrait à l’apocalypse uniquement parce que personne n’a osé lui dire non ?|Who’d survive the apocalypse purely because nobody dared say no to them?|5042000||ego
zqi16|Qui se ferait hypnotiser pour arrêter de fumer et avouerait un crime ?|Who’d get hypnotised to quit smoking and confess to a crime?|5032000|sc|louche
zqi17|Qui garderait un service rendu en 2018 sous le coude, prêt à servir ?|Who’s still holding on to a favour from 2018, ready to cash it in?|5043000||radin
zqi18|Qui dirait « je déteste les ragots », puis approcherait sa chaise ?|Who’d say “I hate gossip”, then pull their chair closer?|5033000|sc|traitre
zqi19|Qui donnerait ton adresse à un inconnu parce qu’il avait « l’air sympa » ?|Who’d give your address to a stranger because he “seemed nice”?|5032000||cata
zqi20|Qui changerait d’opinion politique pour une place de parking ?|Who’d switch political sides for a parking space?|5032000|ar|traitre
zqi21|Qui mettrait un minuteur sur ton chagrin d’amour ?|Who’d put a timer on your heartbreak?|5143000|am|froid
zqi22|Qui pourrait saboter un mariage avec une seule anecdote, sans même le faire exprès ?|Who could wreck a wedding with one anecdote, without even trying?|5143000|am,sc|cata
zqi23|Qui a déjà fait semblant d’avoir vu le film et tient toujours, dix ans après ?|Who’s pretended to have seen the film and is still going, ten years later?|5022000|sc|menteur
zqi24|Qui divorcerait par Google Agenda, avec un rappel la veille ?|Who’d divorce via a calendar invite, with a reminder the day before?|5142000|am|froid
zqi25|Qui serait la première personne remplacée par une IA, sans qu’on remarque la différence ?|Who’d be the first person replaced by an AI without anyone noticing?|5043000|re|froid
zqi26|Qui serait la dernière personne à qui confier les économies d’une famille ? Ou juste 20 € ?|Who’s the last person you’d trust with a family’s savings? Or just €20?|5042000|ar|radin
zqi27|Qui coucherait avec le parent d’un ami, puis exigerait qu’on lui dise « papa » ou « maman » ?|Who’d sleep with a friend’s parent, then insist on being called Mum or Dad?|5443000|se,fa
zqi28|Qui draguerait la mauvaise personne pendant une heure, bague au doigt et mari à côté ?|Who’d flirt with the wrong person for an hour, wedding ring on and husband right there?|5243000|am|amour
zqi29|Qui demanderait un avis client après une nuit d’amour ? Avec relance par mail ?|Who’d ask for a customer review after a night of passion? With a reminder email?|5432000|se
zqi30|Qui pourrait dire « on n’a qu’à y aller » et nous conduire dans un autre pays ?|Who could say “let’s just go” and drive us into another country?|4021101||cata
zqi31|Entre {A} et {B}, qui aurait déjà vendu l’autre contre une bonne place de concert ?|Between {A} and {B}, who’d have already sold the other for a good concert ticket?|5042001||traitre
zqi32|Entre {A} et {B}, qui tient la relation à bout de bras ? L’autre peut dire merci.|Between {A} and {B}, who’s carrying the friendship? The other may now say thank you.|3044201|em|coeur
zqi33|Entre {A} et {B}, qui avouerait en premier pour avoir un sandwich ?|Between {A} and {B}, who’d confess first in exchange for a sandwich?|5031001||traitre
zqi34|Parmi {A}, {B} et {C}, qui cache le corps, qui pleure, qui poste une story ? Désigne la personne qui poste.|Out of {A}, {B} and {C}: who hides the body, who cries, who posts a story? Point at the one posting.|5042001|re|louche
zqi35|Parmi {A}, {B} et {C}, qui se ferait virer de sa propre fête ?|Out of {A}, {B} and {C}, who’d get thrown out of their own party?|5042001||cata
zqi36|Entre {A} et {B}, qui aurait le plus de mal à fêter la réussite de l’autre ?|Between {A} and {B}, who’d struggle more to celebrate the other’s success?|2055101|em|ego
zqi37|Qui t’emmènerait à l’hôpital, mais en s’arrêtant prendre un café ?|Who’d drive you to hospital but stop for a coffee on the way?|5032000||froid
zqi38|Qui lirait les conditions générales d’une relation, puis signerait quand même ?|Who’d read the terms and conditions of a relationship, then sign anyway?|4132000|am|amour
zqi39|Qui ferait le meilleur gourou : voix douce, regard fixe, abonnement mensuel ?|Who’d make the best cult leader: soft voice, steady stare, monthly subscription?|5032000||louche
zqi40|Qui ferait son coming out de radin à table, devant une addition de 14 € ?|Who’d finally out themselves as a cheapskate over a €14 bill?|5043000|ar|radin
`;
})(window.AFTER_RAW = window.AFTER_RAW || {});
