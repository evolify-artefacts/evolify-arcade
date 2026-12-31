/* OVERLIMIT — les cinq voies : nom, couleur, signe. Les mêmes tracés servent aux cartes, aux enceintes et aux écrans. */
export interface Fam { n: string; /** couleur, couleur sombre, texte posé dessus */ a: string; d: string; on: string; /** signe, dans un carré de 100, rempli en pair-impair */ s: string }
const ring = (r: number, k: number) => `M50 ${50 - r}a${r} ${r} 0 1 0 .01 0zM50 ${50 - k}a${k} ${k} 0 1 0 .01 0z`, dia = (r: number, k: number) => `M50 ${50 - r}L${50 + r} 50 50 ${50 + r} ${50 - r} 50zM50 ${50 - k}L${50 + k} 50 50 ${50 + k} ${50 - k} 50z`;
export const FAMS: Fam[] = [
  { n: 'Basse', a: '#6a35ff', d: '#3510a8', on: '#fff', s: ring(46, 33) + ring(21, 0.01) },
  { n: 'Batterie', a: '#ff7a1a', d: '#b84300', on: '#15120e', s: dia(50, 34) + dia(20, .01) },
  { n: 'Clavier', a: '#0aa5ff', d: '#0060ad', on: '#15120e', s: 'M6 8h16v84H6zM30 8h16v54H30zM54 8h16v84H54zM78 8h16v54H78z' },
  { n: 'Guitare', a: '#ff4fa8', d: '#b40f62', on: '#15120e', s: 'M62 2 16 56h26L32 98 84 40H56z' },
  { n: 'Voix', a: '#00b58a', d: '#006b55', on: '#15120e', s: 'M4 34h16v32H4zM30 20h16v60H30zM56 4h16v92H56zM82 26h14v48H82z' },
];
export const INK = '#15120e', PAPER = '#fffdf0', HOT = '#ff2a12', LIME = '#c9f227';
export const FUSE_D = 'M4 40h14v-8h10v8c0-10 44-10 44 0v-8h10v8h14v20H82v8H72v-8c0 10-44 10-44 0v8H18v-8H4zM30 44v12c0 7 40 7 40 0V44c0-7-40-7-40 0zM34 52q8-12 16-2t16-2l1 4q-9 10-17 2t-14 2z', BOOST_D = 'M50 4 92 50H66v18H34V50H8zM34 78h32v16H34z';
export const TOOLS = [
  { k: 'peek', n: 'Écoute', d: 'Tu entends la prochaine carte avant tout le monde, puis tu décides.', s: 'M12 58V48a38 38 0 0 1 76 0v10h4v26H72V52h6v-4a28 28 0 0 0-56 0v4h6v32H8V58z' },
  { k: 'purge', n: 'Purge', d: 'Tu jettes une de tes cartes. Sa voie refroidit.', s: 'M20 22h20V10h20v12h20v12H20zM26 40h48l-5 52H31z' },
  { k: 'larsen', n: 'Larsen', d: 'Quelqu’un d’autre doit révéler une carte, tout de suite.', s: 'M8 38h18L54 12v76L26 62H8zM64 30q18 20 0 40l8 7q26-27 0-54zM82 14q30 36 0 72l7 6q38-42 0-84z' },
] as const;
/** les trois cartes à effet du jeu de base */
export const STOP_D = 'M30 4h40l26 26v40L70 96H30L4 70V30zM33 30v40h12V30zM55 30v40h12V30z', THREE_D = 'M4 26 30 18v62L10 86zM36 10h28v76H36zM70 18l26 8-6 60-20-6z', LIFE_D = 'M50 92C10 62 4 44 4 32 4 8 38 2 50 26 62 2 96 8 96 32c0 12-6 30-46 60zM44 34v11H33v12h11v11h12V57h11V45H56V34z';
