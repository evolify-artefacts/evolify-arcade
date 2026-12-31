/* OVERLIMIT — le jeu de base : les règles d'origine du « sept numéros différents », sans rien y ajouter.
   Des numéros de 0 à 12 (autant d'exemplaires que leur valeur), des bonus, et trois cartes à effet. Un numéro en double fait tout perdre.
   Module pur : il ne connaît que l'état de la partie. Tout ce qui se règle est dans Cfg ; ORIGINE donne les valeurs d'origine. */
import type { Act, Card, Cfg, Pub, State, Tally } from './rules.ts';
type R = () => number;
/** sortes de cartes du jeu de base (à la suite des voies, du Fusible et du Boost) */
export const NUM = 7, PLUS = 8, DBL = 9, STOP = 10, THREE = 11, LIFE = 12;
const B0 = 200, COP = 24;
/** chaque numéro joue d'un des cinq instruments du mur : v % 5 */
export const BNAME = (c: Card) => { const { f, v } = BKIND[bkind(c)]; return f === NUM ? String(v) : f === PLUS ? '+' + v : f === DBL ? '×2' : f === STOP ? 'Stop' : f === THREE ? 'Trois cartes' : 'Seconde chance'; };
/** 0 à 12 : numéros ; 13 à 17 : +2 à +10 ; 18 : ×2 ; 19 : Stop ; 20 : Trois cartes ; 21 : Seconde chance */
export const BKIND: { f: number; v: number }[] = [...Array.from({ length: 13 }, (_, v) => ({ f: NUM, v })), ...[2, 4, 6, 8, 10].map(v => ({ f: PLUS, v })), { f: DBL, v: 2 }, { f: STOP, v: 0 }, { f: THREE, v: 0 }, { f: LIFE, v: 0 }];
export const isBase = (c: Card) => c >= B0, bkind = (c: Card) => (c - B0) / COP | 0, BMAX = B0 + BKIND.length * COP;
export const bcard = (k: number, i = 0): Card => B0 + k * COP + i;
/** combien de cartes de chaque sorte, selon les réglages */
export const bkinds = (c: Cfg): { f: number; v: number; n: number }[] => BKIND.map(({ f, v }) => ({ f, v, n: c.decks * (f === NUM ? (v > c.top ? 0 : v || 1) : f === STOP ? c.stop : f === THREE ? c.three : f === LIFE ? c.life : c.mods ? 1 : 0) }));
export const bdeck = (c: Cfg): Card[] => bkinds(c).flatMap((k, i) => Array.from({ length: k.n }, (_, j) => bcard(i, j)));
/** sum : les numéros ; ×2 ne double qu'eux ; add : les bonus ; la prime des sept s'ajoute à la fin */
export function btally(rack: Card[], c: Cfg): Tally { const nums: number[] = [], n = [0, 0, 0, 0, 0]; let sum = 0, add = 0, mul = 1, fuse = 0; for (const x of rack) { const { f, v } = BKIND[bkind(x)]; if (f === NUM) { nums.push(v); n[v % 5]++; sum += v; } else if (f === PLUS) add += v; else if (f === DBL) mul *= 2; else if (f === LIFE) fuse++; } const lit = nums.length, over = lit >= c.need; return { n, nums, add, sum, hot: 0, lit, boost: 0, fuse, mul, full: false, over, pts: sum * mul + add + (over ? c.prime : 0) }; }

