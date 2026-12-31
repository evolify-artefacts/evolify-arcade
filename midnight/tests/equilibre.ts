/* équilibre : SIM=classique,5,16 node outils/test.mjs equilibre (ou SIM=modes) */
import { LOUP } from '../src/engine/loup.ts'; import { bag, CLASSIC, type Cfg } from '../src/engine/rules.ts'; import { alea, partie } from './partie.ts';
const N = 600, run = (n: number, c: Cfg) => { const w: Record<string, number> = { v: 0, s: 0, n: 0, a: 0, 0: 0 }; let moth = 0, nights = 0; for (let i = 0; i < N; i++) { const { win, S } = partie(n, c, alea(i * 977 + n)); w[win]++; if (S.end!.moth) moth++; nights += S.night; } return `village ${(w.v / N * 100).toFixed(0)} %  infiltrés ${(w.s / N * 100).toFixed(0)} %  nuit noire ${(w[0] / N * 100).toFixed(1)}  papillon ${(moth / N * 100).toFixed(0)} %  nuits ${(nights / N).toFixed(1)}`; };
if (process.env.SIM?.startsWith('loup')) { for (let n = 5; n <= 16; n++) console.log(n, bag(LOUP, n).join(''), run(n, LOUP), '| tout', run(n, { ...LOUP, l: 1, c: 1, b: { ...LOUP.b!, w: 1, a: 1, e: 1, o: 1 } }), '| parité', run(n, { ...LOUP, b: { ...LOUP.b!, compte: true } })); process.exit(); }
const [quoi, a, b] = (process.env.SIM || 'tout,5,16').split(',');
if (quoi !== 'modes') for (let n = +a; n <= +b; n++) console.log(n, bag(CLASSIC, n).join(''), run(n, CLASSIC));
if (quoi !== 'classique') for (const n of [4, 5, 6, 7, 8, 10, 12]) console.log('nuit blanche', n, run(n, { ...CLASSIC, one: true }));
if (quoi !== 'classique') for (const n of [8, 12]) console.log('éphéméride', n, run(n, { ...CLASSIC, moons: true }), '\nbrouillard', n, run(n, { ...CLASSIC, show: false }));
