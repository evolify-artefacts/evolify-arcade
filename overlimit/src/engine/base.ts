/* OVERLIMIT — le jeu de base et ses cartes en plus.
   Le jeu de base suit les règles d'origine du « sept numéros différents » : des numéros de 0 à 12 (autant d'exemplaires que leur valeur), des bonus, trois cartes à effet.
   Un numéro en double fait tout perdre. Les cartes des coups bas (Cfg.x) s'ajoutent au même paquet : sans elles, rien ne change au jeu d'origine.
   Module pur : il ne connaît que l'état de la partie. Tout ce qui se règle est dans Cfg ; ORIGINE donne les valeurs d'origine. */
import type { Act, Card, Cfg, Pub, State, Tally } from './rules.ts';
type R = () => number;
/** sortes de cartes du jeu de base (à la suite des voies, du Fusible et du Boost) */
export const NUM = 7, PLUS = 8, DBL = 9, STOP = 10, THREE = 11, LIFE = 12;
/** coups bas : numéros à pouvoir, cartes moins, cartes à jouer sur quelqu'un */
export const ZERO = 13, BAD = 14, LUCK = 15, TWIN = 16, GOLD = 17, MINUS = 18, HALF = 19, MORE = 20, SWAP = 21, STEAL = 22, DROP = 23, FOUR = 24, GIFT = 25, RING = 26, DUO = 27, SHIELD = 28;
const B0 = 200, COP = 24, GOLDEN = 20;
const NAMES: Record<number, string> = { [STOP]: 'Stop', [THREE]: 'Trois cartes', [LIFE]: 'Seconde chance', [ZERO]: 'Zéro maudit', [BAD]: '7 malchance', [LUCK]: '13 porte-chance', [TWIN]: '5 double', [GOLD]: '1 en or', [HALF]: '÷2', [MORE]: 'Encore une', [SWAP]: 'Échange', [STEAL]: 'Vol', [DROP]: 'Défausse', [FOUR]: 'Quatre cartes', [GIFT]: 'Cadeau piégé', [RING]: 'Manège', [DUO]: 'Duo', [SHIELD]: 'Blindage' };
export const kname = (f: number, v: number) => f === NUM ? String(v) : f === PLUS ? '+' + v : f === DBL ? '×2' : f === MINUS ? '−' + v : NAMES[f];
/** chaque numéro joue d'un des cinq instruments du mur : v % 5 */
export const BNAME = (c: Card) => { const { f, v } = BKIND[bkind(c)]; return kname(f, v); };
/** 0 à 12 : numéros ; 13 à 17 : +2 à +10 ; 18 : ×2 ; 19 : Stop ; 20 : Trois cartes ; 21 : Seconde chance ;
    22 et 23 : le 13 (deux rangs, pour tenir les 26 exemplaires de deux paquets) ; dès 24 : les coups bas, dans l'ordre de Cfg.x */
export const BKIND: { f: number; v: number }[] = [...Array.from({ length: 13 }, (_, v) => ({ f: NUM, v })), ...[2, 4, 6, 8, 10].map(v => ({ f: PLUS, v })), { f: DBL, v: 2 }, { f: STOP, v: 0 }, { f: THREE, v: 0 }, { f: LIFE, v: 0 },
  { f: NUM, v: 13 }, { f: NUM, v: 13 }, { f: ZERO, v: 0 }, { f: BAD, v: 7 }, { f: LUCK, v: 13 }, { f: TWIN, v: 5 }, { f: GOLD, v: 1 }, ...[2, 4, 6, 8, 10].map(v => ({ f: MINUS, v })), { f: HALF, v: 2 }, ...[MORE, SWAP, STEAL, DROP, FOUR, GIFT, RING, DUO, SHIELD].map(f => ({ f, v: 0 }))];