const say = (S: State, e: { t: State['ev'][number]['t']; p: number; q?: number; c?: Card; k?: number }) => { S.ev.push({ n: ++S.n, ...e }); if (S.ev.length > 40) S.ev.shift(); };
const fk = (c: Card) => BKIND[bkind(c)].f;
/** qui peut recevoir cette carte ? une Seconde chance en trop va à quelqu'un qui n'en a pas */
export const targets = (P: Pub | State, p: number, c: Card): number[] => P.ps.map((_, q) => q).filter(q => P.st[q] === 'in' && (fk(c) !== LIFE || (q !== p && !P.racks[q].some(x => fk(x) === LIFE))));
type Tools = { shuffle<T>(a: T[], r: R): T[]; close(S: State): void };
const pull = (S: State, r: R, T: Tools): Card | undefined => { if (!S.deck.length && S.disc.length) { S.deck = T.shuffle(S.disc, r); S.disc = []; say(S, { t: 'mix', p: S.cur }); } return S.deck.pop(); };
/** une carte pour p ; three : pendant un Trois cartes, les effets attendent la fin */
function flip(S: State, p: number, r: R, T: Tools, three: { hold: Card[] } | null, k = 0) {
  const c = pull(S, r, T); if (c === undefined) { S.st[p] = 'safe'; say(S, { t: 'safe', p, k: btally(S.racks[p], S.cfg).pts }); return; } const K = S.racks[p], { f, v } = BKIND[bkind(c)];
  if (f === NUM) {
    if (K.some(x => bkind(x) === v)) { const i = K.findIndex(x => fk(x) === LIFE); if (i >= 0) { S.disc.push(c, K[i]); K.splice(i, 1); say(S, { t: 'fuse', p, c }); } else { const n = btally(K, S.cfg).sum + v; K.push(c); S.st[p] = 'out'; if (S.cfg.pot) S.pot += n; say(S, { t: 'bust', p, c, k: n }); } return; }
    K.push(c); say(S, { t: 'draw', p, c, k }); if (btally(K, S.cfg).over) { say(S, { t: 'over', p, k: btally(K, S.cfg).pts }); S.st = S.st.map(s => s === 'in' ? 'safe' : s); S.flash = true; } return;
  }
  if (f === PLUS || f === DBL || (f === LIFE && !K.some(x => fk(x) === LIFE))) { K.push(c); say(S, { t: 'draw', p, c, k }); return; }
  say(S, { t: 'act', p, c, k: three && f !== LIFE ? 1 : 0 }); if (three && f !== LIFE) three.hold.push(c); else S.todo.push({ t: 'aim', p, c });
}
function apply(S: State, p: number, q: number, c: Card) { const f = fk(c); if (f === LIFE) { S.racks[q].push(c); say(S, { t: 'give', p, q, c }); return; } S.disc.push(c); if (f === STOP) { S.st[q] = 'safe'; say(S, { t: 'stop', p, q, c, k: btally(S.racks[q], S.cfg).pts }); } else { say(S, { t: 'three', p, q, c }); S.todo.push({ t: 'three', p: q, left: 3, hold: [] }); } }
/** déroule tout ce qui ne demande pas de choix, puis rend la main */
function run(S: State, r: R, T: Tools) {
  const N = S.ps.length; for (;;) {
    if (S.flash || (!S.st.includes('in') && !S.todo.some(t => t.t === 'aim'))) { S.disc.push(...floating(S)); S.todo = []; S.flash = false; S.turn = S.cur; T.close(S); return; }
    const t = S.todo[S.todo.length - 1]; if (!t) { let p = S.cur; do p = (p + 1) % N; while (S.st[p] !== 'in'); S.cur = S.turn = p; return; }
    if (t.t === 'aim') { const L = targets(S, t.p, t.c!); if (L.length > 1) { S.turn = t.p; return; } S.todo.pop(); if (L.length) apply(S, t.p, L[0], t.c!); else S.disc.push(t.c!); }
    else if (t.t === 'three') { if (S.st[t.p] !== 'in') { S.todo.pop(); if (S.st[t.p] === 'out') S.disc.push(...t.hold!); else S.todo.push(...t.hold!.reverse().map(c => ({ t: 'aim' as const, p: t.p, c }))); } else if (!t.left) { S.todo.pop(); S.todo.push(...t.hold!.reverse().map(c => ({ t: 'aim' as const, p: t.p, c }))); } else { t.left--; flip(S, t.p, r, T, t as { hold: Card[] }); } }
    else { /* la donne : une carte visible chacun, les effets se règlent au passage */ if (t.left! >= N) { S.todo.pop(); if (S.st.includes('in')) { S.cur = (S.first + N - 1) % N; } continue; } const p = (S.first + t.left!) % N; t.left!++; if (S.st[p] === 'in') { S.cur = p; flip(S, p, r, T, null, 1); } }
  }
}
export function bdeal(S: State, r: R, T: Tools) { if (S.cfg.fresh) { S.deck = T.shuffle(bdeck(S.cfg), r); S.disc = []; } S.cur = S.turn = S.first; S.flash = false; say(S, { t: 'deal', p: S.first }); S.todo = [{ t: 'deal', p: S.first, left: 0 }]; run(S, r, T); }
/** la carte dont il faut choisir la cible, ou null */
export const want = (P: Pub): { p: number; c: Card } | null => P.ph === 'jeu' ? P.aim : null;
export function bcan(P: Pub, a: Act): boolean { const p = a.p; if (P.ph !== 'jeu' || P.turn !== p) return false; if (P.aim) return a.k === 'aim' && P.aim.p === p && targets(P, p, P.aim.c).includes(a.q); if (P.st[p] !== 'in') return false; return a.k === 'go' || (a.k === 'safe' && P.racks[p].length > 0); }
export function bact(S: State, a: Act, r: R, T: Tools) { if (a.k === 'aim') { const t = S.todo.pop()!; apply(S, t.p, a.q, t.c!); } else if (a.k === 'safe') { S.st[a.p] = 'safe'; say(S, { t: 'safe', p: a.p, k: btally(S.racks[a.p], S.cfg).pts }); } else flip(S, a.p, r, T, null); run(S, r, T); return true; }
/** les cartes en l'air : effets à jouer ou mis de côté pendant un Trois cartes */
export const floating = (S: State): Card[] => S.todo.flatMap(t => t.t === 'aim' ? [t.c!] : t.hold || []);
