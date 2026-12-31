/* SHÉRIF — les règles, sans écran ni réseau.
   Chacun a des jetons : des chapeaux, et une balle. On les pose face cachée, on parie combien on peut en retourner sans tomber sur une balle.
   L'hôte garde l'état complet (State). Les autres ne reçoivent que Pub, où un jeton caché n'est jamais qu'un nombre. */
export const CHAPEAU = 1, BALLE = 2, DORE = 3, CHANCE = 4;
/** 1 chapeau, 2 balle, 3 chapeau d'or (compte double), 4 chapeau de secours (dernière chance, connu de tous) */
export type V = 1 | 2 | 3 | 4;
export interface Cfg {
  /** autour de la table : 3 à 6 comme l’original, ou 2 à 8 */ grand: boolean;
  /** étoiles à gagner */ stars: number;
  /** chapeaux au départ */ chap: number;
  /** balles au départ */ balle: number;
  /** touché chez un autre : 0 il pioche à l'aveugle, 1 le hasard, 2 je choisis */ loss: number;
  /** touché par sa propre balle : 0 je choisis, 1 le hasard */ self: number;
  /** dernière chance : un chapeau de secours offert à qui n'a plus qu'un jeton */ last: boolean;
  /** qui commence la manche suivante : 0 le parieur, 1 chacun son tour, 2 le hasard */ first: number;
  /** secondes par tour, 0 : libre */ clock: number;
  /** revoir ses propres jetons posés */ see: boolean;
  /** tout ouvrir à la fin de la manche */ show: boolean;
  /** personne n'est éliminé : on garde toujours au moins un chapeau et une balle */ safe: boolean;
  /** ajout : un chapeau d'or par personne */ dore: boolean;
  /** ajout : une longue-vue par personne et par partie */ spy: boolean;
  /** ajout : deux équipes */ teams: boolean;
}
export const CLASSIC: Cfg = { stars: 2, chap: 3, balle: 1, loss: 0, self: 0, last: false, first: 0, clock: 0, see: true, show: false, safe: false, dore: false, spy: false, teams: false, grand: false };
export const MIN = 2, MAX = 8;
/** combien on peut être : de 3 à 6 dans le jeu d'origine, de 2 à 8 à la grande table */
export const room = (c: Cfg): [number, number] => c.grand ? [MIN, MAX] : [3, 6], fits = (c: Cfg, n: number) => n >= room(c)[0] && n <= room(c)[1];
export interface Player { id: string; name: string; /** personnage */ an: string; /** couleur */ co: string; /** chapeau */ ac: string; /** jeton */ al: string; /** balle */ gu: string; bot?: boolean }
export type Phase = 'pose' | 'tour' | 'mise' | 'leve' | 'perte' | 'nomme' | 'bilan' | 'fin';
export interface Bid { p: number; q: number }
export interface Lift { q: number; v: V }
/** l'issue d'une manche : by le parieur, w celui à qui était la balle (-1 : aucune), out : le parieur est éliminé ; nul : la manche s'est arrêtée (départ) */
export interface Res { ok: boolean; by: number; w: number; lost: boolean; out: boolean; nul: boolean }
interface Common { sid: string; n: number; cfg: Cfg; ps: Player[]; rd: number; ph: Phase; turn: number; first: number; stars: number[]; bids: Bid[]; /** a passé */ off: boolean[]; by: number; need: number; got: number; lifts: Lift[]; res: Res | null; /** 0 pas encore, 1 en cours, 2 servie */ lc: number[]; /** longue-vue déjà servie */ spied: boolean[]; /** dernier coup d'œil : qui, chez qui */ peek: { p: number; q: number } | null; /** ordre des éliminations */ gone: number[] }
export interface State extends Common { own: V[][]; stack: V[][]; /** ce que chacun vient de perdre, pour lui seul */ lostv: number[]; /** ce que chacun a vu à la longue-vue : [chez qui, rang, valeur] */ seen: ([number, number, number] | null)[] }
export interface Pub extends Common { /** jetons possédées */ c: number[]; /** jetons posés */ s: number[]; /** rang du chapeau de secours dans la pile, ou -1 */ cp: number[]; open: V[][] | null }
export type Act = { k: 'put'; p: number; v: number } | { k: 'bid'; p: number; q: number } | { k: 'pass'; p: number; b: number } | { k: 'spy'; p: number; q: number } | { k: 'lift'; p: number; q: number; i: number } | { k: 'draw'; p: number; i: number } | { k: 'drop'; p: number; v: number } | { k: 'name'; p: number; q: number };
export type Rnd = (n: number) => number;
/** un entier de 0 à n-1, sans biais */
export const die: Rnd = n => { const m = Math.floor(4294967296 / n) * n, a = new Uint32Array(1); do crypto.getRandomValues(a); while (a[0] >= m); return a[0] % n; };
const int = (x: unknown, a: number, b: number, d: number) => Number.isFinite(x) ? Math.max(a, Math.min(b, Math.round(x as number))) : d;
export const norm = (c: any): Cfg => { const o = CLASSIC; return { stars: int(c?.stars, 1, 5, o.stars), chap: int(c?.chap, 2, 5, o.chap), balle: int(c?.balle, 1, 2, o.balle), loss: int(c?.loss, 0, 2, 0), self: int(c?.self, 0, 1, 0), last: !!c?.last && !c?.safe, first: int(c?.first, 0, 2, 0), clock: int(c?.clock, 0, 120, 0), see: c?.see === undefined ? true : !!c.see, show: !!c?.show, safe: !!c?.safe, dore: !!c?.dore, spy: !!c?.spy, teams: !!c?.teams, grand: !!c?.grand }; };
/** les équipes demandent un nombre pair, à partir de quatre */
export const canTeams = (n: number) => n >= 4 && n % 2 === 0;
export const team = (p: number) => p % 2;
export const start = (c: Cfg): V[] => [...Array(c.chap).fill(CHAPEAU).map((v, i) => c.dore && i === 0 ? DORE : v), ...Array(c.balle).fill(BALLE)] as V[];
export const worth = (v: V) => v === BALLE ? 0 : v === DORE ? 2 : 1;
type Any = State | Pub;
const isS = (P: Any): P is State => 'own' in P;
export const count = (P: Any, p: number) => isS(P) ? P.own[p].length : P.c[p];
export const laid = (P: Any, p: number) => isS(P) ? P.stack[p].length : P.s[p];
export const alive = (P: Any, p: number) => count(P, p) > 0;
export const total = (P: Any) => P.ps.reduce((a, _, i) => a + laid(P, i), 0);
export const top = (P: { bids: Bid[] }): Bid | null => P.bids[P.bids.length - 1] || null;
/** combien d'jetons de q sont déjà ouvertes */
export const opened = (P: Any, q: number) => P.lifts.filter(l => l.q === q).length;
export const closed = (P: Any, q: number) => laid(P, q) - opened(P, q);
/** les étoiles d'une équipe, ou d'une personne */
export const score = (P: Any, p: number) => P.cfg.teams ? P.stars.reduce((a, x, i) => a + (team(i) === team(p) ? x : 0), 0) : P.stars[p];
const nextAlive = (P: Any, p: number, ok: (q: number) => boolean = () => true) => { for (let i = 1; i <= P.ps.length; i++) { const q = (p + i) % P.ps.length; if (alive(P, q) && ok(q)) return q; } return p; };
export const handOf = (S: State, p: number): V[] => { const h = [...S.own[p]]; for (const v of S.stack[p]) h.splice(h.indexOf(v), 1); return h.sort((a, b) => (a === BALLE ? 9 : a) - (b === BALLE ? 9 : b)); };
const left = (P: Any, p: number) => count(P, p) - laid(P, p);