export const X0 = 24, K13 = 22, XN = BKIND.length - X0;
/** exemplaires d'une carte des coups bas dans les réglages ; une seule sorte s'écrit avec un chiffre */
export const xget = (x: string | undefined, f: number, v?: number) => +(x?.[BKIND.findIndex(k => k.f === f && (v === undefined || k.v === v)) - X0] || 0);
export const xset = (x: string | undefined, o: [number, number][]) => { const a = Array.from({ length: XN }, (_, i) => x?.[i] || '0'); for (const [f, n] of o) BKIND.forEach((k, i) => { if (i >= X0 && k.f === f) a[i - X0] = String(n); }); return a.some(c => c !== '0') ? a.join('') : ''; };
/** un numéro, ordinaire ou à pouvoir */
export const isN = (f: number) => f === NUM || (f >= ZERO && f <= GOLD);
/** les cartes qui demandent de toucher une carte, pas une personne */
export const byCard = (f: number) => f === SWAP || f === STEAL || f === DROP || f === GIFT;
export const isBase = (c: Card) => c >= B0, bkind = (c: Card) => (c - B0) / COP | 0, BMAX = B0 + BKIND.length * COP;
export const bcard = (k: number, i = 0): Card => B0 + k * COP + i;
const fk = (c: Card) => BKIND[bkind(c)].f, vk = (c: Card) => BKIND[bkind(c)].v;
/** combien de cartes de chaque sorte, selon les réglages. Un numéro à pouvoir prend la place d'un numéro ordinaire : il y a toujours treize 13, douze 12… un 1 et un 0 */
export const bkinds = (c: Cfg): { f: number; v: number; n: number }[] => {
  const pow = (v: number) => [ZERO, BAD, LUCK, TWIN, GOLD].reduce((a, f) => a + (BKIND.find(k => k.f === f)!.v === v ? Math.min(1, xget(c.x, f)) : 0), 0);
  return BKIND.map(({ f, v }, i) => {
    let n = 0; if (f === NUM) { n = v > c.top ? 0 : c.decks * ((v || 1) - pow(v)); if (i === K13) n = Math.min(COP, n); else if (i === K13 + 1) n = Math.max(0, n - COP); }
    else if (isN(f)) n = v > c.top ? 0 : c.decks * Math.min(1, xget(c.x, f)); else if (i >= X0) n = c.decks * +(c.x?.[i - X0] || 0);
    else n = c.decks * (f === STOP ? c.stop : f === THREE ? c.three : f === LIFE ? c.life : c.mods ? 1 : 0); return { f, v, n };
  });
};
export const bdeck = (c: Cfg): Card[] => bkinds(c).flatMap((k, i) => Array.from({ length: k.n }, (_, j) => bcard(i, j)));
/** sum : les numéros, seuls doublés par ×2 puis coupés par ÷2 ; add : les bonus ; sub : les cartes moins ; la prime des sept s'ajoute à la fin */
export function btally(rack: Card[], c: Cfg): Tally {
  const nums: number[] = [], n = [0, 0, 0, 0, 0]; let sum = 0, add = 0, sub = 0, mul = 1, half = 1, fuse = 0, twin = 0, zero = false, guard = 0;
  for (const x of rack) { const { f, v } = BKIND[bkind(x)]; if (isN(f)) { nums.push(v); n[v % 5]++; sum += f === GOLD ? GOLDEN : v; if (f === TWIN) twin++; if (f === ZERO) zero = true; } else if (f === PLUS) add += v; else if (f === DBL) mul *= 2; else if (f === MINUS) sub += v; else if (f === HALF) half *= 2; else if (f === LIFE) fuse++; else if (f === SHIELD) guard++; }
  const lit = nums.length + twin, over = lit >= c.need, raw = Math.floor(sum * mul / half) + add - sub, pts = zero && !over ? 0 : (c.brut ? raw : Math.max(0, raw)) + (over ? c.prime : 0);
  return { n, nums, add, sub, half, zero, guard, sum, hot: 0, lit, boost: 0, fuse, mul, full: false, over, pts };
}
/** ce numéro ferait-il sauter ce jeu ? le 7 malchance jamais ; un deuxième 13 passe si l'un des deux porte chance */
export const clash = (rack: Card[], f: number, v: number): boolean => { if (!isN(f) || f === BAD) return false; const same = rack.filter(x => isN(fk(x)) && vk(x) === v); return same.length > 0 && !(v === 13 && same.length === 1 && (f === LUCK || fk(same[0]) === LUCK)); };
export const clashes = (rack: Card[], c: Card) => { const { f, v } = BKIND[bkind(c)]; return clash(rack, f, v); };

