/* ce que chaque carte change à l'équilibre : CARTES=r,k,GI N=10 node outils/test.mjs cartes */
import { EXTRA, LOUP, LOUPS_X } from '../src/engine/loup.ts'; import { alea, partie } from './partie.ts';
const perso = process.env.PERSO === '1', L = process.env.CARTES?.split(',') || ['', ...EXTRA, ...LOUPS_X];
for (const n of (process.env.N || '10').split(',').map(Number)) for (const x of L) { const w: Record<string, number> = {}; for (let i = 0; i < 300; i++) { const { win } = partie(n, { ...LOUP, ...(perso ? { l: 1, c: 0 } : {}), b: { ...LOUP.b!, ...(perso ? { w: 1, a: 0, e: 0 } : {}), x } }, alea(i * 977 + n)); w[win] = (w[win] || 0) + 1; } console.log(n, (x || '—').padEnd(10), Object.entries(w).sort((a, b) => b[1] - a[1]).map(([k, v]) => `${k} ${Math.round(v / 3)} %`).join('  ')); }
