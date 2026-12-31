/* BAC — l'habillage : tables, papiers, encres, lettres, cachets. Chaque choix est indépendant ; un univers n'est qu'un assortiment. */
export interface Look { decor: string; papier: string; encre: string; police: string; cachet: string }
export interface Decor { id: string; n: string; /** couleur de la table, texte posé dessus, bouton principal et son texte */ bg: string; on: string; btn: string; bt: string; /** liseré du courrier */ l1: string; l2: string; dark: boolean }
export const DECORS: Decor[] = [
  { id: 'recre', n: 'La récré', bg: '#ffc62b', on: '#241447', btn: '#4a25c7', bt: '#ffffff', l1: '#f2333d', l2: '#2f6bff', dark: false },
  { id: 'boite', n: 'Boîte aux lettres', bg: '#e5322d', on: '#ffffff', btn: '#1d1b52', bt: '#ffffff', l1: '#e5322d', l2: '#1d3fbf', dark: true },
  { id: 'avion', n: 'Par avion', bg: '#5db8f0', on: '#0c1f4a', btn: '#0c1f4a', bt: '#ffffff', l1: '#e5322d', l2: '#1d3fbf', dark: false },
  { id: 'mer', n: 'Bouteille à la mer', bg: '#0c8f9c', on: '#ffffff', btn: '#ffd76b', bt: '#04343a', l1: '#0c8f9c', l2: '#ff7a59', dark: true },
  { id: 'cuir', n: 'Sous-main en cuir', bg: '#6a2f1d', on: '#ffeedd', btn: '#e8b04b', bt: '#2c1008', l1: '#6a2f1d', l2: '#e8b04b', dark: true },
  { id: 'bois', n: 'Bureau de poste', bg: '#c98a4b', on: '#2a1405', btn: '#2a1405', bt: '#ffe9c9', l1: '#0f6b4a', l2: '#c98a4b', dark: false },
  { id: 'ouest', n: 'Diligence', bg: '#e0a35c', on: '#3a1a06', btn: '#7a2413', bt: '#fff1d6', l1: '#7a2413', l2: '#3a1a06', dark: false },
  { id: 'ciel', n: 'Courrier spatial', bg: '#15123f', on: '#efeaff', btn: '#ff6fae', bt: '#22072f', l1: '#8f7bff', l2: '#ff6fae', dark: true },
  { id: 'neon', n: 'Messagerie 2099', bg: '#120726', on: '#e9fbff', btn: '#22e6ff', bt: '#08122b', l1: '#22e6ff', l2: '#ff2fa8', dark: true },
  { id: 'pixel', n: 'Seize couleurs', bg: '#3f8f5f', on: '#ffffff', btn: '#f7d038', bt: '#1b1b2e', l1: '#d8453a', l2: '#2d5fd0', dark: true },
  { id: 'japon', n: 'Papier d’Edo', bg: '#22427f', on: '#ffffff', btn: '#f4efe2', bt: '#1b2f5c', l1: '#d33a2c', l2: '#22427f', dark: true },
  { id: 'marbre', n: 'Palace', bg: '#ece9e6', on: '#23201d', btn: '#23201d', bt: '#f3d48a', l1: '#b58a2e', l2: '#23201d', dark: false },
  { id: 'neige', n: 'Lettre au Père Noël', bg: '#cfe6f5', on: '#14324d', btn: '#c5243a', bt: '#ffffff', l1: '#c5243a', l2: '#1f7a4d', dark: false },
  { id: 'fete', n: 'Carton d’invitation', bg: '#ffd02e', on: '#221a4f', btn: '#ff4f8b', bt: '#2c0416', l1: '#ff4f8b', l2: '#2d6bff', dark: false },
];
export interface Papier { id: string; n: string; bg: string; ink: string; /** traits et textes discrets */ mu: string; ln: string; ecr: string; k?: string }
export const PAPIERS: Papier[] = [
  { id: 'seyes', n: 'Grands carreaux', bg: '#ffffff', ink: '#241447', mu: '#675d86', ln: '#cdd4f6', ecr: "'Playwrite'", k: 'seyes' },
  { id: 'blanc', n: 'Papier à lettres', bg: '#ffffff', ink: '#1d1b52', mu: '#5d5b85', ln: '#d5d6ea', ecr: "'Courier Prime'" },
  { id: 'ecole', n: 'Cahier d’écolier', bg: '#fdfdff', ink: '#1c3fae', mu: '#6a5c94', ln: '#c9c1ee', ecr: "'Patrick Hand'", k: 'ecole' },
  { id: 'telegramme', n: 'Télégramme', bg: '#bfe0f7', ink: '#12253f', mu: '#3c5674', ln: '#8fb9d8', ecr: "'Special Elite'", k: 'bandes' },
  { id: 'kraft', n: 'Kraft', bg: '#d9b07c', ink: '#2f1a07', mu: '#6a441c', ln: '#b98c55', ecr: "'Special Elite'", k: 'fibres' },
  { id: 'parchemin', n: 'Parchemin', bg: '#f1dca8', ink: '#4a1f10', mu: '#7d5530', ln: '#d2b271', ecr: "'Cinzel'", k: 'fibres' },
  { id: 'washi', n: 'Washi', bg: '#f6f2e7', ink: '#22345f', mu: '#6c7090', ln: '#d9cfb6', ecr: "'Shippori Mincho'", k: 'fibres' },
  { id: 'ardoise', n: 'Ardoise', bg: '#25332f', ink: '#f5fff8', mu: '#a9c4b8', ln: '#4a6259', ecr: "'Patrick Hand'", k: 'craie' },
  { id: 'ecran', n: 'Écran', bg: '#0f1330', ink: '#aef6ff', mu: '#8a93d8', ln: '#33408a', ecr: "'Audiowide'", k: 'bandes' },
  { id: 'cartouche', n: 'Cartouche', bg: '#fff3c9', ink: '#1b1b2e', mu: '#6c5a35', ln: '#1b1b2e', ecr: "'Pixelify Sans'" },
  { id: 'rose', n: 'Billet doux', bg: '#ffd9e5', ink: '#6b0f38', mu: '#94406a', ln: '#f2a9c3', ecr: "'Patrick Hand'" },
];
export const TAMPONS = [{ id: 'multi', n: 'Une couleur par lettre', c: '#4a25c7' }, { id: 'rouge', n: 'Rouge', c: '#e0201b' }, { id: 'bleu', n: 'Bleu', c: '#1d3fbf' }, { id: 'violet', n: 'Violet', c: '#7a2bd0' }, { id: 'vert', n: 'Vert', c: '#0b7d47' }, { id: 'noir', n: 'Noir', c: '#1b1b22' }, { id: 'orange', n: 'Orange', c: '#e8590c' }, { id: 'rose', n: 'Rose', c: '#e0247c' }, { id: 'or', n: 'Or', c: '#b07d12' }, { id: 'cyan', n: 'Cyan', c: '#0891b2' }];
export const POLICES = [{ id: 'bagel', n: 'Pâte à modeler', f: "'Bagel Fat One'" }, { id: 'bowlby', n: 'Affiche', f: "'Bowlby One'" }, { id: 'shrikhand', n: 'Carte postale', f: "'Shrikhand'" }, { id: 'rye', n: 'Saloon', f: "'Rye'" }, { id: 'machine', n: 'Machine à écrire', f: "'Special Elite'" }, { id: 'cinzel', n: 'Gravure', f: "'Cinzel'" }, { id: 'audiowide', n: 'Futur', f: "'Audiowide'" }, { id: 'pixel', n: 'Pixel', f: "'Pixelify Sans'" }, { id: 'mincho', n: 'Mincho', f: "'Shippori Mincho'" }];
/** la découpe du grand timbre de la manche */
export const CACHETS = [{ id: 'cube', n: 'Cube' }, { id: 'timbre', n: 'Timbre' }, { id: 'rond', n: 'Cachet rond' }, { id: 'carre', n: 'Carré' }, { id: 'etoile', n: 'Étoile' }, { id: 'cire', n: 'Sceau de cire' }];
export const UNIVERS: { id: string; n: string; l: Look }[] = [
  { id: 'bac', n: 'Les cubes', l: { decor: 'recre', papier: 'seyes', encre: 'multi', police: 'bagel', cachet: 'cube' } },
  { id: 'poste', n: 'La boîte rouge', l: { decor: 'boite', papier: 'blanc', encre: 'bleu', police: 'bowlby', cachet: 'timbre' } },
  { id: 'avion', n: 'Par avion', l: { decor: 'avion', papier: 'blanc', encre: 'rouge', police: 'shrikhand', cachet: 'timbre' } },
  { id: 'mer', n: 'À la mer', l: { decor: 'mer', papier: 'parchemin', encre: 'rouge', police: 'shrikhand', cachet: 'cire' } },
  { id: 'ecole', n: 'La maîtresse', l: { decor: 'bois', papier: 'ecole', encre: 'rouge', police: 'bowlby', cachet: 'carre' } },
  { id: 'cuir', n: 'Le notaire', l: { decor: 'cuir', papier: 'parchemin', encre: 'violet', police: 'cinzel', cachet: 'cire' } },
  { id: 'ouest', n: 'La diligence', l: { decor: 'ouest', papier: 'kraft', encre: 'noir', police: 'rye', cachet: 'etoile' } },
  { id: 'guerre', n: 'Le télégraphe', l: { decor: 'bois', papier: 'telegramme', encre: 'noir', police: 'machine', cachet: 'rond' } },
  { id: 'espace', n: 'Courrier spatial', l: { decor: 'ciel', papier: 'rose', encre: 'violet', police: 'bowlby', cachet: 'etoile' } },
  { id: 'neon', n: 'Messagerie 2099', l: { decor: 'neon', papier: 'ecran', encre: 'cyan', police: 'audiowide', cachet: 'carre' } },
  { id: 'pixel', n: 'Seize couleurs', l: { decor: 'pixel', papier: 'cartouche', encre: 'rouge', police: 'pixel', cachet: 'carre' } },
  { id: 'japon', n: 'Papier d’Edo', l: { decor: 'japon', papier: 'washi', encre: 'rouge', police: 'mincho', cachet: 'rond' } },
  { id: 'palace', n: 'Palace', l: { decor: 'marbre', papier: 'blanc', encre: 'or', police: 'cinzel', cachet: 'cire' } },
  { id: 'noel', n: 'Au pôle Nord', l: { decor: 'neige', papier: 'blanc', encre: 'vert', police: 'shrikhand', cachet: 'etoile' } },
  { id: 'craie', n: 'Tableau noir', l: { decor: 'fete', papier: 'ardoise', encre: 'orange', police: 'bowlby', cachet: 'rond' } },
];
const by = <T extends { id: string }>(l: T[], id: string) => l.find(x => x.id === id) || l[0];
export const decor = (id: string) => by(DECORS, id), papier = (id: string) => by(PAPIERS, id), encre = (id: string) => by(TAMPONS, id), police = (id: string) => by(POLICES, id);
/** sur un papier sombre, l'encre s'éclaircit pour rester lisible */
const clair = (h: string) => { const n = parseInt(h.slice(1), 16); return '#' + [16, 8, 0].map(s => Math.round((n >> s & 255) * .42 + 255 * .58).toString(16).padStart(2, '0')).join(''); };
export const lookVars = (l: Look): Record<string, string> => { const d = decor(l.decor), p = papier(l.papier), e = encre(l.encre).c, nuit = ['ardoise', 'ecran'].includes(p.id); return { '--bg': d.bg, '--on': d.on, '--btn': d.btn, '--bt': d.bt, '--l1': d.l1, '--l2': d.l2, '--pap': p.bg, '--ink': p.ink, '--mu': p.mu, '--ln': p.ln, '--ecr': p.ecr, '--enc': nuit ? clair(e) : e, /* « initial » : chaque cube garde la couleur de sa lettre */ '--cub': l.encre === 'multi' ? 'initial' : e, '--non': nuit ? '#ff9a90' : '#c81e1a', '--oui': nuit ? '#9df0be' : '#0a6b3d', '--lettre': police(l.police).f }; };
