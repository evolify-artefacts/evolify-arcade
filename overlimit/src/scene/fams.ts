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
/** les coups bas, par sorte de carte (base.ts) : signe, couleur, encre posée dessus, mot écrit sur la carte */
export const COUP: Record<number, { s: string; a: string; on: string; l: string }> = {
  13: { s: 'M24 44V32a26 26 0 0 1 52 0v12h10v52H14V44zM38 44h24V32a12 12 0 0 0-24 0zM44 58h12v24H44z', a: '#5b6470', on: '#fff', l: 'MAUDIT' },
  14: { s: 'M50 4C22 4 8 24 8 46c0 14 6 22 16 28v20h14V82h8v12h8V82h8v12h14V74c10-6 16-14 16-28C92 24 78 4 50 4zM32 36a11 11 0 1 0 .01 0zM68 36a11 11 0 1 0 .01 0z', a: '#c01436', on: '#fff', l: 'MALCHANCE' },
  15: { s: 'M22 4C4 32 2 94 50 96 98 94 96 32 78 4L60 13c12 26 14 59-10 59S28 39 40 13z', a: '#12a150', on: '#fff', l: 'CHANCE' },
  16: { s: 'M18 6h24v88H18zM58 6h24v88H58z', a: '#ffb300', on: '#15120e', l: 'DOUBLE' },
  17: { s: 'M50 3l14 30 33 4-24 23 6 33-29-16-29 16 6-33L3 37l33-4z', a: '#f0bd35', on: '#15120e', l: 'VAUT 20' },
  18: { s: 'M8 38h84v24H8z', a: '#3b3340', on: '#fff', l: 'À DONNER' },
  19: { s: 'M8 42h84v16H8zM50 8a11 11 0 1 0 .01 0zM50 70a11 11 0 1 0 .01 0z', a: '#3b3340', on: '#fff', l: 'À DONNER' },
  20: { s: 'M20 2h60v96H20zM43 27v16H28v14h15v16h14V57h15V43H57V27z', a: '#ff8a3c', on: '#15120e', l: 'ENCORE UNE' },
  21: { s: 'M8 18h50V3l38 22-38 22V33H8zM92 67H42V53L4 75l38 22V82h50z', a: '#3fb6ff', on: '#15120e', l: 'ÉCHANGE' },
  22: { s: 'M2 32q24-17 48 0 24-17 48 0 2 42-26 42-14 0-22-16-8 16-22 16Q0 74 2 32zM17 45q13-10 25 5-13 11-25-5zM83 45q-13-10-25 5 13 11 25-5z', a: '#8c5bff', on: '#fff', l: 'VOL' },
  23: { s: 'M39 2h22v36h19L50 72 20 38h19zM6 66h16v16h56V66h16v32H6z', a: '#9db4b0', on: '#15120e', l: 'DÉFAUSSE' },
  24: { s: 'M10 3h36v43H10zM54 3h36v43H54zM10 54h36v43H10zM54 54h36v43H54z', a: '#ffcf1f', on: '#15120e', l: '4 CARTES' },
  25: { s: 'M6 30h88v18H6zM12 54h32v43H12zM56 54h32v43H56zM48 27C28 27 18 5 33 3c10-1 15 14 15 24zM52 27C72 27 82 5 67 3c-10-1-15 14-15 24z', a: '#ff6fb5', on: '#15120e', l: 'CADEAU' },
  26: { s: 'M50 6c18 0 34 11 41 27l9-4-7 32-28-14 11-5C71 29 61 22 50 22 35 22 22 35 22 50s13 28 28 28c11 0 20-6 25-15l15 7C82 85 67 94 50 94 26 94 6 74 6 50S26 6 50 6z', a: '#00c2b2', on: '#15120e', l: 'MANÈGE' },
  27: { s: 'M3 22 39 12l19 70-36 10zM66 10h30v76H74L60 34z', a: '#ffa9c9', on: '#15120e', l: 'DUO' },
  28: { s: 'M50 2 92 16v34c0 26-20 40-42 48C28 90 8 76 8 50V16zM50 17 22 26v24c0 17 12 27 28 33z', a: '#4f8cff', on: '#fff', l: 'BLINDAGE' },
};
