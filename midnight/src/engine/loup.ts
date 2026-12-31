/* MIDNIGHT — le jeu de base : le Loup-Garou classique, règles d'origine. Tout ce qui se règle est dans Loup ; rien d'autre ne change la règle.
   La nuit se joue en temps (st) : 0 Voleur et Cupidon, la première nuit ; 1 Voyante, Salvateur, Loups-garous, Petite Fille ; 2 Sorcière. */
import { type Cfg, campOf, day, dusk, finish, type Job, living, NOBODY, type Out, pick, type Phase, type Rnd, type Role, type Secret, shuffle, type State, top, vote, type Winner } from './rules.ts';
export interface Loup {
  /** Sorcière, Cupidon, Petite Fille, Voleur, Ancien, Idiot du village ; -1 : selon le nombre de joueurs */ w: number; a: number; e: number; o: number; n: number; i: number;
  /** Capitaine : 0 aucun, 1 élu le premier matin, 2 tiré au sort */ cap: number;
  /** la Voyante voit la carte exacte, sinon seulement « loup » ou « pas loup » */ voit: boolean;
  /** la Sorcière peut se guérir elle-même */ soi: boolean; /** elle peut donner ses deux potions la même nuit */ deux: boolean;
  /** les loups doivent viser la même personne, sinon pas de victime */ entente: boolean;
  /** les loups gagnent dès qu'ils sont aussi nombreux que les autres ; sinon il leur faut le dernier villageois */ compte: boolean;
  /** on a le droit de ne désigner personne */ blanc: boolean; /** sans Capitaine, une égalité fait revoter */ bis: boolean;
  /** sur cent, le risque que la Petite Fille soit surprise quand elle regarde */ risque: number;
}
export const LOUP: Cfg = { mode: 'loup', inf: -1, l: -1, g: 0, c: -1, f: 0, p: 0, calm: false, show: true, open: true, clock: 180, one: false, moons: false, b: { w: -1, a: -1, e: -1, o: 0, n: 0, i: 0, cap: 1, voit: true, soi: true, deux: true, entente: true, compte: false, blanc: false, bis: true, risque: 20 } };
export type Sp = 'l' | 'w' | 'c' | 'a' | 'e' | 'g' | 'o' | 'n' | 'i';
/** les rôles à pouvoir, dans l'ordre où ils entrent quand la table grandit ; le nombre : présents d'office à partir de tant de personnes */
export const SPECS: [Sp, number][] = [['l', 5], ['w', 7], ['c', 6], ['a', 9], ['e', 8], ['g', 99], ['o', 99], ['n', 99], ['i', 99]];
export const wish = (c: Cfg, k: Sp) => k === 'l' || k === 'c' || k === 'g' ? c[k] : c.b![k];
/** deux loups de 8 à 11, trois au-delà, comme dans la règle ; un seul en dessous de 7 */
export const autoLoups = (n: number) => n < 7 ? 1 : n < 12 ? 2 : 3;
/** toutes les cartes de la partie ; avec le Voleur, deux de plus que de joueurs */
export function sac(c: Cfg, n: number): Role[] {
  const s = Math.max(1, Math.min(c.inf < 0 ? autoLoups(n) : c.inf, Math.ceil(n / 2) - 1)), sp = SPECS.filter(([k, d]) => { const w = wish(c, k); return w < 0 ? n >= d : w > 0; }).map(x => x[0]).slice(0, n - s), m = n + (sp.includes('o') ? 2 : 0);
  return [...Array(s).fill('s'), ...sp, ...Array(m - s - sp.length).fill('v')] as Role[];
}
/** ce qui s'ajoute à l'état d'une partie */
export interface Etat { /** temps de la nuit */ st: number; sac: Role[]; /** les deux cartes du milieu, pour le Voleur */ extra: Role[]; prey: number; guard: number; heal: boolean; kill: boolean; love: number[]; cap: number; /** l'Idiot démasqué ne vote plus */ mute: boolean[]; /** l'Ancien a encore sa seconde vie */ old: boolean; /** le village a tué l'Ancien : plus de pouvoirs */ nopow: boolean; /** on élit le Capitaine */ el: boolean; wait: { p: number; k: 'c' | 'm' | 't' }[]; spy: [number, number, number][]; caught: boolean; /** qui vient de tomber, dans l'ordre */ fell: number[]; /** dont de chagrin */ sad: number[]; /** un seul téléphone posé au centre, yeux fermés */ eyes: boolean; /** après Cupidon, chacun relit sa carte */ re: boolean; chosen: boolean }
export const vide = (n: number): Etat => ({ st: 0, sac: [], extra: [], prey: -1, guard: -1, heal: true, kill: true, love: [], cap: -1, mute: Array(n).fill(false), old: true, nopow: false, el: false, wait: [], spy: [], caught: false, fell: [], sad: [], eyes: false, re: false, chosen: false });
export function distribue(S: State, r: Rnd) {
  const n = S.ps.length, B = sac(S.cfg, n); let d = shuffle(B, r); for (let i = 0; i < 200 && !d.slice(0, n).includes('s'); i++) d = shuffle(B, r);
  if (!d.slice(0, n).includes('s')) { const k = d.indexOf('s'), j = Math.floor(r() * n);[d[k], d[j]] = [d[j], d[k]]; } S.sac = B; S.roles = d.slice(0, n); S.extra = d.slice(n);
}
const opt = (S: State) => S.cfg.b!, wolves = (S: State) => living(S).filter(p => S.roles[p] === 's'), holder = (S: State, r: Role) => S.roles.findIndex((x, p) => x === r && S.alive[p]);
export const partner = (S: { love: number[] }, p: number) => S.love.length === 2 && S.love.includes(p) ? S.love[0] === p ? S.love[1] : S.love[0] : -1;
/** couple formé d'un loup et de quelqu'un du village : il gagne seul contre tous */
export const mixed = (love: number[], roles: Role[]) => love.length === 2 && campOf(roles[love[0]]) !== campOf(roles[love[1]]);
/** le geste du moment. z : dormir ; w : toucher une fenêtre au hasard, pour que rien ne se devine */
export function jobL(S: State, p: number): Job {
  const r = S.roles[p], off = S.nopow && r !== 's'; if (S.st === 0) return r === 'o' ? 'o' : r === 'a' ? 'a' : 'z'; if (S.st === 2) return r === 'w' && !off ? 'p' : 'z'; return r === 's' ? 'b' : off ? 'w' : r === 'l' || r === 'g' || r === 'e' ? r : 'w';
}
/** potions : 64 si elle guérit, plus 1 + la personne empoisonnée */
export const potion = (heal: boolean, q: number) => (heal ? 64 : 0) + q + 1, lis = (c: number) => ({ heal: c >= 64, q: c % 64 - 1 }), couple = (a: number, b: number) => a * 16 + b;
/** la victime telle que la voit la Sorcière */
export const victime = (S: State) => S.prey >= 0 && S.prey !== S.guard ? S.prey : -1;
export function canL(S: State, p: number, q: number): boolean {
  if (S.ph !== 'night' || !S.alive[p] || !Number.isInteger(q)) return false; const n = S.ps.length, ok = (i: number) => i >= 0 && i < n && S.alive[i];
  switch (jobL(S, p)) {
    case 'z': return q === p; case 'w': case 'l': return ok(q) && q !== p; case 'b': { const l = partner(S, p); return ok(q) && S.roles[q] !== 's' && l !== q || (q === p && !living(S).some(i => S.roles[i] !== 's' && i !== l)); } case 'g': return ok(q) && S.last[p] !== q; case 'e': return q === p || q === NOBODY;
    case 'o': return q === 0 || q === 1 || (q === NOBODY && !S.extra.every(r => r === 's')); case 'a': return q >= 0 && ok(q >> 4) && ok(q % 16) && q >> 4 !== q % 16;
    case 'p': { if (q < 0 || q > 64 + n) return false; const c = lis(q), v = victime(S); if (c.heal && (!S.heal || v < 0 || (v === p && !opt(S).soi))) return false; if (c.q >= 0 && (!S.kill || !ok(c.q) || c.q === p || c.q === partner(S, p))) return false; return !(c.heal && c.q >= 0 && !opt(S).deux); }
  } return false;
}
export function pickL(S: State, p: number, q: number, r: Rnd): boolean {
  if (!canL(S, p, q)) return false; const j = jobL(S, p); if (S.picks[p] !== -1 && (j !== 'b' || S.picks[p] === q)) return false; S.picks[p] = q; const N = S.night;
  if (j === 'l') { const c = campOf(S.roles[q]) === 's' ? 1 : 0; S.logs[p].push(opt(S).voit ? [N, q, c, S.roles[q]] : [N, q, c]); S.log.push([N, 'l', p, q]); }
  if (j === 'o' && q >= 0) { S.roles[p] = S.extra[q]; S.extra[q] = 'o'; S.log.push([N, 't', p, -1]); if (S.roles[p] === 'a') S.picks[p] = -1; }
  if (j === 'a') { S.love = [q >> 4, q % 16].sort((a, b) => a - b); S.log.push([N, 'a', S.love[0], S.love[1]]); }
  if (j === 'e' && q === NOBODY) { const w = pick(wolves(S), r), o = living(S).filter(i => i !== p && S.roles[i] !== 's'); if (w !== undefined && o.length) { const l = shuffle([w, pick(o, r)], r); S.spy.push([N, l[0], l[1]]); } S.log.push([N, 'e', p, -1]); if (r() * 100 < opt(S).risque) S.caught = true; }
  return true;
}
const cibles = (S: State) => wolves(S).map(p => S.picks[p]).filter(q => q >= 0 && S.roles[q] !== 's');
export function readyL(S: State): 'non' | 'oui' | 'split' { if (S.ph !== 'night' || living(S).some(p => S.picks[p] === -1)) return 'non'; return S.st === 1 && !(S.night === 1 && S.cfg.calm) && new Set(cibles(S)).size > 1 ? 'split' : 'oui'; }
/** y a-t-il un prélude (Voleur, Cupidon) ? */ export const prelude = (S: State) => S.sac.includes('o') || S.sac.includes('a');
/** appelle-t-on encore ce rôle ? Oui tant qu'on n'a pas vu sa carte : sinon son silence trahirait sa mort, ou les cartes du Voleur */
export const called = (S: State, r: Role) => S.sac.includes(r) && !S.nopow && !(S.cfg.show && S.roles.some((x, p) => x === r && !S.alive[p]));
const temps = (S: State, st: number) => { S.ph = 'night'; S.st = st; S.picks = S.ps.map(() => -1); };
export function duskL(S: State) { S.last = S.last.map((_, p) => S.roles[p] === 'g' ? S.guard : -1); S.prey = S.guard = -1; S.caught = false; S.fell = []; S.sad = []; S.wait = []; S.el = false; temps(S, S.night === 1 && prelude(S) ? 0 : 1); }
/** fin d'un temps de la nuit */
export function nightL(S: State, r: Rnd) {
  S.n++; const N = S.night;
  if (S.st === 0) { if (S.eyes) { S.ph = 'deal'; S.re = true; S.seen = S.alive.map(a => !a); S.st = 1; } else temps(S, 1); return true; }
  if (S.st === 1) {
    const T = cibles(S), g = holder(S, 'g'); S.prey = -1; if (!(N === 1 && S.cfg.calm) && T.length) { const t = S.ps.map(() => 0); T.forEach(q => t[q]++); const m = top(t); if (new Set(T).size === 1 || !opt(S).entente) S.prey = pick(m, r); if (S.prey >= 0) S.log.push([N, 'b', wolves(S).find(p => S.picks[p] === S.prey)!, S.prey]); else S.log.push([N, 'n', wolves(S)[0], -1]); }
    if (g >= 0 && S.picks[g] >= 0 && !S.nopow) { S.guard = S.picks[g]; S.log.push([N, 'g', g, S.guard]); } if (S.caught) { const e = holder(S, 'e'); if (e >= 0) { S.prey = e; if (S.guard === e) S.guard = -1; } }
    if (called(S, 'w')) { temps(S, 2); return true; }
  }
  const w = holder(S, 'w'), c = S.st === 2 && w >= 0 && S.picks[w] >= 0 ? lis(S.picks[w]) : { heal: false, q: -1 }, v = victime(S); S.fell = []; S.sad = [];
  if (S.prey >= 0 && v < 0) S.log.push([N, 'h', S.prey, holder(S, 'g')]); let dead = v; if (c.heal && v >= 0) { S.heal = false; dead = -1; S.log.push([N, 'w', w, v]); } if (dead >= 0 && S.roles[dead] === 'n' && S.old && !S.nopow) { S.old = false; S.log.push([N, 'r', dead, -1]); dead = -1; }
  if (c.q >= 0) { S.kill = false; S.log.push([N, 'k', w, c.q]); } if (dead >= 0) tombe(S, dead, true); if (c.q >= 0) tombe(S, c.q);
  S.news = { dead: [...S.fell], held: false, talk: -1 }; S.ph = 'dawn'; S.from = 'dawn'; return true;
}
/** quelqu'un meurt : son amour le suit, le Chasseur tire, le Capitaine nomme */
function tombe(S: State, q: number, loup = false, chagrin = false) {
  if (!S.alive[q]) return; S.alive[q] = false; S.fell.push(q); if (chagrin) S.sad.push(q); S.log.push([S.night, chagrin ? 'y' : 'd', q, -1]); const r = S.roles[q]; if (r === 'n' && !loup) S.nopow = true; if (r === 'c' && !S.nopow) S.wait.unshift({ p: q, k: 'c' }); if (S.cap === q) S.wait.push({ p: q, k: 'm' }); const a = partner(S, q); if (a >= 0) tombe(S, a, loup, true);
}
/** la sentence du village */
function sentence(S: State, q: number) { S.fell = []; S.sad = []; if (S.roles[q] === 'i' && !S.mute[q] && !S.nopow) { S.mute[q] = true; S.log.push([S.night, 'i', q, -1]); if (S.cap === q) S.cap = -1; return; } S.log.push([S.night, 'o', q, -1]); tombe(S, q); }
export const votants = (S: State) => living(S).filter(p => !S.mute[p]);
export function canVote(S: State, p: number, q: number): boolean {
  const L = S.cand || living(S), l = partner(S, p); if (!S.alive[p] || S.mute[p]) return false; if (S.el) return L.includes(q); if (q === NOBODY) return opt(S).blanc || !L.some(i => i !== p && i !== l); return L.includes(q) && q !== p && q !== l;
}
export function countL(S: State) {
  const t = S.ps.map(() => 0); let none = 0; votants(S).forEach(p => { const q = S.votes[p], k = p === S.cap && !S.el ? 2 : 1; if (q >= 0) t[q] += k; else if (q === NOBODY) none += k; }); const m = top(t), best = m.length ? t[m[0]] : 0;
  closeL(S, !best || (opt(S).blanc && best <= none) ? -2 : m.length > 1 ? -1 : m[0], t, m.length > 1 ? m : [], none, S.cfg.open ? [...S.votes] : null);
}
/** dépouillement : une personne, -1 égalité, -2 personne */
export function closeL(S: State, p: number, tally: number[], tie: number[], none: number, votes: number[] | null) {
  S.ph = 'dusk'; S.from = 'dusk'; S.fell = []; S.sad = []; const o: Out = S.out = { p, votes, tally, tie, none, again: false };
  if (S.el) { if (p < 0) { if (p === -1 && !S.cand) { o.again = true; S.cand = tie; return; } o.p = pick(p === -1 && tie.length ? tie : living(S), Math.random); } S.cap = o.p; S.chosen = true; S.cand = null; S.log.push([S.night, 'm', o.p, -1]); return; }
  if (p >= 0) { S.cand = null; sentence(S, p); return; } if (p === -1) { if (S.cap >= 0 && S.alive[S.cap]) { S.cand = tie; S.wait = [{ p: S.cap, k: 't' }]; return; } if (opt(S).bis && !S.cand) { o.again = true; S.cand = tie; return; } } S.cand = null;
}
/** dernières volontés : c le Chasseur tire, m le Capitaine nomme, t le Capitaine tranche */
export function bellL(S: State, p: number, q: number): boolean {
  const b = S.bell; if (S.ph !== 'bell' || !b || b.p !== p || b.q !== -1 || !S.alive[q] || (b.k === 't' && !S.cand?.includes(q))) return false; b.q = q; S.fell = []; S.sad = [];
  if (b.k === 'm') { S.cap = q; S.log.push([S.night, 'm', q, -1]); } else if (b.k === 't') { S.cand = null; sentence(S, q); } else { S.log.push([S.night, 'c', p, q]); tombe(S, q); } return true;
}
function suite(S: State, r: Rnd): boolean {
  S.n++; const w = winL(S), k = S.wait[0]; if (k && !(w && k.k === 'm')) { S.wait.shift(); S.fell = []; S.sad = []; S.bell = { p: k.p, q: -1, k: k.k }; S.ph = 'bell'; return true; }
  if (w) { finish(S, w); return true; } S.wait = []; S.bell = null;
  if (S.out?.again) { const c = S.cand; vote(S); S.cand = c; S.out = null; return true; }
  if (S.el) { S.el = false; day(S); return true; }
  if (S.from === 'dawn') { S.fell = []; S.sad = []; if (!S.chosen && opt(S).cap) { if (opt(S).cap === 2) { S.cap = pick(living(S), r); S.chosen = true; S.log.push([S.night, 'm', S.cap, -1]); } else { day(S); S.el = true; vote(S); return true; } } day(S); return true; }
  dusk(S, r); return true;
}
export function nextL(S: State, r: Rnd): boolean {
  switch (S.ph as Phase) {
    case 'deal': S.seen = S.ps.map(() => true); return lu(S, r); case 'night': return nightL(S, r); case 'dawn': case 'dusk': return suite(S, r);
    case 'bell': { const b = S.bell!; if (b.q === -1) { if (b.k === 'm') S.cap = pick(living(S), r) ?? -1; S.cand = null; b.q = NOBODY; } return suite(S, r); }
    case 'day': vote(S); S.n++; return true; case 'vote': countL(S); S.n++; return true; default: return false;
  }
}
/** toutes les cartes sont lues */
export function lu(S: State, r: Rnd) { S.n++; if (S.re) { S.re = false; temps(S, 1); } else dusk(S, r); return true; }
export function winL(S: State): Winner | null {
  const L = living(S), s = wolves(S).length; if (!L.length) return '0'; if (L.length === 2 && mixed(S.love, S.roles) && S.love.every(p => S.alive[p])) return 'a'; if (!s) return 'v'; return s === L.length || (opt(S).compte && s * 2 >= L.length && !(mixed(S.love, S.roles) && S.alive[S.love[0]])) ? 's' : null;
}
/** un départ ne tue personne d'autre */
export function leaveL(S: State, p: number) { S.love = S.love.includes(p) ? [] : S.love; if (S.cap === p) S.cap = -1; S.wait = S.wait.filter(x => x.p !== p); if (S.prey === p) S.prey = -1; if (S.ph === 'bell' && S.bell?.p === p && S.bell.q === -1) { S.bell.q = NOBODY; S.cand = null; } }
export function secretL(S: State, p: number, s: Secret) {
  const r = S.roles[p], night = S.ph === 'night'; if (r === 's') { s.al = S.ps.flatMap((_, i) => i !== p && S.roles[i] === 's' ? [i] : []); s.ap = s.al.map(i => night && S.st === 1 && S.alive[i] && S.picks[i] !== i ? S.picks[i] : -1); }
  if (!(night && S.st === 0) && partner(S, p) >= 0) s.lo = partner(S, p); if (r === 'a' && S.love.length) s.am = [...S.love]; if (r === 'o' && night && S.st === 0) s.ce = [...S.extra]; if (r === 'e' && S.spy.length) s.sp = S.spy; if (r === 'g' && night && S.last[p] >= 0) s.no = S.last[p]; if (r === 'w') { s.po = +S.heal + 2 * +S.kill; if (night && S.st === 2) s.pr = victime(S); } if (r === 'n') s.vi = +S.old;
}
/** qui gagne, une fois la partie finie */
export const gagne = (p: number, roles: Role[], win: Winner, love: number[]) => win === 'a' ? love.includes(p) : mixed(love, roles) && love.includes(p) ? false : campOf(roles[p]) === win;
/** sur un seul téléphone au centre : ce que font, d'office, les gens qui dorment */
export function dorment(S: State, ...j: Job[]) { let n = 0; for (const p of living(S)) if (S.picks[p] === -1) { const k = jobL(S, p); if (j.includes(k)) { S.picks[p] = k === 'z' || k === 'e' ? p : k === 'p' ? 0 : k === 'w' ? living(S).find(i => i !== p) ?? p : NOBODY; n++; } } return n; }
/** les loups, autour du téléphone, montrent une seule personne ; -1 : pas d'accord */
export function meute(S: State, q: number): boolean { if (S.ph !== 'night' || S.st !== 1 || (q >= 0 && (!S.alive[q] || S.roles[q] === 's'))) return false; wolves(S).forEach(p => { S.picks[p] = q >= 0 ? q : p; }); return true; }
export const quiJoue = holder;
