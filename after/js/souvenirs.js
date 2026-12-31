/* AFTER. — les rappels : des cartes qui reparlent de ce qui s'est vraiment passé dans la partie (ou à la précédente).
   Une ligne : id|paquet|déclencheur|français|anglais|7 intensités. Le déclencheur est un souvenir gardé par engine.js (note, souvenirs).
   {A} et {B} sont fixés par le souvenir. Autres variables : NB un nombre, TR / TRM une réputation, MOT une phrase écrite et déjà révélée,
   Q une carte passée, SN un surnom, TI un titre, K une contradiction. Rien n'est inventé : pas de souvenir, pas de carte. */
window.AFTER_ECHO = {
  CARTES: `
epo01|point|rep|On a déjà pointé {A} pour {TR}. {NB} fois. Qui pourrait lui prendre la couronne ?|We’ve already pointed at {A} for {TR}. {NB} times. Who could steal that crown?|5042000
epo02|point|vise|{A} prend cher depuis le début. Désignez la personne qui mérite un peu plus d’attention, maintenant.|{A} has been getting it all night. Point at who deserves a bit more attention now.|4042000
eve01|truth|rep|La table t’associe déjà à {TR}. Donne l’anecdote qui confirme, ou celle qui t’innocente.|The table already links you with {TR}. Give us the story that proves it, or the one that clears you.|4043000
eac01|action|rep|Conférence de presse : réponds aux rumeurs sur {TR} et toi. Trois questions, aucune excuse.|Press conference: respond to the rumours about you and {TR}. Three questions, no excuses.|5033011
etr01|court|rep|{A~est accusé~est accusée~est accusé·e} de récidive : {NB} désignations pour {TR}. {B} représente les victimes.|{A} stands accused of reoffending: picked {NB} times for {TR}. {B} represents the victims.|5043010
eju01|judge|rep|Après {NB} désignations pour {TR}, quel métier {A} devrait enfin exercer ?|After being picked {NB} times for {TR}, what job should {A} finally take?|5032000
eph01|fill|rep|{A} et {TR}, c’est une longue histoire. Tout a commencé quand…|{A} and {TR} go way back. It all started when…|5032000
eav01|hot|rep|{TRM}, chez {A}, ce n’est plus un défaut. C’est un métier.|{TRM}: for {A}, it’s no longer a flaw. It’s a career.|5043000
eba01|bazar|vise|{A} se fait désigner depuis le début. Ce soir, la justice existe : {A} donne un gage à qui {A} veut.|{A} keeps getting picked. Tonight, justice exists: {A} gives a forfeit to whoever they like.|4031010
eve02|truth|vise|On t’a désigné {NB} fois ce soir. Laquelle était méritée, et laquelle est un scandale ?|You’ve been picked {NB} times tonight. Which one was fair, and which one was an outrage?|4032000
eve03|truth|vise|Retour de karma : pose à {B} la question que tu veux. {B} répond, ou prend un gage.|Karma’s back: ask {B} any question you like. {B} answers, or takes a forfeit.|4043010
ebe01|clash|vise|{A} s’estime victime d’un complot ce soir. {B} parle au nom du complot.|{A} claims to be the victim of a conspiracy tonight. {B} speaks for the conspiracy.|5032013
eac02|action|vote|{B} t’a pointé tout à l’heure. Fais son portrait en une phrase, à charge.|{B} pointed at you earlier. Describe them in one sentence, for the prosecution.|4043011
eve04|truth|vote|{B} t’a pointé tout à l’heure. Demande-lui pourquoi. Sa réponse doit te convaincre.|{B} pointed at you earlier. Ask why. The answer has to convince you.|4043010
edu01|duel|rival|{A} et {B}, vous vous désignez sans arrêt. Chacun dit ce que l’autre lui a fait. La table tranche.|{A} and {B}, you keep picking each other. Each say what the other did to you. The table decides.|5043013
epr01|wyr|rival|{A} et {B} s’enfuient ensemble cette nuit##{A} et {B} finissent au tribunal avant l’été|{A} and {B} run away together tonight##{A} and {B} end up in court before summer|5143000
edu02|duel|revanche|{A} a perdu contre {B}. Revanche : chacun défend l’autre, avec une mauvaise foi totale.|{A} lost to {B}. Rematch: each of you defends the other, in completely bad faith.|5032023
edu03|duel|revanche|{A} a perdu contre {B} et ne s’en remet pas. {A} explique le vol. {B} savoure.|{A} lost to {B} and isn’t over it. {A} explains the robbery. {B} enjoys the moment.|5032023
ebe02|clash|champion|{A} a gagné {NB} duels. {B} explique pourquoi cette victoire ne vaut rien. {A} répond.|{A} has won {NB} duels. {B} explains why that means nothing. {A} responds.|5033013
eju02|judge|champion|{A} gagne tous ses duels. Quel est son secret honteux ?|{A} keeps winning duels. What’s the shameful secret?|5032000
eou01|yesno|mot|Tout à l’heure, {A} a écrit : « {MOT} ». Faut-il en parler à un professionnel ?|Earlier, {A} wrote: “{MOT}”. Should a professional be informed?|5033000
eve05|truth|mot|Tu as écrit : « {MOT} ». Explique-toi comme devant tes grands-parents.|You wrote: “{MOT}”. Explain yourself as if to your grandparents.|5033000
eac03|action|mot|Tu as écrit : « {MOT} ». Dis-le à {B} comme une déclaration d’amour.|You wrote: “{MOT}”. Say it to {B} as a declaration of love.|5132021
eph02|fill|mot|« {MOT} ». Le lendemain, dans le journal, on pouvait lire…|“{MOT}”. The next day, the papers said…|5031000
eju03|judge|mot|{A} a écrit « {MOT} » et veut en faire un livre. Quel est le titre du chapitre deux ?|{A} wrote “{MOT}” and wants to turn it into a book. What’s chapter two called?|5031000
eba02|bazar|mot|Mot de passe : chacun dit « {MOT} » avec une émotion différente. Qui rit prend un gage.|Password: everyone says “{MOT}” with a different emotion. Laugh and take a forfeit.|5022022
etr02|court|mot|{A~est accusé~est accusée~est accusé·e} d’avoir écrit « {MOT} » sans penser aux familles. {B} parle pour les familles.|{A} stands accused of writing “{MOT}” with no thought for the families. {B} speaks for the families.|5032010
eve06|truth|motsur|{B} a écrit à ton sujet : « {MOT} ». Vrai, faux, ou beaucoup trop précis ?|{B} wrote this about you: “{MOT}”. True, false, or far too specific?|5043000
ebe03|clash|motsur|{B} a écrit sur {A} : « {MOT} ». {A} réclame un droit de réponse. {B} maintient.|{B} wrote this about {A}: “{MOT}”. {A} demands a right of reply. {B} stands by it.|5043013
epi01|coin|piece|Plus tôt, {A} a répondu « {B} » à une question restée secrète. Qui, selon toi, a le plus envie de la connaître ?|Earlier, {A} answered “{B}” to a question that stayed secret. Who do you think wants to know it most?|4043000
eve07|truth|piece|Tu as répondu « {B} » à une question restée secrète. {B} peut te poser trois questions pour la deviner. Oui ou non, rien d’autre.|You answered “{B}” to a question that stayed secret. {B} gets three yes-or-no questions to guess it.|4044000
eou02|yesno|piece|{A} a cité {B} sur une question restée secrète. Était-ce un compliment ?|{A} named {B} for a question that stayed secret. Was it a compliment?|4043000
eve08|truth|pieceR|À « {Q} », tu as répondu {B}. Des regrets, ou une deuxième anecdote ?|To “{Q}”, you answered {B}. Any regrets, or a second story?|4044000
eve09|truth|seul|Personne n’a voté comme toi à « {Q} ». Fais changer d’avis {B}.|One against all: nobody voted like you on “{Q}”. Change {B}’s mind.|4033010
eou03|yesno|seul|{A} reste la seule personne à avoir son avis sur « {Q} ». Et si {A} avait raison ?|{A} is still alone on “{Q}”. What if {A} is right?|3033000
eac04|action|question|On a demandé à {B} : « {Q} ». Imite sa réponse. {B} juge.|{B} was asked: “{Q}”. Imitate the answer. {B} is the judge.|4033021
eba03|bazar|question|Test de mémoire : {B} dit ce que {A} a répondu à « {Q} ». Faux ? Gage pour {B}. Juste ? Gage pour qui {A} veut.|Memory test: {B} says what {A} answered to “{Q}”. Wrong? Forfeit for {B}. Right? {A} hands one out.|4033011
eou04|yesno|question|{A} a répondu à « {Q} ». Est-ce qu’on a eu toute la vérité ?|{A} answered “{Q}”. Did we get the whole truth?|4044000
ebo01|bottle|verite|Tu prends toujours « vérité ». Très bien : {B} choisit une action pour toi. Une seule, et faisable ici.|You always pick “truth”. Fine: {B} picks a dare for you. Just one, and doable here.|4033020
eve10|truth|toujoursaction|Tu prends toujours « action ». Quelle vérité essaies-tu d’éviter ?|You always pick “dare”. Which truth are you dodging?|3044100
eou05|yesno|bluff|{A} était le faux jeton et personne n’a rien vu. Est-ce que ça change ce que tu penses de {A} ?|{A} was the fake friend and nobody noticed. Does it change what you think of {A}?|4033000
eve11|truth|bluff|Tu nous as menti en face, au Faux jeton. Dans la vraie vie, à qui fais-tu le même numéro ?|You lied to our faces in Fake Friend. In real life, who gets the same act?|4044000
ebe04|clash|demasque|{A} s’est fait griller au Faux jeton. {B} explique à quoi ça se voyait. {A} nie encore.|{A} got caught in Fake Friend. {B} explains what gave it away. {A} still denies it.|5033013
epo03|point|oublie|{A} passe entre les gouttes depuis le début. Qui sait quelque chose sur {A} ? Désignez le témoin.|{A} has been dodging all the bullets. Who knows something about {A}? Point at the witness.|4043000
eju04|judge|oublie|Personne ne désigne jamais {A}. Qu’est-ce que {A} nous cache ?|Nobody ever points at {A}. What is {A} hiding from us?|5043000
eve12|truth|oublie|Tout le monde t’oublie ce soir. Balance un truc sur toi qui va changer ça.|Everyone’s forgetting you tonight. Tell us something about yourself that’ll change that.|3033000
eph03|fill|oublie|{A} ne dit rien depuis le début, parce que…|{A} has been very quiet tonight, because…|4032000
eav02|hot|jumeaux|{A} et {B} répondent toujours la même chose. L’un des deux ne sert à rien.|{A} and {B} always give the same answers. One of them is redundant.|5043000
eve13|truth|jumeaux|Tu réponds toujours comme {B}. Trouve une chose sur laquelle vous n’êtes pas d’accord. Vite.|You always answer like {B}. Find one thing you disagree on. Quickly.|3032000
ebe05|clash|opposes|{A} et {B} n’ont presque jamais voté pareil. Expliquez comment vous arrivez à être amis.|{A} and {B} have hardly ever voted the same way. Explain how you’re even friends.|4033113
ebe06|clash|contre|{A} {K}. {B} mène l’interrogatoire, {A} a vingt secondes pour sortir de là.|{A} {K}. {B} leads the questioning, {A} has twenty seconds to get out of it.|5044013
eve14|truth|contre|Contradiction repérée : {A} {K}. C’est toi, {A}. On t’écoute.|Contradiction spotted: {A} {K}. That’s you, {A}. We’re listening.|5044000
eou06|yesno|surnom|{A}, alias « {SN} » : est-ce un surnom qu’on garde à vie ?|{A}, also known as “{SN}”: do we keep that nickname for life?|4032000
eac05|action|surnom|Présente-toi à {B} comme « {SN} », légende vivante, avec un accent de star.|Introduce yourself to {B} as “{SN}”, living legend, with a superstar accent.|5022021
eph04|fill|surnom|Au journal de 20 h : « {SN}, plus connu sous le nom de {A}, a été vu… »|On the evening news: “{SN}, better known as {A}, was spotted…”|5031000
eju05|judge|surnom|« {SN} » sort son parfum. Que sent le flacon signé {A} ?|“{SN}” launches a fragrance. What does {A}’s bottle smell of?|5032000
epo04|point|hier|La dernière fois, {A} a fini la soirée avec le titre « {TI} ». Qui le mérite, ce soir ?|Last time, {A} finished the night as “{TI}”. Who deserves it tonight?|4032000
eve15|truth|hier|La dernière fois, tu as fini avec le titre « {TI} ». Qu’as-tu fait pour changer ? Sois crédible.|Last time, you finished as “{TI}”. What have you done to change? Make it believable.|4032000
ebe07|clash|hier|{A} a gagné le titre « {TI} » la dernière fois. {B} demande qu’on le lui retire.|{A} won the title “{TI}” last time. {B} wants it revoked.|5032013
eou07|yesno|hiersn|Un soir, on a surnommé {A} « {SN} ». Est-ce que ça lui va encore ?|One night, we nicknamed {A} “{SN}”. Does it still fit?|4032000
eju06|judge|hiersn|« {SN} » est de retour. Qu’a fait {A} depuis notre dernière soirée ?|“{SN}” is back. What has {A} been up to since our last night?|5031000
`,
  /* les réputations que la table peut donner : 6e champ d'une carte de Coupable idéal, sinon déduit de ses sujets et de ses mots */
  TRAITS: {
    radin: ['la radinerie', 'stinginess'], argent: ['l’argent', 'money'], louche: ['les affaires louches', 'shady business'], traitre: ['la trahison', 'betrayal'], froid: ['la froideur', 'being cold'],
    cata: ['les catastrophes', 'disasters'], ego: ['l’ego', 'having an ego'], menteur: ['le mensonge', 'lying'], drame: ['le drame', 'drama'], amour: ['les histoires d’amour', 'love affairs'], secrets: ['les secrets', 'secrets'], coeur: ['le grand cœur', 'being kind']
  },
  /* deux réponses qui ne vont pas ensemble : carte|réponse|carte|réponse|français|anglais. Seulement quand la table a vu qui votait quoi */
  CONTRE: `
zja02|1|zb028|1|a déjà dragué l’ex d’un ami, mais trouve que c’est interdit à vie|has flirted with a friend’s ex, but thinks it’s off-limits for life
vn01|1|h102|0|a déjà fouillé un téléphone, mais trouve ça inexcusable|has gone through someone’s phone, but finds it inexcusable
vn08|1|ye106|1|a déjà dénoncé un ami, mais jure de mentir à la police pour nous|has sold out a friend, but swears to lie to the police for us
zja01|1|ph012|1|a déjà « oublié » de rembourser, mais appelle ça du vol chez les autres|has “forgotten” to pay someone back, but calls it theft when others do it
zja27|1|zou09|0|a déjà crevé de jalousie pour un ami, mais n’a jamais espéré son échec|has been sick with envy of a friend, but never once hoped they’d fail
zja23|1|zou15|0|fait des détours pour éviter quelqu’un d’ici, mais ne cache rien à personne|takes detours to avoid someone here, but isn’t hiding anything from anyone
n222|1|zou15|0|a dit du mal de quelqu’un d’ici avant de lui faire la bise, mais jure n’avoir rien à cacher|has slagged off someone here minutes before a hug, but swears there’s nothing to hide
zja14|1|zou07|1|jure souvent que « ce n’est pas une question d’argent » quand c’en est une, mais rendrait 2 000 € sans témoin|often swears “it’s not about the money” when it is, but would hand back €2,000 with no witnesses
zja05|1|zav02|1|garde des rancunes pour plus tard, mais explique aux autres comment pardonner|saves grudges for later, but tells everyone else how to forgive
`
};
