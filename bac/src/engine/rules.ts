/* BAC — les règles du petit bac. Ni écran, ni réseau, ni hasard caché : tout passe par l'état S.
   Le mode Classique est le jeu d'origine. Les ajouts (lettre bannie, coups de cœur, colis en or) sont des options à zéro par défaut. */
import { CONTRAINTES } from '../content/colonnes.ts';
export const MIN = 2, MAX = 16, COLS_MAX = 12, MOT_MAX = 40, RARES = 'KQWXYZ', TOUTES = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
export interface Cfg {
  mode: string; /** nombre de colonnes */ nb: number; /** les colonnes sont choisies, ou tirées au hasard */ src: 'choix' | 'hasard'; /** nouvelles colonnes à chaque manche */ change: boolean;
  /** secondes pour écrire, 0 = pas de limite */ timer: number; /** le premier qui a fini arrête tout le monde */ stop: boolean; /** il faut avoir tout rempli pour dire stop */ all: boolean; /** secondes laissées aux autres après le stop */ grace: number;
  /** seul à avoir trouvé, mot que personne d'autre n'a, mot en double, bonus du stop */ pts: number[]; /** le bonus du stop se perd si un de ses mots est refusé */ risk: boolean;
  /** 0 : la table vote ; 1 : l'hôte tranche */ judge: 0 | 1; /** 0 : on arrête les lettres du doigt ; 1 : tout seul */ draw: 0 | 1; letters: string; rounds: number; goal: number;
  /** nos ajouts */ ban: boolean; love: number; gold: boolean;
}
export const CLASSIC: Cfg = { mode: 'classique', nb: 6, src: 'choix', change: false, timer: 0, stop: true, all: true, grace: 0, pts: [20, 10, 5, 0], risk: false, judge: 0, draw: 0, letters: 'ABCDEFGHIJLMNOPRSTUV', rounds: 5, goal: 0, ban: false, love: 0, gold: false };
export interface Player { id: string; name: string; av: string }
export type Phase = 'lettre' | 'tour' | 'ecrit' | 'stop' | 'tri' | 'bilan' | 'fin';
/** vide, mauvaise lettre ou contrainte ratée, refusé, en double, unique, seul au monde */ export type St = 'v' | 'l' | 'n' | 'p' | 'u' | 's';
export interface State {
  sid: string; n: number; ps: Player[]; cfg: Cfg; ph: Phase; rd: number; L: string; ban: string; used: string; cols: string[]; /** qui arrête les lettres */ post: number;
  words: string[][]; /** copie finale reçue */ got: boolean[]; sec: boolean[]; stop: number; c: number; jury: number[][]; love: number[][]; force: number[][]; alias: string[][]; ok: boolean[]; gone: boolean[];
  gold: number; sc: number[]; pts: number[][]; bonus: number[]; /** un seul téléphone */ pass: boolean; who: number;
}
export type Tire = (cfg: Cfg, avant: string[], rd: number) => string[];
export const rnd = (n: number) => { const a = new Uint32Array(1); crypto.getRandomValues(a); return a[0] % n; };
export const shuffle = <T,>(l: T[]) => { const a = [...l]; for (let i = a.length - 1; i > 0; i--) { const j = rnd(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; };
/* ——— lire un mot ——— */
export const plat = (s: string) => s.replace(/œ/gi, 'oe').replace(/æ/gi, 'ae').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
const ART = /^(?:(?:l|d)\s*[’'`]\s*|(?:les?|la|une?|des|du)\s+)(?=\S)/;
/** sans l'article : « la baleine » compte pour B. On accepte aussi le mot tel quel, pour « La Rochelle » */
const nu = (s: string) => plat(s).trim().replace(ART, '');
const lettres = (s: string) => s.replace(/[^a-z0-9]/g, '');
export const cle = (s: string) => { const m = lettres(nu(s)); return m.length > 3 ? m.replace(/[sx]$/, '') : m; };
export const bonne = (s: string, L: string) => { const l = L.toLowerCase(); return lettres(nu(s))[0] === l || lettres(plat(s))[0] === l; };
/** ce que le jeu peut vérifier sans la table : '' si tout va bien, sinon ce qui cloche */
export function defaut(s: string, t: string, L: string, ban: string): '' | 'vide' | 'lettre' | 'bannie' | 'regle' {
  if (!lettres(plat(s))) return 'vide'; if (!bonne(s, L)) return 'lettre'; if (ban && plat(s).includes(ban.toLowerCase())) return 'bannie';
  const f = CONTRAINTES[t], l = L.toLowerCase(); return f && !f(lettres(nu(s)), s, l) && !f(lettres(plat(s)), s, l) ? 'regle' : '';
}
/* ——— partie ——— */
const grid = <T,>(a: number, b: number, v: T): T[][] => Array.from({ length: a }, () => Array(b).fill(v) as T[]);
const here = (S: State, p: number) => !S.gone[p];
export function create(ps: Player[], cfg: Cfg, tire: Tire, pass = false): State { const S = { sid: Math.random().toString(36).slice(2, 9), n: 0, ps, cfg: structuredClone(cfg), rd: 0, used: '', cols: [], sc: ps.map(() => 0), pass, gone: ps.map(() => false), post: rnd(ps.length) - 1 } as unknown as State; round(S, tire); return S; }
function round(S: State, tire: Tire, ps?: Player[]) {
  if (ps) { const sc = ps.map(p => { const i = S.ps.findIndex(x => x.id === p.id); return i < 0 ? 0 : S.sc[i]; }); S.ps = ps; S.sc = sc; }
  const N = S.ps.length, c = S.cfg; S.rd++; S.n++; if (S.rd === 1 || c.change || !S.cols.length) S.cols = tire(c, S.cols, S.rd).slice(0, COLS_MAX);
  let pool = [...(c.letters || CLASSIC.letters)].filter(x => !S.used.includes(x)); if (!pool.length) { S.used = S.used.slice(-1); pool = [...(c.letters || CLASSIC.letters)].filter(x => c.letters.length < 2 || !S.used.includes(x)); }
  S.L = pool[rnd(pool.length)]; S.used += S.L; const B = [...'AEIORSTNL'].filter(x => x !== S.L); S.ban = c.ban ? B[rnd(B.length)] : '';
  S.gone = S.ps.map(() => false); S.post = (S.post + 1) % N; S.words = grid(N, S.cols.length, ''); S.got = S.ps.map(() => false); S.sec = S.ps.map(() => false); S.ok = S.ps.map(() => false); S.stop = -1; S.c = 0; S.who = 0;
  S.jury = grid(S.cols.length, N, 0); S.love = grid(S.cols.length, N, -1); S.force = grid(S.cols.length, N, 0); S.alias = grid(S.cols.length, N, ''); S.gold = c.gold && S.cols.length > 1 ? rnd(S.cols.length) : -1; S.pts = []; S.bonus = S.ps.map(() => 0);
  S.ph = S.pass ? 'tour' : 'lettre';
}
export const plein = (w: string[]) => w.filter(x => lettres(plat(x || ''))).length;
/** groupe de mots identiques, écrit une fois par le premier de la liste */
const key = (S: State, c: number, p: number) => S.alias[c][p] || cle(S.words[p][c]);
export interface Juge { st: St[]; pts: number[]; /** premier joueur du même mot */ g: number[]; /** contestations, cœurs */ no: number[]; hearts: number[]; need: number[] }
const bits = (m: number) => { let k = 0; for (; m; m = Math.floor(m / 2)) k += m % 2; return k; }, has = (m: number, i: number) => Math.floor(m / 2 ** i) % 2 === 1;
export function juge(S: State, c: number): Juge {
  const N = S.ps.length, t = S.cols[c], K = S.ps.map((_, p) => key(S, c, p)), empty = S.ps.map((_, p) => !lettres(plat(S.words[p][c]))), g = K.map((k, p) => empty[p] ? p : K.findIndex((x, q) => !empty[q] && x === k));
  const no = g.map((a, p) => { if (empty[p]) return 0; let m = 0; for (let q = 0; q < N; q++) if (here(S, q) && g[q] !== a && has(S.jury[c][q], a)) m += 2 ** q; return bits(m); }), need = g.map(a => Math.floor(S.ps.filter((_, q) => here(S, q) && g[q] !== a).length / 2) + 1);
  const val = S.ps.map((_, p) => { if (empty[p]) return false; const f = g.map((a, q) => a === g[p] ? S.force[c][q] : 0).find(x => x); if (f) return f > 0; if (defaut(S.words[p][c], t, S.L, S.ban)) return false; return S.cfg.judge === 1 || S.pass || no[p] < need[p]; });
  const good = val.filter(Boolean).length, st = val.map((v, p): St => empty[p] ? 'v' : !v ? (S.force[c][p] >= 0 && defaut(S.words[p][c], t, S.L, S.ban) ? 'l' : 'n') : good === 1 ? 's' : g.filter(x => x === g[p]).length > 1 ? 'p' : 'u');
  const hearts = S.ps.map((_, p) => S.love[c].filter((q, w) => here(S, w) && q === p && w !== p).length), P = S.cfg.pts, x = S.gold === c ? 3 : 1;
  return { st, g, no, need, hearts, pts: st.map((s, p) => ((s === 's' ? P[0] : s === 'u' ? P[1] : s === 'p' ? P[2] : 0) + (val[p] ? hearts[p] * S.cfg.love : 0)) * x) };
}
function total(S: State) {
  const J = S.cols.map((_, c) => juge(S, c)); S.pts = S.ps.map((_, p) => J.map(j => j.pts[p])); S.bonus = S.ps.map((_, p) => { if (p !== S.stop || !S.cfg.pts[3]) return 0; const clean = J.every(j => 'psu'.includes(j.st[p])); return clean ? S.cfg.pts[3] : S.cfg.risk ? -S.cfg.pts[3] : 0; });
  S.sc = S.sc.map((x, p) => x + S.pts[p].reduce((a, b) => a + b, 0) + S.bonus[p]); S.ph = 'bilan'; S.ok = S.ps.map(() => false);
}
/** la partie est-elle jouée ? Égalité en tête : une manche de plus, comme dans la règle */
export function over(S: Pick<State, 'cfg' | 'rd' | 'sc'>) { const m = Math.max(...S.sc), tie = S.sc.filter(x => x === m).length > 1, end = (S.cfg.rounds > 0 && S.rd >= S.cfg.rounds) || (S.cfg.goal > 0 && m >= S.cfg.goal); return end && !tie; }
export type Act = { k: 'tire'; p: number } | { k: 'mots'; p: number; rd: number; w: string[]; f?: boolean } | { k: 'stop'; p: number; rd: number; w: string[] } | { k: 'seche'; p: number; rd: number; on: boolean } | { k: 'jury'; p: number; c: number; m: number } | { k: 'love'; p: number; c: number; q: number } | { k: 'ok'; p: number; n: string } | { k: 'force'; p: number; v: number } | { k: 'meme'; a: number; b: number };
const clean = (w: unknown, n: number) => Array.from({ length: n }, (_, i) => String((w as string[])?.[i] ?? '').replace(/\s+/g, ' ').slice(0, MOT_MAX));
/** un nom d'étape : évite qu'un « suite » en retard saute l'étape d'après */
export const etape = (S: Pick<State, 'rd' | 'ph' | 'c'>) => `${S.rd}.${S.ph}.${S.ph === 'tri' ? S.c : 0}`;
export function act(S: State, a: Act): boolean {
  const ok = go(S, a); if (ok) S.n++; return ok;
}
function go(S: State, a: Act): boolean {
  const N = S.ps.length; if ('p' in a && !(a.p >= 0 && a.p < N)) return false;
  switch (a.k) {
    case 'tire': if (S.ph !== 'lettre') return false; S.ph = 'ecrit'; return true;
    case 'mots': /* de retour après une coupure : ses mots comptent pour les colonnes pas encore triées */ if (a.f && a.rd === S.rd && S.ph === 'tri' && !S.pass && !S.got[a.p]) { const w = clean(a.w, S.cols.length); if (w[S.c].trim() !== S.words[a.p][S.c]) S.ok = S.ps.map(() => false); for (let i = S.c; i < w.length; i++) S.words[a.p][i] = w[i].trim(); S.got[a.p] = true; return true; } if (a.rd !== S.rd || (S.ph !== 'ecrit' && S.ph !== 'stop') || S.got[a.p]) return false; S.words[a.p] = clean(a.w, S.cols.length); if (a.f && S.ph === 'stop') { S.got[a.p] = true; if (S.got.every((g, i) => g || S.gone[i])) tri(S); } return true;
    case 'stop': { if (a.rd !== S.rd || S.ph !== 'ecrit' || !S.cfg.stop || S.stop >= 0) return false; const w = clean(a.w, S.cols.length); if (plein(w) < (S.cfg.all ? S.cols.length : 1)) return false; S.words[a.p] = w; S.stop = a.p; if (!S.cfg.grace) S.ph = 'stop'; return true; }
    case 'seche': if (a.rd !== S.rd || S.ph !== 'ecrit' || S.sec[a.p] === !!a.on) return false; S.sec[a.p] = !!a.on; if (S.sec.every((x, i) => x || S.gone[i])) S.ph = 'stop'; return true;
    case 'jury': { if (S.ph !== 'tri' || a.c !== S.c || S.jury[a.c][a.p] === a.m || !Number.isSafeInteger(a.m) || a.m < 0 || a.m >= 2 ** N) return false; const b = juge(S, a.c).st.join(''); S.jury[a.c][a.p] = a.m; if (juge(S, a.c).st.join('') !== b) S.ok = S.ok.map((x, i) => i === a.p && x); return true; }
    case 'love': if (S.ph !== 'tri' || a.c !== S.c || !S.cfg.love || a.q === a.p || a.q < -1 || a.q >= N || S.love[a.c][a.p] === a.q) return false; S.love[a.c][a.p] = a.q; return true;
    case 'ok': if (a.n !== etape(S) || S.ph !== 'tri' || S.ok[a.p]) return false; S.ok[a.p] = true; if (S.ok.every((x, i) => x || S.gone[i])) next(S); return true;
    case 'force': { if (S.ph !== 'tri') return false; const g = juge(S, S.c).g; S.force[S.c] = S.force[S.c].map((x, q) => g[q] === g[a.p] ? a.v : x); return true; }
    case 'meme': { if (S.ph !== 'tri' || a.a === a.b || !S.words[a.a]?.[S.c] || !S.words[a.b]?.[S.c]) return false; const g = juge(S, S.c).g; if (g[a.a] === g[a.b]) S.alias[S.c][a.a] = '#' + a.a; else { const k = '=' + Math.min(g[a.a], g[a.b]); S.alias[S.c] = S.alias[S.c].map((x, q) => g[q] === g[a.a] || g[q] === g[a.b] ? k : x); } return true; }
  }
}
function tri(S: State) { S.ph = 'tri'; S.c = 0; S.ok = S.ps.map(() => false); S.words.forEach(w => w.forEach((x, i) => { w[i] = x.trim(); })); if (S.words.every((w, p) => S.gone[p] || !w[0])) skip(S); }
/** une colonne où personne n'a rien écrit ne mérite pas qu'on s'arrête */
function skip(S: State) { while (S.c < S.cols.length && S.words.every(w => !w[S.c])) S.c++; if (S.c >= S.cols.length) total(S); }
/** l'étape suivante, demandée par l'hôte ou par l'horloge */
export function next(S: State, tire?: Tire, ps?: Player[]): boolean {
  S.n++;
  switch (S.ph) {
    case 'lettre': S.ph = 'ecrit'; return true; case 'tour': S.ph = 'ecrit'; return true;
    case 'ecrit': if (S.pass) { S.got[S.who] = true; if (S.who + 1 < S.ps.length) { S.who++; S.ph = 'tour'; } else tri(S); } else S.ph = 'stop'; return true;
    case 'stop': tri(S); return true; case 'tri': S.c++; S.ok = S.ps.map(() => false); skip(S); return true;
    case 'bilan': if (over(S)) S.ph = 'fin'; else if (tire) round(S, tire, ps); return true;
  }
  S.n--; return false;
}
export const stop = (S: State) => { if (S.ph === 'fin') return false; S.ph = 'fin'; S.n++; return true; };
/** qui est parti ne bloque plus la table ; ses mots déjà reçus comptent */
export function absent(S: State, gone: boolean[]): boolean {
  if (gone.join() === S.gone.join()) return false; S.gone = gone; S.n++;
  if (S.ph === 'stop' && S.got.every((g, i) => g || gone[i])) tri(S); else if (S.ph === 'tri' && S.ok.some(Boolean) && S.ok.every((x, i) => x || gone[i])) next(S); else if (S.ph === 'ecrit' && !S.pass && S.sec.some(Boolean) && S.sec.every((x, i) => x || gone[i])) S.ph = 'stop'; return true;
}
export const ranking = (S: { ps: Player[]; sc: number[] }) => S.sc.map((s, p) => ({ p, s, r: 1 + S.sc.filter(x => x > s).length })).sort((a, b) => b.s - a.s);
/* ——— ce que tout le monde a le droit de voir ——— */
export interface Pub {
  sid: string; n: number; ps: Player[]; cfg: Cfg; ph: Phase; rd: number; /** vide tant qu'elle n'est pas tirée */ L: string; ban: string; cols: string[]; post: number; stop: number; c: number; sec: boolean[]; ok: boolean[]; got: boolean[];
  /** cases remplies par chacun */ fill: number[]; /** la colonne en cours de tri */ W: string[]; J: Juge | null; gold: number; sc: number[]; pts: number[][]; bonus: number[]; pass: boolean; who: number;
}
export function pub(S: State): Pub {
  const t = S.ph === 'tri', hid = S.ph === 'lettre' || S.ph === 'tour', end = S.ph === 'bilan' || S.ph === 'fin';
  return { sid: S.sid, n: S.n, ps: S.ps, cfg: S.cfg, ph: S.ph, rd: S.rd, L: hid ? '' : S.L, ban: hid ? '' : S.ban, cols: S.cols, post: S.post, stop: S.stop, c: S.c, sec: [...S.sec], ok: [...S.ok], got: [...S.got], fill: S.words.map(plein), W: t ? S.words.map(w => w[S.c]) : [], J: t ? juge({ ...S, gold: -1 }, S.c) : null, gold: end ? S.gold : -1, sc: [...S.sc], pts: end ? S.pts : [], bonus: end ? S.bonus : [], pass: S.pass, who: S.who };
}
