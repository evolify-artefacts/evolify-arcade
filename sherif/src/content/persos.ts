/* SHÉRIF — les gens de la ville, leurs couleurs, leurs chapeaux, leurs jetons et leurs balles. Seulement des noms et des réglages ; le dessin est dans scene/. */
export interface Look { /** personnage */ an: string; /** couleur du gilet et du bord des jetons */ co: string; /** chapeau */ ac: string; /** dos des jetons */ al: string; /** balle */ gu: string }
export const GENS = [
  { id: 'cowboy', n: 'Cow-boy' }, { id: 'cowgirl', n: 'Cow-girl' }, { id: 'bandit', n: 'Bandit' }, { id: 'chercheur', n: 'Chercheur d’or' }, { id: 'croquemort', n: 'Croque-mort' }, { id: 'barman', n: 'Barman' },
  { id: 'veuve', n: 'Veuve' }, { id: 'docteur', n: 'Docteur' }, { id: 'joueuse', n: 'Joueuse' }, { id: 'forgeron', n: 'Forgeron' }, { id: 'vaquero', n: 'Vaquero' }, { id: 'banquier', n: 'Banquier' },
  { id: 'maitresse', n: 'Maîtresse' }, { id: 'coyote', n: 'Coyote' }, { id: 'cactus', n: 'Cactus' }, { id: 'vautour', n: 'Vautour' },
];
export const COATS = [
  { id: 'ecarlate', n: 'Écarlate', c: '#d2382a' }, { id: 'cuivre', n: 'Cuivre', c: '#d9772e' }, { id: 'moutarde', n: 'Moutarde', c: '#efb02e' }, { id: 'olive', n: 'Olive', c: '#8a9a3a' }, { id: 'turquoise', n: 'Turquoise', c: '#23a094' },
  { id: 'indigo', n: 'Indigo', c: '#3a5fb0' }, { id: 'prune', n: 'Prune', c: '#8a3d86' }, { id: 'rose', n: 'Rose', c: '#ee8296' }, { id: 'os', n: 'Os', c: '#f2e6cf' }, { id: 'charbon', n: 'Charbon', c: '#3b3a44' },
];
export const HATS = [
  { id: 'rien', n: 'Tête nue' }, { id: 'stetson', n: 'Stetson' }, { id: 'blanc', n: 'Chapeau blanc' }, { id: 'noir', n: 'Chapeau noir' }, { id: 'vache', n: 'Peau de vache' }, { id: 'dore', n: 'Chapeau doré' }, { id: 'sombrero', n: 'Sombrero' }, { id: 'melon', n: 'Melon' },
  { id: 'haut', n: 'Haut-de-forme' }, { id: 'plat', n: 'Chapeau plat' }, { id: 'paille', n: 'Paille' }, { id: 'plumes', n: 'À plumes' }, { id: 'cheminot', n: 'Cheminot' }, { id: 'trappeur', n: 'Trappeur' }, { id: 'kepi', n: 'Cavalerie' }, { id: 'pot', n: 'Pot de fleurs' },
];
/** t : le timbre des chocs */
export const TILES: { id: string; n: string; t: 'jeton' | 'bois' | 'verre' | 'metal' | 'pierre' }[] = [
  { id: 'poker', n: 'Poker', t: 'jeton' }, { id: 'fer', n: 'Fer à cheval', t: 'metal' }, { id: 'cuir', n: 'Cuir', t: 'jeton' }, { id: 'noyer', n: 'Noyer', t: 'bois' }, { id: 'vache', n: 'Vache', t: 'jeton' }, { id: 'corde', n: 'Corde', t: 'jeton' },
  { id: 'dollar', n: 'Argent', t: 'metal' }, { id: 'or', n: 'Pépite', t: 'metal' }, { id: 'turquoise', n: 'Turquoise', t: 'pierre' }, { id: 'bandana', n: 'Bandana', t: 'jeton' }, { id: 'roue', n: 'Roue', t: 'bois' }, { id: 'serpent', n: 'Serpent', t: 'jeton' },
  { id: 'soleil', n: 'Couchant', t: 'verre' }, { id: 'filon', n: 'Filon', t: 'pierre' }, { id: 'cactus', n: 'Cactus', t: 'verre' }, { id: 'couverture', n: 'Couverture', t: 'jeton' },
];
export const BALLES = [{ id: 'laiton', n: 'Laiton' }, { id: 'argent', n: 'Argent' }, { id: 'boulet', n: 'Boulet' }, { id: 'bouchon', n: 'Bouchon' }, { id: 'dynamite', n: 'Dynamite' }, { id: 'tarte', n: 'Tarte' }];
const one = (l: { id: string }[], x: unknown) => (l.find(o => o.id === x) || l[0]).id;
export const okLook = (p: any): Look => ({ an: one(GENS, p?.an), co: one(COATS, p?.co), ac: one(HATS, p?.ac), al: one(TILES, p?.al), gu: one(BALLES, p?.gu) });
export const persoName = (id: string) => GENS.find(c => c.id === id)?.n || GENS[0].n; export const hex = (id: string) => COATS.find(c => c.id === id)?.c || COATS[0].c; export const timbre = (id: string) => TILES.find(d => d.id === id)?.t || 'jeton';
/** la couleur et le chapeau qui vont de soi */
export const NATURAL: Record<string, [string, string]> = { cowboy: ['ecarlate', 'stetson'], cowgirl: ['turquoise', 'vache'], bandit: ['charbon', 'noir'], chercheur: ['cuivre', 'paille'], croquemort: ['prune', 'haut'], barman: ['olive', 'melon'], veuve: ['indigo', 'plumes'], docteur: ['turquoise', 'melon'], joueuse: ['ecarlate', 'plat'], forgeron: ['moutarde', 'cheminot'], vaquero: ['olive', 'sombrero'], banquier: ['indigo', 'haut'], maitresse: ['rose', 'plat'], coyote: ['cuivre', 'blanc'], cactus: ['rose', 'pot'], vautour: ['charbon', 'noir'] };
export const rndLook = (no: string[] = []): Look => { const f = <T extends { id: string }>(l: T[]) => l[Math.random() * l.length | 0].id, free = GENS.filter(c => !no.includes(c.id)), an = f(free.length ? free : GENS), [co, ac] = NATURAL[an]; return { an, co, ac: Math.random() < .65 ? ac : f(HATS.slice(1)), al: 'poker', gu: 'laiton' }; };
