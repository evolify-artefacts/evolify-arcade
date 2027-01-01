/* OVERLIMIT — les règles. Module pur : aucune interface, aucun réseau, aucun hasard caché.
   Cinq voies. Une carte allume sa voie, une deuxième la met dans le rouge et fait monter le multiplicateur, une troisième fait tout sauter. */
import { bact, bcan, bdeal, bdeck, BKIND, bkind, bkinds, btally, clash, floating, isBase } from './base.ts';
export type Card = number;
export const NF = 5, MAXP = 8, FUSE = 5, BOOST = 6;
/** les valeurs de chaque voie : plus une voie rapporte, plus elle est fréquente, donc plus elle est dangereuse */
export const VALS: number[][] = [[1, 1, 2, 2, 3, 3, 4, 4], [2, 2, 3, 3, 3, 4, 4, 4, 5, 5], [3, 3, 3, 4, 4, 4, 5, 5, 5, 6, 6, 6], [4, 4, 4, 5, 5, 5, 5, 6, 6, 6, 6, 7, 7, 7], [5, 5, 5, 5, 6, 6, 6, 6, 7, 7, 7, 7, 8, 8, 8, 8]];
/** le paquet, dans un ordre fixe : le numéro d'une carte suffit à la connaître. f = 5 : Fusible, 6 : Boost */
export const DECK: { f: number; v: number }[] = VALS.flatMap((l, f) => l.map(v => ({ f, v })));
for (let i = 0; i < 4; i++) DECK.push({ f: FUSE, v: 0 }); for (let i = 0; i < 4; i++) DECK.push({ f: BOOST, v: 0 });
/** à partir de six joueurs, on joue avec deux paquets identiques */
export const SIZE = DECK.length, packs = (n: number) => n > 5 ? 2 : 1;
export const fam = (c: Card) => isBase(c) ? BKIND[bkind(c)].f : DECK[c % SIZE].f, val = (c: Card) => isBase(c) ? BKIND[bkind(c)].v : DECK[c % SIZE].v;
/** toutes les cartes différentes, pour compter celles qui sont sorties */
export const KINDS: { f: number; v: number; n: number }[] = []; for (const { f, v } of DECK) { const k = KINDS.find(x => x.f === f && x.v === v); if (k) k.n++; else KINDS.push({ f, v, n: 1 }); }
export const kinds = (cfg: Cfg, n: number) => cfg.base ? bkinds(cfg) : KINDS.map(k => ({ ...k, n: k.f === FUSE && !cfg.fuse ? 0 : k.n * packs(n) }));
export const kind = (c: Card) => { if (isBase(c)) return bkind(c); const { f, v } = DECK[c % SIZE]; return KINDS.findIndex(k => k.f === f && k.v === v); };

