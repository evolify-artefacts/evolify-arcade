/* AFTER. — cartes du jeu « Prise de bec ». Une ligne : id|français|anglais|7 intensités (humour, spicy, physique, gêne, dossiers, action, chaos)|sujets|variante */
(function (R) {
R.clash = `
cl01|{A} défend les gens qui lisent les messages de leur partenaire. {B} hurle au scandale.|{A} defends reading your partner’s texts. {B} is already on the phone to a lawyer.|3151023|am,re
cl02|{A} réclame les 4 € de parking d’il y a trois étés. {B} plaide la prescription.|{A} wants that €4 for parking back, three summers later. {B} pleads the statute of limitations.|5031023|ar
cl05|{A} veut ramener son crush de mardi au week-end entre potes. {B} avait déjà compté les lits.|{A} wants to bring Tuesday’s crush on the group weekend. {B} has already counted the beds.|4141023|am
cl06|{A} veut diviser l’addition en parts égales. {B} a pris une salade et une carafe d’eau.|{A} wants to split the bill evenly. {B} had a side salad and tap water.|4040023|ar
cl08|{A} dirait tout de suite à un ami qu’on le trompe. {B} ne dirait jamais rien.|{A} would tell a mate straight away that they’re being cheated on. {B} would never say a word.|3151123|am,sc
cl10|{A} jure qu’on peut sortir avec l’ex d’un ami au bout d’un an. {B} brandit l’article 1 du code de l’amitié.|{A} says a mate’s ex is fair game after a year. {B} is waving Article 1 of the Friendship Code.|3252023|ex,am
cl19|{A} et {B} : imitez la façon dont l’autre répond aux messages, délai compris.|{A} and {B}: perform the way the other one replies to texts, waiting time included.|5042043|re
cl20|{A} contre {B} : qui est le boulet du groupe WhatsApp ? Accusez-vous, pièces à l’appui.|{A} v {B}: who’s the menace of the group chat? Accuse each other, with exhibits.|4052023|re
cl21|{A} et {B} : décrivez la pire tenue de l’autre, comme dans un rapport de police.|{A} and {B}: describe the other one’s worst ever outfit, as a police report.|5043033|ph
cl24|{A} et {B} : vous revenez de vacances avec l’autre. Lisez-nous votre avis une étoile.|{A} and {B}: you’re back from a holiday with the other one. Read us your one-star review.|5042023|
cl29|{A} contre {B} : qui a le plus donné à cette amitié ? Les déménagements au cinquième étage comptent double.|{A} v {B}: who has suffered more for this friendship? Carrying a sofa up five floors counts double.|4141123|
cl31|{A} contre {B} : qui serait le meilleur ex ? Vendez-nous une rupture avec vous.|{A} versus {B}: who’d make the better ex? Sell us a break-up with you.|5233023|am
cl43|{A} et {B} : rejouez votre dernier désaccord, chacun dans le rôle de l’autre. Mauvaise foi exigée.|{A} and {B}: re-enact your last disagreement, each playing the other one. Fairness will be penalised.|5143043|
cl48|{A} défend les gens qui utilisent encore l’abonnement streaming de leur ex. {B} exige un nouveau mot de passe ce soir.|{A} defends still using your ex’s streaming login. {B} wants that password changed tonight.|5142023|ex
cl49|{A} trouve normal de demander 12 € à ses invités après le dîner. {B} avait apporté le dessert.|{A} thinks it’s fine to invoice dinner guests €12 a head. {B} brought the pudding.|5041023|ar
cl106|{A} a montré le groupe WhatsApp à son date. {B} y donnait justement son avis sur ce date.|{A} showed their date the group chat. {B} had just posted a full review of that date.|5154023|am,re
cl112|{A} like toutes les photos de l’ex de {B}. {B} l’apprend maintenant, avec les dates.|{A} likes every photo {B}’s ex posts. {B} is finding out right now, with timestamps.|4153023|ex,re
cl114|{A} et {B} : traduisez le « non, ça va » de l’autre. Version longue, menaces comprises.|{A} and {B}: translate each other’s “no, I’m fine”. Full version, threats included.|5141123|
cl120|{A} contre {B} : le groupe divorce. Qui obtient la garde des amis, et qui les voit un week-end sur deux ?|{A} versus {B}: the group is divorcing. Who gets custody of the friends, and who gets every other weekend?|5151124|
cl124|{A} contre {B} : qui parlerait en premier sous interrogatoire ? Imitez les aveux de l’autre.|{A} versus {B}: who would crack first under questioning? Act out the other one’s confession.|5042043|sc
cl126|{A} contre {B} : qui manquerait le plus au groupe ? Racontez comme on vivrait bien le départ de l’autre.|{A} versus {B}: who would the group miss more? Describe how beautifully we’d cope without the other one.|4151224|em
cl128|{A} fait semblant d’aimer les cadeaux ratés. {B} dit la vérité devant le gâteau. Qui est le monstre ?|{A} fakes joy at terrible presents. {B} tells the truth before the cake arrives. Who’s the monster?|4041123|
gc01|{A} reproche aux hommes de réparer un truc au lieu de dire qu’ils sont tristes. {B} défend la perceuse.|{A} is sick of men fixing things instead of saying they’re sad. {B} defends the drill.|4032313|em
gc02|{A} reproche aux femmes de tout raconter à leurs copines, même la taille. {B} appelle ça un service public.|{A} objects to women telling their mates everything, size included. {B} calls it a public service.|5343013|se,re
gc04|{A} reproche aux femmes de tester les gens au lieu de poser la question. {B} attend encore la bonne réponse.|{A} objects to women setting tests instead of just asking. {B} is still waiting for the right answer.|4143113|am
gc05|{A} reproche aux hommes de dire « rien de sérieux » après trois nuits, jamais avant. {B} plaide l’oubli.|{A} hates that men say “nothing serious” after the third night, never before. {B} says it slipped their mind.|4343113|se,am
gc07|{A} reproche aux hommes leur « fallait me demander ». {B} attend encore qu’on lui demande.|{A} can’t stand men saying “you should have asked”. {B} is still waiting to be asked.|4042113|am
gc08|{A} reproche aux femmes d’accepter un deuxième date par pitié. {B} préfère ça à la vérité.|{A} objects to women agreeing to a second date out of pity. {B} prefers that to the truth.|4143113|am
gc12|Qui tombe amoureux le plus vite ? {A} accuse les hommes, {B} les femmes. Citez des gens d’ici.|Who falls in love faster? {A} blames men, {B} blames women. Name people in this room.|4133213|am
gc13|Qui trompe avec le plus de talent ? {A} accuse les femmes, {B} les hommes. On veut la méthode.|Who’s the more gifted cheat? {A} blames women, {B} blames men. We want to hear the method.|4353114|am,sc
gc15|Qui mate le plus en croyant être discret ? {A} accuse les hommes, {B} les femmes. Exemples de ce soir.|Who’s worse at ogling on the sly? {A} blames men, {B} blames women. Examples from tonight required.|5244014|ph
wk181|{A} met tout le monde en copie. {B} a reçu 214 mails et veut des noms.|{A} copies everyone in. {B} has 214 emails and wants names.|5031002|wk
wk182|{A} défend les réunions debout. {B} défend sa chaise.|{A} defends stand-up meetings. {B} defends the chair.|5021002|wk
wk183|{A} veut la clim à 19. {B} travaille en doudoune depuis juin.|{A} wants the air con at 19. {B} has worked in a puffer jacket since June.|5021002|wk
wk184|{A} trouve qu’un vocal, c’est plus humain. {B} en a reçu un de six minutes.|{A} thinks voice notes feel more human. {B} just got a six-minute one.|5021002|wk
wk185|{A} a pris le dernier café sans en refaire. {B} mène l’enquête.|{A} took the last coffee and didn’t make more. {B} is investigating.|5021002|wk
wk186|{A} défend le bureau cinq jours sur cinq. {B} défend son canapé et son chat.|{A} defends five days a week in the office. {B} defends the sofa and the cat.|4021002|wk
wk187|{A} contre {B} : qui mérite la place de parking couverte ?|{A} versus {B}: who deserves the covered parking space?|5021003|wk
wk188|{A} contre {B} : qui ferait tourner la boîte en solo pendant un mois ? Démolissez le plan de l’autre.|{A} versus {B}: who could run the company alone for a month? Demolish the other one’s plan.|5031003|wk
zm002|{A} veut inviter l’ex de {B} à son anniversaire. {B} a des arguments.|{A} wants to invite {B}’s ex to their birthday. {B} has thoughts.|4143013|ex
zm004|{A} contre {B} : qui serait le pire parent ? Citez les futurs problèmes de l’enfant.|{A} versus {B}: who’d be the worse parent? List the child’s future issues.|5043013|fa
zm014|{A} a mangé le gâteau de mariage de {B}, la veille. {B} vient d’ouvrir le frigo.|{A} ate {B}’s wedding cake the night before. {B} has just opened the fridge.|5032013|
zm017|{A} pense qu’on peut aimer deux personnes à la fois. {B} demande des noms.|{A} thinks you can love two people at once. {B} wants names.|3243113|am
zm018|{A} contre {B} : qui a le plus souffert en amour ? L’histoire la plus triste gagne.|{A} versus {B}: who’s suffered more in love? Saddest story wins.|3143123|am
yq006|{A} a dit « c’était une blague » après une demande en mariage. {B} avait dit oui.|{A} said “I was joking” after proposing. {B} had said yes.|5144023|am
yq011|{A} contre {B} : qui a le plus mauvais goût ? Des exemples précis, vestimentaires et amoureux.|{A} versus {B}: who has worse taste? Precise examples, in clothes and in love.|5144013|am,ph
yq012|{A} a mis la photo de {B} sur une appli de rencontre. {B} a déjà douze messages.|{A} put {B}’s photo on a dating app. {B} already has twelve messages.|5143013|am,re
yq019|{A} contre {B} : qui a le plus évolué depuis cinq ans ? Défendez l’autre, pas vous.|{A} versus {B}: who’s grown most in five years? Argue for the other, not yourself.|0011413|em
yq020|{A} a vendu les secrets de {B} à un podcast. {B} vient de lire le titre de l’épisode.|{A} sold {B}’s secrets to a podcast. {B} has just seen the episode title.|5055013|sc
yq021|{A} dit que l’argent se partage en couple. {B} a un compte caché, et une explication.|{A} says couples should share all their money. {B} has a hidden account, and an explanation.|3143113|am,ar
pl001|{A} a couché avec l’ex de {B} il y a trois ans et trouve que c’est le bon moment pour en parler. {B} découvre.|{A} slept with {B}’s ex three years ago and thinks now’s a good time to mention it. {B} is finding out.|5455013|se,ex
pl003|{A} contre {B} : lequel de vous deux est le plus beau ? Interdiction d’être modeste.|{A} versus {B}: which of you is better-looking? Modesty is banned.|5154013|ph
pl005|{A} veut appeler votre enfant Excalibur. {B} est l’autre parent.|{A} wants to call your child Excalibur. {B} is the other parent.|5042013|fa
pl006|{A} a lu le journal intime de {B} et trouve que ça manque de rythme. {B} exige des excuses.|{A} read {B}’s diary and found it a bit slow. {B} demands an apology.|5154013|sc
pl007|{A} veut un couple libre, à partir de ce soir. {B} avait préparé des lasagnes.|{A} wants an open relationship, starting tonight. {B} had made lasagne.|5344013|am,se
pl010|{A} a liké une photo de la mère de {B}, en maillot, à 2 h du matin. {B} a vu.|{A} liked a photo of {B}’s mum in a swimsuit at 2 a.m. {B} saw.|5255013|fa,re
pl011|{A} et {B} : lequel de vous deux a une mauvaise influence sur l’autre ? Remontez au début, avec les dates.|{A} and {B}: which of you is the bad influence? Go back to the beginning, with dates.|5054013|
pl012|{A} veut que ses cendres soient dispersées chez {B}. {B} vient de refaire le salon.|{A} wants their ashes scattered at {B}’s place. {B} has just redone the living room.|5043013|
pl014|{A} dit qu’un chat vaut mieux qu’un enfant. {B} défend les enfants, sans grande conviction.|{A} says a cat is better than a child. {B} defends children, without much conviction.|5043013|fa
pl015|{A} contre {B} : qui est le plus radin ? On veut des montants, des dates et des victimes.|{A} versus {B}: who’s the stingiest? We want amounts, dates and victims.|5054013|ar
pl016|{A} a dit « je t’aime » à {B} par politesse. {B} a déjà prévenu ses parents.|{A} said “I love you” to {B} to be polite. {B} has already told their parents.|5144013|am
pl017|{A} pense que ce qui se passe en festival ne compte pas. {B} était dans la tente d’à côté.|{A} thinks what happens at a festival doesn’t count. {B} was in the next tent.|5354013|am
pl018|{A} contre {B} : qui est le plus toxique des deux ? La meilleure défense gagne, ce qui est louche.|{A} versus {B}: which of you is more toxic? The best defence wins, which is suspicious.|5155013|am
pl020|{A} a ramené quelqu’un chez {B} pendant ses vacances. {B} a retrouvé une chaussette dans le canapé.|{A} brought someone back to {B}’s place while {B} was away. {B} found a sock in the sofa.|5444013|se
pl022|{A} dit que les hommes sont bien plus dramatiques que les femmes. {B} va en faire tout un drame.|{A} says men are far more dramatic than women. {B} is about to make a scene about it.|5143013|am
pl023|{A} contre {B} : lequel de vous deux a le plus besoin de l’autre ? Avouez, ça ira plus vite.|{A} versus {B}: which of you needs the other more? Just admit it, it’ll be quicker.|4144213|em
pl024|{A} a offert à {B} un abonnement à la salle de sport pour son anniversaire. {B} a compris le message.|{A} got {B} a gym membership for their birthday. {B} got the message.|5054013|ph
pl025|{A} a mangé le plat de {B} dans le frigo et a laissé un mot : « Pas terrible. » {B} a gardé le mot.|{A} ate {B}’s food from the fridge and left a note: “Bit bland.” {B} kept the note.|5043013|
pl026|{A} et {B} : chacun explique pourquoi il ferait un beau-parent parfait pour l’autre.|{A} and {B}: explain why you’d make the perfect step-parent for the other one.|5255013|fa
pl027|{A} veut diviser l’addition au centime près. {B} vient de proposer de tout payer, et le regrette déjà.|{A} wants to split the bill to the penny. {B} just offered to pay for everything, and already regrets it.|5042013|ar
pl028|{A} contre {B} : qui pleurniche le plus quand il est malade ? Imitez l’autre avec 37,8 de fièvre.|{A} versus {B}: who whines more when they’re ill? Do each other with a very mild fever.|5043033|
zbe01|{A} a réservé des vacances pour deux sans prévenir {B}. {B} vient de voir « lit double, non remboursable ».|{A} booked a holiday for two without telling {B}. {B} has just read “double bed, non-refundable”.|5143013|am
zbe02|{A} veut parler à l’enterrement de {B}. {B}, bien vivant, a lu le brouillon.|{A} wants to speak at {B}’s funeral. {B}, still very much alive, has read the draft.|5043013|
zbe03|{A} a investi les économies du groupe dans un élevage d’autruches. {B} demande juste où sont les autruches.|{A} invested the group’s savings in an ostrich farm. {B} would just like to know where the ostriches are.|5032013|ar
zbe04|{A} a fondé une secte et {B} se plaint de l’organisation, pas du principe.|{A} has founded a cult and {B} is complaining about the logistics, not the principle.|5032013|
zbe05|{A} a donné le prénom de {B} à son chien. {B} l’a appris au parc.|{A} named their dog after {B}. {B} found out at the park.|5042013|
zbe06|{A} contre {B} : qui de vous deux ferait le meilleur dictateur ? Première loi, premier exilé.|{A} versus {B}: which of you would make the better dictator? First law, first exile.|5043013|
zbe07|{A} contre {B} : qui survivrait à un divorce avec l’autre ? Réglez la question du chat et du frigo.|{A} versus {B}: who’d survive divorcing the other? Settle the cat and the fridge.|5143013|am
zbe08|{A} a écrit un avis trois étoiles sur l’amitié de {B}. {B} exerce son droit de réponse.|{A} has left a three-star review of being friends with {B}. {B} would like to respond.|5044013|
zbe09|{A} a répondu « on verra » à l’invitation au mariage de {B}. {B} veut une réponse, maintenant.|{A} replied “we’ll see” to {B}’s wedding invitation. {B} wants an answer, now.|5143013|am
zbe10|{A} vend des confidences sur {B} à 5 € pièce. {B} réclame un pourcentage, ou le silence.|{A} is selling secrets about {B} at €5 each. {B} wants a cut, or silence.|5044013|sc,ar
zbe11|{A} contre {B} : qui a le plus profité de l’autre depuis le début ? Présentez la facture.|{A} versus {B}: who’s taken more advantage of the other over the years? Present the invoice.|5044113|ar
zbe12|{A} pense que tout se pardonne avec un bon repas. {B} n’a rien mangé et n’a rien pardonné.|{A} thinks a good meal fixes anything. {B} hasn’t eaten and hasn’t forgiven.|4032113|em
zbe13|{A} a invité ses parents aux vacances du groupe. {B} avait prévu de se baigner sans maillot.|{A} invited their parents on the group holiday. {B} had planned to swim naked.|5243013|fa
zbe14|{A} et {B} se présentent à la mairie. {A} attaque le programme de {B}, {B} attaque la vie privée de {A}.|{A} and {B} are running for mayor. {A} attacks {B}’s policies, {B} attacks {A}’s private life.|5043023|
zbe15|{A} a corrigé les fautes dans la lettre de rupture de {B}. {B} voulait de l’émotion.|{A} corrected the spelling in {B}’s break-up letter. {B} was hoping for emotion.|5143013|am
zbe16|{A} veut se faire enterrer avec son téléphone. {B} hérite du chargeur et a des questions.|{A} wants to be buried with their phone. {B} inherits the charger and has questions.|5022013|re
zbe17|{A} a dit à la police : « Demandez plutôt à {B}. » {B} est au poste depuis ce matin.|{A} told the police: “You should really ask {B}.” {B} has been at the station since this morning.|5043013|
zbe18|{A} a un plan B amoureux depuis six ans. C’est {B}. {B} vient de l’apprendre et trouve l’attente longue.|{A} has had a romantic plan B for six years. It’s {B}. {B} just found out and thinks it’s been a long wait.|5144013|am
`;
R.duel = `
d17|{A} puis {B} : racontez votre pire honte en public. La plus terrible gagne.|{A} then {B}: tell us your worst public embarrassment. The most painful one wins.|4014013|
z02|{A} défend une personne qui {RED_FLAG}. {B} mène l’accusation.|{A} defends someone who {RED_FLAG}. {B} leads the prosecution.|4041022|
d224|Coucher au premier date : {A} est pour, {B} est contre.|Sex on the first date: {A} is for it, {B} is against it.|4431022|se,am
dw01|{A} puis {B} : avouez le truc le plus honteux de votre téléphone. La table élit le pire.|{A} then {B}: own up to the most shameful thing on your phone. The table picks the worst.|4034002|re
dw02|{A} puis {B} : dites les défauts de l’autre, sans filtre. Qui se vexe a perdu.|{A} then {B}: list the other one’s flaws, no filter. Whoever gets offended loses.|4053003|
dw03|La table est votre ex à tous les deux. {A} puis {B} : expliquez pourquoi c’est l’autre qui a tout gâché.|This table is the ex you both share. {A} then {B}: explain why the other one ruined everything.|5143003|ex
dw06|{A} puis {B} : donnez juste le titre de votre pire histoire sur l’autre. La table vote pour celle qu’elle veut entendre.|{A} then {B}: just give the title of your worst story about the other one. The table votes for the one it wants to hear.|4044003|
dw07|{A} puis {B} : imitez l’autre à 3 h du matin, en fin de soirée. La meilleure imitation gagne.|{A} then {B}: do an impression of the other one at 3 a.m., end of the night. Best impression wins.|5033004|
ud13|{A} puis {B} : draguez {C}, juste avec des mots. La table décide qui repart avec son numéro.|{A} then {B}: chat up {C}, words only. The table decides who leaves with their number.|4434024|am
ud15|Coucher avec le frère ou la sœur d’un pote : {A} dit « pourquoi pas », {B} dit « jamais ».|Sleeping with a mate’s brother or sister: {A} says “why not”, {B} says “never”.|3353002|se,am
ud17|Quand on gagne trois fois plus, on paie trois fois plus de loyer ? {A} dit oui, {B} dit moitié-moitié.|If you earn triple, do you pay triple the rent? {A} says yes, {B} says fifty-fifty.|1051101|ar,am
ud19|Faire un enfant aujourd’hui : {A} trouve ça égoïste, {B} trouve ça beau. Sans se ménager.|Having a baby these days: {A} says it’s selfish, {B} says it’s beautiful. No going easy.|0051401|fa
ud20|Le couple ouvert : {A} dit que ça sauve une histoire, {B} dit que ça la tue. On veut du vécu.|Open relationships: {A} says they save a couple, {B} says they kill it. Real examples, please.|1442201|am,se
ud23|{A} puis {B} : racontez la pire crasse que vous avez faite à un ex. La table élit le monstre.|{A} then {B}: tell us the worst thing you’ve done to an ex. The table picks the monster.|3144103|ex
ud24|{A} puis {B} : racontez le pire choix amoureux de l’autre, avec vos commentaires.|{A} then {B}: tell us about the other one’s worst choice in love, with commentary.|4154102|am
ud25|{A} puis {B} : avouez ce que vous avez dit de pire dans le dos de l’autre. L’aveu le plus honnête gagne.|{A} then {B}: confess the worst thing you’ve said behind the other one’s back. The most honest confession wins.|2055203|sc
wk191|{A} puis {B} : vous arrivez au travail avec deux heures de retard. La meilleure excuse gagne.|{A} then {B}: you turn up to work two hours late. Best excuse wins.|5021003|wk
wk195|{A} puis {B} : inventez le métier qui mélange les vôtres et vendez-le-nous. Le plus absurde gagne.|{A} then {B}: invent a job that mixes both of yours and sell it to us. The silliest one wins.|5011003|wk
zn003|{A} puis {B} : inventez le pire secret de l’autre. Le plus crédible gagne.|{A} then {B}: invent the other one’s worst secret. The most believable wins.|5044013|
zn006|{A} puis {B} : imitez l’autre quand on lui prouve son erreur. La meilleure imitation gagne.|{A} then {B}: do an impression of the other one being proved wrong. Best impression wins.|5043033|
yr003|{A} puis {B} : faites la bande-annonce d’un film catastrophe où tout est la faute de l’autre.|{A} then {B}: do the trailer for a disaster film where everything is the other one’s fault.|5032023|
yr006|{A} puis {B} : sortez la pire phrase de drague possible. La plus gênante gagne.|{A} then {B}: give us the worst chat-up line you can. The cringiest one wins.|5232013|am
yr013|{A} puis {B} : demandez pardon à la table pour l’existence de l’autre.|{A} then {B}: apologise to the table for the other one’s existence.|5042023|
pd002|{A} puis {B} : expliquez pourquoi on devrait virer l’autre du groupe. Avec respect. Enfin, un peu.|{A} then {B}: explain why we should kick the other one out of the group. Respectfully. Ish.|5054013|
pd004|Épouser quelqu’un pour son argent : {A} dit « évidemment », {B} dit « jamais de la vie ».|Marrying for money: {A} says “obviously”, {B} says “never in a million years”.|4142013|ar,am
pd006|{A} puis {B} : insultez l’autre uniquement avec des noms de légumes. Le plus blessant gagne.|{A} then {B}: insult each other using only vegetables. The most hurtful wins.|5043023|
pd008|{A} puis {B} : demandez pardon à la table pour votre dernier ex.|{A} then {B}: apologise to the table for your last ex.|5144013|ex
pd009|{A} puis {B} : dites la chose la plus gentille possible sur l’autre, avec une vraie tête de dégoût.|{A} then {B}: say the nicest thing you can about each other, with a look of pure disgust.|5043123|
pd010|Rompre et rester en coloc : {A} trouve ça mature, {B} trouve que c’est un film d’horreur.|Breaking up and staying flatmates: {A} calls it mature, {B} calls it a horror film.|4142013|am
pd011|{A} puis {B} : récitez le SMS de rupture parfait. Le plus lâche gagne.|{A} then {B}: recite the perfect break-up text. The most cowardly wins.|5144013|am,re
pd012|{A} puis {B} : draguez un radiateur. La table décide lequel des deux l’a fait chauffer.|{A} then {B}: chat up a radiator. The table decides who warmed it up.|5233023|am
pd013|Des enfants qui hurlent dans l’avion : {A} défend les parents, {B} défend la soute.|Kids screaming on a plane: {A} defends the parents, {B} defends the cargo hold.|5053013|fa
pd015|{A} puis {B} : vendez votre pire défaut comme une qualité rare. La table achète, ou pas.|{A} then {B}: sell your worst flaw as a rare quality. The table buys it, or doesn’t.|4043013|
zdu01|{A} puis {B} : justifiez une dépense de 10 000 € devant un comptable épuisé. La meilleure excuse gagne.|{A} then {B}: justify a €10,000 expense to an exhausted accountant. Best excuse wins.|5022013|ar
zdu02|{A} puis {B} : le groupe est expulsé d’un hôtel cinq étoiles. Expliquez pourquoi c’est la faute de l’autre.|{A} then {B}: the group has been thrown out of a five-star hotel. Explain why it’s the other’s fault.|5032013|
zdu03|{A} puis {B} : annoncez la fin du monde à la télé, sans affoler personne. Le plus rassurant gagne.|{A} then {B}: announce the end of the world on TV without alarming anyone. Most reassuring wins.|5021023|
zdu04|{A} puis {B} : convainquez la table de rejoindre votre secte. La meilleure offre de bienvenue gagne.|{A} then {B}: talk the table into joining your cult. Best welcome offer wins.|5031013|
zdu05|{A} puis {B} : dites l’excuse qui a brisé un mariage. La plus lamentable gagne.|{A} then {B}: give the excuse that ended a marriage. The most pathetic wins.|5143013|am
zdu06|{A} puis {B} : plaidez pour garder la dernière place dans le bunker. L’autre reste dehors.|{A} then {B}: make your case for the last place in the bunker. The other stays outside.|5043013|
zdu07|{A} puis {B} : négociez avec des extraterrestres au nom de l’humanité. Qui nous sauve ?|{A} then {B}: negotiate with aliens on behalf of humanity. Who saves us?|5021023|
zdu08|{A} puis {B} : prononcez l’éloge funèbre de l’autre. Le plus hypocrite gagne.|{A} then {B}: deliver each other’s eulogy. The most hypocritical wins.|5043023|
zdu09|Garder un secret qui détruirait un ami : {A} se tait pour toujours, {B} parle ce soir.|Keeping a secret that would destroy a friend: {A} stays silent forever, {B} tells them tonight.|2043113|sc
zdu10|{A} puis {B} : vendez-nous l’autre comme colocataire. Obligation de mentionner deux vices cachés.|{A} then {B}: sell us the other as a flatmate. You must mention two hidden defects.|5043013|
`;
R.court = `
j104|{A~est accusé~est accusée~est accusé·e} d’avoir trempé deux fois la même chips en regardant {B} dans les yeux.|{A} stands accused of double-dipping a crisp while looking {B} straight in the eye.|5033010|
j105|{A~est accusé~est accusée~est accusé·e} d’avoir vu le persil entre les dents de {B} à 19 h et d’en avoir parlé à minuit.|{A} stands accused of spotting the parsley in {B}’s teeth at 7 p.m. and mentioning it at midnight.|5043010|
j115|{A~est accusé~est accusée~est accusé·e} d’avoir consolé {B} en racontant ses propres problèmes pendant une heure.|{A} stands accused of comforting {B} with a one-hour talk about their own problems.|4142110|em
j125|{A~est accusé~est accusée~est accusé·e} d’avoir confié le secret de {B} à une personne croisée dans un ascenseur.|{A} stands accused of telling {B}’s secret to someone they’d just met in a lift.|4142010|sc
uc04|{A~est accusé~est accusée~est accusé·e} d’avoir dragué {B}, puis dit « je rigole » en voyant sa tête.|{A} is accused of hitting on {B}, then saying “only joking” when they saw the look on {B}’s face.|4244010|am
uc06|{A~est accusé~est accusée~est accusé·e} d’avoir envoyé « tu dors ? » à quatre personnes la même nuit.|{A} is accused of texting “you up?” to four different people in one night.|5333010|am,re
uc07|{A~est accusé~est accusée~est accusé·e} d’avoir recouché avec son ex et dit à {B} : « Je récupérais un pull. »|{A} is accused of sleeping with their ex again and telling {B}: “I was picking up a jumper.”|5333010|ex
uc11|{A~est accusé~est accusée~est accusé·e} d’avoir créé une conversation avec tout le monde ici, sauf {B}.|{A} is accused of starting a group chat with everyone here except {B}.|4054111|re,sc
uc12|{A~est accusé~est accusée~est accusé·e} d’avoir des vues sur le partenaire de {B}, actuel ou futur.|{A} is accused of having their eye on {B}’s partner, current or future.|4254011|am
uc13|{A~est accusé~est accusée~est accusé·e} d’avoir raconté la vie sexuelle de {B} à ses collègues, avec les gestes.|{A} is accused of telling their colleagues all about {B}’s sex life, with hand gestures.|5345010|se,sc
uc15|{A~est accusé~est accusée~est accusé·e} d’avoir quitté un lit à 5 h du matin, chaussures à la main, sans un mot.|{A} is accused of leaving someone’s bed at 5 a.m., shoes in hand, without a word.|4334010|am
wk201|{A~est accusé~est accusée~est accusé·e} d’avoir écrit « petite relance » trois fois le même jour.|{A} is accused of sending “just a gentle nudge” three times in one day.|5022000|wk
wk202|{A~est accusé~est accusée~est accusé·e} d’avoir partagé son écran en réunion avec ses réservations de vacances ouvertes.|{A} is accused of sharing their screen in a meeting with their holiday bookings open.|5022000|wk
wk203|{A~est accusé~est accusée~est accusé·e} d’avoir laissé une seule goutte de café pour ne pas rincer la cafetière.|{A} is accused of leaving one drop of coffee to avoid rinsing the pot.|5022000|wk
wk205|{A~est accusé~est accusée~est accusé·e} d’avoir volé le chargeur de {B}, puis aidé {B} à le chercher.|{A} is accused of taking {B}’s charger, then helping {B} look for it.|5022000|wk
zo002|{A~est accusé~est accusée~est accusé·e} d’avoir liké une photo de 2016 à 2 h du matin, puis changé de ville.|{A} is accused of liking a photo from 2016 at 2 a.m., then moving to another city.|5133010|re
zo004|{A~est accusé~est accusée~est accusé·e} d’avoir enregistré {B} sous le nom « Ne pas répondre ».|{A} is accused of saving {B}’s number as “Do not answer”.|5043010|re
ys006|{A~est accusé~est accusée~est accusé·e} d’avoir liké l’annonce de rupture de {B} en moins de quatre secondes.|{A} is accused of liking {B}’s break-up post in under four seconds.|5144010|ex,re
ys017|{A~est accusé~est accusée~est accusé·e} d’avoir présenté {B} comme « une connaissance » devant quelqu’un de séduisant.|{A} is accused of introducing {B} as “an acquaintance” in front of someone attractive.|4244010|am
ys019|{A~est accusé~est accusée~est accusé·e} d’avoir fait la gueule pendant trois jours en répétant « non, non, tout va bien ».|{A} is accused of sulking for three days while saying “no, no, I’m fine”.|4042010|
ys020|{A~est accusé~est accusée~est accusé·e} d’avoir photographié son assiette pendant que {B} annonçait une rupture.|{A} is accused of photographing their food while {B} announced a break-up.|5143010|re,am
pj004|{A~est accusé~est accusée~est accusé·e} d’avoir embrassé quelqu’un uniquement pour ne pas répondre à sa question.|{A} is accused of kissing someone just to avoid answering their question.|5244010|am
pj005|{A~est accusé~est accusée~est accusé·e} d’avoir dit « je t’aime » au livreur, et de l’avoir pensé.|{A} is accused of saying “I love you” to the delivery driver, and meaning it.|5143010|am
pj006|{A~est accusé~est accusée~est accusé·e} d’avoir couché avec quelqu’un pour recharger son téléphone.|{A} is accused of sleeping with someone to charge their phone.|5444010|se
pj007|{A~est accusé~est accusée~est accusé·e} de sortir avec des gens uniquement pour les raconter à {B}.|{A} is accused of dating people just so they can tell {B} about them.|5144010|am
pj009|{A~est accusé~est accusée~est accusé·e} d’avoir appelé {B} en plein acte, pour demander un conseil.|{A} is accused of calling {B} during sex, to ask for advice.|5545010|se
pj010|{A~est accusé~est accusée~est accusé·e} d’avoir éclaté de rire à un enterrement, à cause de {B}.|{A} is accused of bursting out laughing at a funeral, because of {B}.|5044010|
pj011|{A~est accusé~est accusée~est accusé·e} d’avoir pris un faux accent pour séduire, et d’avoir dû le garder deux mois.|{A} is accused of putting on a fake accent to pull, then having to keep it up for two months.|5344010|am
pj013|{A~est accusé~est accusée~est accusé·e} d’avoir envoyé à {B} une photo destinée à quelqu’un de beaucoup plus chaud.|{A} is accused of sending {B} a photo meant for someone much hotter.|5455010|se,re
pj014|{A~est accusé~est accusée~est accusé·e} d’avoir critiqué {B} dans une conversation où se trouvait {B}.|{A} is accused of slagging off {B} in a group chat that {B} was in.|5055010|re
pj015|{A~est accusé~est accusée~est accusé·e} d’avoir quitté son ex en gardant le pull, le chat et le mot de passe.|{A} is accused of leaving an ex but keeping the jumper, the cat and the password.|5143010|ex
pj016|{A~est accusé~est accusée~est accusé·e} d’avoir vexé {B} avec un compliment qui commençait par « au moins, toi… ».|{A} is accused of offending {B} with a compliment that started with “well, at least you…”.|5054010|
pj017|{A~est accusé~est accusée~est accusé·e} d’avoir dragué toute la soirée quelqu’un qui attendait juste les toilettes.|{A} is accused of spending all night chatting up someone who was just queuing for the toilet.|5144010|am
ztr01|{A~est accusé~est accusée~est accusé·e} d’avoir négocié les fleurs d’un enterrement, puis demandé une facture.|{A} stands accused of haggling over funeral flowers, then asking for an invoice.|5032010|ar
ztr02|{A~est accusé~est accusée~est accusé·e} d’avoir monté une cagnotte pour {B}, qui allait très bien.|{A} stands accused of setting up a fundraiser for {B}, who was absolutely fine.|5042010|ar
ztr03|{A~est accusé~est accusée~est accusé·e} d’avoir vendu {B} à une secte contre un robot cuiseur.|{A} stands accused of selling {B} to a cult in exchange for a food processor.|5032010|
ztr04|{A~est accusé~est accusée~est accusé·e} d’avoir pleuré au mariage de {B}, puis demandé ce que {B} avait de plus.|{A} stands accused of crying at {B}’s wedding, then asking what {B} had that they didn’t.|5143010|am
ztr05|{A~est accusé~est accusée~est accusé·e} d’avoir provoqué une guerre entre deux pays avec un vocal de quatre minutes.|{A} stands accused of starting a war between two countries with a four-minute voice note.|5031010|re
ztr06|{A~est accusé~est accusée~est accusé·e} d’avoir trahi {B} pour une place en première classe.|{A} stands accused of betraying {B} for a first-class seat.|5043010|ar
ztr07|{A~est accusé~est accusée~est accusé·e} d’avoir consolé l’ex de {B}. Pendant tout un week-end. À la mer.|{A} stands accused of comforting {B}’s ex. For an entire weekend. By the sea.|5254010|ex
ztr08|{A~est accusé~est accusée~est accusé·e} d’avoir porté plainte contre sa grand-mère, qui trichait au Scrabble.|{A} stands accused of suing their own grandmother for cheating at Scrabble.|5031010|fa
ztr09|{A~est accusé~est accusée~est accusé·e} d’avoir survécu à un naufrage en laissant {B} « gérer les bagages ».|{A} stands accused of surviving a shipwreck by leaving {B} “in charge of the luggage”.|5042010|
ztr10|{A~est accusé~est accusée~est accusé·e} d’avoir perdu la garde de son Tamagotchi pour négligence aggravée.|{A} stands accused of losing custody of their Tamagotchi through aggravated neglect.|5022010|
ztr11|{A~est accusé~est accusée~est accusé·e} d’avoir relu son propre message d’excuses en disant « qu’est-ce que j’écris bien ».|{A} stands accused of rereading their own apology and saying “I do write beautifully”.|5033010|re
ztr12|{A~est accusé~est accusée~est accusé·e} d’avoir annoncé la grossesse de {B} avant {B}.|{A} stands accused of announcing {B}’s pregnancy before {B} did.|5043010|fa,sc
ztr13|{A~est accusé~est accusée~est accusé·e} d’avoir répondu « nouveau téléphone, c’est qui ? » à sa propre mère.|{A} stands accused of texting “new phone, who’s this?” to their own mother.|5032010|fa,re
ztr14|{A~est accusé~est accusée~est accusé·e} d’avoir mis {B} en photo de profil sur une appli, « parce que ça marche mieux ».|{A} stands accused of using {B}’s photo on a dating app “because it performs better”.|5154010|am,re
`;
})(window.AFTER_RAW = window.AFTER_RAW || {});
