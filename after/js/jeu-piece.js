/* AFTER. — cartes du jeu « Face cachée ». Une ligne : id|français|anglais|7 intensités (humour, spicy, physique, gêne, dossiers, action, chaos)|sujets|variante */
(function (R) {
R.coin = `
c19|Qui drague sans jamais s’en apercevoir ?|Who flirts without ever noticing?|3322000|am
c36|Qui appellerais-tu à 4 h du matin en sachant que la réponse serait « j’arrive » ?|Who would you call at 4 a.m. knowing they’d say “on my way”?|0000300|em
c106|Qui ici a forcément déjà recyclé la même phrase de drague avec trois personnes ?|Who here has definitely sent the same chat-up line to three different people?|4232000|am,re
c202|Qui ici te doit des excuses, même minuscules ?|Who here owes you an apology, even a tiny one?|2142100|em
c206|Qui t’a déjà menti en pensant que c’était passé ?|Who has lied to you and thinks they got away with it?|3152000|sc
c207|Dans le téléphone de qui aimerais-tu chercher ton propre prénom ?|Whose phone would you love to search for your own name?|3153000|re,sc
c208|À qui réponds-tu « mdr » sans avoir bougé un sourcil ?|Who gets a “lol” from you without a flicker of a smile?|5042000|re
c309|Qui ici te manquerait le plus, même si tu refuserais de l’avouer ?|Who here would you miss the most, and flatly refuse to admit it?|1211300|em
c313|Qui ici a un avis sur toi qui compte plus que tu ne le voudrais ?|Whose opinion of you matters more than you’d like it to?|0222400|em
c316|Qui ici connaît ton plus gros point faible ?|Who here knows your biggest weak spot?|0222300|sc
c317|Qui ici ne recevrait pas d’invitation à ton mariage ?|Who here wouldn’t get an invitation to your wedding?|4042000|am
c318|Qui ici est d’accord avec tout le monde, puis donne son vrai avis dans le taxi ?|Who here agrees with everyone, then gives their real opinion in the taxi home?|4042000|
c328|Qui ici fouille ta salle de bains à chaque visite ?|Who here snoops around your bathroom every time they come round?|4143000|sc
sc02|Avec qui ici accepterais-tu une nuit, si tout le monde oubliait demain ?|Who here would you spend a night with, if everyone forgot by tomorrow?|4455002|se
sc04|Qui ici a les fantasmes les plus tordus ?|Who here has the most twisted fantasies?|5444002|se
sc06|Qui ici aurait le plus de choses à cacher dans son historique ?|Who here would have most to hide in their browser history?|5344002|re
sc07|Qui ici choisirais-tu pour un plan à trois ?|Who here would you pick for a threesome?|4555002|se
wk211|Qui ici serait le meilleur patron ?|Who here would make the best boss?|3022000|wk
wk213|Qui ici te fait rire en réunion, au pire moment ?|Who here makes you laugh in meetings at the worst moment?|5011000|wk
wk214|Qui ici travaille beaucoup plus qu’on ne le croit ?|Who here works much harder than people think?|1011300|wk
wk215|Qui ici travaille un peu moins qu’on ne le croit ?|Who here works slightly less than people think?|5033000|wk
wk216|Avec qui monterais-tu une boîte dès demain ?|Who would you start a company with tomorrow?|2011200|wk
wk217|Qui ici aurait dû avoir la promotion ?|Who here should have got the promotion?|2033100|wk
zi001|Qui ici vendrait tes secrets au prix le plus bas ?|Who here would sell your secrets for the lowest price?|4044000|sc
zi002|Qui aurais-tu le plus de mal à voir réussir mieux que toi ?|Whose success would you find hardest to swallow?|1055200|em
zi003|Qui garde ce groupe soudé, sans jamais recevoir de merci ?|Who holds this group together and never gets thanked?|0011400|em
zi005|Qui fait le plus semblant d’aller bien ?|Who’s best at pretending they’re fine?|0033400|em
zi006|Qui embrasserais-tu pour sauver la vie de tous les autres ?|Who would you kiss to save everyone else’s life?|4243000|am
zi007|Crash en montagne, plus rien à manger : qui mangerais-tu en premier ?|Plane crash in the mountains, nothing left to eat: who do you eat first?|5044000|
zi008|De qui es-tu secrètement fan ?|Who are you secretly a fan of?|1111300|em
zi009|Qui t’a déjà fait regretter une confidence ?|Who’s made you regret telling them something?|1055200|sc
zi012|Qui te plaît un peu, certains soirs, quand la lumière aide ?|Who do you fancy a bit, some nights, when the lighting helps?|4344000|am
zi014|À qui ici dois-tu des excuses ?|Who here do you owe an apology?|0044400|em
yc001|Qui ici ferait un excellent partenaire pendant trois mois, pas un de plus ?|Who here would make an excellent partner for three months, and not a day more?|4243000|am
yc003|Qui aimerais-tu mieux connaître, sans oser le dire ?|Who would you like to know better, but don’t dare say?|1122300|em
yc004|Qui est différent quand il y a du monde ?|Who’s a different person when there’s an audience?|1054200|
yc005|Qui choisirais-tu comme témoin de mariage, au risque de vexer les autres ?|Who’d be your best man or maid of honour, at the risk of offending the rest?|2044100|
yc008|À qui ici enlèverais-tu un gros défaut, si tu pouvais ?|Who here would you cure of one big flaw, if you could?|4054000|
yc011|À qui cacherais-tu une bonne nouvelle, par peur de sa réaction ?|Who would you hide good news from, for fear of how they’d react?|1054300|em
yc013|Qui paierais-tu pour avoir une heure de silence ? Et combien ?|Who here would you pay for an hour of silence? And how much?|5043000|
yc015|Qui aurait pu te plaire si vous vous étiez rencontrés autrement ?|Who could you have fallen for if you’d met another way?|1344200|am
yc017|Qui a la vie dont tu rêvais à dix-huit ans ?|Who’s living the life you dreamed of at eighteen?|1033300|em
yc020|Avec qui ici as-tu un secret que les autres ignorent ?|Who here do you share a secret with that the others don’t know about?|2144100|sc
yc021|Qui supporterait le plus mal de lire tes messages ce mois-ci ?|Who’d cope worst with reading your messages from this month?|3054000|re,sc
pc001|Qui est la personne la moins bien habillée ce soir ?|Who’s the worst dressed tonight?|5054000|ph
pc002|Avec qui es-tu mal à l’aise quand vous n’êtes que tous les deux ?|Who makes you uncomfortable when it’s just the two of you?|2155100|
pc004|Avec qui, ici, pourrais-tu tromper quelqu’un ?|Who here could you cheat with?|3455002|se,am
pc005|De qui as-tu dit du mal cette semaine ?|Who did you bad-mouth this week?|3055000|sc
pc006|Qui mériterait de se faire larguer, franchement ?|Honestly, who deserves to get dumped?|5155000|am
pc007|Qui te ferait le plus honte devant tes parents ?|Who’d embarrass you most in front of your parents?|5054000|fa
pc008|Qui est beaucoup moins drôle que dans sa tête ?|Who’s much less funny than they are in their head?|5055000|
pc010|Qui laisserais-tu derrière si on devait courir ?|Who would you leave behind if we had to run?|5054000|
pc011|Qui a fait semblant de t’apprécier au début ?|Who pretended to like you at first?|2055100|
pc012|Qui a un faible pour toi, selon toi ?|Who do you think has a soft spot for you?|3244000|am
pc013|À qui mens-tu le plus souvent, ici ?|Who here do you lie to most often?|3055000|sc
pc015|Qui ferait un strip-tease émouvant, mais pas pour les bonnes raisons ?|Whose striptease would move you to tears, for the wrong reasons?|5444002|se
pc016|Avec qui ne pourrais-tu plus jamais rester ami après une nuit ensemble ?|Who could you never stay friends with after a night together?|3455002|se
pc017|Qui supporterais-tu le moins de voir avec ton ex ?|Who could you least bear to see with your ex?|3255000|ex
pc018|Qui as-tu déjà envisagé d’épouser, même deux secondes ?|Who have you considered marrying, even for two seconds?|3244100|am
pc020|Qui gâche toutes les photos de groupe ?|Who ruins every group photo?|5053000|ph
pc021|Qui embrasserais-tu juste pour rendre quelqu’un d’ici jaloux ?|Who would you kiss just to make someone here jealous?|3255001|am
pc022|Qui ferait semblant de ne pas te connaître devant des gens importants ?|Who’d pretend not to know you in front of important people?|4054100|
pc024|Qui ton partenaire, actuel ou futur, ne doit-il jamais rencontrer ?|Who must your partner, current or future, never meet?|4155000|am
pc025|Qui te connaît assez pour ruiner ta vie en une phrase ?|Who knows you well enough to ruin your life in one sentence?|2055200|sc
pc026|Qui ici prend le plus gros melon dès qu’on lui fait un compliment ?|Whose head swells the most the second you pay them a compliment?|5054000|
zpi01|Qui ici mentirait le mieux à la police ?|Who here would lie best to the police?|4033000|sc
zpi02|Qui ici ne garderait ton secret que jusqu’au parking ?|Who here would only keep your secret until the car park?|5044000|sc
zpi03|Qui ici choisirais-tu comme tuteur de tes enfants, en dernier ?|Who here would be your last choice to raise your children?|5044000|fa
zpi04|Qui ici a eu une chance insolente et croit que c’est du talent ?|Who here has been ridiculously lucky and thinks it’s talent?|4055000|
zpi05|De qui surveillerais-tu les poches en quittant un musée ?|Whose pockets would you check when leaving a museum?|5032000|
zpi06|Qui ici t’enverrait la plus petite somme si tu étais ruiné demain ?|Who here would send you the smallest amount if you lost everything tomorrow?|4044000|ar
zpi07|Qui ici a un partenaire, actuel ou passé, qui méritait mieux ?|Who here has a partner, past or present, who deserved better?|4155000|am,ex
zpi08|Qui ici donnerait l’interview la plus gênante après ta disparition ?|Who here would give the most embarrassing interview after you went missing?|5042000|
zpi09|Qui ici raconte toujours la même histoire en croyant que c’est la première fois ?|Who here always tells the same story, thinking it’s the first time?|5043000|
zpi10|Qui ici a le plus changé d’avis sur toi ?|Who here has changed their mind about you the most?|1044300|em
zpi11|Qui ici laisserais-tu parler à ton ex, si une seule personne pouvait le faire ?|Who here would you let talk to your ex, if only one person could?|3144000|ex
zpi12|Qui ici supporterais-tu le moins comme beau-frère ou belle-sœur ?|Who here would you least like as a brother- or sister-in-law?|5044000|fa
zpi13|Qui ici fait le plus d’efforts pour avoir l’air de s’en ficher ?|Who here tries hardest to look like they don’t care?|3055100|
zpi14|Qui ici engagerais-tu pour annoncer une mauvaise nouvelle à ta place ?|Who here would you hire to deliver bad news for you?|4032000|
zpi15|Qui ici ne reconnaîtrait pas ses torts, même filmé sous quatre angles ?|Who here wouldn’t admit they were wrong, even filmed from four angles?|5054000|
zpi16|Qui ici serait le plus vexé de ne pas avoir été cité ce soir ?|Who here would be most offended at not being named tonight?|5044000|
`;
})(window.AFTER_RAW = window.AFTER_RAW || {});