export interface Cfg {
  goal: number; /** points à atteindre */ clock: number; /** secondes pour choisir, 0 : sans limite */
  sync: boolean; /** tout le monde choisit en même temps */ fuse: boolean; /** Fusibles dans le paquet */
  blind: boolean; /** pas d'indicateur de danger */ steep: boolean; /** le multiplicateur monte deux fois plus vite */
  cup: boolean; /** tournoi : le dernier sort à chaque manche */ tools: boolean; /** trois atouts par personne et par partie */
  /* ——— le jeu de base ——— */
  base: boolean; /** joue avec les règles d'origine */ need: number; /** numéros différents à réunir */ prime: number; /** points pour les avoir réunis */
  top: number; /** plus grand numéro */ mods: boolean; /** cartes +2 à +10 et ×2 */ stop: number; three: number; life: number; /** cartes à effet dans le paquet */
  decks: number; /** paquets mélangés ensemble */ fresh: boolean; /** remélanger à chaque manche */ nomem: boolean; /** cacher le relevé des cartes sorties */ pot: boolean; /** les points perdus vont au meilleur score */ rounds: number; /** partie en tant de manches, 0 : aux points */
  x: string; /** coups bas : un chiffre par sorte de carte, voir xget dans base.ts ; vide : aucune */ brut: boolean; /** les scores peuvent descendre sous zéro */
}
export const CLASSIC: Cfg = { goal: 500, clock: 0, sync: false, fuse: true, blind: false, steep: false, cup: false, tools: false, base: false, need: 7, prime: 15, top: 12, mods: true, stop: 3, three: 3, life: 3, decks: 1, fresh: false, nomem: false, pot: false, rounds: 0, x: '', brut: false };
/** le jeu de base, sans rien changer : 94 cartes, sept numéros, 200 points */
export const ORIGINE: Cfg = { ...CLASSIC, base: true, goal: 200 };
export const FULL = 25, OVER = 50, OVER_AT = 4, DEAL = 2;
export interface Player { id: string; name: string; av: string; bot?: boolean }
export type Phase = 'jeu' | 'score' | 'fin'; /** en jeu, à l'abri, sauté, éliminé du tournoi */ export type Seat = 'in' | 'safe' | 'out' | 'gone';
/** p : qui agit, q : qui subit, c : carte vue de tous, k : points */
export interface Ev { n: number; t: 'deal' | 'draw' | 'fuse' | 'bust' | 'safe' | 'over' | 'mix' | 'purge' | 'larsen' | 'peek' | 'end' | 'act' | 'stop' | 'three' | 'give' | 'use' | 'move' | 'trade' | 'lose' | 'wipe' | 'clash' | 'save' | 'block' | 'ring' | 'void'; p: number; q?: number; c?: Card; /** deuxième carte d'un échange */ d?: Card; k?: number }
export interface Res { /** qui prend la cagnotte, -1 : personne */ w: number; pot: number; got: number[]; /** éliminé du tournoi */ x: number }
export interface State { sid: string; cfg: Cfg; ps: Player[]; rd: number; ph: Phase; turn: number; first: number; deck: Card[]; disc: Card[]; racks: Card[][]; st: Seat[]; sc: number[]; pot: number; ch: number[]; tl: number[]; peek: { p: number; c: Card } | null; res: Res | null; n: number; ev: Ev[]; /** jeu de base : ce qui reste à dérouler, et à qui est vraiment le tour */ todo: Todo[]; cur: number; flash: boolean }
export interface Todo { t: 'deal' | 'three' | 'aim'; p: number; c?: Card; left?: number; hold?: Card[]; /** s'arrête après ses cartes */ stay?: boolean }
/** ce que tout le monde voit. ds : cartes défaussées, comptées par sorte ; ch : qui a déjà choisi */
export interface Pub { sid: string; cfg: Cfg; ps: Player[]; rd: number; ph: Phase; turn: number; dk: number; ds: number[]; racks: Card[][]; st: Seat[]; sc: number[]; pot: number; ch: number[]; tl: number[]; res: Res | null; n: number; ev: Ev[]; /** jeu de base : cartes en l'air, et choix attendu */ fl: Card[]; aim: { p: number; c: Card } | null }
export type Act = { p: number } & ({ k: 'go' } | { k: 'safe' } | { k: 'peek' } | { k: 'purge'; c: Card } | { k: 'larsen'; q: number } | { k: 'aim'; q: number } | { k: 'card'; c: Card; d?: Card; q?: number });
export const TOOL = { peek: 1, purge: 2, larsen: 4 } as const;
type R = () => number;
export const mod = (a: number, n: number) => ((a % n) + n) % n;
export function shuffle<T>(a: T[], r: R) { for (let i = a.length - 1; i > 0; i--) { const j = r() * (i + 1) | 0;[a[i], a[j]] = [a[j], a[i]]; } return a; }

/* ——— lire un jeu ——— */
export interface Tally { n: number[]; sum: number; hot: number; lit: number; boost: number; fuse: number; mul: number; full: boolean; over: boolean; pts: number; /** jeu de base : les numéros dans l'ordre, et les bonus à ajouter */ nums: number[]; add: number; /** cartes moins, diviseur, Zéro maudit, Blindages */ sub: number; half: number; zero: boolean; guard: number }
export function tally(rack: Card[], cfg?: Cfg): Tally {
  if (cfg?.base) return btally(rack, cfg); const steep = !!cfg?.steep;
  const n = [0, 0, 0, 0, 0]; let sum = 0, boost = 0, fuse = 0; for (const c of rack) { const f = fam(c); if (f === FUSE) fuse++; else if (f === BOOST) boost++; else { n[f]++; sum += val(c); } }
  const hot = n.filter(x => x > 1).length, lit = n.filter(x => x).length, mul = 1 + hot * (steep ? 2 : 1) + boost, full = lit === NF, over = hot >= OVER_AT; return { n, sum, hot, lit, boost, fuse, mul, full, over, pts: sum * mul + (full ? FULL : 0) + (over ? OVER : 0), nums: [], add: 0, sub: 0, half: 1, zero: false, guard: 0 };
}
/** les cartes qui restent dans la pioche, par sorte : tout ce qui n'est ni défaussé ni sur la table */
export function left(P: Pick<Pub, 'ds' | 'racks' | 'ps' | 'cfg' | 'fl'>): number[] { const o = kinds(P.cfg, P.ps.length).map((x, i) => x.n - (P.ds[i] || 0)); for (const r of [...P.racks, P.fl || []]) for (const c of r) o[kind(c)]--; return o; }
/** la chance exacte que la prochaine carte fasse sauter ce jeu ; quand la pioche est vide, c'est la défausse qui y retourne */
export function danger(P: Pub, p: number, shield = true): number { const t = tally(P.racks[p] || [], P.cfg); if (shield && t.fuse) return 0; let L = left(P); if (L.every(x => x <= 0)) L = P.ds; let bad = 0, all = 0; L.forEach((x, i) => { const y = Math.max(0, x), K = P.cfg.base ? BKIND[i] : KINDS[i]; all += y; if (P.cfg.base ? clash(P.racks[p] || [], K.f, K.v) : K.f < NF && t.n[K.f] > 1) bad += y; }); return all ? bad / all : 0; }

