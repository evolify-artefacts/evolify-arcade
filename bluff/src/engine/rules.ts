/* BLUFF — les règles. Ni écran, ni réseau, ni animation : les dés sont tirés ici, avant que quoi que ce soit ne bouge à l'écran.
   Règle suivie : le Perudo traditionnel (dudo, jokers, palifico, calza en option). Voir README pour les sources et les choix. */
export interface Player { id: string; name: string; bot?: boolean; /** apparence du gobelet et des dés */ ch: string; co: string; ma: string; de: string }
export interface Cfg {
  /** dés de départ, 1 à 6 */ d: number; /** les 1 sont des jokers */ jok: boolean; /** on peut ouvrir une manche avec des jokers */ jopen: boolean;
  /** manche spéciale de qui tombe à un dé. 0 : non ; 1 : la valeur ne change plus ; 2 : sauf pour qui n'a qu'un dé */ pal: number; /** « Pile ! », l'annonce est exacte. 0 : non ; 1 : tout le monde ; 2 : seulement à son tour */ calza: number;
  /** « Menteur ! » même hors de son tour */ any: boolean;
  /** en montant le nombre, la valeur peut redescendre */ free: boolean; /** on perd 0 : un dé ; 1 : autant de dés que l'écart ; 2 : deux dés */ loss: number; /** qui ouvre la suite. 0 : qui vient de perdre ; 1 : chacun à son tour ; 2 : qui a eu raison */ first: number; /** 0 : jusqu'au dernier en jeu ; sinon nombre de manches, sans élimination */ rounds: number;
  /** secondes par tour, 0 : libre */ clock: number; /** les annonces se font à voix haute, pas à l'écran */ oral: boolean;
}
/** le jeu de base : le Perudo sans rien d'ajouté */
export const CLASSIC: Cfg = { d: 5, jok: true, jopen: false, pal: 1, calza: 0, any: false, free: false, loss: 0, first: 0, rounds: 0, clock: 0, oral: false };
/** relit une configuration venue du stockage ou du réseau */
export const norm = (c: any): Cfg => { const o = { ...CLASSIC, ...c }, i = (x: unknown, a: number, b: number, d: number) => { const n = Math.round(Number(x)); return Number.isFinite(n) ? Math.max(a, Math.min(b, n)) : d; }; return { d: i(o.d, 1, 6, 5), jok: !!o.jok, jopen: !!o.jopen, pal: i(o.pal, 0, 2, 1), calza: i(o.calza, 0, 2, 0), any: !!o.any, free: !!o.free, loss: i(c?.loss ?? +!!c?.gap, 0, 2, 0), first: i(o.first, 0, 2, 0), rounds: i(o.rounds, 0, 50, 0), clock: i(o.clock, 0, 300, 0), oral: !!o.oral }; };
export const MIN = 2, MAX = 8;
export interface Bid { p: number; q: number; v: number }
/** jeu : on annonce ; juge : dés découverts, la table dit qui perd (à voix haute) ; bilan : résultat ; fin */
export type Phase = 'jeu' | 'juge' | 'bilan' | 'fin';
export interface Res { k: 'dudo' | 'calza' | 'oral'; by: number; bid: Bid | null; /** dés qui comptent */ n: number; lose: number; gain: number; /** combien de dés */ d: number; out: number[] }
export interface State {
  sid: string; n: number; cfg: Cfg; ps: Player[]; rd: number; ph: Phase; /** dés de chacun */ left: number[]; /** dés perdus en tout, pour le format en manches */ pts: number[];
  hand: number[][]; turn: number; bids: Bid[]; /** qui ouvre une manche palifico, -1 sinon */ pal: number; paled: boolean[]; res: Res | null; /** ordre des éliminations */ gone: number[]; /** qui ouvrira la suite */ open: number;
}
/** ce que tout le monde peut voir : jamais les dés tant qu'ils sont cachés */
export interface Pub extends Omit<State, 'hand'> { hands: number[][] | null }
export type Act = { k: 'bid'; p: number; q: number; v: number } | { k: 'dudo' | 'calza'; p: number; /** nombre d'annonces au moment du geste */ b: number } | { k: 'lift'; p: number } | { k: 'lose' | 'gain'; p: number; q: number };

