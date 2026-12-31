/* SIGNAL — les règles du Kem's. Ni écran, ni réseau, ni horloge : des fonctions sur un état. */
export type Card = number;                                  // 0 à 51 ; rang = c >> 2 (0 As … 12 Roi), couleur = c & 3
export const rank = (c: Card) => c >> 2, suit = (c: Card) => c & 3;
export type DoubleRule = 'dit' | 'auto' | 'non';
export interface Cfg {
  /** paquet de 52 ou de 32 cartes (du 7 à l'as) */ deck: 52 | 32;
  /** cartes communes */ market: number;
  /** trois ou quatre cartes pareilles reçues à la distribution : rendues sous le paquet et repiochées, ou gardées */ redo: boolean;
  /** qui fait changer la table : une demande, qu'un échange refuse, ou l'accord de tous */ ask: 'un' | 'tous';
  /** la table change aussi d'elle-même après n secondes sans échange ; 0 : jamais */ calm: number;
  /** changement forcé toutes les n secondes ; 0 : jamais */ beat: number;
  /** durée du compte avant une nouvelle table, en secondes */ cd: number;
  /** trois cartes pareilles au milieu : la manche s'arrête, la table change, ou rien */ tri: 'stop' | 'change' | 'rien';
  /** fin de partie : points à atteindre, nombre de manches (0 : sans limite), ou K-E-M-S à épeler */ target: number; rounds: number; letters: boolean;
  /** points : Kem's, Double, Contre, annonce fausse */ pts: [number, number, number, number];
  double: DoubleRule;
  /** contre faux : montrer deux cartes et ne plus contrer de la manche, ou donner des points et finir la manche */ faux: 'montre' | 'points';
  /** une carte brûlée avant chaque nouvelle table : jamais, face cachée, ou montrée à tous */ burn: 'non' | 'dos' | 'face';
  /** la dernière carte du paquet est visible */ last: boolean;
  /** personne ne voit qui a pris quoi */ fog: boolean;
}
/** le Kem's d'origine, d'après https://www.regles-du-jeu.net/regles-du-kems/ */
export const CLASSIC: Cfg = { deck: 52, market: 4, redo: true, ask: 'un', calm: 0, beat: 0, cd: 3, tri: 'stop', target: 10, rounds: 0, letters: false, pts: [2, 4, 1, 1], double: 'dit', faux: 'montre', burn: 'non', last: true, fog: false };
/** relit des réglages venus du stockage ou d'un autre téléphone */
export function okCfg(c: any): Cfg {
  const D = CLASSIC, n = (x: unknown, d: number, a: number, b: number) => Number.isFinite(x) ? Math.max(a, Math.min(b, x as number)) : d, one = <T,>(x: unknown, o: T[], d: T) => o.includes(x as T) ? x as T : d, y = (x: unknown, d: boolean) => typeof x === 'boolean' ? x : d; c ||= {};
  return { deck: one(c.deck, [52, 32], D.deck), market: n(c.market, 4, 3, 6) | 0, redo: y(c.redo, D.redo), ask: one(c.ask, ['un', 'tous'], D.ask), calm: n(c.calm, 0, 0, 60), beat: n(c.beat, 0, 0, 60), cd: n(c.cd, 3, 0, 5), tri: one(c.tri, ['stop', 'change', 'rien'], D.tri), target: n(c.target, 10, 1, 50) | 0, rounds: n(c.rounds, 0, 0, 12) | 0, letters: y(c.letters, false), pts: D.pts.map((d, i) => n(c.pts?.[i], d, 0, 9) | 0) as Cfg['pts'], double: one(c.double, ['dit', 'auto', 'non'], D.double), faux: one(c.faux, ['montre', 'points'], D.faux), burn: one(c.burn, ['non', 'dos', 'face'], D.burn), last: y(c.last, D.last), fog: y(c.fog, D.fog) };
}
/** il faut assez de cartes pour servir tout le monde et changer la table : sinon, 52 cartes */
export const deckOf = (c: Cfg, n: number) => c.deck === 32 && n * 4 + c.market * 2 <= 32 ? 32 : 52;
export interface Player { id: string; name: string; av: string; bot?: boolean }
export type CallKind = 'kems' | 'double' | 'contre';
export type Why = 'calme' | 'vote' | 'cadence' | 'triple';
export type Ev = { n: number } & (
  | { t: 'deal' }
  | { t: 'swap'; p: number; i: number; take: Card; give: Card; vs?: number[]; d?: number }
  | { t: 'sweep'; why: Why; mix?: boolean }
  | { t: 'rend'; p: number; cs: Card[] }
  | { t: 'montre'; p: number; team: number }
  | { t: 'geste'; p: number; g: number }
);
type NewEv = Ev extends infer E ? E extends Ev ? Omit<E, 'n'> : never : never;
export interface Result { k: CallKind; by: number; team: number; ok: boolean; pts: number[]; sq: number[]; ms?: number; late?: number }
export type Phase = 'signe' | 'compte' | 'jeu' | 'score' | 'fin';
export interface Pub { sid: string; n: number; ph: Phase; rd: number; cfg: Cfg; ps: Player[]; mk: Card[]; /** cartes restantes dans le paquet */ st: number; /** la dernière du paquet, connue de tous ; -1 s'il est vide */ last: Card; /** la dernière brûlée : -2 aucune, -1 cachée */ brl: number; /** trois pareilles au milieu : la table est bloquée et va changer */ tri: boolean; /** joueurs qui n'ont plus le droit de contrer */ mute: number; sc: number[]; votes: number; ready: number; ev: Ev[]; res: Result | null; hands: Card[][] | null; hist: number[][] }
export interface State extends Pub { hands: Card[][]; /** le dessus est à la fin, la dernière carte au début */ stock: Card[]; disc: Card[]; /** les deux cartes montrées après un contre faux, pour l'équipe visée seulement */ peek: { by: number; team: number; cs: Card[]; n: number } | null; sign: number[] }

