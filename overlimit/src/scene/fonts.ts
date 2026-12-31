/* OVERLIMIT — les écritures des cartes, chargées à la demande et une seule fois */
const F: Record<string, [string, string]> = { 'Unbounded': ['unbounded', '200 900'], 'Hanken Grotesk': ['hanken-grotesk', '100 900'], 'Silkscreen': ['silkscreen', '400'], 'Limelight': ['limelight', '400'], 'Dela Gothic One': ['dela-gothic-one', '400'], 'Rubik Mono One': ['rubik-mono-one', '400'], 'Saira Stencil One': ['saira-stencil-one', '400'] };
const got = new Map<string, Promise<void>>();
export const font = (n: string) => { let p = got.get(n); if (!p) { const [f, w] = F[n]; p = new FontFace(n, `url(${new URL(`fonts/${f}.woff2`, document.baseURI).href})`, { weight: w }).load().then(x => { document.fonts.add(x); }, () => { }); got.set(n, p); } return p; };