/** un dé juste : hasard du système, sans biais de modulo, sans lien avec ce qu'on voit à l'écran */
export const die = (): number => { const b = new Uint8Array(1); do crypto.getRandomValues(b); while (b[0] >= 252); return b[0] % 6 + 1; };
export const sum = (l: number[]) => l.reduce((a, b) => a + b, 0);
export const total = (P: { left: number[] }) => sum(P.left);
export const alive = (P: { left: number[] }, p: number) => P.left[p] > 0;
export const living = (P: { left: number[] }) => P.left.filter(x => x > 0).length;
export const after = (P: { left: number[] }, p: number) => { const n = P.left.length; for (let i = 1; i <= n; i++) if (P.left[(p + i) % n] > 0) return (p + i) % n; return p; };
export const last = (P: { bids: Bid[] }): Bid | null => P.bids[P.bids.length - 1] || null;
/** les jokers comptent-ils dans cette manche ? */
export const wild = (P: { cfg: Cfg; pal: number }) => P.cfg.jok && P.pal < 0;
export const counts = (P: { cfg: Cfg; pal: number }, d: number, v: number) => d === v || (d === 1 && wild(P));
export const count = (P: { cfg: Cfg; pal: number }, hands: number[][], v: number) => sum(hands.map(h => h.filter(d => counts(P, d, v)).length));

