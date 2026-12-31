/* MIDNIGHT — les mots de chaque univers : rôles, gestes de la nuit, narration. {n} : un prénom, {l} : plusieurs. */
import type { Job, Moon, Role } from '../engine/rules.ts'; import { DITS, DITS_LG } from './conteur.ts'; import { CAPITAINE, le, Le, LOUPS, nom, NOMS, un } from './noms.ts';
export interface RoleText { n: string; /** avec son article */ a: string; d: string }
export interface World {
  lieu: string; pitch: string; camp: { v: string; s: string }; r: Partial<Record<Role, RoleText>> & Record<'v' | 's', RoleText>; ask: Partial<Record<Job, string>>; calm: string;
  say: { deal: string[]; night: string[]; dead: string[]; none: string[]; held: string[]; calmN: string[]; talk: string; day: string[]; vote: string[]; tie: string[]; retie: string[]; nobody: string[]; outS: string[]; outV: string[]; outP: string[]; outX: string[]; bell: string[]; bellHit: string[]; bellNo: string[]; winV: string[]; winS: string[]; win0: string[]; winP: string[] };
}
const W: Record<string, World> = {
  village: {
    lieu: 'Lune-⁠Basse', pitch: 'Chaque nuit, une lampe s’éteint.', camp: { v: 'Le village', s: 'Les Souffleurs' },
    r: {
      v: { n: 'Voisin', a: 'un Voisin', d: 'Pas de pouvoir, mais une voix et de bons yeux. Écoute, compare, vote.' }, l: { n: 'Veilleuse', a: 'la Veilleuse', d: 'Chaque nuit, éclaire une fenêtre. Tu sauras si un infiltré s’y cache.' }, g: { n: 'Verrier', a: 'le Verrier', d: 'Chaque nuit, pose une cloche de verre sur une lampe. Le souffle ne peut rien contre elle. Jamais deux nuits de suite la même.' }, c: { n: 'Sonneur', a: 'le Sonneur', d: 'Si ta lampe s’éteint, la cloche sonne et tu éteins quelqu’un avec toi.' },
      s: { n: 'Souffleur', a: 'un Souffleur', d: 'Chaque nuit, avec les tiens, souffle une lampe. Le jour, fais-toi passer pour un voisin.' }, f: { n: 'Fumiste', a: 'le Fumiste', d: 'Tu es avec les Souffleurs. Chaque nuit, enfume une maison : son pouvoir ne marchera pas la nuit d’après. S’il ne reste que toi, tu souffles à leur place.' }, p: { n: 'Papillon', a: 'le Papillon', d: 'Tu joues pour toi, et la flamme t’attire. Tu gagnes si le vote te désigne. Débrouille-toi pour paraître louche.' },
    },
    ask: { b: 'Quelle lampe souffler ?', f: 'Quelle maison enfumer ?', l: 'Quelle fenêtre éclairer ?', g: 'Quelle lampe protéger ?', w: 'Quelle fenêtre surveiller ?' }, calm: 'Repère une lampe. Rien ne s’éteint cette nuit.',
    say: {
      deal: ['Bienvenue à Lune-⁠Basse. Derrière vos volets, chacun découvre qui il est.'], night: ['La nuit tombe sur Lune-⁠Basse. Fermez vos volets.', 'Le brouillard remonte de la forêt. Que chacun rentre chez soi.', 'La lune est haute. Quelqu’un marche dehors.', 'Minuit approche. Les chiens se taisent.'], dead: ['Cette nuit, on a soufflé la lampe de {n}.', 'Au petit matin, une fenêtre reste noire : celle de {n}.', 'Un courant d’air, puis plus rien chez {n}.'], none: ['Le jour se lève, et toutes les lampes brillent encore.'], held: ['On a soufflé cette nuit. Mais une lampe a tenu bon.', 'Le verre a tremblé, la flamme a tenu. Personne ne manque.'], calmN: ['Personne ne manque à l’appel… mais ils se sont reconnus.'], talk: 'Beaucoup ont regardé la fenêtre de {n}.',
      day: ['Le village se réunit. À vous de parler.', 'Tout le monde sur la place. Qui a bien dormi ?'], vote: ['Il est temps. Désignez une fenêtre.'], tie: ['Le village hésite entre {l}. On revote.'], retie: ['Toujours à égalité. Personne ne s’éteint ce soir.'], nobody: ['Le village n’a désigné personne.'], outS: ['Le village a vu juste. {n} soufflait les lampes.'], outV: ['{n} n’avait rien fait. Le village s’est trompé.'], outP: ['{n} voulait la flamme, et la voilà. Le Papillon gagne !'], outX: ['La lampe de {n} s’éteint. On ne saura rien de plus.'], bell: ['La cloche sonne ! {n} emporte quelqu’un avec soi.'], bellHit: ['Au dernier coup de cloche, {n} s’éteint aussi.'], bellNo: ['La cloche se tait. Personne d’autre ne part.'],
      winV: ['Plus un souffle dans la nuit. Le village a gagné.'], winS: ['Une à une, les lampes se sont éteintes. Les Souffleurs ont gagné.'], win0: ['Plus une lumière. Nuit noire sur Lune-⁠Basse.'], winP: ['Le Papillon a trouvé sa flamme. Il gagne seul.'],
    },
  },
  station: {
    lieu: 'Station Périgée', pitch: 'Chaque nuit, un module ne répond plus.', camp: { v: 'L’équipage', s: 'Les Parasites' },
    r: {
      v: { n: 'Technicien', a: 'un Technicien', d: 'Aucun accès spécial, mais tu connais tout le monde à bord. Écoute, compare, vote.' }, l: { n: 'Radariste', a: 'la Radariste', d: 'Chaque nuit, balaie un module. L’écran te dira si un parasite l’occupe.' }, g: { n: 'Soudeur', a: 'le Soudeur', d: 'Chaque nuit, scelle le sas d’un module. Rien n’y entre. Jamais deux nuits de suite le même.' }, c: { n: 'Artificière', a: 'l’Artificière', d: 'Si ton module est coupé, l’alarme part et tu dépressurises quelqu’un avec toi.' },
      s: { n: 'Parasite', a: 'un Parasite', d: 'Chaque nuit, avec les tiens, coupe un module. Le jour, imite les humains.' }, f: { n: 'Brouilleur', a: 'le Brouilleur', d: 'Tu es avec les Parasites. Chaque nuit, brouille un module : son pouvoir ne marchera pas la nuit d’après. S’il ne reste que toi, tu coupes à leur place.' }, p: { n: 'Dériveur', a: 'le Dériveur', d: 'Tu joues pour toi, et tu rêves de l’espace. Tu gagnes si le vote t’envoie dehors. Arrange-toi pour paraître louche.' },
    },
    ask: { b: 'Quel module couper ?', f: 'Quel module brouiller ?', l: 'Quel module balayer ?', g: 'Quel sas sceller ?', w: 'Quel module surveiller ?' }, calm: 'Repère un module. Rien n’est coupé cette nuit.',
    say: {
      deal: ['Équipage de Périgée, ouvrez vos ordres de mission. Que personne d’autre ne les voie.'], night: ['Extinction des feux. Regagnez vos modules.', 'La station passe dans l’ombre de la géante. Restez chez vous.', 'Bruit suspect dans la gaine numéro sept. Verrouillez vos sas.'], dead: ['Module de {n} : aucun signal.', 'Alerte pression. {n} ne répond plus.'], none: ['Tous les modules répondent. Pour l’instant.'], held: ['Tentative d’intrusion cette nuit. Un sas a tenu.'], calmN: ['Premier quart terminé. Tout le monde répond… mais ils sont à bord.'], talk: 'Beaucoup de caméras étaient tournées vers {n}.',
      day: ['Réunion au poste central. Qui parle en premier ?', 'Lumières de jour. L’équipage débat.'], vote: ['Ouverture du sas extérieur. Désignez quelqu’un.'], tie: ['L’équipage hésite entre {l}. Nouveau vote.'], retie: ['Encore une égalité. Le sas reste fermé.'], nobody: ['Le sas reste fermé. Personne ne sort.'], outS: ['Analyse terminée. {n} n’avait rien d’humain.'], outV: ['{n} avait un cœur bien humain. L’équipage s’est trompé.'], outP: ['{n} flotte enfin, tout sourire. Le Dériveur gagne !'], outX: ['Le sas se referme sur {n}. Dossier classé secret.'], bell: ['Alarme ! {n} emporte quelqu’un dans le vide.'], bellHit: ['Le module de {n} se détache à son tour.'], bellNo: ['L’alarme s’arrête. Personne d’autre ne part.'],
      winV: ['Station saine. L’équipage a gagné.'], winS: ['Plus un humain aux commandes. Les Parasites ont gagné.'], win0: ['Plus aucun signal. La station dérive, vide.'], winP: ['Le Dériveur flotte vers les étoiles. Il gagne seul.'],
    },
  },
  manoir: {
    lieu: 'Manoir des Douze-⁠Coups', pitch: 'Chaque nuit, une chambre reste close.', camp: { v: 'Les invités', s: 'Les Imposteurs' },
    r: {
      v: { n: 'Invité', a: 'un Invité', d: 'Tu es venu pour le dîner, rien de plus. Écoute, compare, vote.' }, l: { n: 'Médium', a: 'la Médium', d: 'Chaque nuit, interroge les esprits sur une chambre. Ils te diront si un imposteur y dort.' }, g: { n: 'Majordome', a: 'le Majordome', d: 'Chaque nuit, ferme une chambre à double tour. Personne n’y entre. Jamais deux nuits de suite la même.' }, c: { n: 'Colonel', a: 'le Colonel', d: 'Si tu disparais, tu sonnes la charge et tu emportes quelqu’un avec toi.' },
      s: { n: 'Imposteur', a: 'un Imposteur', d: 'Chaque nuit, avec les tiens, fais disparaître un invité. Le jour, reste mondain.' }, f: { n: 'Parfumeur', a: 'le Parfumeur', d: 'Tu es avec les Imposteurs. Chaque nuit, embaume une chambre : son pouvoir ne marchera pas la nuit d’après. S’il ne reste que toi, tu frappes à leur place.' }, p: { n: 'Tragédien', a: 'le Tragédien', d: 'Tu joues pour toi, et tu veux une grande sortie. Tu gagnes si le vote t’accuse. Joue-la coupable, mais pas trop.' },
    },
    ask: { b: 'Quelle chambre visiter ?', f: 'Quelle chambre embaumer ?', l: 'Quelle chambre interroger ?', g: 'Quelle chambre verrouiller ?', w: 'Quelle chambre épier ?' }, calm: 'Repère une chambre. Personne ne disparaît cette nuit.',
    say: {
      deal: ['Bienvenue au manoir. Une carte vous attend dans votre chambre. Que personne d’autre ne la voie.'], night: ['Onze coups, puis douze. Chacun regagne sa chambre.', 'L’orage coupe la route. Personne ne repartira ce soir.', 'Un parquet grince à l’étage. Fermez vos portes.'], dead: ['Le thé de {n} refroidit. La chambre est vide.', 'On a frappé trois fois chez {n}. Pas de réponse.'], none: ['Au petit déjeuner, personne ne manque.'], held: ['On a forcé une serrure cette nuit. Elle a tenu.'], calmN: ['Première nuit sans histoire. Mais certains convives se sont reconnus.'], talk: 'Beaucoup ont épié la porte de {n}.',
      day: ['Tout le monde au salon. Qui était debout cette nuit ?', 'La pluie redouble. Au salon, on s’accuse.'], vote: ['Le majordome tend le plateau. Accusez quelqu’un.'], tie: ['Le salon hésite entre {l}. On revote.'], retie: ['Encore une égalité. On sert le café.'], nobody: ['Personne n’est accusé. Pour ce soir.'], outS: ['Sous le masque, {n} mentait. Bien vu.'], outV: ['{n} disait la vérité. Terrible erreur.'], outP: ['{n} salue sous les applaudissements. Le Tragédien gagne !'], outX: ['{n} quitte le manoir sans un mot.'], bell: ['« Chargez ! » {n} emporte quelqu’un.'], bellHit: ['{n} s’effondre sur le tapis persan.'], bellNo: ['Le Colonel baisse son sabre. Personne d’autre ne part.'],
      winV: ['Le dernier imposteur est démasqué. Les invités ont gagné.'], winS: ['Il ne reste que des menteurs à table. Les Imposteurs ont gagné.'], win0: ['Douze coups résonnent dans un manoir vide.'], winP: ['Rideau ! Le Tragédien gagne seul.'],
    },
  },
  cite: {
    lieu: 'Néo-⁠Minuit', pitch: 'Chaque nuit, un écran devient noir.', camp: { v: 'Le quartier', s: 'Les Coupeurs' },
    r: {
      v: { n: 'Résident', a: 'un Résident', d: 'Pas d’implant, pas de passe-droit. Écoute, compare, vote.' }, l: { n: 'Pisteuse', a: 'la Pisteuse', d: 'Chaque nuit, scanne un appartement. Tu sauras si un Coupeur s’y cache.' }, g: { n: 'Pare-feu', a: 'le Pare-feu', d: 'Chaque nuit, protège un réseau. Aucune coupure n’y passe. Jamais deux nuits de suite le même.' }, c: { n: 'Sirène', a: 'la Sirène', d: 'Si ton écran s’éteint, l’alerte part et tu fais tomber quelqu’un avec toi.' },
      s: { n: 'Coupeur', a: 'un Coupeur', d: 'Chaque nuit, avec les tiens, coupe un réseau. Le jour, joue les bons voisins.' }, f: { n: 'Glitcheur', a: 'le Glitcheur', d: 'Tu es avec les Coupeurs. Chaque nuit, infecte un réseau : son pouvoir ne marchera pas la nuit d’après. S’il ne reste que toi, tu coupes à leur place.' }, p: { n: 'Influenceur', a: 'l’Influenceur', d: 'Tu joues pour toi, et tu veux tous les regards. Tu gagnes si le vote te désigne. Fais parler de toi.' },
    },
    ask: { b: 'Quel réseau couper ?', f: 'Quel réseau infecter ?', l: 'Quel appartement scanner ?', g: 'Quel réseau protéger ?', w: 'Quel écran surveiller ?' }, calm: 'Repère un réseau. Rien n’est coupé cette nuit.',
    say: {
      deal: ['Bienvenue à Néo-⁠Minuit. Votre identité est chiffrée. Que personne d’autre ne la voie.'], night: ['Couvre-feu. Les drones rentrent, les stores tombent.', 'La pluie acide commence. Restez connectés, restez chez vous.', 'Baisse de tension dans le bloc neuf.'], dead: ['{n} est hors ligne.', 'Écran noir chez {n}. Définitif.'], none: ['Tout le bloc est encore connecté.'], held: ['Attaque repoussée cette nuit. Un pare-feu a tenu.'], calmN: ['Première nuit stable. Mais ils se sont ajoutés en contacts.'], talk: 'Trafic anormal autour de {n} : tout le monde regardait.',
      day: ['Levée du couvre-feu. Le quartier débat.', 'Réunion sur le toit. Qui a coupé quoi ?'], vote: ['Le vote est ouvert. Débranchez quelqu’un.'], tie: ['Le quartier hésite entre {l}. On revote.'], retie: ['Encore une égalité. Personne n’est débranché.'], nobody: ['Personne n’est débranché ce soir.'], outS: ['Identité vérifiée : {n} coupait les réseaux.'], outV: ['{n} n’avait rien fait. Erreur du quartier.'], outP: ['{n} est en tête des tendances. L’Influenceur gagne !'], outX: ['On débranche {n}. Fichier corrompu.'], bell: ['Sirène ! {n} fait tomber quelqu’un.'], bellHit: ['{n} disparaît du réseau à son tour.'], bellNo: ['La sirène s’arrête. Personne d’autre ne tombe.'],
      winV: ['Réseau rétabli. Le quartier a gagné.'], winS: ['Coupure générale. Les Coupeurs ont gagné.'], win0: ['Plus un pixel allumé. Néo-⁠Minuit s’éteint.'], winP: ['Un million de vues. L’Influenceur gagne seul.'],
    },
  },
  port: {
    lieu: 'Port-⁠Salant', pitch: 'Chaque nuit, un fanal coule.', camp: { v: 'Le port', s: 'Les Naufrageurs' },
    r: {
      v: { n: 'Matelot', a: 'un Matelot', d: 'Pas de pouvoir, mais le pied marin et l’oreille fine. Écoute, compare, vote.' }, l: { n: 'Vigie', a: 'la Vigie', d: 'Chaque nuit, pointe ta longue-vue sur une cabane. Tu sauras si un Naufrageur s’y cache.' }, g: { n: 'Gardien', a: 'le Gardien', d: 'Chaque nuit, tourne le phare vers une cabane. Personne n’ose en approcher. Jamais deux nuits de suite la même.' }, c: { n: 'Harponneuse', a: 'la Harponneuse', d: 'Si ton fanal coule, tu lances ton harpon et tu entraînes quelqu’un avec toi.' },
      s: { n: 'Naufrageur', a: 'un Naufrageur', d: 'Chaque nuit, avec les tiens, coule un fanal. Le jour, raccommode tes filets comme tout le monde.' }, f: { n: 'Brumeux', a: 'le Brumeux', d: 'Tu es avec les Naufrageurs. Chaque nuit, noie une cabane de brume : son pouvoir ne marchera pas la nuit d’après. S’il ne reste que toi, tu coules à leur place.' }, p: { n: 'Noyé', a: 'le Noyé', d: 'Tu joues pour toi, et la mer t’appelle. Tu gagnes si le vote te jette à l’eau. Arrange-toi pour paraître louche.' },
    },
    ask: { b: 'Quel fanal couler ?', f: 'Quelle cabane embrumer ?', l: 'Quelle cabane observer ?', g: 'Quelle cabane éclairer du phare ?', w: 'Quelle cabane surveiller ?' }, calm: 'Repère une cabane. Rien ne coule cette nuit.',
    say: {
      deal: ['Bienvenue à Port-⁠Salant. Le courrier est arrivé. Que chacun lise le sien en secret.'], night: ['La marée monte. Rentrez les barques et fermez les volets.', 'Une cloche sonne au large. Il n’y a pourtant aucun bateau.', 'La lune se pose sur l’eau. Quelqu’un rame sans bruit.'], dead: ['Le fanal de {n} a coulé cette nuit.', 'Des bottes vides sur le ponton : celles de {n}.'], none: ['Marée basse. Tout le monde est là.'], held: ['On a ramé vers une cabane cette nuit. Le phare a fait demi-tour.'], calmN: ['Mer calme. Personne ne manque… mais ils se sont fait signe.'], talk: 'Beaucoup de longues-vues visaient {n}.',
      day: ['Tout le monde sur le quai. Qui a entendu ramer ?', 'Les filets sèchent, les langues se délient.'], vote: ['La planche est posée. Désignez quelqu’un.'], tie: ['Le port hésite entre {l}. On revote.'], retie: ['Encore une égalité. On range la planche.'], nobody: ['Personne ne passe sur la planche ce soir.'], outS: ['Plouf ! {n} coulait les fanaux. Bien vu.'], outV: ['Plouf. {n} n’avait rien fait. Le port s’est trompé.'], outP: ['{n} rejoint la mer en souriant. Le Noyé gagne !'], outX: ['Plouf. La mer garde le secret de {n}.'], bell: ['Le harpon part ! {n} entraîne quelqu’un.'], bellHit: ['La corde se tend. {n} passe par-dessus bord.'], bellNo: ['Le harpon retombe. Personne d’autre ne part.'],
      winV: ['La mer est à nouveau sûre. Le port a gagné.'], winS: ['Tous les fanaux ont coulé. Les Naufrageurs ont gagné.'], win0: ['Plus une lumière sur l’eau.'], winP: ['Le Noyé a retrouvé la mer. Il gagne seul.'],
    },
  },
  cirque: {
    lieu: 'Cirque Obscur', pitch: 'Chaque nuit, un numéro disparaît.', camp: { v: 'La troupe', s: 'Les Escamoteurs' },
    r: {
      v: { n: 'Acrobate', a: 'un Acrobate', d: 'Pas de magie, juste de bons réflexes. Écoute, compare, vote.' }, l: { n: 'Cartomancienne', a: 'la Cartomancienne', d: 'Chaque nuit, tire les cartes d’une roulotte. Tu sauras si un Escamoteur y dort.' }, g: { n: 'Dompteur', a: 'le Dompteur', d: 'Chaque nuit, poste ton lion devant une roulotte. Personne n’y entre. Jamais deux nuits de suite la même.' }, c: { n: 'Femme-canon', a: 'la Femme-canon', d: 'Si tu disparais, le canon part et tu emportes quelqu’un avec toi.' },
      s: { n: 'Escamoteur', a: 'un Escamoteur', d: 'Chaque nuit, avec les tiens, fais disparaître quelqu’un. Le jour, salue le public.' }, f: { n: 'Hypnotiseur', a: 'l’Hypnotiseur', d: 'Tu es avec les Escamoteurs. Chaque nuit, endors une roulotte : son pouvoir ne marchera pas la nuit d’après. S’il ne reste que toi, tu frappes à leur place.' }, p: { n: 'Clown triste', a: 'le Clown triste', d: 'Tu joues pour toi, et tu veux qu’on te chasse de la piste. Tu gagnes si le vote te désigne. Fais-toi huer.' },
    },
    ask: { b: 'Qui faire disparaître ?', f: 'Quelle roulotte endormir ?', l: 'À qui tirer les cartes ?', g: 'Quelle roulotte garder ?', w: 'Quelle roulotte épier ?' }, calm: 'Repère une roulotte. Personne ne disparaît cette nuit.',
    say: {
      deal: ['Mesdames et messieurs, voici les rôles. Que chacun garde le sien pour soi.'], night: ['Le public est parti. Les lampions s’éteignent un à un.', 'L’orgue joue tout seul derrière la grande tente.', 'Les fauves tournent en rond. Rentrez dans vos roulottes.'], dead: ['Et hop ! {n} a disparu.', 'Un chapeau vide devant la roulotte de {n}.'], none: ['La troupe est au complet ce matin.'], held: ['Un tour a raté cette nuit. Le lion veillait.'], calmN: ['Personne ne manque… mais certains se sont fait un clin d’œil.'], talk: 'Beaucoup de jumelles étaient braquées sur {n}.',
      day: ['Répétition générale. Qui a un trou dans son numéro ?', 'Toute la troupe en piste. On s’explique.'], vote: ['Roulement de tambour. Désignez quelqu’un.'], tie: ['La troupe hésite entre {l}. On revote.'], retie: ['Encore une égalité. Le spectacle continue.'], nobody: ['Personne ne quitte la piste ce soir.'], outS: ['Rideau ! {n} cachait un double fond.'], outV: ['{n} n’avait aucun truc. La troupe s’est trompée.'], outP: ['On hue {n}, qui salue jusqu’à terre. Le Clown triste gagne !'], outX: ['{n} quitte la piste. Le tour reste secret.'], bell: ['Le canon est chargé ! {n} emporte quelqu’un.'], bellHit: ['Boum ! {n} traverse le chapiteau.'], bellNo: ['La mèche s’éteint. Personne d’autre ne part.'],
      winV: ['Le dernier tour est éventé. La troupe a gagné.'], winS: ['La piste est vide. Les Escamoteurs ont gagné.'], win0: ['Plus un artiste, plus un bruit. Le cirque est vide.'], winP: ['Une larme, un salut. Le Clown triste gagne seul.'],
    },
  },
  brume: {
    lieu: 'Brumevieille', pitch: 'Ici, les monstres ont peur des humains.', camp: { v: 'Les monstres', s: 'Les Chasseurs' },
    r: {
      v: { n: 'Monstre', a: 'un Monstre', d: 'Des crocs, mais aucune magie. Tu veux juste qu’on te laisse tranquille. Écoute, compare, vote.' }, l: { n: 'Chouette', a: 'la Chouette', d: 'Chaque nuit, survole un terrier. Tu sauras si un humain s’y cache.' }, g: { n: 'Gargouille', a: 'la Gargouille', d: 'Chaque nuit, monte la garde devant un terrier. Personne n’y entre. Jamais deux nuits de suite le même.' }, c: { n: 'Banshee', a: 'la Banshee', d: 'Si on te chasse, tu hurles et tu emportes quelqu’un avec toi.' },
      s: { n: 'Chasseur', a: 'un Chasseur', d: 'Tu es humain, déguisé. Chaque nuit, avec les tiens, chasse un monstre. Le jour, grogne avec les autres.' }, f: { n: 'Encenseur', a: 'l’Encenseur', d: 'Tu es avec les Chasseurs. Chaque nuit, enfume un terrier d’encens : son pouvoir ne marchera pas la nuit d’après. S’il ne reste que toi, tu chasses à leur place.' }, p: { n: 'Revenant', a: 'le Revenant', d: 'Tu joues pour toi, et tu t’ennuies depuis trois siècles. Tu gagnes si le vote te libère. Fais-toi accuser.' },
    },
    ask: { b: 'Quel monstre chasser ?', f: 'Quel terrier enfumer ?', l: 'Quel terrier survoler ?', g: 'Quel terrier garder ?', w: 'Quel terrier renifler ?' }, calm: 'Repère un terrier. On ne chasse pas cette nuit.',
    say: {
      deal: ['Bienvenue à Brumevieille, petites horreurs. Découvrez en secret ce que vous êtes.'], night: ['Les feux follets s’allument. Rentrez dans vos terriers.', 'Une odeur d’humain flotte dans la brume. Cachez-vous.', 'La lune sourit. Ce n’est jamais bon signe.'], dead: ['Le terrier de {n} est froid ce matin.', 'Des empreintes de bottes devant chez {n}. Plus personne.'], none: ['Tous les monstres sont là. Même les plus laids.'], held: ['On a chassé cette nuit. Une gargouille a montré les dents.'], calmN: ['Première nuit paisible. Mais des humains se sont reconnus dans la brume.'], talk: 'Beaucoup ont reniflé du côté de {n}.',
      day: ['Le conseil des monstres est ouvert. Qui sent le savon ?', 'Assemblée autour du grand arbre. Grognez à tour de rôle.'], vote: ['Le grand arbre attend. Désignez quelqu’un.'], tie: ['Les monstres hésitent entre {l}. On revote.'], retie: ['Encore une égalité. Le grand arbre soupire.'], nobody: ['Le grand arbre n’aura personne ce soir.'], outS: ['Le masque tombe : {n} sentait l’humain. Pouah !'], outV: ['{n} avait de vrais crocs, et bon cœur. Erreur.'], outP: ['Enfin ! {n} s’évapore en riant. Le Revenant gagne !'], outX: ['{n} disparaît dans la brume. On ne saura rien.'], bell: ['Un hurlement ! {n} emporte quelqu’un.'], bellHit: ['Le cri atteint {n}, et tout s’éteint.'], bellNo: ['Le cri s’éteint. Personne d’autre ne part.'],
      winV: ['Plus un humain dans la brume. Les monstres ont gagné.'], winS: ['Le dernier terrier est vide. Les Chasseurs ont gagné.'], win0: ['Plus personne. La brume se referme.'], winP: ['Trois siècles d’ennui, terminés. Le Revenant gagne seul.'],
    },
  },
};
/* ——— le Loup-Garou, avec ses mots d'origine : les univers ne changent que le décor et la musique ——— */
const L: Omit<World, 'lieu'> = {
  pitch: 'Le Loup-Garou, sans maître du jeu.', camp: { v: 'Le village', s: 'Les ' + LOUPS },
  r: Object.fromEntries((Object.entries({
    s: 'Chaque nuit, avec les autres loups, dévore quelqu’un du village. Le jour, fais-toi passer pour un innocent.',
    v: 'Pas de pouvoir. Ta force, c’est ta parole, ton flair et ton vote.',
    l: 'Chaque nuit, désigne quelqu’un et découvre sa carte. Aide le village sans te faire repérer.',
    w: 'Chaque nuit, tu apprends qui a été dévoré. Tu as deux potions pour toute la partie : une pour guérir, une pour tuer.',
    c: 'Si tu meurs, de nuit comme de jour, tu tires aussitôt sur quelqu’un, qui meurt aussi.',
    a: 'La première nuit, désigne deux amoureux. Tu peux te choisir. Si l’un meurt, l’autre meurt de chagrin.',
    e: 'Pendant le tour des loups, tu peux entrouvrir les yeux. S’ils te surprennent, tu meurs à la place de leur victime.',
    o: 'La première nuit, regarde les deux cartes du milieu et prends l’une d’elles si tu veux. Entre deux loups, tu dois choisir.',
    g: 'Chaque nuit, protège quelqu’un des loups, toi compris. Jamais deux nuits de suite la même personne.',
    n: 'Tu survis à la première attaque des loups. Si c’est le village qui te tue, tous les villageois perdent leurs pouvoirs.',
    i: 'Si le vote te désigne, le village reconnaît son idiot et t’épargne. Tu restes, mais tu ne votes plus.',
    b: 'Si le vote finit à égalité, c’est toi qui es éliminé à la place des autres. Tu choisis alors qui ne votera pas le lendemain.',
    j: 'Chaque nuit, charme deux personnes. Tu gagnes seul dès que tous les autres vivants sont sous ton charme.',
    r: 'Chaque nuit, flaire quelqu’un et ses deux voisins de table. Tu apprends s’il y a un loup parmi eux. S’il n’y en a pas, tu perds ton flair.',
    k: 'Chaque nuit, tu peux accuser quelqu’un. Le lendemain, cette personne part avec deux voix contre elle.',
    h: 'La première nuit, choisis un modèle. S’il meurt, tu deviens loup. Tant qu’il vit, tu es avec le village.',
    d: 'La première nuit, choisis ton camp en secret : le village, ou les loups.',
    m: 'Chaque matin, ton ours grogne si un loup est assis juste à côté de toi. Tout le monde l’entend.',
    t: 'Si les loups te dévorent, ta lame rouillée tue un loup la nuit suivante : le premier assis après toi.',
    u: 'Une seule fois, tu peux exiger en secret un second vote le même jour.',
    x: 'Le jour, décide en secret de remplacer la prochaine personne éliminée par le vote : tu prends sa carte et son rôle. Impossible si tu es en couple.',
    y: 'Vous êtes deux et vous vous connaissez. Tu peux faire confiance à l’autre.',
    z: 'Vous êtes trois et vous vous connaissez. Tu peux faire confiance aux deux autres.',
    V: 'Ta carte montre un villageois des deux côtés : tout le monde sait que tu n’es pas un loup.',
    q: 'Tu gagnes seul si tu meurs la première nuit ou au premier vote. Après, tu joues avec le village.',
    X: 'La table est coupée en deux moitiés. Tu gagnes seul quand tout le monde est mort dans l’autre moitié que la tienne.',
    G: 'Tu chasses avec les loups. Tant qu’aucun loup n’est mort, tu dévores ensuite une seconde personne, à toi tout seul.',
    I: 'Tu chasses avec les loups. Une seule fois, tu peux épargner leur victime : elle devient un loup, en secret.',
    B: 'Tu chasses avec les loups, mais tu gagnes seul, en dernier survivant. Une nuit sur deux, tu peux dévorer un des loups.',
    N: 'Chaque nuit, tu marches en dormant jusque chez quelqu’un. Tu apprends si cette personne était debout, comme les loups et ceux qui agissent en même temps qu’eux.',
    F: 'Si tu meurs, tu montres à tout le village la carte de quelqu’un, qui reste en vie.',
    H: 'Tu chasses avec les loups. Ensuite, tu envoies la brume chez quelqu’un : son pouvoir ne marchera pas la nuit suivante.',
  }) as [keyof typeof NOMS, string][]).map(([k, d]) => [k, { n: nom(k), a: un(k), d }])) as unknown as World['r'],
  ask: { b: 'Qui dévorer ? Mettez-vous d’accord.', l: 'De qui veux-tu voir la carte ?', g: 'Qui protéger cette nuit ?', w: 'Tu dors. Touche n’importe quelle fenêtre : ainsi, personne ne devine ton rôle.', o: 'Voici les deux cartes du milieu.', a: 'Désigne deux amoureux.', h: 'Qui est ton modèle ?', d: 'Choisis ton camp. Personne ne le saura.', r: 'Qui flairer, avec ses deux voisins ?', k: 'Qui accuser ? Ta propre fenêtre : personne.', N: 'Chez qui marches-tu cette nuit ?', G: 'Tu as encore faim. Qui dévorer, à toi tout seul ?', I: 'Épargner la victime et en faire un loup ? Une seule fois dans la partie.', B: 'Quel loup dévorer ? Tu peux aussi laisser passer cette nuit.', H: 'Chez qui envoyer la brume ? Son pouvoir ne marchera pas la nuit prochaine.', j: 'Joue ta mélodie à deux personnes.', e: 'Touche ta fenêtre pour entrouvrir les yeux et entrevoir deux personnes, dont un loup. Touche-en une autre pour dormir.', p: '', z: '' }, calm: 'Reconnaissez-vous. Personne n’est dévoré cette nuit.',
  say: {
    deal: ['Le village s’endort bientôt. Chacun regarde sa carte en secret.', 'Approchez, et tendez l’oreille. Il y a des loups dans ce village. Regardez votre carte, et n’en dites rien.', 'Il était une fois un village où l’on ne dormait plus. Chacun découvre sa carte, en secret.'], night: ['La nuit tombe, le village s’endort.', 'Les volets se ferment. Quelque chose gratte à la porte.', 'La lune se lève. Un hurlement, au loin.', 'Le village dort. Pas tout le monde.', 'Le vent tombe d’un coup. Même les chiens se taisent.', 'On souffle les bougies, on pousse les verrous. Trop tard, peut-être.', 'Minuit sonne au clocher. Des pas s’approchent, sans se presser.', 'Encore une nuit. Et quelque part, une faim qui se réveille.'], dead: ['Le village se réveille sans {n}.', 'Ce matin, {n} ne se réveille pas.', 'On a retrouvé des griffures chez {n}.'], none: ['Le village se réveille, et personne n’est mort cette nuit.', 'Le coq chante. On se compte, et personne ne manque.', 'Des traces de pattes partout, mais tout le monde est là.'], held: [''], calmN: ['Personne n’est mort cette nuit, mais les loups se connaissent.'], talk: '',
    day: [`Qui sont les ${LOUPS} ? À vous de parler.`, 'Le village se réunit. Accusez, défendez-vous.', 'Tout le monde sur la place. Quelqu’un ment, et il ment bien.', 'Regardez-vous dans les yeux. Lequel d’entre vous a mal dormi ?', 'Le soleil est haut, les langues se délient. Qui commence ?'], vote: ['Le village vote. Qui éliminer ?', 'Assez parlé. Le village doit choisir.', 'L’heure du vote a sonné. Ne vous trompez pas.'], tie: ['Égalité entre {l}. On revote.'], retie: ['Encore une égalité. Personne n’est éliminé.'], nobody: ['Le village n’élimine personne.'], outS: [`Bien vu : {n} était ${un('s')}.`, 'Le village tenait un loup. C’était {n}.'], outV: ['{n} était du village. Terrible erreur.', 'Ce n’était pas un loup. Adieu, {n}.'], outP: [''], outX: ['Le village élimine {n}. Sa carte reste cachée.'], bell: [`{n} était ${le('c')}. Son fusil est encore chargé.`], bellHit: ['Le coup part. {n} s’effondre.'], bellNo: ['Le fusil se tait. Personne d’autre ne meurt.'],
    winV: ['Le dernier loup est mort. Le village a gagné.', 'Plus un hurlement dans la nuit. Le village peut enfin dormir.'], winS: [`Il n’y a plus de villageois. Les ${LOUPS} ont gagné.`, `Le village est vide. Les ${LOUPS} ont mangé tout le monde.`], win0: ['Tout le monde est mort. Personne ne gagne.'], winP: [''],
  },
};
/** ce qui n'existe qu'au Loup-Garou */
const ouvre = (r: keyof typeof NOMS) => `${nom(r)}, ouvre les yeux.`, ferme = (r: keyof typeof NOMS) => `${nom(r)}, referme les yeux.`, APPELS = ['o', 'a', 'h', 'd', 'l', 'g', 'r', 'k', 'N', 'I', 'G', 'B', 'H', 'j', 'w'] as const;
export const LG = {
  loups: 'Le village dort. Les loups sortent.', tard: 'La nuit n’est pas finie. Quelqu’un rôde encore.', sorciere: `${Le('w')} ouvre ses volets.`, essai: 'La nuit tombe sur le village. Fermez les yeux, je m’occupe du reste.',
  el: [`Le village choisit son ${CAPITAINE}. Sa voix comptera double.`], elTie: ['Égalité entre {l}. On revote.'], cap: [`{n} devient ${CAPITAINE}. Sa voix compte double.`], capSort: ['Le sort désigne {n}. Sa voix compte double.'], heir: [`{n} était ${CAPITAINE}. À qui passe l’écharpe ?`], judge: [`Égalité entre {l}. Au ${CAPITAINE} de trancher.`], verdict: ['{n}, c’est à toi de trancher.'], idiot: [`{n} est ${le('i')} ! On lui pardonne, mais ce vote était le dernier.`], sad: ['{n} meurt de chagrin.'], winA: ['Il ne reste que deux amoureux, un loup et une proie. L’amour a gagné.'], nopow: `Le village a tué ${le('n')} : plus personne n’a de pouvoir, sauf les loups.`,
  winC: `Les loups sont aussi nombreux que les autres. Les ${LOUPS} ont gagné.`,
  /* extensions et cartes maison */
  ours: ['L’ours grogne ! Un loup est assis juste à côté de son maître.'], oursNon: 'L’ours ne dit rien ce matin.', corb: ['{n} trouve une plume noire à sa porte. Deux voix sont déjà contre cette fenêtre.'], bouc: [`Égalité. {n} est ${le('b')} et paie pour tout le monde.`], boucBell: ['{n} choisit qui ne votera pas demain.'], prive: ['{n} ne votera pas demain.'],
  juge: [`${Le('u')} exige un second vote, tout de suite.`], double: ['Double lune : le village vote une seconde fois.'], serv: [`${Le('x')} prend la carte de {n} et joue à sa place.`], foss: [`{n} était ${le('F')}. Quelle carte sort de terre ?`], fossHit: ['La carte de {n} est sortie de terre.'],
  winJ: `Tout le village danse au son de la flûte. ${Le('j')} a gagné.`, winB: `Il ne reste personne d’autre. ${Le('B')} a gagné.`, winQ: `${Le('q')} voulait partir en premier, et c’est fait. ${Le('q')} a gagné.`, winX: `L’autre moitié de la table est vide. ${Le('X')} a gagné.`,
  /** la voix du maître du jeu, quand le téléphone est au centre et que tout le monde ferme les yeux */
  dodo: 'La nuit tombe. Tout le monde ferme les yeux.', debout: { ...Object.fromEntries(APPELS.map(r => [r, ouvre(r)])), s: `${LOUPS}, ouvrez les yeux.` } as Record<string, string>, couche: { ...Object.fromEntries(APPELS.map(r => [r, ferme(r)])), s: `${LOUPS}, refermez les yeux.` } as Record<string, string>, relis: 'Tout le monde ouvre les yeux. Faites passer le téléphone : chacun regarde si l’amour l’a touché.',
};
export const world = (id: string): World => W[id] || W.village;
/** les mots de la partie : ceux du Loup-Garou pour le jeu de base, ceux de l'univers pour les variantes */
export const mots = (id: string, base: boolean): World => base ? { lieu: world(id).lieu, ...L } : world(id);
/** l'habit des figures */ export const habit = (id: string, base: boolean) => base ? 'loup' : id;
export const LUNES: Record<Moon, { n: string; d: string }> = {
  rousse: { n: 'Lune rousse', d: 'Les infiltrés éteignent deux personnes.' }, noire: { n: 'Lune noire', d: 'Aucun pouvoir ne marche, sauf celui des infiltrés.' }, pleine: { n: 'Pleine lune', d: 'Il fait trop clair : personne ne s’éteint.' }, voilee: { n: 'Lune voilée', d: 'Le rôle de la personne éteinte reste caché jusqu’à la nuit suivante.' }, double: { n: 'Double lune', d: 'Deux votes le lendemain au lieu d’un.' }, orage: { n: 'Lune d’orage', d: 'Le lendemain, une minute pour débattre, pas plus.' },
};
/** les mêmes lunes au Loup-Garou, avec ses mots ; la lune rousse n'y vient pas */
const LUNESL: typeof LUNES = { ...LUNES, noire: { n: 'Lune noire', d: 'Aucun pouvoir de la nuit ne marche, sauf celui des loups.' }, pleine: { n: 'Pleine lune', d: 'Il fait trop clair : les loups ne dévorent personne.' }, voilee: { n: 'Lune voilée', d: 'La carte des morts reste cachée jusqu’à la nuit suivante.' } };
export const lune = (m: Moon, base: boolean) => (base ? LUNESL : LUNES)[m];
const VOY = /^[aeiouyhàâäéèêëîïôöùûü]/i;
/** met le prénom dans la phrase, avec l'élision : « la lampe d’Inès » */
export const fill = (s: string, n = '', l = '') => { const t = rempli(s, n, l); if (t !== s) { if (MODELE.size > 60) MODELE.clear(); MODELE.set(t, s); } return t; };
/** la phrase d'origine, avant qu'on y mette un prénom : c'est elle que le conteur a enregistrée */
const MODELE = new Map<string, string>(); export const modele = (t: string) => MODELE.get(t) ?? t;
const rempli = (s: string, n: string, l: string) => s.replace(/\b([dD])e \{n\}/g, VOY.test(n) ? '$1’' + n : '$1e ' + n).replace(/\{n\}/g, n).replace('{l}', l);
export const de = (n: string) => (VOY.test(n) ? 'd’' : 'de ') + n;
/** même phrase sur tous les téléphones : le choix dépend de la partie, pas du hasard */
export const line = (l: string[], k: number) => l[Math.abs(k) % l.length];
export const seedOf = (sid: string, night: number, game: number) => [...sid].reduce((a, c) => a * 31 + c.charCodeAt(0) | 0, 7) % 9973 + night * 7 + game * 3;
/* ——— le conteur : ce qui est enregistré, paquet par paquet ——— */
/** chaque phrase affichée, et ce que dit la voix */
export function paquet(id: string): [affiche: string, dit: string][] {
  const say = (id === 'loup' ? L : W[id]).say as unknown as Record<string, string | string[]>, D = DITS[id] as Record<string, string[]>, out: [string, string][] = [], add = (l: string[], d?: string[]) => l.forEach((t, i) => { if (!t) return; const x = d?.[i] ?? t; if (/[{]/.test(x)) throw new Error('sans voix : ' + t); out.push([t, x]); });
  for (const [k, v] of Object.entries(say)) if (k !== 'talk') add(Array.isArray(v) ? v : [v], D[k]);
  if (id === 'loup') for (const [k, v] of Object.entries(LG)) if (k !== 'nopow') add(typeof v === 'string' ? [v] : Array.isArray(v) ? v : Object.values(v), DITS_LG[k]);
  return out;
}
export const PAQUETS = ['loup', ...Object.keys(W)];
/** petite empreinte d'une phrase : le nom de son enregistrement */
export const cle = (t: string) => { let h = 5381; for (const c of t.replace(/\u2060/g, '')) h = (h * 33 ^ c.codePointAt(0)!) >>> 0; return h.toString(36); };