const say = (S: State, e: { t: State['ev'][number]['t']; p: number; q?: number; c?: Card; d?: Card; k?: number }) => { S.ev.push({ n: ++S.n, ...e }); if (S.ev.length > 40) S.ev.shift(); };
type Vue = Pick<Pub, 'ps' | 'st' | 'racks' | 'cfg'>;
/** encore là : en jeu ou à l'abri. Les coups bas touchent aussi ceux qui se sont arrêtés */
const alive = (P: Vue, q: number) => P.st[q] === 'in' || P.st[q] === 'safe';
/** qui peut recevoir cette carte ? une Seconde chance en trop va à quelqu'un qui n'en a pas */
export const targets = (P: Vue, p: number, c: Card): number[] => { const f = fk(c); return P.ps.map((_, q) => q).filter(q => f < ZERO ? P.st[q] === 'in' && (f !== LIFE || (q !== p && !P.racks[q].some(x => fk(x) === LIFE))) : (alive(P, q) || (f === MINUS && !!P.cfg.brut && P.st[q] === 'out')) && (f !== DUO || q !== p)); };
/** ce coup sur des cartes est-il permis ? c : carte visée, d : deuxième carte d'un Échange, q : qui reçoit un Cadeau */
export function cardOk(P: Vue, p: number, f: number, c: Card, d?: Card, q?: number): boolean {
  const own = (x?: Card) => P.racks.findIndex((r, i) => x !== undefined && alive(P, i) && r.includes(x)), a = own(c); if (a < 0) return false;
  if (f === DROP) return true; if (f === STEAL) return a !== p; if (f === GIFT) return a === p && q !== undefined && q !== p && q >= 0 && q < P.ps.length && alive(P, q); const b = own(d); return f === SWAP && b >= 0 && b !== a;
}
/** reste-t-il au moins un coup à jouer avec cette carte ? */
const playable = (P: Vue, p: number, f: number) => { const has = P.ps.map((_, q) => q).filter(q => alive(P, q) && P.racks[q].length), al = P.ps.filter((_, q) => alive(P, q)).length; return f === DROP ? has.length > 0 : f === STEAL ? has.some(q => q !== p) : f === SWAP ? has.length > 1 : has.includes(p) && al > 1; };
/** le Manège : chacun passe son plus gros numéro à la personne suivante */
export const ring = (racks: Card[][], st: string[]): { c: Card; p: number; q: number }[] => { const L = racks.map((_, p) => p).filter(p => st[p] === 'in' || st[p] === 'safe'); return L.length < 2 ? [] : L.flatMap((p, i) => { const c = racks[p].filter(x => isN(fk(x))).sort((a, b) => vk(b) - vk(a) || a - b)[0]; return c === undefined ? [] : [{ c, p, q: L[(i + 1) % L.length] }]; }); };
type Tools = { shuffle<T>(a: T[], r: R): T[]; close(S: State): void };
const pull = (S: State, r: R, T: Tools): Card | undefined => { if (!S.deck.length && S.disc.length) { S.deck = T.shuffle(S.disc, r); S.disc = []; say(S, { t: 'mix', p: S.cur }); } return S.deck.pop(); };
/** après un numéro de plus : sept, et la manche s'arrête pour tous */
const seven = (S: State, p: number) => { const t = btally(S.racks[p], S.cfg); if (!t.over || S.flash || S.st[p] === 'out') return; say(S, { t: 'over', p, k: t.pts }); S.st = S.st.map(s => s === 'in' ? 'safe' : s); S.flash = true; };
/** le 7 malchance emporte toutes les autres cartes */
const wipe = (S: State, p: number, c: Card) => { const o = S.racks[p].filter(x => x !== c); if (!o.length) return; S.disc.push(...o); S.racks[p] = [c]; say(S, { t: 'wipe', p, c }); };
/** une carte pour p ; three : pendant un Trois cartes, les effets attendent la fin. Faux : plus rien à piocher */
function flip(S: State, p: number, r: R, T: Tools, three: { hold: Card[] } | null, k = 0): boolean {
  const c = pull(S, r, T); if (c === undefined) { if (S.st[p] === 'in') { S.st[p] = 'safe'; say(S, { t: 'safe', p, k: btally(S.racks[p], S.cfg).pts }); } return false; } const K = S.racks[p], { f, v } = BKIND[bkind(c)];
  if (isN(f)) {
    if (clash(K, f, v)) { const i = K.findIndex(x => fk(x) === LIFE); if (i >= 0) { S.disc.push(c, K[i]); K.splice(i, 1); say(S, { t: 'fuse', p, c }); } else { const n = btally(K, S.cfg).sum + v; K.push(c); S.st[p] = 'out'; if (S.cfg.pot) S.pot += n; say(S, { t: 'bust', p, c, k: n }); } return true; }
    K.push(c); say(S, { t: 'draw', p, c, k }); if (f === BAD) wipe(S, p, c); seven(S, p); return true;
  }
  if (f === PLUS || f === DBL || f === SHIELD || (f === LIFE && !K.some(x => fk(x) === LIFE))) { K.push(c); say(S, { t: 'draw', p, c, k }); return true; }
  say(S, { t: 'act', p, c, k: three && f !== LIFE ? 1 : 0 }); if (three && f !== LIFE) three.hold.push(c); else S.todo.push({ t: 'aim', p, c }); return true;
}
/** une carte déjà sur la table arrive chez q : elle peut le faire sauter, même à l'abri */
function take(S: State, q: number, c: Card) {
  const K = S.racks[q], { f, v } = BKIND[bkind(c)]; if (!isN(f) || S.st[q] === 'out') { K.push(c); return; }
  if (clash(K, f, v)) { const i = K.findIndex(x => fk(x) === LIFE); if (i >= 0) { S.disc.push(c, K[i]); K.splice(i, 1); say(S, { t: 'save', p: q, c }); } else { const n = btally(K, S.cfg).sum + v; K.push(c); S.st[q] = 'out'; if (S.cfg.pot) S.pot += n; say(S, { t: 'clash', p: q, c, k: n }); } return; }
  K.push(c); if (f === BAD) wipe(S, q, c); seven(S, q);
}
const hold = (S: State, c: Card) => S.racks.findIndex(r => r.includes(c)), lose = (S: State, c: Card) => { const r = S.racks[hold(S, c)]; r.splice(r.indexOf(c), 1); };
/** un Blindage absorbe le coup de quelqu'un d'autre */
const block = (S: State, p: number, q: number) => { if (p === q) return false; const c = S.racks[q].find(x => fk(x) === SHIELD); if (c === undefined) return false; lose(S, c); S.disc.push(c); say(S, { t: 'block', p: q, q: p, c }); return true; };
function apply(S: State, p: number, q: number, c: Card) {
  const f = fk(c); if (f === LIFE) { S.racks[q].push(c); say(S, { t: 'give', p, q, c }); return; } if (block(S, p, q)) { S.disc.push(c); return; }
  if (f === MINUS || f === HALF) { S.racks[q].push(c); say(S, { t: 'give', p, q, c }); return; }
  S.disc.push(c); if (f === STOP) { S.st[q] = 'safe'; say(S, { t: 'stop', p, q, c, k: btally(S.racks[q], S.cfg).pts }); return; }
  const left = f === THREE ? 3 : f === FOUR ? 4 : 1; say(S, { t: 'three', p, q, c, k: left }); S.todo.push({ t: 'three', p: q, left, hold: [], ...(f === MORE ? { stay: true } : {}) }); if (f === DUO) S.todo.push({ t: 'three', p, left: 1, hold: [] });
}
/** Échange, Vol, Défausse, Cadeau piégé */
function play(S: State, p: number, x: Card, c: Card, d?: Card, q?: number) {
  const f = fk(x), a = hold(S, c); S.disc.push(x); say(S, { t: 'use', p, c: x });
  if (f === DROP) { if (block(S, p, a)) return; lose(S, c); S.disc.push(c); say(S, { t: 'lose', p: a, c }); }
  else if (f === STEAL) { if (block(S, p, a)) return; lose(S, c); say(S, { t: 'move', p: a, q: p, c }); take(S, p, c); }
  else if (f === GIFT) { if (block(S, p, q!)) return; lose(S, c); say(S, { t: 'move', p, q: q!, c }); take(S, q!, c); }
  else { const b = hold(S, d!); if (block(S, p, a) || block(S, p, b)) return; lose(S, c); lose(S, d!); say(S, { t: 'trade', p: a, q: b, c, d }); take(S, b, c); take(S, a, d!); }
}
/** déroule tout ce qui ne demande pas de choix, puis rend la main */
function run(S: State, r: R, T: Tools) {
  const N = S.ps.length, later = (t: State['todo'][number]) => S.todo.push(...t.hold!.reverse().map(c => ({ t: 'aim' as const, p: t.p, c }))); for (;;) {
    if (S.flash || (!S.st.includes('in') && !S.todo.some(t => t.t !== 'deal'))) { S.disc.push(...floating(S)); S.todo = []; S.flash = false; S.turn = S.cur; T.close(S); return; }
    const t = S.todo[S.todo.length - 1]; if (!t) { let p = S.cur; do p = (p + 1) % N; while (S.st[p] !== 'in'); S.cur = S.turn = p; return; }
    if (t.t === 'aim') {
      const f = fk(t.c!); if (f > LIFE && S.st[t.p] === 'out') { S.todo.pop(); S.disc.push(t.c!); continue; }
      if (byCard(f)) { if (playable(S, t.p, f)) { S.turn = t.p; return; } S.todo.pop(); S.disc.push(t.c!); say(S, { t: 'void', p: t.p, c: t.c! }); continue; }
      if (f === RING) { S.todo.pop(); S.disc.push(t.c!); const M = ring(S.racks, S.st); if (!M.length) { say(S, { t: 'void', p: t.p, c: t.c! }); continue; } say(S, { t: 'use', p: t.p, c: t.c! }); say(S, { t: 'ring', p: t.p }); M.forEach(m => lose(S, m.c)); M.forEach(m => take(S, m.q, m.c)); continue; }
      const L = targets(S, t.p, t.c!); if (L.length > 1) { S.turn = t.p; return; } S.todo.pop(); if (L.length) apply(S, t.p, L[0], t.c!); else { S.disc.push(t.c!); if (f > LIFE) say(S, { t: 'void', p: t.p, c: t.c! }); }
    }
    else if (t.t === 'three') {
      if (S.st[t.p] === 'out') { S.todo.pop(); S.disc.push(...t.hold!); }
      else if (!t.left) { S.todo.pop(); if (t.stay && S.st[t.p] === 'in') { S.st[t.p] = 'safe'; say(S, { t: 'safe', p: t.p, k: btally(S.racks[t.p], S.cfg).pts }); } later(t); }
      else { t.left--; if (!flip(S, t.p, r, T, t as { hold: Card[] })) t.left = 0; }
    }
    else { /* la donne : une carte visible chacun, les effets se règlent au passage */ if (t.left! >= N) { S.todo.pop(); if (S.st.includes('in')) { S.cur = (S.first + N - 1) % N; } continue; } const p = (S.first + t.left!) % N; t.left!++; if (S.st[p] === 'in') { S.cur = p; flip(S, p, r, T, null, 1); } }
  }
}
export function bdeal(S: State, r: R, T: Tools) { if (S.cfg.fresh) { S.deck = T.shuffle(bdeck(S.cfg), r); S.disc = []; } S.cur = S.turn = S.first; S.flash = false; say(S, { t: 'deal', p: S.first }); S.todo = [{ t: 'deal', p: S.first, left: 0 }]; run(S, r, T); }
/** le Zéro maudit interdit de s'arrêter */
export const stuck = (rack: Card[]) => rack.some(c => isBase(c) && fk(c) === ZERO);
export function bcan(P: Pub, a: Act): boolean {
  const p = a.p; if (P.ph !== 'jeu' || P.turn !== p) return false;
  if (P.aim) { const f = fk(P.aim.c); return P.aim.p === p && (byCard(f) ? a.k === 'card' && cardOk(P, p, f, a.c, a.d, a.q) : a.k === 'aim' && targets(P, p, P.aim.c).includes(a.q)); }
  return P.st[p] === 'in' && (a.k === 'go' || (a.k === 'safe' && P.racks[p].length > 0 && !stuck(P.racks[p])));
}
export function bact(S: State, a: Act, r: R, T: Tools) { if (a.k === 'aim') { const t = S.todo.pop()!; apply(S, t.p, a.q, t.c!); } else if (a.k === 'card') { const t = S.todo.pop()!; play(S, t.p, t.c!, a.c, a.d, a.q); } else if (a.k === 'safe') { S.st[a.p] = 'safe'; say(S, { t: 'safe', p: a.p, k: btally(S.racks[a.p], S.cfg).pts }); } else flip(S, a.p, r, T, null); run(S, r, T); return true; }
/** les cartes en l'air : effets à jouer ou mis de côté pendant un Trois cartes */
export const floating = (S: State): Card[] => S.todo.flatMap(t => t.t === 'aim' ? [t.c!] : t.hold || []);