export const SIGNS = 8;
export const teams = (n: number) => n / 2, teamOf = (p: number, n: number) => p % (n / 2), mate = (p: number, n: number) => (p + n / 2) % n;
export const members = (t: number, n: number) => [t, t + n / 2];
export const isSquare = (h: Card[]) => h.length === 4 && h.every(c => rank(c) === rank(h[0]));
export const same = (h: Card[], r: number) => h.reduce((s, c) => s + +(rank(c) === r), 0);
const most = (h: Card[]) => Math.max(0, ...h.map(c => same(h, rank(c))));
export type Rng = () => number;
export const cryptoRng: Rng = () => crypto.getRandomValues(new Uint32Array(1))[0] / 4294967296;
export function shuffle<T>(a: T[], r: Rng) { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
const add = (S: State, e: NewEv) => { S.n++; S.ev.push({ ...e, n: S.n } as Ev); if (S.ev.length > 14) S.ev.shift(); };

export function create(ps: Player[], cfg: Cfg, r: Rng = cryptoRng): State {
  if (ps.length < 4 || ps.length > 8 || ps.length % 2) throw new Error('Il faut 4, 6 ou 8 joueurs');
  const T = teams(ps.length);
  return { sid: Math.floor(r() * 2 ** 40).toString(36), n: 1, ph: 'signe', rd: 1, cfg: { ...cfg, deck: deckOf(cfg, ps.length) }, ps, mk: [], st: 0, last: -1, brl: -2, tri: false, mute: 0, peek: null, sc: Array(T).fill(0), votes: 0, ready: 0, ev: [], res: null, hands: ps.map(() => []), hist: [], stock: [], disc: [], sign: shuffle(Array.from({ length: SIGNS }, (_, i) => i), r).slice(0, ps.length) };
}
const count = (S: State) => { S.st = S.stock.length; S.last = S.cfg.last ? S.stock[0] ?? -1 : -1; };
/** mélange et distribue. Règle d'origine : trois ou quatre cartes pareilles reçues d'entrée sont montrées, remises sous le paquet, et repiochées */
export function deal(S: State, r: Rng = cryptoRng) {
  const C = S.cfg, all = Array.from({ length: 52 }, (_, i) => i).filter(c => C.deck === 52 || rank(c) === 0 || rank(c) > 5); let d: Card[], back: { p: number; cs: Card[] }[];
  do { d = shuffle([...all], r); back = []; S.hands = S.ps.map(() => d.splice(-4)); if (C.redo) S.hands.forEach((h, p) => { for (let k = 0; most(h) > 2 && k < 9; k++) { const R = h.find(c => same(h, rank(c)) > 2)!, cs = h.filter(c => rank(c) === rank(R)); back.push({ p, cs }); S.hands[p] = h = [...h.filter(c => !cs.includes(c)), ...d.splice(-cs.length)]; d.unshift(...shuffle([...cs], r)); } }); S.mk = d.splice(-C.market); } while (C.tri !== 'rien' && most(S.mk) > 2);
  S.stock = d; S.disc = []; count(S); S.brl = -2; S.tri = false; S.mute = 0; S.peek = null; S.ph = 'compte'; S.votes = 0; S.ready = 0; S.res = null; S.ev = []; add(S, { t: 'deal' }); back.slice(-4).forEach(b => add(S, { t: 'rend', ...b }));
}
export const open = (S: State) => { if (S.ph === 'compte') { S.ph = 'jeu'; S.n++; } };

/** l'échange : une carte contre une carte, en une seule fois, ou rien du tout */
export function swap(S: State, p: number, give: Card, take: Card, duel?: { vs: number[]; d: number }): boolean {
  if (S.ph !== 'jeu' || S.tri) return false;
  const j = S.hands[p]?.indexOf(give) ?? -1, i = S.mk.indexOf(take); if (j < 0 || i < 0) return false;
  S.hands[p][j] = take; S.mk[i] = give; S.votes = 0; add(S, { t: 'swap', p, i, take, give, ...(duel?.vs.length ? duel : {}) });
  S.tri = S.cfg.tri !== 'rien' && most(S.mk) > 2;
  return true;
}
/** la table change : on brûle une carte, puis quatre autres arrivent. Quand le paquet ne suffit plus, la défausse est mélangée et passe dessous.
    La dernière carte du paquet, connue de tous, n'est jamais brûlée et ne change pas de place */
export function sweep(S: State, why: Why, r: Rng = cryptoRng) {
  if (S.ph !== 'jeu') return false;
  const old = S.mk, N = S.cfg.market, burnt = S.cfg.burn !== 'non'; let mix = false, cut = -1; S.disc.push(...old);
  const refill = () => { S.stock = [...shuffle(S.disc.filter(c => !old.includes(c) && c !== cut), r), ...S.stock]; S.disc = S.disc.filter(c => old.includes(c) || c === cut); mix = true; }, alone = S.stock.length === 1;
  if (S.stock.length < N + +burnt) refill(); const burn = burnt && S.stock.length > N;
  if (burn && !alone) { cut = S.stock.pop()!; S.disc.push(cut); S.brl = S.cfg.burn === 'face' ? cut : -1; } else S.brl = -2;
  S.mk = S.stock.splice(-N);
  S.tri = S.cfg.tri !== 'rien' && most(S.mk) > 2; S.votes = 0; count(S); add(S, { t: 'sweep', why, ...(mix ? { mix } : {}) }); return true;
}
export const vote = (S: State, p: number) => { if (S.ph !== 'jeu' || S.votes >> p & 1) return false; S.votes |= 1 << p; S.n++; return true; };
export const gesture = (S: State, p: number, g: number) => add(S, { t: 'geste', p, g });

/** l'annonce : arrête la manche, montre les mains, compte les points. target : l'équipe visée par un Contre-Kem's */
export function call(S: State, k: CallKind, by: number, target = -1): boolean {
  const N = S.ps.length, T = teams(N), mine = teamOf(by, N); if (S.ph !== 'jeu' || !S.ps[by]) return false;
  if (k === 'double' && S.cfg.double !== 'dit') return false; if (k === 'contre' && S.mute >> by & 1) return false;
  if (k === 'contre') { if (target < 0 && T === 2) target = 1 - mine; if (!(target >= 0 && target < T) || target === mine) return false; }
  const sq = S.ps.map((_, p) => p).filter(p => isSquare(S.hands[p])), has = (p: number) => sq.includes(p), pair = (t: number) => members(t, N).every(has), others = Array.from({ length: T }, (_, t) => t).filter(t => t !== mine);
  let ok: boolean, team = mine, w = 1, kind = k;
  if (k === 'contre') { team = target; ok = members(target, N).some(has) && !(S.cfg.double !== 'non' && pair(target)); }
  else { if (k === 'kems' && S.cfg.double === 'auto' && pair(mine)) kind = 'double'; ok = kind === 'double' ? pair(mine) : has(mate(by, N)); w = kind === 'double' ? 2 : 1; }
  if (k === 'contre' && !ok && S.cfg.faux === 'montre') { S.mute |= 1 << by; S.peek = { by, team, cs: shuffle([...S.hands[by]], cryptoRng).slice(0, 2), n: S.n + 1 }; add(S, { t: 'montre', p: by, team }); return true; }
  const pts = Array(T).fill(0) as number[];
  if (S.cfg.letters) { if (ok) (k === 'contre' ? [target] : others).forEach(t => pts[t] = w); else pts[mine] = 1; }
  else if (ok) pts[mine] = S.cfg.pts[k === 'contre' ? 2 : w - 1]; else (k === 'contre' ? [target] : others).forEach(t => pts[t] = S.cfg.pts[3]);
  S.sc = S.sc.map((s, t) => s + pts[t]); S.hist.push(pts); S.res = { k: kind, by, team, ok, pts, sq }; S.ready = 0; S.votes = 0; S.n++;
  S.ph = over(S) ? 'fin' : 'score'; return true;
}
/** la partie s'arrête quand une équipe a épelé KEMS, ou atteint le but seule en tête */
export function over(S: Pub) { if (S.cfg.letters) return S.sc.some(s => s >= 4) && winners(S).length < S.sc.length; const m = Math.max(...S.sc); return (S.cfg.rounds ? S.hist.length >= S.cfg.rounds : m >= S.cfg.target) && S.sc.filter(s => s === m).length === 1; }
/** trois pareilles au milieu, règle d'origine : la manche s'arrête sans point, on redistribue */
export const stop = (S: State, r: Rng = cryptoRng) => { S.rd++; deal(S, r); };
export const winners = (S: Pub) => { const b = S.cfg.letters ? Math.min(...S.sc) : Math.max(...S.sc); return S.sc.flatMap((s, t) => s === b ? [t] : []); };
export const ready = (S: State, p: number) => { if ((S.ph !== 'signe' && S.ph !== 'score') || S.ready >> p & 1) return false; S.ready |= 1 << p; S.n++; return true; };
export function next(S: State, r: Rng = cryptoRng) { if (S.ph === 'signe') deal(S, r); else if (S.ph === 'score') { S.rd++; deal(S, r); } else return false; return true; }

/** ce que tout le monde a le droit de voir. Les mains n'y figurent qu'une fois la manche finie */
export function pub(S: State): Pub {
  const shown = S.ph === 'score' || S.ph === 'fin';
  return { sid: S.sid, n: S.n, ph: S.ph, rd: S.rd, cfg: S.cfg, ps: S.ps, mk: [...S.mk], st: S.st, last: S.last, brl: S.brl, tri: S.tri, mute: S.mute, sc: [...S.sc], votes: S.votes, ready: S.ready, ev: S.cfg.fog && !shown ? S.ev.map(e => e.t === 'swap' ? { n: e.n, t: e.t, p: -1, i: e.i, take: e.take, give: e.give } : e) : [...S.ev], res: S.res, hands: shown ? S.hands.map(h => [...h]) : null, hist: S.hist.slice(-12) };
}
