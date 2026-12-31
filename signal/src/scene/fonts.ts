/* SIGNAL — les écritures des cartes, chargées à la demande et une seule fois */
const F: Record<string, [string, string]> = { 'Anybody': ['anybody', '100 900'], 'Limelight': ['limelight', '400'], 'Pixelify Sans': ['pixelify-sans', '400'], 'Reggae One': ['reggae-one', '400'], 'Tilt Neon': ['tilt-neon', '400'], 'Audiowide': ['audiowide', '400'], 'Rye': ['rye', '400'], 'Playfair Display': ['playfair-display', '900'] };
const got = new Map<string, Promise<void>>();
export const font = (n: string) => { let p = got.get(n); if (!p) { const [f, w] = F[n]; p = new FontFace(n, `url(${new URL(`fonts/${f}.woff2`, document.baseURI).href})`, { weight: w, ...(n === 'Anybody' ? { stretch: '50% 150%' } : {}) }).load().then(x => { document.fonts.add(x); }, () => { }); got.set(n, p); } return p; };
