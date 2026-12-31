/* simulation : des milliers de parties entre joueurs automatiques pour régler le paquet, le score cible et le bonus */
import { act, CLASSIC, create, pub, totals, type Cfg } from '../src/engine/rules.ts'; import { think, type Mem } from '../src/engine/bot.ts';
const run = (n: number, cfg: Cfg, games: number) => {
  let turns = 0, rounds = 0, calls = 0, callOk = 0, fulls = 0, fullOk = 0, trios = 0, pts = 0, hid = 0, max = 0, firstWin = 0; const per: number[] = [];
  for (let k = 0; k < games; k++) {
    const S = create(Array.from({ length: n }, (_, i) => ({ id: '' + i, name: 'J' + i, av: '' })), cfg, Math.random); let mem: Mem = {}, t = 0, seen = 0, rd = 0; let f0 = -1;
    for (let guard = 0; guard < 20000 && S.ph !== 'end'; guard++) {
      const P = pub(S); if (S.ph === 'score') { act(S, { k: 'next', p: 0 }, Math.random); mem = {}; continue; } const a = think(P, S.turn, Math.random, mem); if (!a || !act(S, a, Math.random)) throw new Error('bloqué ' + JSON.stringify([a, P]));
      for (const e of S.ev) if (e.n > seen) { seen = e.n; if (e.t === 'turn') { t++; if (f0 < 0) f0 = e.p!; } if (e.t === 'trio') trios++; if (e.t === 'open' || e.t === 'flip' || e.t === 'swap') mem[e.p + ':' + e.i] = e.v!; if (e.t === 'score') { rounds++; rd++; const h = S.hist[S.hist.length - 1]; pts += h.reduce((a, b) => a + b, 0) / n; const ok = S.dbl[S.call] <= 0; if (S.by === 'call') { calls++; hid += S.hid; if (ok) callOk++; } else { fulls++; if (ok) fullOk++; } max = Math.max(max, t); } }
    }
    if (S.ph !== 'end') throw new Error('sans fin'); turns += t; per.push(rd); const T = totals(S.hist, n); if (T[f0] === Math.min(...T)) firstWin++;
  }
  per.sort((a, b) => a - b); const pc = (a: number, b: number) => b ? Math.round(100 * a / b) + ' %' : '-'; return { joueurs: n, 'tours par joueur et manche': +(turns / rounds / n).toFixed(1), manches: per[games >> 1], 'manches max': per[games - 1], 'tours par partie': Math.round(turns / games), 'points par manche': +(pts / rounds).toFixed(1), 'fin annoncée': pc(calls, rounds), 'annonce réussie': pc(callOk, calls), 'grille pleine réussie': pc(fullOk, fulls), 'cartes cachées à l’annonce': +(hid / Math.max(1, calls)).toFixed(1), 'trios par manche et joueur': +(trios / rounds / n).toFixed(2), 'le premier gagne': pc(firstWin, games) };
};
const G = +(process.argv[2] || 400); for (const [name, cfg] of Object.entries({ classique: CLASSIC, lowkey: { ...CLASSIC, out: 'crd', call: true, low: true, target: 80 }, petite: { ...CLASSIC, cols: 3 as const, target: 60 }, suites: { ...CLASSIC, suites: true }, cinq: { ...CLASSIC, cols: 5 as const }, mémoire: { ...CLASSIC, memory: true } })) { console.log('\n' + name); console.table([2, 3, 4, 6, 8].map(n => run(n, cfg, G))); }
