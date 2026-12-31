/* BLUFF — qui se cache sous les gobelets : caractères, couleurs, matières, dés. Seulement des noms et des réglages ; le dessin est dans scene/. */
export interface Look { ch: string; co: string; ma: string; de: string }
export const CHARS = [
  { id: 'nino', n: 'Nino' }, { id: 'baron', n: 'Le Baron' }, { id: 'odette', n: 'Odette' }, { id: 'borgne', n: 'La Borgne' }, { id: 'bandit', n: 'Bandit' }, { id: 'diva', n: 'La Diva' },
  { id: 'dodo', n: 'Dodo' }, { id: 'cornu', n: 'Cornu' }, { id: 'matou', n: 'Matou' }, { id: 'zinzin', n: 'Zinzin' }, { id: 'cyclope', n: 'Unœil' }, { id: 'antenne', n: 'Antenne' },
  { id: 'roi', n: 'Le Roi' }, { id: 'chef', n: 'Le Chef' }, { id: 'lapin', n: 'Lapin' }, { id: 'sherif', n: 'Shérif' }, { id: 'punk', n: 'Punk' }, { id: 'panda', n: 'Panda' },
];
export const COLORS = [
  { id: 'bordeaux', n: 'Bordeaux', c: '#7a1631' }, { id: 'corail', n: 'Corail', c: '#ff5436' }, { id: 'creme', n: 'Crème', c: '#f6e6c8' }, { id: 'moutarde', n: 'Moutarde', c: '#f0ae1c' }, { id: 'pin', n: 'Pin', c: '#1f6b4a' },
  { id: 'marine', n: 'Marine', c: '#213a7c' }, { id: 'rose', n: 'Rose', c: '#ff9bb6' }, { id: 'violet', n: 'Violet', c: '#7b4bc4' }, { id: 'turquoise', n: 'Turquoise', c: '#13a99c' }, { id: 'encre', n: 'Encre', c: '#2c2430' },
];
export const MATTERS = [{ id: 'cuir', n: 'Cuir' }, { id: 'bois', n: 'Bois' }, { id: 'faience', n: 'Faïence' }, { id: 'metal', n: 'Métal' }, { id: 'tricot', n: 'Tricot' }, { id: 'pierre', n: 'Pierre' }];
/** t : le timbre des chocs */
export const DICE: { id: string; n: string; t: 'os' | 'bois' | 'verre' | 'metal' | 'pierre' | 'gomme' }[] = [
  { id: 'ivoire', n: 'Ivoire', t: 'os' }, { id: 'noyer', n: 'Noyer', t: 'bois' }, { id: 'cristal', n: 'Cristal', t: 'verre' }, { id: 'or', n: 'Or', t: 'metal' }, { id: 'argent', n: 'Argent', t: 'metal' }, { id: 'granit', n: 'Granit', t: 'pierre' },
  { id: 'lave', n: 'Lave', t: 'pierre' }, { id: 'cosmos', n: 'Cosmos', t: 'verre' }, { id: 'neon', n: 'Néon', t: 'verre' }, { id: 'jade', n: 'Jade', t: 'pierre' }, { id: 'gomme', n: 'Gomme', t: 'gomme' }, { id: 'corail', n: 'Corail', t: 'os' },
];
const one = (l: { id: string }[], x: unknown) => (l.find(o => o.id === x) || l[0]).id;
export const okLook = (p: any): Look => ({ ch: one(CHARS, p?.ch), co: one(COLORS, p?.co), ma: one(MATTERS, p?.ma), de: one(DICE, p?.de) });
export const charName = (id: string) => CHARS.find(c => c.id === id)?.n || CHARS[0].n; export const hex = (id: string) => COLORS.find(c => c.id === id)?.c || COLORS[0].c;
export const timbre = (id: string) => DICE.find(d => d.id === id)?.t || 'os';
export const rndLook = (no: string[] = []): Look => { const f = <T extends { id: string }>(l: T[]) => l[Math.random() * l.length | 0].id, free = CHARS.filter(c => !no.includes(c.id)); return { ch: f(free.length ? free : CHARS), co: f(COLORS.slice(0, 9)), ma: 'cuir', de: 'ivoire' }; };
