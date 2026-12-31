/* MIDNIGHT — le jeu de base : le Loup-Garou classique, règles d'origine. Tout ce qui se règle est dans Loup ; rien d'autre ne change la règle.
   La nuit se joue en temps (st) : 0 la première nuit seulement, Voleur, Cupidon, Enfant sauvage, Chien-loup ; 1 Voyante, Salvateur, Renard, Corbeau, Somnambule, Petite Fille et tous les loups ;
   2 ce que les loups particuliers et le Joueur de flûte ajoutent, si l'une de ces cartes est là ; 3 la Sorcière. */
import { calm, type Cfg, campOf, day, estLoup, dusk, finish, type Job, living, NOBODY, type Out, pick, type Phase, type Rnd, type Role, type Secret, shuffle, type State, top, vote, type Winner } from './rules.ts';
export interface Loup {
  /** Sorcière, Cupidon, Petite Fille, Voleur, Ancien, Idiot du village ; -1 : selon le nombre de joueurs */ w: number; a: number; e: number; o: number; n: number; i: number;
  /** Capitaine : 0 aucun, 1 élu le premier matin, 2 tiré au sort */ cap: number;
  /** la Voyante voit la carte exacte, sinon seulement « loup » ou « pas loup » */ voit: boolean;
  /** la Sorcière peut se guérir elle-même */ soi: boolean; /** elle peut donner ses deux potions la même nuit */ deux: boolean;
  /** les loups doivent viser la même personne, sinon pas de victime */ entente: boolean;
  /** les loups gagnent dès qu'ils sont aussi nombreux que les autres ; sinon il leur faut le dernier villageois */ compte: boolean;
  /** on a le droit de ne désigner personne */ blanc: boolean; /** sans Capitaine, une égalité fait revoter */ bis: boolean;
  /** sur cent, le risque que la Petite Fille soit surprise quand elle regarde */ risque: number;
  /** les cartes des extensions et les cartes inventées, une lettre chacune */ x: string;
}
export const LOUP: Cfg = { mode: 'loup', inf: -1, l: -1, g: 0, c: -1, f: 0, p: 0, calm: false, show: true, open: true, clock: 180, one: false, moons: false, b: { w: -1, a: -1, e: -1, o: 0, n: 0, i: 0, cap: 1, voit: true, soi: true, deux: true, entente: true, compte: false, blanc: false, bis: true, risque: 20, x: '' } };
export type Sp = 'l' | 'w' | 'c' | 'a' | 'e' | 'g' | 'o' | 'n' | 'i';
/** les rôles à pouvoir, dans l'ordre où ils entrent quand la table grandit ; le nombre : présents d'office à partir de tant de personnes */
export const SPECS: [Sp, number][] = [['l', 5], ['w', 7], ['c', 6], ['a', 9], ['e', 8], ['g', 99], ['o', 99], ['n', 99], ['i', 99]];
/** les cartes en plus. Loups : elles remplacent un Loup-garou ordinaire. Sœurs et frères arrivent à deux et à trois */
export const LOUPS_X: Role[] = ['G', 'I', 'H', 'B'], EXTRA: Role[] = ['r', 'k', 'h', 'd', 'm', 't', 'u', 'x', 'b', 'y', 'z', 'V', 'j', 'q', 'X', 'N', 'F'], INVENTE: Role[] = ['N', 'F', 'H'];
const pese = (r: Role) => r === 'y' ? 2 : r === 'z' ? 3 : 1;
export const wish = (c: Cfg, k: Sp) => k === 'l' || k === 'c' || k === 'g' ? c[k] : c.b![k];
/** deux loups de 8 à 11, trois au-delà, comme dans la règle ; un seul en dessous de 7 */
export const autoLoups = (n: number) => n < 7 ? 1 : n < 12 ? 2 : 3;
/** toutes les cartes de la partie ; avec le Voleur, deux de plus que de joueurs */
export function sac(c: Cfg, n: number): Role[] {
  const cap = Math.max(1, Math.ceil(n / 2) - 1), X = [...c.b!.x || ''] as Role[], W = LOUPS_X.filter(r => X.includes(r)), veut = W.length + +(W.length === 1 && W[0] === 'B');
  const s = Math.max(1, Math.min(Math.max(c.inf < 0 ? autoLoups(n) : c.inf, veut), cap)), w = W.slice(0, s), L = w.length === 1 && w[0] === 'B' && s === 1 ? [] : w;
  const veux: Role[] = [...SPECS.filter(([k]) => wish(c, k) > 0).map(x => x[0] as Role), ...EXTRA.filter(r => X.includes(r))], auto = SPECS.filter(([k, d]) => wish(c, k) < 0 && n >= d).map(x => x[0] as Role);
  /* ce qui est choisi passe avant ce qui n'est que conseillé */ let place = n - s; const la = new Set<Role>(), sp: Role[] = []; for (const r of [...veux, ...auto]) if (pese(r) <= place) { place -= pese(r); la.add(r); } for (const r of [...SPECS.map(x => x[0] as Role), ...EXTRA]) if (la.has(r)) for (let i = 0; i < pese(r); i++) sp.push(r);
  const m = n + (sp.includes('o') ? 2 : 0); return [...Array(s - L.length).fill('s'), ...L, ...sp, ...Array(m - s - sp.length).fill('v')] as Role[];
}
/** ce qui s'ajoute à l'état d'une partie */
export interface Etat { /** temps de la nuit */ st: number; sac: Role[]; /** les deux cartes du milieu, pour le Voleur */ extra: Role[]; prey: number; guard: number; heal: boolean; kill: boolean; love: number[]; cap: number; /** l'Idiot démasqué ne vote plus */ mute: boolean[]; /** l'Ancien a encore sa seconde vie */ old: boolean; /** le village a tué l'Ancien : plus de pouvoirs */ nopow: boolean; /** on élit le Capitaine */ el: boolean; wait: { p: number; k: 'c' | 'm' | 't' | 'f' | 'b' }[]; spy: [number, number, number][]; caught: boolean; /** qui vient de tomber, dans l'ordre */ fell: number[]; /** dont de chagrin */ sad: number[]; /** un seul téléphone posé au centre, yeux fermés */ eyes: boolean; /** après Cupidon, chacun relit sa carte */ re: boolean; chosen: boolean;
  /** l'ours du Montreur : 1 il grogne, 0 il se tait, -1 pas d'ours */ ours: number; /** la personne que le Corbeau accuse, à la vue de tous */ corb: number; /** privée de vote par le Bouc émissaire */ prive: number; /** cartes montrées à tous du vivant de leur porteur, telles qu'elles étaient ce jour-là */ vue: (Role | null)[]; /** second vote exigé par le Juge */ bis2: boolean; /** le secret du reste */ z: Cache }
