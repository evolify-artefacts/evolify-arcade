/* OVERLIMIT — les enceintes et les fonds. Chaque fond est une onde différente (voir gl.ts) et passe de sa couleur calme à sa couleur brûlante quand le danger monte. */
export interface Wall { id: string; n: string; pm: number; p0: string; p1: string; /** membrane éteinte, suspension, cerclage, vide des emplacements */ c0: string; c1: string; rim: string; hole: string }
export const WALLS: Wall[] = [
  { id: 'scene', n: 'Scène', pm: 0, p0: '#1d1a16', p1: '#1d1a16', c0: '#4a443b', c1: '#15130f', rim: '#d8d2c2', hole: '#fffdf0' },
  { id: 'salon', n: 'Salon', pm: 1, p0: '#6d3715', p1: '#b46a32', c0: '#6b5b49', c1: '#1d130b', rim: '#e4c88f', hole: '#ffedc8' },
  { id: 'studio', n: 'Studio', pm: 6, p0: '#e9e7e0', p1: '#b9b6ab', c0: '#a7a398', c1: '#54514a', rim: '#ffffff', hole: '#22201d' },
  { id: 'borne', n: 'Borne', pm: 2, p0: '#221a45', p1: '#35296b', c0: '#4c4378', c1: '#120d28', rim: '#8f7dff', hole: '#ffffff' },
  { id: 'loge', n: 'Loge', pm: 3, p0: '#2a0b10', p1: '#e9c46a', c0: '#6b4a3a', c1: '#1a0608', rim: '#f0cb70', hole: '#f6dfa5' },
  { id: 'forge', n: 'Forge', pm: 4, p0: '#2b211d', p1: '#ff6a1f', c0: '#5b463c', c1: '#140d0a', rim: '#8e7365', hole: '#ffd9b8' },
  { id: 'glacier', n: 'Glacier', pm: 5, p0: '#9fd3ea', p1: '#d9f2fb', c0: '#86aabb', c1: '#2a4e63', rim: '#ffffff', hole: '#0a2a44' },
  { id: 'chrome', n: 'Chrome', pm: 7, p0: '#aab1ba', p1: '#eef1f4', c0: '#7c848e', c1: '#23262b', rim: '#ffffff', hole: '#15181c' },
  { id: 'capiton', n: 'Cuir', pm: 8, p0: '#3a1509', p1: '#a4481f', c0: '#5c3a26', c1: '#190a04', rim: '#e6bd6c', hole: '#ffe2b0' },
  { id: 'bassin', n: 'Bassin', pm: 9, p0: '#0b6d92', p1: '#4fc3d6', c0: '#2b7f96', c1: '#06303f', rim: '#ffffff', hole: '#ffffff' },
];
/** r : du calme au brûlant (trois couleurs) ; l : force du motif, vers clair ou sombre ; on : texte */
export interface Ground { id: string; n: string; mode: number; r: [string, string, string]; to: string; l: number; on: string; vs: string }
export const GROUNDS: Ground[] = [
  { id: 'ondes', n: 'Ondes', mode: 0, r: ['#c9f227', '#ffc400', '#ff4326'], to: '#ffffff', l: .3, on: '#15120e', vs: '#fffdf0' },
  { id: 'placage', n: 'Placage', mode: 1, r: ['#e7b778', '#f0913f', '#e34a24'], to: '#5b2a08', l: .3, on: '#201004', vs: '#fff3dc' },
  { id: 'trame', n: 'Trame', mode: 6, r: ['#f1efe9', '#ffd166', '#ff5a3c'], to: '#1a1815', l: .2, on: '#1a1815', vs: '#ffffff' },
  { id: 'barres', n: 'Barres', mode: 2, r: ['#2f1f7a', '#8a1f8f', '#c4153f'], to: '#ffffff', l: .22, on: '#ffffff', vs: '#1a1430' },
  { id: 'eventails', n: 'Éventails', mode: 3, r: ['#0d3b36', '#5b3a0c', '#6d0d16'], to: '#f0cb70', l: .55, on: '#fff3d6', vs: '#140706' },
  { id: 'lave', n: 'Lave', mode: 4, r: ['#2f2623', '#4a2418', '#6a1c10'], to: '#ff7a1f', l: 1, on: '#fff1e4', vs: '#1a0f0c' },
  { id: 'glace', n: 'Glace', mode: 5, r: ['#7cc6e8', '#d3b9ef', '#ff9a94'], to: '#ffffff', l: .55, on: '#08253c', vs: '#ffffff' },
  { id: 'arcenciel', n: 'Irisé', mode: 7, r: ['#bfc6cf', '#ffd6a0', '#ff8a7a'], to: '#ffffff', l: .8, on: '#15181c', vs: '#ffffff' },
  { id: 'lagon', n: 'Lagon', mode: 8, r: ['#22b9c8', '#f7a94e', '#f4503f'], to: '#ffffff', l: 1, on: '#04242c', vs: '#ffffff' },
  { id: 'tweed', n: 'Tweed', mode: 9, r: ['#dcb67e', '#eb9a45', '#e2502f'], to: '#7a4a22', l: .75, on: '#1f1006', vs: '#fff3dc' },
];
export const wall = (id: string) => WALLS.find(x => x.id === id) || WALLS[0], ground = (id: string) => GROUNDS.find(x => x.id === id) || GROUNDS[0];
/** ce qui va ensemble : cartes, dos, enceintes, fond, musique */
export const UNIVERS: { id: string; n: string; back: string; wall: string; ground: string; kit: string }[] = [
  { id: 'onde', n: 'Plein air', back: 'cible', wall: 'scene', ground: 'ondes', kit: 'sono' }, { id: 'noyer', n: 'Hi-fi 1973', back: 'marqueterie', wall: 'salon', ground: 'placage', kit: 'salon' }, { id: 'atelier', n: 'Studio blanc', back: 'membrane', wall: 'studio', ground: 'trame', kit: 'salon' }, { id: 'puce', n: 'Borne d’arcade', back: 'cassette', wall: 'borne', ground: 'barres', kit: 'puces' },
  { id: 'opera', n: 'Opéra', back: 'rideau', wall: 'loge', ground: 'eventails', kit: 'orchestre' }, { id: 'magma', n: 'Volcan', back: 'faille', wall: 'forge', ground: 'lave', kit: 'sono' }, { id: 'banquise', n: 'Banquise', back: 'vertige', wall: 'glacier', ground: 'glace', kit: 'orchestre' }, { id: 'laser', n: 'Laser', back: 'prisme', wall: 'chrome', ground: 'arcenciel', kit: 'puces' },
  { id: 'cuir', n: 'Cuir', back: 'capiton', wall: 'capiton', ground: 'tweed', kit: 'blues' }, { id: 'lagon', n: 'Lagon', back: 'vagues', wall: 'bassin', ground: 'lagon', kit: 'lagune' },
];
