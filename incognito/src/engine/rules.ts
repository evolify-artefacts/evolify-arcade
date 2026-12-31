/* INCOGNITO — les règles, sans écran ni réseau. L'état complet (State) ne quitte jamais le téléphone de l'hôte :
   les autres reçoivent la vue publique (pub) et, chacun, son secret (secret). */

/** c : complice ; i : incognito (un autre mot, sans le savoir) ; f : fantôme (aucun mot, et il le sait) */
export type Camp = 'c' | 'i' | 'f';
export interface Player { id: string; name: string; av: string }
export interface Pair { id: string; a: string; b: string; cat: string }
export interface Cfg {
  mode: string;
  /** nombre d'incognitos et de fantômes, -1 : selon le nombre de joueurs */ inc: number; fan: number;
  /** le fantôme connaît la catégorie */ hint: boolean;
  /** quelqu'un sait qu'une autre personne a le même mot que lui */ tem: boolean;
  /** chacun peut recevoir un objectif personnel */ mis: boolean;
  /** 0 : autant qu'on veut */ rounds: number;
  /** secondes de débat, 0 : libre */ clock: number;
  /** le camp de la personne démasquée est annoncé */ show: boolean;
  /** un seul tour, un seul vote */ quick: boolean;
  /** nouveaux mots après chaque départ, mêmes camps */ shift: boolean;
  /** nombre d'infiltrés caché, peut-être zéro, et vote « Personne » */ doubt: boolean;
  /** indice : 0 un seul mot, 1 un mot ou une expression, 2 une phrase */ say: number;
  /** tours d'indices avant chaque vote */ laps: number;
  /** secondes par indice, 0 : libre */ tic: number;
  /** regards visibles de tous pendant le débat */ look: boolean;
  /** l'incognito est prévenu */ know: boolean;
  /** le fantôme démasqué peut deviner */ gss: boolean;
  /** égalité : 0 nouvel indice puis revote, 1 revote, 2 tirage au sort, 3 personne ne sort */ tie: number;
  /** premier à parler aux tours suivants : 0 le même, 1 le suivant, 2 au hasard */ ord: number;
  /** le fantôme peut parler en premier */ first: boolean;
  /** les infiltrés gagnent dès qu'ils sont aussi nombreux que les complices */ par: boolean;
  /** composition tirée au hasard à chaque manche */ rnd: boolean;
  /** on ne voit que le nombre de voix */ anon: boolean;
  /** points : complice, incognito, fantôme qui survit, fantôme qui devine */ pts: number[];
  /** points par vote juste */ flr: number;
  /** les infiltrés déjà sortis marquent aussi */ all: boolean;
  /** la partie s'arrête à ce score, 0 : non */ goal: number;
}
/** le jeu d'origine, sans aucun ajout : yanstarstudio.com/undercover-how-to-play (points 2, 10 et 6, premier au hasard, égalité tranchée par un nouvel indice) */
export const CLASSIC: Cfg = { mode: 'classique', inc: -1, fan: -1, hint: false, tem: false, mis: false, rounds: 0, clock: 0, show: true, quick: false, shift: false, doubt: false, say: 1, laps: 1, tic: 0, look: false, know: false, gss: true, tie: 0, ord: 0, first: true, par: false, rnd: false, anon: false, pts: [2, 10, 6, 6], flr: 0, all: false, goal: 0 };
export const MIN = 3, MAX = 20;
/** vote « Personne » */ export const NOBODY = -2;
export type Phase = 'deal' | 'clue' | 'talk' | 'vote' | 'out' | 'end' | 'fin';
export type Mission = { k: 'cible'; t: number } | { k: 'aimant' } | { k: 'ombre' };
export type Winner = 'c' | 'i' | 'f' | '0';
export interface Out {
  /** la personne qui sort, -1 : égalité, -2 : le groupe a dit « Personne » */ p: number;
  camp: Camp | null; votes: number[] | null; tally: number[]; tie: number[]; none: number; /** désigné par le sort */ lot?: boolean;
  /** le fantôme démasqué doit deviner */ guess: 'wait' | 'ok' | 'no' | null; word?: string;
}
export interface End { win: Winner; camps: Camp[]; pairs: Pair[]; flip: boolean[]; pts: number[]; mis: (Mission & { ok: boolean } | null)[]; flair: number[]; guess?: string }
export interface State {
  sid: string; n: number; ps: Player[]; cfg: Cfg; ph: Phase; rd: number; sc: number[];
  alive: boolean[]; camps: Camp[]; pairs: Pair[]; flip: boolean[]; seen: boolean[]; order: number[]; spk: number; tour: number; /** tour d'indices avant ce vote */ lap: number;
  cand: number[] | null; votes: number[]; gaze: number[]; rdy: boolean[];
  tem: { p: number; q: number } | null; mis: (Mission | null)[]; got: number[]; flair: number[]; log: Out[]; out: Out | null; end: End | null; hand: boolean;
}
type Rnd = () => number;
const pick = <T,>(l: T[], r: Rnd) => l[Math.floor(r() * l.length)];
export const shuffle = <T,>(l: T[], r: Rnd = Math.random) => { const a = [...l]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

/** répartition conseillée ; les complices restent toujours plus nombreux que les infiltrés */
export function auto(n: number): { inc: number; fan: number } { return n < 5 ? { inc: 1, fan: 0 } : n < 7 ? { inc: 1, fan: 1 } : n < 10 ? { inc: 2, fan: 1 } : n < 13 ? { inc: 3, fan: 1 } : n < 17 ? { inc: 4, fan: 1 } : { inc: 5, fan: 2 }; }
export const maxInf = (n: number) => Math.max(1, Math.ceil(n / 2) - 1);
/** ce que donnent les réglages pour n joueurs */
export function roles(c: Cfg, n: number) {
  const a = auto(n), m = maxInf(n), fan = Math.min(c.doubt ? 0 : c.fan < 0 ? a.fan : c.fan, m), inc = Math.min(c.inc < 0 ? a.inc : c.inc, m - fan);
  return fan + inc ? { inc, fan } : { inc: 1, fan: 0 };
}
export function create(ps: Player[], cfg: Cfg, draw: () => Pair, hand = false, r: Rnd = Math.random): State {
  const S: State = { sid: Math.floor(r() * 1e9).toString(36), n: 0, ps, cfg, ph: 'deal', rd: 0, sc: ps.map(() => 0), hand } as State;
  deal(S, draw, r); return S;
}
function deal(S: State, draw: () => Pair, r: Rnd) {
  const n = S.ps.length, all = S.ps.map((_, i) => i), z = <T,>(v: T) => all.map(() => v); let { inc, fan } = roles(S.cfg, n);
  if (S.cfg.rnd && !S.cfg.doubt) { const t = 1 + Math.floor(r() * maxInf(n)); fan = n > 4 && r() < .5 ? 1 : 0; inc = t - fan; }
  if (S.cfg.doubt) inc = r() < .22 ? 0 : 1 + Math.floor(r() * inc);
  const mix = shuffle(all, r); S.camps = z<Camp>('c'); mix.slice(0, inc).forEach(p => S.camps[p] = 'i'); mix.slice(inc, inc + fan).forEach(p => S.camps[p] = 'f');
  S.rd++; S.ph = 'deal'; S.alive = z(true); S.seen = z(false); S.pairs = [draw()]; S.flip = [r() < .5]; S.tour = 1; S.lap = 1; S.spk = 0; S.votes = z(-1); S.gaze = z(-1); S.rdy = z(false); S.cand = null; S.got = z(0); S.flair = z(0); S.log = []; S.out = null; S.end = null;
  const ok = all.filter(p => S.cfg.first || S.camps[p] !== 'f'), start = pick(ok.length ? ok : all, r); S.order = all.map(i => (start + i) % n);
  S.tem = null; if (S.cfg.tem) { const l = shuffle(all.filter(p => S.camps[p] !== 'f'), r); for (const p of l) { const q = l.find(x => x !== p && S.camps[x] === S.camps[p]); if (q !== undefined) { S.tem = { p, q }; break; } } }
  S.mis = z<Mission | null>(null); if (S.cfg.mis) { const l = shuffle(all, r).slice(0, Math.max(1, Math.round(n / 3))); l.forEach((p, i) => { const k = S.hand ? 0 : i % 3; S.mis[p] = k === 0 ? { k: 'cible', t: pick(all.filter(q => q !== p), r) } : k === 1 ? { k: 'aimant' } : { k: 'ombre' }; }); }
  S.n++;
}
/** le mot d'un joueur pour le tirage k ; vide pour un fantôme */
export const wordOf = (S: { camps: Camp[]; pairs: Pair[]; flip: boolean[] }, p: number, k = S.pairs.length - 1) => { const c = S.camps[p], q = S.pairs[k]; return c === 'f' ? '' : (c === 'c') !== S.flip[k] ? q.a : q.b; };
export const mainWord = (S: { pairs: Pair[]; flip: boolean[] }, k = S.pairs.length - 1) => S.flip[k] ? S.pairs[k].b : S.pairs[k].a;
export interface Secret { /** numéro du tirage, manche.tirage */ k: string; /** '' : fantôme */ w: string; /** indice du fantôme */ h?: string; /** témoin : a le même mot */ t?: number; /** incognito prévenu */ x?: 1; m?: Mission }
export function secret(S: State, p: number): Secret { const s: Secret = { k: S.rd + '.' + S.pairs.length, w: wordOf(S, p) }; if (!s.w && S.cfg.hint) s.h = S.pairs[S.pairs.length - 1].cat; if (S.cfg.know && S.camps[p] === 'i') s.x = 1; if (S.tem?.p === p) s.t = S.tem.q; const m = S.mis[p]; if (m) s.m = m; return s; }

/** ce que tout le monde a le droit de savoir */
export type Pub = Omit<State, 'camps' | 'pairs' | 'flip' | 'votes' | 'tem' | 'mis' | 'got' | 'flair'> & { voted: boolean[]; /** camps déjà révélés */ known: (Camp | null)[]; draws: number };
export function pub(S: State): Pub {
  const { camps, pairs, flip, votes, tem, mis, got, flair, ...o } = S; void flip; void tem; void mis; void got; void flair;
  const known = camps.map((c, i) => S.end || (!S.alive[i] && S.cfg.show) ? c : null); return { ...o, voted: votes.map(v => v !== -1), known, draws: pairs.length };
}

export type Act = { k: 'seen'; p: number } | { k: 'said'; p: number } | { k: 'look'; p: number; q: number } | { k: 'ready'; p: number } | { k: 'vote'; p: number; q: number } | { k: 'guess'; p: number; w: string };
const living = (S: { alive: boolean[] }) => S.alive.map((a, i) => a ? i : -1).filter(i => i >= 0);
type Talk = { order: number[]; spk: number; alive: boolean[]; cand?: number[] | null };
/** qui donne un indice à ce tour : tout le monde, ou seulement les ex aequo */
export const speakers = (S: Talk) => S.order.filter(p => S.alive[p] && (!S.cand || S.cand.includes(p)));
export const speaker = (S: Talk) => speakers(S)[S.spk] ?? -1;
export function act(S: State, a: Act, r: Rnd = Math.random): boolean {
  const p = a.p; if (!(p >= 0 && p < S.ps.length)) return false;
  if (a.k === 'guess') { if (S.ph !== 'out' || S.out?.guess !== 'wait' || S.out.p !== p) return false; const w = a.w.trim().slice(0, 40); if (!w) return false; answer(S, w); return true; }
  if (!S.alive[p]) return false;
  switch (a.k) {
    case 'seen': if (S.ph !== 'deal' || S.seen[p]) return false; S.seen[p] = true; if (living(S).every(q => S.seen[q])) clues(S); break;
    case 'said': if (S.ph !== 'clue' || speaker(S) !== p) return false; said(S); break;
    case 'look': if (!S.cfg.look || (S.ph !== 'talk' && S.ph !== 'clue') || a.q === p || (a.q !== -1 && !S.alive[a.q])) return false; S.gaze[p] = S.gaze[p] === a.q ? -1 : a.q; break;
    case 'ready': if (S.ph !== 'talk') return false; S.rdy[p] = !S.rdy[p]; if (living(S).filter(q => S.rdy[q]).length * 2 > living(S).length) poll(S, null); break;
    case 'vote': if (S.ph !== 'vote' || !canVote(S, p, a.q)) return false; S.votes[p] = a.q; if (living(S).every(q => S.votes[q] !== -1)) close(S, null, r); break;
  }
  S.n++; return true;
}
export const canVote = (S: { alive: boolean[]; cand: number[] | null; cfg: Cfg }, p: number, q: number) => q === NOBODY ? S.cfg.doubt && !S.cand : q !== p && !!S.alive[q] && (!S.cand || S.cand.includes(q));
const clues = (S: State) => { S.ph = 'clue'; S.spk = 0; S.lap = 1; S.gaze = S.ps.map(() => -1); };
const talk = (S: State) => { S.ph = 'talk'; S.rdy = S.ps.map(() => false); };
const said = (S: State) => { S.spk++; if (speaker(S) >= 0) return; if (S.cand) poll(S, S.cand); else if (S.lap < S.cfg.laps) { S.lap++; S.spk = 0; } else talk(S); };
const poll = (S: State, cand: number[] | null) => { S.ph = 'vote'; S.cand = cand; S.votes = S.ps.map(() => -1); };

const eject = (S: State, p: number) => { const o = S.out!, f = S.camps[p] === 'f' && S.cfg.gss; S.alive[p] = false; o.p = p; o.camp = S.cfg.show || f ? S.camps[p] : null; if (f) o.guess = 'wait'; };
/** dépouillement. hand : à main levée, on donne directement le résultat (-1 : égalité) */
function close(S: State, hand: number | null, r: Rnd) {
  const n = S.ps.length, tally = Array(n).fill(0) as number[]; let none = 0; S.votes.forEach(v => { if (v >= 0) tally[v]++; else if (v === NOBODY) none++; });
  let top: number[]; if (hand !== null) top = hand >= 0 || hand === NOBODY ? [hand] : []; else { const m = Math.max(none, ...tally); top = m ? [...tally.map((t, i) => t === m ? i : -1).filter(i => i >= 0), ...(none === m ? [NOBODY] : [])] : []; }
  tally.forEach((t, i) => S.got[i] += t); S.votes.forEach((v, p) => { if (v >= 0 && S.camps[p] === 'c' && S.camps[v] !== 'c') S.flair[p]++; });
  const p = top.length === 1 ? top[0] : -1, o: Out = { p, camp: null, votes: hand === null ? [...S.votes] : null, tally, tie: p === -1 ? top.filter(x => x >= 0) : [], none, guess: null };
  S.out = o; S.log.push(o); S.ph = 'out'; if (p >= 0) eject(S, p); void r;
}
function answer(S: State, w: string | null) { const o = S.out!; o.guess = w !== null && same(w, mainWord(S)) ? 'ok' : 'no'; if (w) o.word = w; S.n++; }
/** le groupe corrige l'application : la réponse du fantôme était bonne, ou non */
export function judge(S: State, ok: boolean) { if (S.ph !== 'out' || !S.out?.guess || S.out.guess === 'wait') return false; S.out.guess = ok ? 'ok' : 'no'; S.n++; return true; }

/** les infiltrés ont-ils gagné, avec com complices et inf infiltrés en jeu ? */
const held = (S: State, com: number, inf: number) => inf > 0 && (com <= 1 || (S.cfg.par && inf >= com));
/** qui a gagné ? null : la manche continue */
export function winner(S: State): Winner | null {
  const o = S.out!, L = living(S), inf = L.filter(p => S.camps[p] !== 'c').length, com = L.length - inf;
  if (o.guess === 'ok') return 'f'; if (o.p === NOBODY) return inf ? 'i' : 'c';
  if (S.cfg.quick) return o.p >= 0 ? (S.camps[o.p] !== 'c' ? 'c' : 'i') : o.tie.length > 1 && !S.cand && S.cfg.tie < 3 ? null : 'i';
  if (o.p < 0) return S.cfg.doubt ? (L.length <= 2 ? (inf ? 'i' : 'c') : null) : !inf ? 'c' : held(S, com, inf) || L.length < 3 ? 'i' : null;
  if (S.cfg.doubt) return held(S, com, inf) ? 'i' : L.length <= 2 ? (inf ? 'i' : S.camps.some(c => c !== 'c') ? 'c' : '0') : null;
  return !inf ? 'c' : held(S, com, inf) ? 'i' : null;
}
function finish(S: State, win: Winner) {
  const n = S.ps.length, mis = S.mis.map((m, p) => m && { ...m, ok: m.k === 'cible' ? S.log.some(o => o.p === m.t) : m.k === 'aimant' ? S.alive[p] && S.got[p] >= 2 : S.got[p] === 0 });
  const pts = Array.from({ length: n }, (_, p) => { const c = S.camps[p]; let x = 0; const P = S.cfg.pts; if (win === 'c' && c === 'c') x = P[0]; if (win === 'i' && c !== 'c' && (S.alive[p] || S.cfg.all)) x = c === 'i' ? P[1] : P[2]; if (win === 'f' && c === 'f' && S.out?.p === p) x = P[3]; return x + S.flair[p] * S.cfg.flr + (mis[p]?.ok ? 2 : 0); });
  S.sc = S.sc.map((s, p) => s + pts[p]); S.end = { win, camps: [...S.camps], pairs: S.pairs, flip: S.flip, pts, mis, flair: [...S.flair], guess: S.log.find(o => o.word)?.word }; S.ph = 'end';
}
/** l'hôte, ou le bouton commun, fait avancer la partie. draw : tire une nouvelle paire ; ps : les personnes présentes pour la manche suivante */
export function next(S: State, draw: () => Pair, ps?: Player[], r: Rnd = Math.random): boolean {
  switch (S.ph) {
    case 'deal': clues(S); break;
    case 'clue': said(S); break;
    case 'talk': poll(S, null); break;
    case 'vote': close(S, null, r); break;
    case 'out': { const o = S.out!; if (o.guess === 'wait') { answer(S, null); return true; } const w = winner(S); if (w) { finish(S, w); break; }
      if (o.tie.length > 1 && !S.cand && S.cfg.tie < 3) {
        if (S.cfg.tie === 2) { S.out = { p: -1, camp: null, votes: null, tally: o.tally.map(() => 0), tie: [], none: 0, guess: null, lot: true }; S.log.push(S.out); eject(S, pick(o.tie, r)); }
        else if (S.cfg.tie === 1) poll(S, o.tie); else { clues(S); S.cand = o.tie; } break; }
      S.cand = null; S.tour++; const L = living(S), turn = (k: number) => { S.order = [...S.order.slice(k), ...S.order.slice(0, k)]; }, at = (ok: (p: number) => boolean) => S.order.findIndex(p => S.alive[p] && ok(p));
      if (S.cfg.ord === 1) turn(at(() => true) + 1); else if (S.cfg.ord === 2) { const p = pick(L, r); turn(S.order.indexOf(p)); } { const g = S.cfg.first ? -1 : at(p => S.camps[p] !== 'f'); if (g > 0) turn(g); }
      if (S.cfg.shift && o.p >= 0) { S.pairs.push(draw()); S.flip.push(r() < .5); S.seen = S.ps.map((_, i) => !L.includes(i)); S.ph = 'deal'; } else clues(S); break; }
    case 'end': if (last(S)) { S.ph = 'fin'; break; } if (ps && ps.length >= MIN) { const old = new Map(S.ps.map((p, i) => [p.id, S.sc[i]])); S.ps = ps; S.sc = ps.map(p => old.get(p.id) || 0); } deal(S, draw, r); return true;
    default: return false;
  }
  S.n++; return true;
}
export const last = (S: { cfg: Cfg; rd: number; sc: number[] }) => (S.cfg.rounds > 0 && S.rd >= S.cfg.rounds) || (S.cfg.goal > 0 && Math.max(...S.sc) >= S.cfg.goal);
/** arrêter là, après une manche */
export function stop(S: State) { if (S.ph !== 'end') return false; S.ph = 'fin'; S.n++; return true; }
/** vote à main levée, sur un seul téléphone : q, la personne désignée, -1 égalité, -2 personne */
export function handVote(S: State, q: number, tie: number[] = [], r: Rnd = Math.random) { if (S.ph !== 'vote' || (q >= 0 && (!S.alive[q] || (S.cand && !S.cand.includes(q)))) || (q === NOBODY && !S.cfg.doubt)) return false; close(S, q, r); if (q === -1) S.out!.tie = tie.filter(p => S.alive[p]); S.n++; return true; }
/** une personne partie est retirée de la manche en cours sans vote ; rien d'autre ne change */
export function leave(S: State, p: number): boolean {
  if (!S.alive[p] || S.ph === 'end' || S.ph === 'fin') return false; const sp = speaker(S), was = S.ph, duel = !!S.cand; S.alive[p] = false; if (S.gaze) S.gaze = S.gaze.map((g, i) => g === p || i === p ? -1 : g); S.votes = S.votes.map((v, i) => i === p || v === p ? -1 : v); if (S.cand) { S.cand = S.cand.filter(q => q !== p); if (S.cand.length < 2) S.cand = null; } if (S.out && was === 'out') { S.out.tie = S.out.tie.filter(q => q !== p); }
  const L = living(S), inf = L.filter(q => S.camps[q] !== 'c').length; S.n++; if (was !== 'out' && (L.length < 3 || (!S.cfg.doubt && (!inf || held(S, L.length - inf, inf))))) { S.out = null; finish(S, !inf ? 'c' : 'i'); return true; }
  if (was === 'deal' && L.every(q => S.seen[q])) clues(S); else if (was === 'clue') { const l = speakers(S); if (duel && !S.cand) talk(S); else if (sp === p) { if (S.spk >= l.length) { S.spk--; said(S); } } else S.spk = l.indexOf(sp); } else if (was === 'vote' && L.every(q => S.votes[q] !== -1)) close(S, null, Math.random); return true;
}
export const ranking = (S: { sc: number[] }) => { const l = S.sc.map((s, p) => ({ s, p })).sort((a, b) => b.s - a.s); return l.map(x => ({ ...x, r: l.findIndex(y => y.s === x.s) + 1 })); };

/* ——— comparer la réponse du fantôme au mot : sans accents, sans article, sans pluriel, une faute de frappe pardonnée ——— */
export const bare = (s: string) => s.toLowerCase().replace(/œ/g, 'oe').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, ' ').trim().replace(/^(le|la|les|l|un|une|des|du|de la|de l|d) (?=.)/, '').split(' ').map(w => w.length > 3 ? w.replace(/[sx]$/, '') : w).join(' ');
export function dist(a: string, b: string) { let p = Array.from({ length: b.length + 1 }, (_, i) => i); for (let i = 1; i <= a.length; i++) { const c = [i]; for (let j = 1; j <= b.length; j++) c[j] = Math.min(p[j] + 1, c[j - 1] + 1, p[j - 1] + +(a[i - 1] !== b[j - 1])); p = c; } return p[b.length]; }
export function same(a: string, b: string) { const x = bare(a), y = bare(b); return !!x && (x === y || dist(x, y) <= (y.length > 8 ? 2 : y.length > 4 ? 1 : 0)); }