/** ce que personne d'autre que l'hôte ne sait */
export interface Cache { /** modèle de l'Enfant sauvage */ model: number; /** la carte d'avant, pour qui est devenu loup */ was: (Role | null)[]; charm: number[]; brume: number; prey2: number; prey3: number; rust: number; infect: boolean; ruse: boolean; /** un loup est déjà mort */ mortL: boolean; /** Juge : 0 rien, 1 demandé, 2 utilisé */ juge: number; arme: boolean; ange: boolean; /** le premier vote n'a pas encore eu lieu */ prem: boolean; priveN: number; /** ce qu'ont flairé le Renard et la Somnambule */ fl: [number, number, number][][] }
const cache = (n: number): Cache => ({ model: -1, was: Array(n).fill(null), charm: [], brume: -1, prey2: -1, prey3: -1, rust: -1, infect: true, ruse: true, mortL: false, juge: 0, arme: false, ange: false, prem: true, priveN: -1, fl: Array.from({ length: n }, () => []) });
export const vide = (n: number): Etat => ({ st: 0, sac: [], extra: [], prey: -1, guard: -1, heal: true, kill: true, love: [], cap: -1, mute: Array(n).fill(false), old: true, nopow: false, el: false, wait: [], spy: [], caught: false, fell: [], sad: [], eyes: false, re: false, chosen: false, ours: -1, corb: -1, prive: -1, vue: Array(n).fill(null), bis2: false, z: cache(n) });
export function distribue(S: State, r: Rnd) {
  const n = S.ps.length, B = sac(S.cfg, n), meneur = (l: Role[]) => l.some(x => campOf(x) === 's'), bon = (d: Role[]) => meneur(d.slice(0, n)) && !d.slice(n).some(x => x === 'y' || x === 'z'); let d = shuffle(B, r); for (let i = 0; i < 400 && !bon(d); i++) d = shuffle(B, r);
  if (!meneur(d.slice(0, n))) { const k = d.findIndex(x => campOf(x) === 's'), j = Math.floor(r() * n);[d[k], d[j]] = [d[j], d[k]]; } S.sac = B; S.roles = d.slice(0, n); S.extra = d.slice(n); S.vue = S.roles.map(x => x === 'V' ? x : null);
}
const opt = (S: State) => S.cfg.b!, wolves = (S: State) => living(S).filter(p => estLoup(S.roles[p])), holder = (S: State, r: Role) => S.roles.findIndex((x, p) => x === r && S.alive[p]);
export const partner = (S: { love: number[] }, p: number) => S.love.length === 2 && S.love.includes(p) ? S.love[0] === p ? S.love[1] : S.love[0] : -1;
/** couple formé d'un loup et de quelqu'un du village : il gagne seul contre tous */
export const mixed = (love: number[], roles: Role[]) => love.length === 2 && campOf(roles[love[0]]) !== campOf(roles[love[1]]);
/** le geste du moment. z : dormir ; w : toucher une fenêtre au hasard, pour que rien ne se devine */
export function jobL(S: State, p: number): Job {
  const r = S.roles[p], loup = estLoup(r), off = ((S.nopow || S.moon === 'noire') && campOf(r) === 'v') || (S.smoke === p && !loup), Z = S.z;
  if (S.st === 0) return r === 'o' ? 'o' : r === 'a' ? 'a' : r === 'h' && Z.model < 0 ? 'h' : r === 'd' ? 'd' : 'z';
  if (S.st === 2) return r === 'G' ? Z.mortL || calm(S) ? 'z' : 'G' : r === 'I' ? Z.infect && S.prey >= 0 && !estLoup(S.roles[S.prey]) ? 'I' : 'z' : r === 'B' ? S.night % 2 === 0 && wolves(S).some(i => i !== p) ? 'B' : 'z' : r === 'H' ? 'H' : r === 'j' && !off && aCharmer(S, p).length ? 'j' : 'z';
  if (S.st === 3) return r === 'w' && !off ? 'p' : 'z';
  return loup ? 'b' : off ? 'w' : r === 'l' || r === 'g' || r === 'e' || r === 'k' || r === 'N' ? r : r === 'r' && Z.ruse ? 'r' : 'w';
}
/** qui n'est pas encore sous le charme */
export const aCharmer = (S: State, p: number) => living(S).filter(i => i !== p && !S.z.charm.includes(i));
/** la carte change : la personne rejoint les loups */
const devient = (S: State, p: number) => { S.z.was[p] ||= S.roles[p]; S.roles[p] = 's'; S.log.push([S.night, 'T', p, -1]); };
/** la personne vivante la plus proche, d'un côté ou de l'autre de la table */
const voisin = (S: State, p: number, d: 1 | -1) => { const n = S.ps.length; for (let i = 1; i < n; i++) { const q = (p + d * i + n * i) % n; if (S.alive[q]) return q; } return p; };
/** potions : 64 si elle guérit, plus 1 + la personne empoisonnée */
export const potion = (heal: boolean, q: number) => (heal ? 64 : 0) + q + 1, lis = (c: number) => ({ heal: c >= 64, q: c % 64 - 1 }), couple = (a: number, b: number) => a * 16 + b;
/** la victime telle que la voit la Sorcière */
export const victime = (S: State) => S.prey >= 0 && S.prey !== S.guard ? S.prey : -1;
export function canL(S: State, p: number, q: number): boolean {
  if (S.ph !== 'night' || !S.alive[p] || !Number.isInteger(q)) return false; const n = S.ps.length, ok = (i: number) => i >= 0 && i < n && S.alive[i];
  switch (jobL(S, p)) {
    case 'z': return q === p; case 'w': case 'l': return ok(q) && q !== p; case 'b': { const l = partner(S, p); return ok(q) && !estLoup(S.roles[q]) && l !== q || (q === p && !living(S).some(i => !estLoup(S.roles[i]) && i !== l)); } case 'g': return ok(q) && S.last[p] !== q; case 'e': return q === p || q === NOBODY;
    case 'o': return q === 0 || q === 1 || (q === NOBODY && !S.extra.every(r => r === 's')); case 'a': return q >= 0 && ok(q >> 4) && ok(q % 16) && q >> 4 !== q % 16;
    case 'h': case 'N': return ok(q) && q !== p; case 'd': case 'I': return q === 0 || q === 1; case 'r': case 'k': return ok(q); case 'H': return q === NOBODY || (ok(q) && !estLoup(S.roles[q]));
    case 'G': return q === NOBODY || (ok(q) && !estLoup(S.roles[q]) && q !== S.prey && q !== partner(S, p)); case 'B': return q === NOBODY || (ok(q) && q !== p && estLoup(S.roles[q]) && q !== partner(S, p));
    case 'j': { const l = aCharmer(S, p), a = q >> 4, b = q % 16; return q >= 0 && l.includes(a) && l.includes(b) && (a !== b || l.length === 1); }
    case 'p': { if (q < 0 || q > 64 + n) return false; const c = lis(q), v = victime(S); if (c.heal && (!S.heal || v < 0 || (v === p && !opt(S).soi))) return false; if (c.q >= 0 && (!S.kill || !ok(c.q) || c.q === p || c.q === partner(S, p))) return false; return !(c.heal && c.q >= 0 && !opt(S).deux); }
  } return false;
}
export function pickL(S: State, p: number, q: number, r: Rnd): boolean {
  if (!canL(S, p, q)) return false; const j = jobL(S, p); if (S.picks[p] !== -1 && (j !== 'b' || S.picks[p] === q)) return false; S.picks[p] = q; const N = S.night;
  if (j === 'l') { const c = estLoup(S.roles[q]) ? 1 : 0; S.logs[p].push(opt(S).voit ? [N, q, c, S.roles[q]] : [N, q, c]); S.log.push([N, 'l', p, q]); }
  if (j === 'o' && q >= 0) { S.roles[p] = S.extra[q]; S.extra[q] = 'o'; S.log.push([N, 't', p, -1]); if (S.roles[p] === 'V') S.vue[p] = 'V'; if (['a', 'h', 'd'].includes(S.roles[p])) S.picks[p] = -1; }
  if (j === 'h') { S.z.model = q; S.log.push([N, 'H', p, q]); } if (j === 'd' && q === 1) devient(S, p);
  if (j === 'r') { const o = +[voisin(S, q, -1), q, voisin(S, q, 1)].some(i => estLoup(S.roles[i])); S.z.fl[p].push([N, q, o]); if (!o) S.z.ruse = false; S.log.push([N, 'R', p, q]); }
  if (j === 'N') { S.z.fl[p].push([N, q, +(jobL(S, q) !== 'w')]); S.log.push([N, 'N', p, q]); }
  if (j === 'a') { S.love = [q >> 4, q % 16].sort((a, b) => a - b); S.log.push([N, 'a', S.love[0], S.love[1]]); }
  if (j === 'e' && q === NOBODY) { const w = pick(wolves(S), r), o = living(S).filter(i => i !== p && !estLoup(S.roles[i])); if (w !== undefined && o.length) { const l = shuffle([w, pick(o, r)], r); S.spy.push([N, l[0], l[1]]); } S.log.push([N, 'e', p, -1]); if (r() * 100 < opt(S).risque) S.caught = true; }
  return true;
}
const cibles = (S: State) => wolves(S).map(p => S.picks[p]).filter(q => q >= 0 && !estLoup(S.roles[q]));
export function readyL(S: State): 'non' | 'oui' | 'split' { if (S.ph !== 'night' || living(S).some(p => S.picks[p] === -1)) return 'non'; return S.st === 1 && !calm(S) && new Set(cibles(S)).size > 1 ? 'split' : 'oui'; }
/** les cartes qui n'agissent qu'au début de la première nuit */ export const PRELUDE: Role[] = ['o', 'a', 'h', 'd'], prelude = (S: { sac: Role[] }) => S.sac.some(r => PRELUDE.includes(r));
/** celles qui agissent après les loups */ export const TARD: Role[] = ['I', 'G', 'B', 'H', 'j'];
/** appelle-t-on encore ce rôle ? Oui tant qu'on n'a pas vu sa carte : sinon son silence trahirait sa mort, ou les cartes du Voleur */
export const called = (S: State, r: Role) => S.sac.includes(r) && !(S.nopow && campOf(r) === 'v') && !(S.cfg.show && S.roles.some((x, p) => x === r && !S.alive[p]));
const temps = (S: State, st: number) => { S.ph = 'night'; S.st = st; S.picks = S.ps.map(() => -1); };
export function duskL(S: State) { const Z = S.z; S.last = S.last.map((_, p) => S.roles[p] === 'g' ? S.guard : -1); S.prey = S.guard = Z.prey2 = Z.prey3 = S.corb = S.ours = -1; S.bis2 = false; S.smoke = Z.brume; Z.brume = -1; S.prive = Z.priveN; Z.priveN = -1; S.caught = false; S.fell = []; S.sad = []; S.wait = []; S.el = false; temps(S, S.night === 1 && prelude(S) ? 0 : 1); }
/** fin d'un temps de la nuit */
export function nightL(S: State, r: Rnd) {
  S.n++; const N = S.night;
  if (S.st === 0) { if (S.eyes && S.sac.includes('a')) { S.ph = 'deal'; S.re = true; S.seen = S.alive.map(a => !a); S.st = 1; } else temps(S, 1); return true; }
  if (S.st === 1) {
    const T = cibles(S), g = holder(S, 'g'); S.prey = -1; if (!calm(S) && T.length) { const t = S.ps.map(() => 0); T.forEach(q => t[q]++); const m = top(t); if (new Set(T).size === 1 || !opt(S).entente) S.prey = pick(m, r); if (S.prey >= 0) S.log.push([N, 'b', wolves(S).find(p => S.picks[p] === S.prey)!, S.prey]); else S.log.push([N, 'n', wolves(S)[0], -1]); }
    if (g >= 0 && S.picks[g] >= 0 && !S.nopow) { S.guard = S.picks[g]; S.log.push([N, 'g', g, S.guard]); } if (S.caught) { const e = holder(S, 'e'); if (e >= 0) { S.prey = e; if (S.guard === e) S.guard = -1; } }
    const k = holder(S, 'k'); if (k >= 0 && S.picks[k] >= 0 && S.picks[k] !== k && jobL(S, k) === 'k') { S.corb = S.picks[k]; S.log.push([N, 'K', k, S.corb]); }
    if (TARD.some(r => called(S, r))) { temps(S, 2); return true; }
  }
  if (S.st === 2) {
    const Z = S.z, fait = (r: Role) => { const p = holder(S, r); return p >= 0 && jobL(S, p) === r as string && S.picks[p] >= 0 ? S.picks[p] : -1; }, inf = fait('I'), g = fait('G'), b = fait('B'), h = fait('H'), j = fait('j');
    if (h >= 0) { Z.brume = h; S.log.push([N, 'F', holder(S, 'H'), h]); } if (j >= 0) { const l = [...new Set([j >> 4, j % 16])]; Z.charm.push(...l); S.log.push([N, 'J', l[0], l[1] ?? l[0]]); }
    if (g >= 0) { Z.prey2 = g; S.log.push([N, 'G', holder(S, 'G'), g]); } if (b >= 0) { Z.prey3 = b; S.log.push([N, 'B', holder(S, 'B'), b]); }
    if (inf === 1) { Z.infect = false; const v = victime(S); if (v >= 0) { S.log.push([N, 'I', holder(S, 'I'), v]); devient(S, v); S.prey = -1; } }
  }
  if (S.st < 3 && called(S, 'w')) { temps(S, 3); return true; }
  const w = holder(S, 'w'), c = S.st === 3 && w >= 0 && S.picks[w] >= 0 ? lis(S.picks[w]) : { heal: false, q: -1 }, v = victime(S); S.fell = []; S.sad = [];
  if (S.prey >= 0 && v < 0) S.log.push([N, 'h', S.prey, holder(S, 'g')]); let dead = v; if (c.heal && v >= 0) { S.heal = false; dead = -1; S.log.push([N, 'w', w, v]); } if (dead >= 0 && S.roles[dead] === 'n' && S.old && !S.nopow) { S.old = false; S.log.push([N, 'r', dead, -1]); dead = -1; }
  if (c.q >= 0) { S.kill = false; S.log.push([N, 'k', w, c.q]); } const Z = S.z, r0 = Z.rust; Z.rust = -1; if (dead >= 0) tombe(S, dead, true); if (c.q >= 0) tombe(S, c.q);
  if (Z.prey2 >= 0 && S.alive[Z.prey2]) { const q = Z.prey2; if (q === S.guard) S.log.push([N, 'h', q, holder(S, 'g')]); else if (S.roles[q] === 'n' && S.old && !S.nopow) { S.old = false; S.log.push([N, 'r', q, -1]); } else tombe(S, q, true); }
  if (Z.prey3 >= 0) tombe(S, Z.prey3, true); if (r0 >= 0 && S.alive[r0]) { S.log.push([N, 'O', r0, -1]); tombe(S, r0); }
  const m = holder(S, 'm'); S.ours = !called(S, 'm') ? -1 : m >= 0 && S.smoke !== m ? +([-1, 1] as const).some(d => { const q = voisin(S, m, d); return q !== m && estLoup(S.roles[q]); }) : 0;
  S.news = { dead: [...S.fell], held: false, talk: -1 }; S.ph = 'dawn'; S.from = 'dawn'; return true;
}
/** quelqu'un meurt : son amour le suit, le Chasseur tire, le Capitaine nomme */
function tombe(S: State, q: number, loup = false, chagrin = false) {
  if (!S.alive[q]) return; S.alive[q] = false; S.fell.push(q); if (chagrin) S.sad.push(q); S.log.push([S.night, chagrin ? 'y' : 'd', q, -1]); const r = S.roles[q]; if (r === 'n' && !loup) S.nopow = true; if (r === 'c' && !S.nopow) S.wait.unshift({ p: q, k: 'c' }); const Z = S.z; if (estLoup(r)) Z.mortL = true; if (r === 'q' && Z.prem) Z.ange = true; if (r === 'F' && !S.nopow) S.wait.push({ p: q, k: 'f' });
  if (r === 't' && loup && !chagrin && !S.nopow) { const n = S.ps.length; for (let i = 1; i < n; i++) { const x = (q + i) % n; if (S.alive[x] && estLoup(S.roles[x])) { Z.rust = x; break; } } }
  if (q === Z.model) { const h = holder(S, 'h'); if (h >= 0) devient(S, h); } if (S.cap === q) S.wait.push({ p: q, k: 'm' }); const a = partner(S, q); if (a >= 0) tombe(S, a, loup, true);
}
/** la sentence du village */
function sentence(S: State, q: number) { S.fell = []; S.sad = []; if (S.roles[q] === 'i' && !S.mute[q] && !S.nopow) { S.mute[q] = true; S.log.push([S.night, 'i', q, -1]); if (S.cap === q) S.cap = -1; return; } S.log.push([S.night, 'o', q, -1]);
  /* la Servante dévouée prend la carte de la personne éliminée, qui part avec la sienne */ const x = holder(S, 'x'); if (S.z.arme && x >= 0 && x !== q && !S.nopow && partner(S, x) < 0) { const r = S.roles[q]; S.z.arme = false; S.z.was[x] = 'x'; S.roles[x] = r; S.roles[q] = 'x'; S.vue[x] = r === 'V' ? r : null; if (S.out) S.out.serv = true; S.log.push([S.night, 'S', x, q]); } tombe(S, q); }