export function create(ps: Player[], cfg: Cfg, r: Rnd = die, first?: number): State {
  const n = ps.length, c = norm(cfg), z = <T,>(v: T) => ps.map(() => v); if (!canTeams(n)) c.teams = false;
  const S: State = { sid: Array.from({ length: 8 }, () => 'abcdefghijkmnpqrstuvwxyz'[r(24)]).join(''), n: 0, cfg: c, ps: ps.map(p => ({ ...p })), rd: 0, ph: 'pose', turn: 0, first: first ?? r(n), stars: z(0), bids: [], off: z(false), by: -1, need: 0, got: 0, lifts: [], res: null, lc: z(0), spied: z(false), peek: null, gone: [], own: ps.map(() => start(c)), stack: ps.map(() => []), lostv: z(0), seen: z(null) };
  round(S); return S;
}
function round(S: State) {
  S.rd++; S.ph = 'pose'; S.stack = S.ps.map(() => []); S.bids = []; S.off = S.ps.map(() => false); S.by = -1; S.need = S.got = 0; S.lifts = []; S.res = null; S.peek = null; S.turn = S.first; S.lostv = S.ps.map(() => 0); S.seen = S.ps.map(() => null);
  if (S.cfg.last) S.own.forEach((o, p) => { if (o.length === 1 && !S.lc[p]) { S.lc[p] = 1; o.push(CHANCE); } });
}
/** sans élimination, on ne perd ni son dernier chapeau ni sa dernière balle */
export const spare = (o: V[], v: V) => o.filter(x => (x === BALLE) === (v === BALLE)).length > 1;
/** ce coup est-il permis ? lit seulement ce qui est public, sauf la valeur posée, vérifiée chez l'hôte */
export function can(P: Any, a: Act): boolean {
  const N = P.ps.length, ok = (q: number) => Number.isInteger(q) && q >= 0 && q < N; if (!ok(a.p)) return false; const has = (v: number, l: V[]) => l.includes(v as V);
  switch (a.k) {
    case 'put': return alive(P, a.p) && (P.ph === 'pose' ? !laid(P, a.p) : P.ph === 'tour' && P.turn === a.p && left(P, a.p) > 0) && (!isS(P) || has(a.v, handOf(P, a.p)));
    case 'bid': return (P.ph === 'tour' || P.ph === 'mise') && P.turn === a.p && Number.isInteger(a.q) && a.q > (top(P)?.q || 0) && a.q <= total(P);
    case 'pass': return P.ph === 'mise' && P.turn === a.p && a.b === P.bids.length;
    case 'spy': return P.cfg.spy && P.ph === 'tour' && P.turn === a.p && !P.spied[a.p] && ok(a.q) && a.q !== a.p && laid(P, a.q) > 0;
    case 'lift': return P.ph === 'leve' && P.by === a.p && ok(a.q) && a.i === P.lifts.length && closed(P, a.q) > 0 && /* sa propre pile d'abord, en entier */ (a.q === a.p || closed(P, a.p) === 0);
    case 'draw': return P.ph === 'perte' && P.turn === a.p && P.turn !== P.by && Number.isInteger(a.i) && a.i >= 0 && a.i < count(P, P.by);
    case 'drop': return P.ph === 'perte' && P.turn === a.p && P.turn === P.by && (!isS(P) || (has(a.v, P.own[a.p]) && (!P.cfg.safe || spare(P.own[a.p], a.v as V))));
    case 'name': return P.ph === 'nomme' && P.turn === a.p && ok(a.q) && a.q !== a.p && alive(P, a.q);
  }
}
export function act(S: State, a: Act, r: Rnd = die): boolean {
  if (!can(S, a)) return false; S.n++; const p = a.p;
  switch (a.k) {
    case 'put': S.stack[p].push(a.v as V); if (S.ph === 'pose') { if (S.ps.every((_, i) => !alive(S, i) || S.stack[i].length)) { S.ph = 'tour'; S.turn = S.first; } } else S.turn = nextAlive(S, p); break;
    case 'spy': { const k = S.stack[a.q]; S.spied[p] = true; S.peek = { p, q: a.q }; S.seen[p] = [a.q, k.length - 1, k[k.length - 1]]; S.turn = nextAlive(S, p); break; }
    case 'bid': S.ph = 'mise'; S.bids.push({ p, q: a.q }); if (a.q === total(S)) dare(S); else after(S, p); break;
    case 'pass': S.off[p] = true; after(S, p); break;
    case 'lift': open(S, a.q, r); break;
    case 'draw': case 'drop': { const b = S.by, o = S.own[b], i = a.k === 'drop' ? o.indexOf(a.v as V) : /* le tas est mélangé : le rang choisi ne dit rien */ r(o.length); take(S, i, r); break; }
    case 'name': S.first = a.q; S.ph = 'bilan'; break;
  }
  return true;
}
const after = (S: State, p: number) => { const l = S.ps.filter((_, i) => alive(S, i) && !S.off[i]); if (l.length <= 1) dare(S); else S.turn = nextAlive(S, p, q => !S.off[q]); };
/** plus personne ne surenchérit : le parieur retourne, jeton par jeton */
function dare(S: State) { const b = top(S)!; S.by = b.p; S.turn = b.p; S.need = b.q; S.ph = 'leve'; }
function open(S: State, q: number, r: Rnd) {
  const v = S.stack[q][closed(S, q) - 1]; S.lifts.push({ q, v }); S.got += worth(v);
  if (v === BALLE) return touche(S, q, r);
  if (S.got >= S.need) { S.stars[S.by]++; S.res = { ok: true, by: S.by, w: -1, lost: false, out: false, nul: false }; S.ph = score(S, S.by) >= S.cfg.stars || (S.cfg.safe && S.rd >= LONG && ahead(S) >= 0) ? 'fin' : 'bilan'; starter(S, S.by, r); tidy(S); }
}
function touche(S: State, w: number, r: Rnd) {
  const b = S.by, o = S.own[b], c = S.cfg; S.res = { ok: false, by: b, w, lost: false, out: false, nul: false };
  if (S.lc[b] === 1) { S.own[b] = []; S.res.lost = true; return fallen(S, r); }
  if (c.safe && o.length <= 2) return end(S, r);
  if (o.length === 1) return take(S, 0, r);
  if (w === b ? c.self === 1 : c.loss === 1) return take(S, r(o.length), r);
  S.ph = 'perte'; S.turn = w === b || c.loss === 2 ? b : w;
}
function take(S: State, i: number, r: Rnd) { const b = S.by, o = S.own[b]; if (S.cfg.safe && !spare(o, o[i])) i = o.findIndex(x => spare(o, x)); const [v] = o.splice(i, 1); S.lostv[b] = v; S.res!.lost = true; if (S.own[b].length) end(S, r); else fallen(S, r); }
/** éliminé : la balle d'un autre donne la main à son propriétaire ; touché par la sienne, on désigne qui commence */
function fallen(S: State, r: Rnd) {
  const b = S.by, R = S.res!; R.out = true; S.gone.push(b); if (over(S)) { S.ph = 'fin'; tidy(S); return; }
  if (S.cfg.first === 0 && R.w === b) { const l = S.ps.map((_, i) => i).filter(i => alive(S, i)); if (l.length > 1) { S.ph = 'nomme'; S.turn = b; tidy(S); return; } }
  end(S, r);
}
const over = (S: State) => { const l = S.ps.map((_, i) => i).filter(i => alive(S, i)); return l.length < 2 || (S.cfg.teams && l.every(i => team(i) === team(l[0]))); };
/** sans élimination, une partie peut s'étirer : à partir de LONG manches, avoir seul le plus d'étoiles suffit ; à FERME, tout s'arrête, les jetons gardés départagent, et une égalité parfaite se partage */
export const LONG = 20, FERME = 30;
const tete = (P: Any): number[] => { let l = P.ps.map((_, i) => i).filter(i => alive(P, i)); const hi = Math.max(...l.map(i => score(P, i))); l = l.filter(i => score(P, i) === hi); if (P.rd >= FERME) { const c = (i: number) => P.cfg.teams ? l.filter(j => team(j) === team(i)).reduce((a, j) => a + count(P, j), 0) : count(P, i), m = Math.max(...l.map(c)); return l.filter(i => c(i) === m); } return hi > 0 ? l : []; };
export const ahead = (P: Any): number => { const l = tete(P); return l.length && (P.rd >= FERME || l.length === 1 || (P.cfg.teams && l.every(i => team(i) === team(l[0])))) ? l.sort((a, b) => P.stars[b] - P.stars[a])[0] : -1; };
function end(S: State, r: Rnd) { if (S.cfg.safe && S.rd >= LONG && ahead(S) >= 0) { S.ph = 'fin'; tidy(S); return; } S.ph = 'bilan'; starter(S, alive(S, S.by) ? S.by : S.res!.w, r); tidy(S); }
/** qui commencera la manche suivante ; pendant une manche, first est la personne qui l'a commencée */
function starter(S: State, who: number, r: Rnd) { const f = S.cfg.first; if (f === 1) S.first = nextAlive(S, S.first); else if (f === 2) { const l = S.ps.map((_, i) => i).filter(i => alive(S, i)); S.first = l[r(l.length)]; } else S.first = who; }
/** le chapeau de secours ne sert qu'une manche */
function tidy(S: State) { S.own.forEach((o, p) => { if (S.lc[p] === 1) { const i = o.indexOf(CHANCE); if (i >= 0) o.splice(i, 1); S.lc[p] = 2; } }); }
export function next(S: State): boolean { if (S.ph !== 'bilan') return false; S.n++; round(S); return true; }
/** quelqu'un quitte la partie : la manche s'arrête, sans perdant */
export function leave(S: State, p: number): boolean {
  if (S.ph === 'fin' || !alive(S, p)) return false; S.n++; S.own[p] = []; S.stack[p] = []; S.gone.push(p); S.lifts = S.lifts.filter(l => l.q !== p);
  if (over(S)) { S.ph = 'fin'; S.res = null; tidy(S); return true; } if (S.first === p) S.first = nextAlive(S, p);
  if (S.ph !== 'bilan') { S.ph = 'bilan'; S.res = { ok: false, by: p, w: -1, lost: false, out: true, nul: true }; tidy(S); } return true;
}
/** ce que tout le monde peut savoir */
export function pub(S: State): Pub { const { own, stack, lostv: _l, seen: _s, ...o } = S; const end = S.ph === 'bilan' || S.ph === 'fin'; return structuredClone({ ...o, c: own.map(x => x.length), s: stack.map(x => x.length), cp: stack.map(x => x.indexOf(CHANCE)), open: end && S.cfg.show ? stack : null }); }
/** le temps est écoulé : le coup le plus neutre */
export function idle(S: State, p: number, r: Rnd = die): Act | null {
  const h = handOf(S, p); if (S.ph === 'pose') return alive(S, p) && !S.stack[p].length ? { k: 'put', p, v: h[r(h.length)] } : null; if (S.turn !== p) return null;
  if (S.ph === 'tour') return h.length ? { k: 'put', p, v: h[r(h.length)] } : { k: 'bid', p, q: 1 }; if (S.ph === 'mise') return { k: 'pass', p, b: S.bids.length };
  if (S.ph === 'leve') { const l = S.ps.map((_, i) => i).filter(i => can(S, { k: 'lift', p, q: i, i: S.lifts.length })); return { k: 'lift', p, q: l[r(l.length)], i: S.lifts.length }; }
  if (S.ph === 'perte') return p === S.by ? { k: 'drop', p, v: (l => l[r(l.length)])(S.cfg.safe ? S.own[p].filter(v => spare(S.own[p], v)) : S.own[p]) } : { k: 'draw', p, i: r(S.own[S.by].length) };
  if (S.ph === 'nomme') { const l = S.ps.map((_, i) => i).filter(i => alive(S, i)); return { k: 'name', p, q: l[r(l.length)] }; } return null;
}
/** classement final : les gagnants, puis les étoiles, puis ceux qui ont tenu le plus longtemps */
export function ranking(P: Any): { p: number; r: number }[] {
  const up = P.ps.map((_, i) => i).filter(i => alive(P, i)), by = P.res?.ok && score(P, P.res.by) >= P.cfg.stars ? P.res.by : up.length > 1 && !(P.cfg.teams && up.every(i => team(i) === team(up[0]))) ? ahead(P) : up[0] ?? -1, nul = P.cfg.safe && P.rd >= FERME && !(P.res?.ok && by === P.res.by && score(P, by) >= P.cfg.stars) ? tete(P) : [], win = (i: number) => i === by || nul.includes(i) || (P.cfg.teams && by >= 0 && team(i) === team(by)), k = (i: number) => (win(i) ? 1e6 : 0) + P.stars[i] * 1e4 + count(P, i) * 100 + (P.gone.includes(i) ? P.gone.indexOf(i) : 50);
  const l = P.ps.map((_, p) => p).sort((a, b) => k(b) - k(a)); return l.map(p => ({ p, r: win(p) ? 1 : 1 + l.findIndex(q => k(q) === k(p)) }));
}