/** le plus petit nombre annonçable pour une valeur ; 0 : cette valeur est interdite */
export function least(P: Pick<Pub, 'cfg' | 'pal' | 'bids' | 'left' | 'turn'>, v: number): number {
  const b = last(P), T = total(P), w = wild(P), ok = (q: number) => q <= T ? q : 0;
  if (!b) return w && v === 1 && !P.cfg.jopen ? 0 : 1;
  if (P.pal >= 0 && !(P.cfg.pal === 2 && P.left[P.turn] === 1)) return v === b.v ? ok(b.q + 1) : 0;
  if (w && b.v === 1) return ok(v === 1 ? b.q + 1 : 2 * b.q + 1);
  if (w && v === 1) return ok(Math.ceil(b.q / 2));
  return v > b.v ? ok(b.q) : v === b.v || P.cfg.free ? ok(b.q + 1) : 0;
}
export const canBid = (P: Pub | State, q: number, v: number) => { const m = v >= 1 && v <= 6 ? least(P, v) : 0; return m > 0 && Number.isInteger(q) && q >= m && q <= total(P); };
export const canRaise = (P: Pub | State) => [1, 2, 3, 4, 5, 6].some(v => least(P, v) > 0);
export function can(P: Pub | State, a: Act): boolean {
  const p = a.p; if (!(p >= 0 && p < P.ps.length) || !alive(P, p)) return false; const b = last(P), o = P.cfg.oral;
  if (a.k === 'lose' || a.k === 'gain') return P.ph === 'juge' && a.q >= 0 && a.q < P.ps.length && alive(P, a.q) && (a.k === 'lose' || P.left[a.q] < P.cfg.d);
  if (P.ph !== 'jeu') return false; if (a.k === 'lift') return o; if (o) return false;
  if (a.k === 'bid') return P.turn === p && canBid(P, a.q, a.v);
  if (!b || (a as { b: number }).b !== P.bids.length) return false; return b.p !== p && (P.turn === p ? a.k === 'dudo' || P.cfg.calza > 0 : a.k === 'dudo' ? P.cfg.any : P.cfg.calza === 1);
}
const roll = (S: State, r: () => number) => { S.hand = S.left.map(n => Array.from({ length: n }, r)); S.bids = []; S.res = null; S.ph = 'jeu'; S.turn = S.open; };
export function create(ps: Player[], cfg: Cfg, r: () => number = die, first = Math.floor(Math.random() * ps.length)): State {
  const n = ps.length, z = () => ps.map(() => 0), S: State = { sid: Math.random().toString(36).slice(2, 10), n: 1, cfg: { ...cfg, oral: cfg.oral && !ps.some(p => p.bot) }, ps: ps.map(p => ({ ...p })), rd: 1, ph: 'jeu', left: ps.map(() => cfg.d), pts: z(), hand: [], turn: 0, bids: [], pal: -1, paled: ps.map(() => false), res: null, gone: [], open: first % n }; roll(S, r); return S;
}
export function act(S: State, a: Act): boolean {
  if (!can(S, a)) return false; S.n++;
  if (a.k === 'bid') { S.bids.push({ p: a.p, q: a.q, v: a.v }); S.turn = after(S, a.p); return true; }
  if (a.k === 'lift') { S.ph = 'juge'; S.res = { k: 'oral', by: a.p, bid: null, n: 0, lose: -1, gain: -1, d: 1, out: [] }; return true; }
  if (a.k === 'lose' || a.k === 'gain') { S.res = { ...S.res!, lose: a.k === 'lose' ? a.q : -1, gain: a.k === 'gain' ? a.q : -1 }; settle(S); return true; }
  const b = last(S)!, n = count(S, S.hand, b.v), off = Math.abs(n - b.q); let lose = -1, gain = -1;
  if (a.k === 'dudo') lose = n >= b.q ? a.p : b.p; else if (off) lose = a.p; else gain = a.p;
  S.res = { k: a.k, by: a.p, bid: b, n, lose, gain, d: lose < 0 ? 1 : S.cfg.loss === 1 ? Math.max(1, off) : S.cfg.loss === 2 ? 2 : 1, out: [] }; settle(S); return true;
}
/** applique le résultat ; les dés découverts restent visibles jusqu'à la manche suivante */
function settle(S: State) {
  const R = S.res!, pts = S.cfg.rounds > 0; S.ph = 'bilan'; S.open = S.cfg.first === 1 ? after(S, S.bids[0]?.p ?? S.open) : S.cfg.first === 2 && R.bid && R.k === 'dudo' ? (R.lose === R.by ? R.bid.p : R.by) : R.k === 'calza' ? R.by : R.lose >= 0 ? R.lose : R.gain;
  if (R.lose >= 0) { const p = R.lose; if (!pts) R.d = Math.min(R.d, S.left[p]); S.pts[p] += R.d; }
  else if (pts) { R.d = 1; S.pts[R.gain] -= 1; } else R.d = Math.min(1, S.cfg.d - S.left[R.gain]);
  if (!pts && R.lose >= 0 && S.left[R.lose] === R.d) R.out = [R.lose];
  if (pts ? S.rd >= S.cfg.rounds : living(S) - R.out.length < 2) { collect(S); S.ph = 'fin'; }
}
/** retire ou rend les dés */
function collect(S: State) { const R = S.res!; if (S.cfg.rounds > 0) return; if (R.lose >= 0) S.left[R.lose] -= R.d; else S.left[R.gain] += R.d; for (const p of R.out) S.gone.push(p); }
export function next(S: State, r: () => number = die): boolean {
  if (S.ph !== 'bilan') return false; const R = S.res!; collect(S); S.pal = -1; const p = R.lose;
  if (S.cfg.pal && !S.cfg.rounds && p >= 0 && S.left[p] === 1 && !S.paled[p]) { S.paled[p] = true; S.pal = p; S.open = p; }
  if (!alive(S, S.open)) S.open = after(S, S.open); S.rd++; S.n++; roll(S, r); return true;
}
/** une personne quitte la partie : ses dés sortent, la manche recommence sans elle */
export function leave(S: State, p: number, r: () => number = die): boolean {
  if (S.ph === 'fin' || !alive(S, p)) return false; if (S.ph === 'bilan') { const out = S.res!.out.includes(p); collect(S); if (!out && alive(S, p)) { S.left[p] = 0; S.gone.push(p); } } else { S.left[p] = 0; S.gone.push(p); }
  S.pal = -1; S.n++; if (living(S) < 2) { S.hand = S.left.map(() => []); S.res = null; S.ph = 'fin'; return true; } if (!alive(S, S.open)) S.open = after(S, S.open); S.rd++; roll(S, r); return true;
}
export const pub = (S: State): Pub => { const { hand, ...o } = S; return { ...o, ps: S.ps.map(p => ({ ...p })), left: [...S.left], pts: [...S.pts], bids: S.bids.map(b => ({ ...b })), gone: [...S.gone], paled: [...S.paled], hands: S.ph === 'jeu' || !hand.length ? null : hand.map(h => [...h]) }; };
/** classement final : r, rang ; ex æquo possibles en manches */
export function ranking(P: Pub): { p: number; r: number }[] {
  const L = P.ps.map((_, p) => p), key = (p: number) => P.cfg.rounds ? P.pts[p] : alive(P, p) ? 0 : P.gone.length - P.gone.indexOf(p); L.sort((a, b) => key(a) - key(b) || a - b);
  let r = 0; return L.map((p, i) => { if (!i || key(p) !== key(L[i - 1])) r = i + 1; return { p, r }; });
}
/** chance qu'au moins q dés sur n montrent une valeur de probabilité x */
export function atLeast(n: number, q: number, x: number): number { if (q <= 0) return 1; if (q > n) return 0; let s = 0; for (let k = q; k <= n; k++) s += pmf(n, k, x); return Math.min(1, s); }
export function pmf(n: number, k: number, x: number): number { if (k < 0 || k > n) return 0; let c = 1; for (let i = 0; i < k; i++) c = c * (n - i) / (i + 1); return c * x ** k * (1 - x) ** (n - k); }
/** chance qu'une annonce soit vraie, vue d'une main donnée (vide : vue de personne) */
export function odds(P: Pub, hand: number[], q: number, v: number): number { return atLeast(total(P) - hand.length, q - hand.filter(d => counts(P, d, v)).length, v !== 1 && wild(P) ? 1 / 3 : 1 / 6); }
