/* MIDNIGHT — LE SEUL ENDROIT où changer le nom d'une carte du Loup-Garou. Tout le reste s'écrit à partir d'ici : cartes, règles, réglages, récit et conteur.
   Après un changement, refaire les phrases du conteur (outils/voix, voir README) : une phrase sans enregistrement est dite par la voix de l'appareil, jamais avec l'ancien nom. */
import type { Role } from '../engine/rules.ts';
/** le nom sur la carte, puis le nom avec son article */
export const NOMS: Record<Exclude<Role, 'f' | 'p'>, [nom: string, article: string]> = {
  s: ['Loup-garou', 'un Loup-garou'], v: ['Villageois', 'un simple Villageois'],
  /* cartes d'origine */ l: ['Voyante', 'la Voyante'], w: ['Sorcière', 'la Sorcière'], c: ['Chasseur', 'le Chasseur'], a: ['Cupidon', 'Cupidon'], e: ['Petite Fille', 'la Petite Fille'], o: ['Voleur', 'le Voleur'],
  /* extensions */ g: ['Salvateur', 'le Salvateur'], n: ['Ancien', 'l’Ancien'], i: ['Idiot du village', 'l’Idiot du village'], b: ['Bouc émissaire', 'le Bouc émissaire'], j: ['Joueur de flûte', 'le Joueur de flûte'],
  r: ['Renard', 'le Renard'], k: ['Corbeau', 'le Corbeau'], h: ['Enfant sauvage', 'l’Enfant sauvage'], d: ['Chien-loup', 'le Chien-loup'], m: ['Montreur d’ours', 'le Montreur d’ours'], t: ['Chevalier à l’épée rouillée', 'le Chevalier à l’épée rouillée'], u: ['Juge bègue', 'le Juge bègue'], x: ['Servante dévouée', 'la Servante dévouée'], y: ['Sœur', 'une des Deux Sœurs'], z: ['Frère', 'un des Trois Frères'], V: ['Villageois-Villageois', 'le Villageois-Villageois'], q: ['Ange', 'l’Ange'], X: ['Abominable sectaire', 'l’Abominable sectaire'],
  G: ['Grand méchant loup', 'le Grand méchant loup'], I: ['Infect père des loups', 'l’Infect père des loups'], B: ['Loup blanc', 'le Loup blanc'],
  /* cartes maison */ N: ['Somnambule', 'la Somnambule'], F: ['Fossoyeur', 'le Fossoyeur'], H: ['Loup des brumes', 'le Loup des brumes'],
};
/** l'écharpe que l'on élit */ export const CAPITAINE = 'Capitaine';
/** les deux compositions reprises des extensions */ export const BOITES = { lune: 'Nouvelle Lune', perso: 'Personnages' };
type R = keyof typeof NOMS;
export const nom = (r: R) => NOMS[r][0], un = (r: R) => NOMS[r][1];
/** « le Loup-garou », « la Voyante », « l’Ancien » */ export const le = (r: R) => un(r).replace(/^un (simple )?/, 'le ');
export const du = (r: R) => { const x = le(r); return x.startsWith('le ') ? 'du ' + x.slice(3) : /^(la |l’)/.test(x) ? 'de ' + x : (/^[aeiouyhéèê]/i.test(x) ? 'd’' : 'de ') + x; };
export const au = (r: R) => { const x = le(r); return x.startsWith('le ') ? 'au ' + x.slice(3) : 'à ' + x; };
export const Maj = (t: string) => t[0].toUpperCase() + t.slice(1), Le = (r: R) => Maj(le(r));
/** « Loups-garous » */ export const pluriel = (n: string, k = 2) => k < 2 || /s$/.test(n) ? n : n.includes('-') ? n.split('-').map(x => x + 's').join('-') : n + 's';
export const LOUPS = pluriel(NOMS.s[0]);
/** sur la carte à choisir : celles qui arrivent à plusieurs */ export const surCarte = (r: R) => r === 'y' ? 'Deux ' + pluriel(nom('y')) : r === 'z' ? 'Trois ' + pluriel(nom('z')) : nom(r);