/* ——— la partie ——— */
const uid = () => Math.random().toString(36).slice(2, 10);
const say = (S: State, e: Omit<Ev, 'n'>) => { S.ev.push({ n: ++S.n, ...e }); if (S.ev.length > 40) S.ev.shift(); };
export const canCup = (n: number) => n > 2;
export function create(ps: Player[], cfg: Cfg, r: R = Math.random): State {
  const n = ps.length; if (n < 2 || n > MAXP) throw new Error('de 2 à 8 joueurs'); const c = { ...cfg, cup: cfg.cup && canCup(n), ...(cfg.base ? { sync: false, tools: false, fuse: true, steep: false } : {}) };
  const S: State = { sid: uid(), cfg: c, ps: ps.map(p => ({ ...p })), rd: 0, ph: 'jeu', turn: 0, first: r() * n | 0, deck: [], disc: [], racks: ps.map(() => []), st: ps.map(() => 'in'), sc: ps.map(() => 0), pot: 0, ch: ps.map(() => 0), tl: ps.map(() => c.tools ? 7 : 0), peek: null, res: null, n: 0, ev: [], todo: [], cur: 0, flash: false };
  if (c.base) S.deck = bdeck(c); else for (let i = 0; i < SIZE * packs(n); i++) if (c.fuse || fam(i) !== FUSE) S.deck.push(i); shuffle(S.deck, r); deal(S, r); return S;
}
/** ouvre une manche : deux cartes chacun, qui ne peuvent rien faire sauter */
function deal(S: State, r: R) {
  const N = S.ps.length; S.rd++; S.ph = 'jeu'; S.res = null; S.peek = null; S.disc.push(...S.racks.flat()); S.racks = S.ps.map(() => []); S.ch = S.ps.map(() => 0); S.st = S.st.map(x => x === 'gone' ? 'gone' : 'in'); if (S.cfg.base) { while (S.st[S.first] === 'gone') S.first = mod(S.first + 1, N); bdeal(S, r, { shuffle, close }); return; } if (S.deck.length < N * DEAL) mix(S, r);
  while (S.st[S.first] === 'gone') S.first = mod(S.first + 1, N); for (let i = 0; i < DEAL; i++) for (let q = 0; q < N; q++) { const p = mod(S.first + q, N); if (S.st[p] === 'in') S.racks[p].push(S.deck.pop()!); } S.turn = S.first; say(S, { t: 'deal', p: S.first });
}
const mix = (S: State, r: R) => { if (!S.disc.length) return; S.deck = [...shuffle(S.disc, r), ...S.deck]; S.disc = []; say(S, { t: 'mix', p: S.turn }); };
const live = (S: State | Pub) => S.ps.map((_, p) => p).filter(p => S.st[p] === 'in');
function secure(S: State, p: number) { S.st[p] = 'safe'; say(S, { t: 'safe', p, k: tally(S.racks[p], S.cfg).pts }); }
/** révèle une carte pour p */
function draw(S: State, p: number, r: R) {
  if (!S.deck.length) mix(S, r); const c = S.deck.pop(); S.peek = null; if (c === undefined) { secure(S, p); return; } const R = S.racks[p], f = fam(c), t = tally(R); 
  if (f < NF && t.n[f] > 1) { if (t.fuse) { const i = R.findIndex(x => fam(x) === FUSE); S.disc.push(c, R[i]); R.splice(i, 1); say(S, { t: 'fuse', p, c }); } else { R.push(c); S.st[p] = 'out'; const k = t.sum + val(c); S.pot += k; say(S, { t: 'bust', p, c, k }); } return; }
  R.push(c); say(S, { t: 'draw', p, c }); if (tally(R).over) { say(S, { t: 'over', p }); secure(S, p); }
}
/** passe au suivant encore en jeu, ou ferme la manche */
function step(S: State) { const N = S.ps.length, L = live(S); if (!L.length) { close(S); return; } if (S.cfg.sync) { S.ch = S.ps.map(() => 0); S.turn = L[0]; return; } let p = S.turn; do p = mod(p + 1, N); while (S.st[p] !== 'in'); S.turn = p; }
function close(S: State) {
  const got = S.racks.map((r, p) => S.st[p] === 'safe' ? tally(r, S.cfg).pts : S.cfg.brut && S.st[p] === 'out' ? -tally(r, S.cfg).sub : 0), top = Math.max(...got), best = got.map((g, p) => g === top && g > 0 ? p : -1).filter(p => p >= 0), w = best.length === 1 ? best[0] : -1, pot = S.pot; got.forEach((g, p) => { S.sc[p] += g; }); if (w >= 0) { S.sc[w] += pot; S.pot = 0; }
  let x = -1, end = false; if (S.cfg.cup) { const on = S.ps.map((_, p) => p).filter(p => S.st[p] !== 'gone'), k = (p: number) => S.sc[p] * 1000 + got[p], lo = Math.min(...on.map(k)), low = on.filter(p => k(p) === lo); if (low.length === 1) { x = low[0]; S.st[x] = 'gone'; end = on.length === 2; } } else { const m = Math.max(...S.sc); end = (S.cfg.rounds ? S.rd >= S.cfg.rounds : m >= S.cfg.goal) && S.sc.filter(s => s === m).length === 1; }
  S.res = { w, pot, got, x }; S.ph = end ? 'fin' : 'score'; S.ch = S.ps.map(() => 0); say(S, { t: 'end', p: Math.max(0, w) });
}
export function next(S: State, r: R = Math.random): boolean { if (S.ph !== 'score') return false; S.first = mod(S.first + 1, S.ps.length); deal(S, r); return true; }
/** vrai si ce geste est permis ; la même vérification sert à l'écran et chez l'hôte */
export function can(P: Pub, a: Act): boolean {
  if (P.cfg.base) return bcan(P, a); const p = a.p; if (a.k === 'aim' || a.k === 'card' || P.ph !== 'jeu' || P.st[p] !== 'in') return false; if (P.cfg.sync) return (a.k === 'go' || a.k === 'safe') && !P.ch[p]; if (P.turn !== p) return false; if (a.k === 'go' || a.k === 'safe') return true;
  if (!P.cfg.tools || !(P.tl[p] & TOOL[a.k])) return false; if (a.k === 'purge') return P.racks[p].includes(a.c) && fam(a.c) < NF; if (a.k === 'larsen') return a.q !== p && P.st[a.q] === 'in'; return P.dk > 0;
}
export function act(S: State, a: Act, r: R = Math.random): boolean {
  if (!can(pub(S), a)) return false; const p = a.p; if (S.cfg.base) return bact(S, a, r, { shuffle, close });
  if (S.cfg.sync) { S.ch[p] = a.k === 'go' ? 1 : 2; S.n++; const L = live(S); if (L.some(q => !S.ch[q])) return true; const N = S.ps.length, o = Array.from({ length: N }, (_, i) => mod(S.first + i, N)).filter(q => S.st[q] === 'in'); o.filter(q => S.ch[q] === 2).forEach(q => secure(S, q)); o.filter(q => S.ch[q] === 1).forEach(q => draw(S, q, r)); step(S); return true; }
  switch (a.k) {
    case 'go': draw(S, p, r); step(S); break; case 'safe': S.peek = null; secure(S, p); step(S); break;
    case 'peek': S.tl[p] &= ~TOOL.peek; S.peek = { p, c: S.deck[S.deck.length - 1] }; say(S, { t: 'peek', p }); break;
    case 'purge': S.tl[p] &= ~TOOL.purge; S.racks[p] = S.racks[p].filter(c => c !== a.c); S.disc.push(a.c); say(S, { t: 'purge', p, c: a.c }); break;
    case 'larsen': S.tl[p] &= ~TOOL.larsen; say(S, { t: 'larsen', p, q: a.q }); draw(S, a.q, r); if (S.st[p] !== 'in') step(S); break;
  } return true;
}
export function pub(S: State, ev = 40): Pub { const ds = (S.cfg.base ? BKIND : KINDS).map(() => 0), w = S.todo?.[S.todo.length - 1]; for (const c of S.disc) ds[kind(c)]++; return { sid: S.sid, cfg: S.cfg, ps: S.ps, rd: S.rd, ph: S.ph, turn: S.turn, dk: S.deck.length, ds, racks: S.racks.map(x => [...x]), st: [...S.st], sc: [...S.sc], pot: S.pot, ch: S.ch.map(x => x ? 1 : 0), tl: [...S.tl], res: S.res, n: S.n, ev: S.ev.slice(-ev), fl: S.todo ? floating(S) : [], aim: S.ph === 'jeu' && w?.t === 'aim' ? { p: w.p, c: w.c! } : null }; }
/** classement : les points, et en tournoi l'ordre de sortie d'abord */
export const ranking = (P: Pub): { p: number; s: number }[] => P.ps.map((_, p) => ({ p, s: P.sc[p] })).sort((a, b) => P.cfg.cup ? (+(P.st[a.p] === 'gone') - +(P.st[b.p] === 'gone') || b.s - a.s) : b.s - a.s);