export const votants = (S: State) => living(S).filter(p => !S.mute[p] && p !== S.prive);
export function canVote(S: State, p: number, q: number): boolean {
  const L = S.cand || living(S), l = partner(S, p); if (!S.alive[p] || S.mute[p] || S.prive === p) return false; if (S.el) return L.includes(q); if (q === NOBODY) return opt(S).blanc || !L.some(i => i !== p && i !== l); return L.includes(q) && q !== p && q !== l;
}
export function countL(S: State) {
  const t = S.ps.map(() => 0); let none = 0; votants(S).forEach(p => { const q = S.votes[p], k = p === S.cap && !S.el ? 2 : 1; if (q >= 0) t[q] += k; else if (q === NOBODY) none += k; }); if (S.corb >= 0 && !S.el && !S.cand && S.alive[S.corb]) t[S.corb] += 2; const m = top(t), best = m.length ? t[m[0]] : 0;
  closeL(S, !best || (opt(S).blanc && best <= none) ? -2 : m.length > 1 ? -1 : m[0], t, m.length > 1 ? m : [], none, S.cfg.open ? [...S.votes] : null);
}
/** dépouillement : une personne, -1 égalité, -2 personne */
export function closeL(S: State, p: number, tally: number[], tie: number[], none: number, votes: number[] | null) {
  S.ph = 'dusk'; S.from = 'dusk'; S.fell = []; S.sad = []; const o: Out = S.out = { p, votes, tally, tie, none, again: false };
  if (S.el) { if (p < 0) { if (p === -1 && !S.cand) { o.again = true; S.cand = tie; return; } o.p = pick(p === -1 && tie.length ? tie : living(S), Math.random); } S.cap = o.p; S.chosen = true; S.cand = null; S.log.push([S.night, 'm', o.p, -1]); return; }
  if (p >= 0) { S.cand = null; sentence(S, p); return; }
  /* à égalité, c'est le Bouc émissaire qui paie */ const b = holder(S, 'b'); if (p === -1 && b >= 0 && !S.nopow) { S.cand = null; o.p = b; o.bouc = true; S.log.push([S.night, 'Q', b, -1]); tombe(S, b); S.wait.push({ p: b, k: 'b' }); return; }
  if (p === -1) { if (S.cap >= 0 && S.alive[S.cap]) { S.cand = tie; S.wait = [{ p: S.cap, k: 't' }]; return; } if (opt(S).bis && !S.cand) { o.again = true; S.cand = tie; return; } } S.cand = null;
}
/** dernières volontés : c le Chasseur tire, m le Capitaine nomme, t le Capitaine tranche */
export function bellL(S: State, p: number, q: number): boolean {
  const b = S.bell; if (S.ph !== 'bell' || !b || b.p !== p || b.q !== -1 || !S.alive[q] || (b.k === 't' && !S.cand?.includes(q))) return false; b.q = q; S.fell = []; S.sad = [];
  if (b.k === 'f') { S.vue[q] = S.roles[q]; S.log.push([S.night, 'V', p, q]); } else if (b.k === 'b') S.z.priveN = q; else if (b.k === 'm') { S.cap = q; S.log.push([S.night, 'm', q, -1]); } else if (b.k === 't') { S.cand = null; sentence(S, q); } else { S.log.push([S.night, 'c', p, q]); tombe(S, q); } return true;
}
function suite(S: State, r: Rnd): boolean {
  S.n++; const w = winL(S), k = S.wait[0]; if (k && !(w && k.k === 'm')) { S.wait.shift(); S.fell = []; S.sad = []; S.bell = { p: k.p, q: -1, k: k.k }; S.ph = 'bell'; return true; }
  if (w) { finish(S, w); return true; } S.wait = []; S.bell = null;
  if (S.out?.again) { const c = S.cand; vote(S); S.cand = c; S.out = null; return true; }
  if (S.el) { S.el = false; day(S); return true; }
  if (S.from === 'dusk') { S.z.prem = false; const jug = S.z.juge === 1 && !S.nopow && holder(S, 'u') >= 0; if ((jug || (S.moon === 'double' && !S.bis2)) && living(S).length > 2) { if (jug) { S.z.juge = 2; S.log.push([S.night, 'U', holder(S, 'u'), -1]); } S.corb = -1; vote(S); S.bis2 = true; S.round = 2; S.out = null; S.cand = null; return true; } }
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
  const L = living(S), s = wolves(S).length; if (S.z.ange) return 'q'; if (!L.length) return '0'; if (L.length === 2 && mixed(S.love, S.roles) && S.love.every(p => S.alive[p])) return 'a'; const seul = (r: Role, f: (p: number) => boolean) => { const p = holder(S, r); return p >= 0 && f(p); }, moitie = (i: number) => i * 2 < S.ps.length;
  if (seul('j', p => !aCharmer(S, p).length)) return 'j'; if (seul('X', p => !L.some(i => moitie(i) !== moitie(p)))) return 'X'; if (!s) return 'v'; if (L.length === 1 && S.roles[L[0]] === 'B') return 'B'; const c = L.filter(p => campOf(S.roles[p]) === 's').length; return c === L.length || (opt(S).compte && c === s && s * 2 >= L.length && !(mixed(S.love, S.roles) && S.alive[S.love[0]])) ? 's' : null;
}
/** un départ ne tue personne d'autre */
export function leaveL(S: State, p: number) { S.love = S.love.includes(p) ? [] : S.love; if (S.cap === p) S.cap = -1; S.wait = S.wait.filter(x => x.p !== p); if (S.prey === p) S.prey = -1; if (S.ph === 'bell' && S.bell?.p === p && S.bell.q === -1) { S.bell.q = NOBODY; S.cand = null; } }
export function secretL(S: State, p: number, s: Secret) {
  const r = S.roles[p], night = S.ph === 'night', Z = S.z; if (estLoup(r)) { s.al = S.ps.flatMap((_, i) => i !== p && estLoup(S.roles[i]) ? [i] : []); s.ap = s.al.map(i => night && S.st === 1 && S.alive[i] && S.picks[i] !== i ? S.picks[i] : -1); }
  if (r === 'h' && Z.model >= 0) s.md = Z.model; if (r === 'y' || r === 'z') s.fr = S.ps.flatMap((_, i) => i !== p && S.roles[i] === r ? [i] : []); if (r === 'X') s.fr = S.ps.flatMap((_, i) => (i * 2 < S.ps.length) !== (p * 2 < S.ps.length) ? [i] : []); if (r === 'j' || Z.charm.includes(p)) s.ch = [...Z.charm]; if (Z.fl[p].length) s.fl = Z.fl[p]; if (Z.was[p]) s.wa = Z.was[p]!; if (night && S.smoke === p && !estLoup(r)) s.sm = 1;
  if (r === 'r') s.us = +Z.ruse; if (r === 'I') { s.us = +Z.infect; if (night && S.st === 2) s.pr = S.prey; } if (r === 'u') s.us = Z.juge; if (r === 'x') s.us = +Z.arme; if (r === 'G') { s.us = +!Z.mortL; if (night && S.st === 2) s.pr = S.prey; }
  if (!(night && S.st === 0) && partner(S, p) >= 0) s.lo = partner(S, p); if (r === 'a' && S.love.length) s.am = [...S.love]; if (r === 'o' && night && S.st === 0) s.ce = [...S.extra]; if (r === 'e' && S.spy.length) s.sp = S.spy; if (r === 'g' && night && S.last[p] >= 0) s.no = S.last[p]; if (r === 'w') { s.po = +S.heal + 2 * +S.kill; if (night && S.st === 3) s.pr = victime(S); } if (r === 'n') s.vi = +S.old;
}
/** qui gagne, une fois la partie finie */
export const gagne = (p: number, roles: Role[], win: Winner, love: number[]) => win === 'j' || win === 'B' || win === 'q' || win === 'X' ? roles[p] === win : win === 'a' ? love.includes(p) : mixed(love, roles) && love.includes(p) ? false : campOf(roles[p]) === win;
/** sur un seul téléphone au centre : ce que font, d'office, les gens qui dorment */
export function dorment(S: State, ...j: Job[]) { let n = 0; for (const p of living(S)) if (S.picks[p] === -1) { const k = jobL(S, p); if (j.includes(k)) { S.picks[p] = k === 'z' || k === 'e' || k === 'k' ? p : k === 'p' || k === 'd' || k === 'I' ? 0 : k === 'w' ? living(S).find(i => i !== p) ?? p : NOBODY; n++; } } return n; }
/** les loups, autour du téléphone, montrent une seule personne ; -1 : pas d'accord */
export function meute(S: State, q: number): boolean { if (S.ph !== 'night' || S.st !== 1 || (q >= 0 && (!S.alive[q] || estLoup(S.roles[q])))) return false; wolves(S).forEach(p => { S.picks[p] = q >= 0 ? q : p; }); return true; }
/** pour appeler les loups, un seul loup suffit */
export const quiJoue = (S: State, r: Role) => r === 's' ? wolves(S)[0] ?? -1 : holder(S, r);
/** le Juge et la Servante se décident en secret, le jour */
export function use(S: State, p: number): boolean { const r = S.roles[p]; if (!S.alive[p] || S.nopow || S.ph === 'night' || S.ph === 'end') return false; if (r === 'u' && S.z.juge < 2) { S.z.juge = 1 - S.z.juge; return true; } if (r === 'x') { S.z.arme = !S.z.arme; return true; } return false; }
