/* MIDNIGHT — les règles, sans écran ni réseau. L'état complet (State) ne quitte jamais le téléphone de l'hôte :
   les autres reçoivent la vue publique (pub) et, chacun, son secret (secret). Le jeu de base, le Loup-Garou classique, a ses règles dans loup.ts (cfg.b). */
import { bellL, canL, canVote, closeL, countL, distribue, duskL, type Etat, gagne, jobL, leaveL, type Loup, LOUP, lu, nextL, nightL, pickL, readyL, sac, secretL, use, vide, votants, winL } from './loup.ts';

/** v voisin, c sonneur (communauté) ; l veilleuse (enquête) ; g verrier (protection) ; s souffleur (infiltré) ; f fumiste (infiltré qui manipule) ; p papillon (neutre).
    Au Loup-Garou : v villageois, s loup-garou, l voyante, c chasseur, g salvateur, w sorcière, a cupidon, e petite fille, o voleur, n ancien, i idiot du village */
export type Role = 'v' | 'c' | 'l' | 'g' | 's' | 'f' | 'p' | 'w' | 'a' | 'e' | 'o' | 'n' | 'i'
  /* extensions : renard, corbeau, joueur de flûte, enfant sauvage, chien-loup, montreur d'ours, chevalier, bouc émissaire, ange, juge, servante, deux sœurs, trois frères, villageois reconnu, grand méchant loup, père des loups, loup blanc, sectaire */
  | 'r' | 'k' | 'j' | 'h' | 'd' | 'm' | 't' | 'b' | 'q' | 'u' | 'x' | 'y' | 'z' | 'V' | 'G' | 'I' | 'B' | 'X'
  /* inventées pour Midnight : somnambule, fossoyeur, loup des brumes */ | 'N' | 'F' | 'H';
export type Camp = 'v' | 's' | 'n';
export const ROLES: Role[] = ['v', 'l', 'g', 'c', 's', 'f', 'p'], TOUS: Role[] = ['s', 'v', 'l', 'w', 'c', 'a', 'e', 'o', 'g', 'n', 'i', 'G', 'I', 'H', 'B', 'r', 'k', 'h', 'd', 'm', 't', 'u', 'x', 'b', 'y', 'z', 'V', 'j', 'q', 'X', 'N', 'F', 'f', 'p'];
/** les cartes des loups, Loup blanc compris : c'est ce que voient la Voyante, le Renard et l'ours */ export const estLoup = (r: Role) => 'sGIHB'.includes(r);
export const campOf = (r: Role): Camp => 'sfGIH'.includes(r) ? 's' : 'pjBX'.includes(r) ? 'n' : 'v';
export interface Player { id: string; name: string; av: string }
/** lunes du mode Éphéméride */
export type Moon = 'rousse' | 'noire' | 'pleine' | 'voilee' | 'double' | 'orage';
export const MOONS: Moon[] = ['rousse', 'noire', 'pleine', 'voilee', 'double', 'orage'];
export interface Cfg {
  mode: string;
  /** nombre d'infiltrés, -1 : selon le nombre de joueurs */ inf: number;
  /** rôles facultatifs présents, -1 : selon le nombre de joueurs */ l: number; g: number; c: number; f: number; p: number;
  /** personne ne s'éteint la première nuit */ calm: boolean;
  /** le rôle de chaque personne éteinte est annoncé */ show: boolean;
  /** on voit qui a voté contre qui */ open: boolean;
  /** secondes de débat, 0 : libre */ clock: number;
  /** une nuit, un indice chacun, un seul vote */ one: boolean;
  /** chaque nuit a sa lune, annoncée la veille */ moons: boolean;
  /** le jeu de base et ses réglages ; null : une variante de Midnight */ b: Loup | null;
}
export const CLASSIC: Cfg = { mode: 'classique', inf: -1, l: -1, g: -1, c: -1, f: -1, p: -1, calm: true, show: true, open: true, clock: 180, one: false, moons: false, b: null };
export const MAX = 16, min = (c: { one: boolean }) => c.one ? 4 : 5;
/** vote « Personne » */ export const NOBODY = -2;
export type Phase = 'deal' | 'night' | 'dawn' | 'bell' | 'day' | 'vote' | 'dusk' | 'end';
export type Winner = Camp | '0' | 'a' | /** flûte, loup blanc, ange, sectaire : seuls contre tous */ 'j' | 'B' | 'q' | 'X';
/** indice de la Nuit blanche : combien d'infiltrés parmi ces personnes */
export interface Clue { q: number[]; n: number }
/** ce qu'a vu la Veilleuse : 1 infiltré, 0 non, -1 la fumée l'en a empêchée */
export type Seen = [night: number, q: number, r: -1 | 0 | 1, /** la carte exacte */ c?: Role];
export interface News { dead: number[]; /** on a soufflé, mais une lampe a tenu */ held: boolean; /** la fenêtre la plus regardée par ceux qui ne sortent pas */ talk: number }
export interface Out { p: number; votes: number[] | null; tally: number[]; tie: number[]; none: number; /** premier tour à égalité */ again: boolean; /** c'est le Bouc émissaire qui paie pour l'égalité */ bouc?: boolean; /** la Servante a pris la carte de la personne désignée */ serv?: boolean }
/** la chronique : nuit, geste, qui, sur qui. b souffle, d s'éteint, h la lampe tient, l éclaire, g protège, f enfume, x empêché par la fumée, o désigné par le vote, c emporté par la cloche.
    Loup-Garou : t le Voleur change de carte, a deux amoureux, n les loups ne s'accordent pas, w guérit, k empoisonne, r l'Ancien résiste, e la Petite Fille regarde, y meurt de chagrin, i l'Idiot est épargné, m capitaine.
    Extensions : H modèle de l'Enfant sauvage, T devient loup, R le Renard flaire, K le Corbeau accuse, N la Somnambule visite, G seconde victime, I infecte, B le Loup blanc dévore un loup, F brume, J charme (deux personnes), O meurt de la rouille, Q le Bouc paie, S la Servante prend la carte, U le Juge exige un second vote, V le Fossoyeur montre une carte */
export type Line = [night: number, k: 'b' | 'd' | 'h' | 'l' | 'g' | 'f' | 'x' | 'o' | 'c' | 't' | 'a' | 'n' | 'w' | 'k' | 'r' | 'e' | 'y' | 'i' | 'm' | 'H' | 'T' | 'R' | 'K' | 'N' | 'G' | 'I' | 'B' | 'F' | 'J' | 'O' | 'Q' | 'S' | 'U' | 'V', p: number, q: number];
export interface End { win: Winner; roles: Role[]; moth: boolean; pts: number[]; log: Line[]; bets: number[]; /** les amoureux */ love: number[]; /** la carte d'avant, pour qui en a changé */ was: (Role | null)[] }
export interface Bell { p: number; q: number; /** c dernière volonté, m le Capitaine nomme, t il tranche, f le Fossoyeur montre une carte, b le Bouc prive de vote */ k?: 'c' | 'm' | 't' | 'f' | 'b' }
export interface State extends Etat {
  sid: string; n: number; ps: Player[]; cfg: Cfg; ph: Phase; game: number; sc: number[];
  night: number; alive: boolean[]; roles: Role[]; seen: boolean[]; picks: number[]; last: number[]; smoke: number; logs: Seen[][]; kept: boolean[]; clue: (Clue | null)[];
  rdy: boolean[]; gaze: number[]; votes: number[]; cand: number[] | null; round: number; news: News | null; out: Out | null; bell: Bell | null; from: 'dawn' | 'dusk';
  moon: Moon | null; next: Moon | null; bag: Moon[]; moth: boolean; flair: number[]; bets: number[]; log: Line[]; end: End | null; hand: boolean;
}
export type Rnd = () => number;
export const pick = <T,>(l: T[], r: Rnd) => l[Math.floor(r() * l.length)];
export const shuffle = <T,>(l: T[], r: Rnd = Math.random) => { const a = [...l]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
export const top = (t: number[]) => { const m = Math.max(...t); return m > 0 ? t.flatMap((x, i) => x === m ? [i] : []) : []; };

/** répartition conseillée, réglée par simulation (tests/equilibre.mjs) */
export const autoInf = (n: number, one = false) => one ? (n < 7 ? 1 : n < 11 ? 2 : 3) : n < 7 ? 1 : n < 10 ? 2 : n < 13 ? 3 : n < 16 ? 4 : 5;
/** le sac de rôles pour n joueurs ; les infiltrés restent toujours minoritaires */
export function bag(c: Cfg, n: number): Role[] {
  if (c.b) return sac(c, n);
  const inf = Math.max(1, Math.min(c.inf < 0 ? autoInf(n, c.one) - +(!c.show && !c.one && n > 9) : c.inf, Math.ceil(n / 2) - 1)), on = (k: 'l' | 'g' | 'c' | 'f' | 'p', d: boolean) => c[k] < 0 ? d : c[k] > 0;
  if (c.one) return [...Array(inf).fill('s'), ...(on('p', n >= 7) ? ['p'] : []), ...Array(n).fill('v')].slice(0, n) as Role[];
  const B: Role[] = on('f', inf >= 3) && inf > 1 ? [...Array(inf - 1).fill('s'), 'f'] : Array(inf).fill('s');
  if (on('l', true)) B.push('l'); if (on('g', n >= 6)) B.push('g'); if (on('c', n >= 8)) B.push('c'); if (on('p', n >= 8)) B.push('p');
  return [...B.slice(0, n), ...Array(Math.max(0, n - B.length)).fill('v')] as Role[];
}
export function create(ps: Player[], cfg: Cfg, old?: State, hand = false, r: Rnd = Math.random): State {
  const n = ps.length, z = <T,>(v: T) => ps.map(() => v), roles = cfg.b ? [] : shuffle(bag(cfg, n), r);
  const S: State = {
    sid: old?.sid || Math.floor(r() * 1e9).toString(36), n: (old?.n || 0) + 1, ps, cfg, ph: 'deal', game: (old?.game || 0) + 1, sc: ps.map(p => { const i = old ? old.ps.findIndex(x => x.id === p.id) : -1; return i < 0 ? 0 : old!.sc[i]; }), night: 0, alive: z(true), roles, seen: z(false), picks: z(-1), last: z(-1), smoke: -1, logs: ps.map(() => []), kept: z(false), clue: z(null),
    rdy: z(false), gaze: z(-1), votes: z(-1), cand: null, round: 0, news: null, out: null, bell: null, from: 'dawn', moon: null, next: null, bag: cfg.moons ? shuffle(MOONS.filter(m => m !== 'rousse' || (!cfg.b && n >= 8)), r) : [], moth: false, flair: z(0), bets: z(-1), log: [], end: null, hand, ...vide(n),
  };
  if (cfg.b) distribue(S, r);
  if (cfg.one) S.clue = clues(S, r); return S;
}
/** Nuit blanche : chacun, hors infiltrés, rêve de quelques fenêtres et du nombre d'infiltrés derrière. Une partie des rêves est fausse, sans que le rêveur le sache */
export const FAUX = (n: number) => n < 9 ? 1 : n < 13 ? 2 : 3;
function clues(S: State, r: Rnd): (Clue | null)[] {
  const n = S.ps.length, k = n < 7 ? 2 : 3, good = S.ps.map((_, i) => i).filter(i => campOf(S.roles[i]) !== 's'), lie = new Set(shuffle(good, r).slice(0, n < 5 && r() < .5 ? 0 : FAUX(n)));
  return S.roles.map((x, p) => { if (campOf(x) === 's') return null; const q = shuffle(S.ps.map((_, i) => i).filter(i => i !== p), r).slice(0, k).sort((a, b) => a - b), t = q.filter(i => campOf(S.roles[i]) === 's').length; return { q, n: lie.has(p) ? (t ? t - 1 : 1) : t }; });
}

export const living = (S: { alive: boolean[] }) => S.alive.flatMap((a, i) => a ? [i] : []);
const inf = (S: State) => living(S).filter(p => campOf(S.roles[p]) === 's');
/** le fumiste resté seul souffle à son tour */
export const blows = (S: State, p: number) => S.roles[p] === 's' || (S.roles[p] === 'f' && !inf(S).some(q => S.roles[q] === 's'));
/** le geste de la nuit : b souffler, f enfumer, l éclairer, g protéger, w observer (sans pouvoir) */
export type Job = 'b' | 'f' | 'l' | 'g' | 'w' | 'o' | 'a' | 'e' | 'p' | 'z' | 'h' | 'd' | 'r' | 'k' | 'N' | 'G' | 'I' | 'B' | 'H' | 'j';
export const job = (S: State, p: number): Job => S.cfg.b ? jobL(S, p) : S.cfg.one ? 'w' : blows(S, p) ? 'b' : S.roles[p] === 'f' ? 'f' : S.roles[p] === 'l' ? 'l' : S.roles[p] === 'g' ? 'g' : 'w';
const quiet = (S: State) => S.moon === 'noire';
export const calm = (S: { night: number; cfg: Cfg; moon: Moon | null }) => (S.night === 1 && S.cfg.calm) || S.moon === 'pleine';
export function canPick(S: State, p: number, q: number) { if (S.cfg.b) return canL(S, p, q); if (S.ph !== 'night' || !S.alive[p] || !S.alive[q]) return false; const j = job(S, p); return j === 'g' ? S.last[p] !== q : j === 'b' || j === 'f' ? campOf(S.roles[q]) !== 's' : p !== q; }
const targets = (S: State) => { const t = S.ps.map(() => 0); for (const p of inf(S)) if (blows(S, p) && S.picks[p] >= 0) t[S.picks[p]]++; return t; };
/** tout le monde a-t-il fini ? « split » : les souffleurs visent des fenêtres différentes */
export function nightReady(S: State): 'non' | 'oui' | 'split' { if (S.cfg.b) return readyL(S); if (S.ph !== 'night' || living(S).some(p => S.picks[p] < 0)) return 'non'; return !calm(S) && S.moon !== 'rousse' && targets(S).filter(x => x > 0).length > 1 ? 'split' : 'oui'; }

export type Act = { k: 'seen' | 'ready' | 'use'; p: number } | { k: 'pick' | 'gaze' | 'vote' | 'bell' | 'bet'; p: number; q: number };
export function act(S: State, a: Act, r: Rnd = Math.random): boolean {
  const { p } = a, n = S.ps.length; if (!(p >= 0 && p < n)) return false; const ok = (() => {
    switch (a.k) {
      case 'seen': if (S.ph !== 'deal' || S.seen[p]) return false; S.seen[p] = true; if (S.seen.every(Boolean)) if (S.cfg.b) lu(S, r); else if (S.cfg.one) day(S); else dusk(S, r); return true;
      case 'pick': {
        if (S.cfg.b) return pickL(S, p, a.q, r);
        if (!canPick(S, p, a.q)) return false; const j = job(S, p), done = S.picks[p] >= 0; if (done && j !== 'b') return false; if (done && S.picks[p] === a.q) return false; S.picks[p] = a.q;
        /* la Veilleuse voit tout de suite : la fumée d'une nuit n'agit que la nuit suivante */
        if (j === 'l') { const no = quiet(S) || S.smoke === p; S.logs[p].push([S.night, a.q, no ? -1 : campOf(S.roles[a.q]) === 's' ? 1 : 0]); S.log.push([S.night, no ? 'x' : 'l', p, a.q]); } return true;
      }
      case 'use': return !!S.cfg.b && use(S, p);
      case 'gaze': if (S.ph !== 'day' || !S.alive[p] || a.q >= n || a.q === p || (a.q >= 0 && !S.alive[a.q])) return false; S.gaze[p] = S.gaze[p] === a.q ? -1 : a.q; return true;
      case 'ready': if (S.ph !== 'day' || !S.alive[p]) return false; S.rdy[p] = !S.rdy[p]; if (living(S).every(i => S.rdy[i])) vote(S); return true;
      case 'vote': { if (S.cfg.b) { if (S.ph !== 'vote' || S.votes[p] !== -1 || !canVote(S, p, a.q)) return false; S.votes[p] = a.q; if (votants(S).every(i => S.votes[i] !== -1)) countL(S); return true; } if (S.ph !== 'vote' || !S.alive[p] || S.votes[p] !== -1 || a.q === p) return false; if (a.q !== NOBODY && !(S.cand || living(S)).includes(a.q)) return false; if (a.q === NOBODY && S.cand) return false; S.votes[p] = a.q; if (living(S).every(i => S.votes[i] !== -1)) count(S); return true; }
      case 'bell': if (S.cfg.b) return bellL(S, p, a.q); if (S.ph !== 'bell' || S.bell?.p !== p || S.bell.q !== -1 || !(a.q === NOBODY || S.alive[a.q])) return false; S.bell.q = a.q; if (a.q >= 0) { S.log.push([S.night, 'c', p, a.q]); fall(S, a.q); } return true;
      case 'bet': if (S.cfg.b || S.alive[p] || S.bets[p] >= 0 || S.end || !S.alive[a.q]) return false; S.bets[p] = a.q; return true;
    }
  })(); if (ok) S.n++; return ok;
}
export function dusk(S: State, r: Rnd) { S.ph = 'night'; S.night++; if (S.cfg.b) { S.news = S.out = S.bell = S.cand = null; S.votes = S.ps.map(() => -1); lunes(S, r); duskL(S); return; } S.last = S.picks.map((q, p) => S.roles[p] === 'g' ? q : -1); S.picks = S.ps.map(() => -1); S.kept = S.ps.map(() => false); S.news = S.out = S.bell = S.cand = null; S.votes = S.ps.map(() => -1); lunes(S, r); }
const lunes = (S: State, r: Rnd) => { S.moon = S.next; if (S.cfg.moons) { if (!S.bag.length) S.bag = shuffle(MOONS.filter(m => m !== S.moon && (m !== 'rousse' || (!S.cfg.b && living(S).length >= 7))), r); S.next = S.bag.pop() || null; } };
/** la nuit se résout d'un coup : souffle, verre, fumée */
export function resolve(S: State, r: Rnd = Math.random) {
  if (S.ph !== 'night') return false; if (S.cfg.b) return nightL(S, r); const N = S.night, t = targets(S), dead: number[] = []; let held = false; const g = S.roles.findIndex((x, p) => x === 'g' && S.alive[p] && S.picks[p] >= 0), shut = g >= 0 && (quiet(S) || S.smoke === g), safe = g >= 0 && !shut ? S.picks[g] : -1;
  if (g >= 0) S.log.push([N, shut ? 'x' : 'g', g, S.picks[g]]);
  if (!calm(S)) { const aim: number[] = [], k = S.moon === 'rousse' ? 2 : 1, left = [...t]; for (let i = 0; i < k; i++) { const m = top(left); if (!m.length) break; const q = pick(m, r); aim.push(q); left[q] = 0; } const by = inf(S).filter(p => blows(S, p)); for (const q of aim) { const w = by.find(p => S.picks[p] === q) ?? by[0]; S.log.push([N, 'b', w, q]); if (q === safe) { held = true; S.kept[g] = true; S.log.push([N, 'h', q, g]); } else dead.push(q); } }
  const f = S.roles.findIndex((x, p) => x === 'f' && S.alive[p]); S.smoke = f >= 0 && job(S, f) === 'f' && S.picks[f] >= 0 && !quiet(S) ? S.picks[f] : -1; if (S.smoke >= 0) S.log.push([N, 'f', f, S.smoke]);
  const w = S.ps.map(() => 0); living(S).forEach(p => { if (job(S, p) === 'w' && S.picks[p] >= 0) w[S.picks[p]]++; }); const m = top(w); for (const q of dead) { S.log.push([N, 'd', q, -1]); fall(S, q); }
  S.news = { dead, held, talk: m.length === 1 ? m[0] : -1 }; S.ph = 'dawn'; S.from = 'dawn'; S.n++; return true;
}
function fall(S: State, q: number) { S.alive[q] = false; if (S.roles[q] === 'c' && !S.bell) S.bell = { p: q, q: -1 }; }
export function day(S: State) { S.ph = 'day'; S.rdy = S.ps.map(() => false); S.gaze = S.ps.map(() => -1); S.votes = S.ps.map(() => -1); S.cand = null; S.round = 1; S.out = null; }
export function vote(S: State) { S.ph = 'vote'; S.votes = S.ps.map(() => -1); }
function count(S: State) {
  const t = S.ps.map(() => 0); let none = 0; living(S).forEach(p => { const q = S.votes[p]; if (q >= 0) { t[q]++; if (campOf(S.roles[p]) === 'v' && campOf(S.roles[q]) === 's') S.flair[p]++; } else if (q === NOBODY) none++; });
  const m = top(t), best = m.length ? t[m[0]] : 0, open = S.cfg.open ? [...S.votes] : null;
  if (best <= none) close(S, -2, t, [], none, open); else if (m.length > 1) close(S, -1, t, m, none, open); else close(S, m[0], t, [], none, open);
}
/** p : personne désignée, -1 égalité, -2 personne */
function close(S: State, p: number, tally: number[], tie: number[], none: number, votes: number[] | null) {
  const again = p === -1 && !S.cand; S.out = { p, votes, tally, tie, none, again }; S.ph = 'dusk'; S.from = 'dusk'; S.cand = again ? tie : null; if (p >= 0) { S.log.push([S.night, 'o', p, -1]); if (S.roles[p] === 'p') S.moth = true; S.bell = null; fall(S, p); }
}
/** vote à main levée, sur un seul téléphone */
export function handVote(S: State, q: number, tie: number[] = []) { if (S.ph !== 'vote' || (q >= 0 && !(S.cand || living(S)).includes(q))) return false; if (q === -1 && tie.length < 2) q = -2; if (S.cfg.b) { if (q === -2 && S.cand && S.cap >= 0) return false; closeL(S, q, S.ps.map(() => 0), tie, 0, null); S.n++; return true; } close(S, q, S.ps.map(() => 0), tie, 0, null); S.n++; return true; }
export function winner(S: State): Winner | null {
  if (S.cfg.b) return winL(S);
  const L = living(S), s = inf(S).length; if (S.cfg.one) { const o = S.out; if (!o || o.again) return null; return o.p >= 0 && campOf(S.roles[o.p]) === 's' ? 'v' : S.moth ? 'n' : 's'; }
  return !s ? (L.length ? 'v' : '0') : s * 2 >= L.length ? 's' : null;
}
/** avancer quand l'étape est finie, ou quand l'hôte le demande */
export function next(S: State, r: Rnd = Math.random): boolean {
  if (S.cfg.b) return nextL(S, r);
  const go = () => { S.n++; return true; };
  switch (S.ph) {
    case 'deal': S.seen = S.ps.map(() => true); if (S.cfg.one) day(S); else dusk(S, r); return go();
    case 'night': return resolve(S, r);
    case 'dawn': case 'dusk': if (S.bell && S.bell.q === -1) { S.ph = 'bell'; return go(); } return after(S, r);
    case 'bell': if (S.bell!.q === -1) S.bell!.q = NOBODY; return after(S, r);
    case 'day': vote(S); return go();
    case 'vote': count(S); return go();
    case 'end': return false;
  }
}
function after(S: State, r: Rnd) {
  S.n++; const w = winner(S); if (w) { finish(S, w); return true; }
  if (S.from === 'dawn') { S.bell = null; day(S); return true; }
  if (S.out?.again) { const c = S.cand; vote(S); S.cand = c; S.out = null; return true; }
  if (S.moon === 'double' && S.round === 1) { const l = living(S).length; if (l > 2) { S.round = 2; S.bell = null; S.out = null; S.cand = null; vote(S); return true; } }
  S.bell = null; dusk(S, r); return true;
}
export function finish(S: State, win: Winner) {
  const pts = S.ps.map((_, p) => { if (S.cfg.b) return +gagne(p, S.roles, win, S.love); const c = campOf(S.roles[p]); return (c === 'n' ? (S.moth ? 4 : 0) : c === win ? 3 : 0) + (c === 'v' ? S.flair[p] : 0) + (S.bets[p] >= 0 && campOf(S.roles[S.bets[p]]) === 's' ? 1 : 0); });
  S.sc = S.sc.map((x, i) => x + pts[i]); S.end = { win, roles: [...S.roles], moth: S.moth, pts, log: S.log, bets: [...S.bets], love: [...S.love], was: [...S.z.was] }; S.ph = 'end';
}
/** quelqu'un quitte la table : sa lampe s'éteint, sans cloche ni vote */
export function leave(S: State, p: number, r: Rnd = Math.random): boolean {
  if (!S.alive[p] || S.end) return false; if (S.ph === 'bell' && S.bell?.p === p && !S.cfg.b) return next(S, r); S.alive[p] = false; if (S.cfg.b) leaveL(S, p); S.seen[p] = true; S.log.push([S.night, 'd', p, -1]); S.votes[p] = -1; S.gaze = S.gaze.map(q => q === p ? -1 : q); S.picks = S.picks.map((q, i) => q === p && S.ph === 'night' && (!S.cfg.b || S.st === 1) ? -1 : i === p ? -1 : q); S.n++;
  const w = S.cfg.one ? (campOf(S.roles[p]) === 's' && !inf(S).length ? 'v' : null) : winner(S); if (w && !['dawn', 'dusk', 'bell'].includes(S.ph)) { finish(S, w); return true; }
  if (S.cand) S.cand = S.cand.filter(x => x !== p); if (S.ph === 'deal' && S.seen.every(Boolean)) { if (S.cfg.b) lu(S, r); else if (S.cfg.one) day(S); else dusk(S, r); } else if (S.ph === 'day' && living(S).every(i => S.rdy[i])) vote(S); else if (S.ph === 'vote') { S.votes = S.votes.map(q => q === p ? -1 : q); if (S.cand && S.cand.length < 2) S.cand = null; if (S.cfg.b ? votants(S).every(i => S.votes[i] !== -1) : living(S).every(i => S.votes[i] !== -1)) if (S.cfg.b) countL(S); else count(S); } return true;
}
export interface Secret { /** partie.nuit */ k: string; r: Role; j: Job; /** les autres infiltrés */ al?: number[]; /** qui ils visent */ ap?: number[]; log?: Seen[]; /** ma fenêtre choisie cette nuit */ q: number; /** fenêtre protégée la nuit d'avant */ no?: number; /** la fumée est chez moi */ sm?: 1; /** le verre a tenu */ ok?: 1; c?: Clue; bet?: number;
  /** Loup-Garou : lo mon amour, am le couple formé, ce les cartes du milieu, pr la victime vue par la Sorcière (-1 aucune), po ses potions (1 guérison, 2 poison), sp ce qu'a entrevu la Petite Fille, vi la vie de réserve de l'Ancien ;
      md mon modèle, fr mes sœurs ou frères (Sectaire : l'autre moitié de la table), ch les gens sous le charme, fl ce que j'ai flairé, us mon pouvoir est encore là (ou demandé), wa ma carte d'avant */
  lo?: number; am?: number[]; ce?: Role[]; pr?: number; po?: number; sp?: [number, number, number][]; vi?: number; md?: number; fr?: number[]; ch?: number[]; fl?: [number, number, number][]; us?: number; wa?: Role }
/** à quel moment ce secret appartient */
export const keyOf = (S: { game: number; night: number; st: number; cfg: Cfg }) => S.game + '.' + S.night + (S.cfg.b ? '.' + S.st : '');
export function secret(S: State, p: number): Secret {
  const r = S.roles[p], s: Secret = { k: keyOf(S), r, j: S.ph === 'night' ? job(S, p) : 'w', q: S.picks[p] }; if (S.logs[p].length) s.log = S.logs[p]; if (S.cfg.b) { secretL(S, p, s); return s; } if (campOf(r) === 's') { s.al = S.ps.flatMap((_, i) => i !== p && campOf(S.roles[i]) === 's' ? [i] : []); s.ap = s.al.map(i => S.ph === 'night' && blows(S, i) ? S.picks[i] : -1); }
  if (r === 'g' && S.last[p] >= 0 && S.ph === 'night') s.no = S.last[p]; if (S.ph === 'night' && S.smoke === p && r !== 's') s.sm = 1; if (S.kept[p] && S.ph !== 'night') s.ok = 1; if (S.clue[p]) s.c = S.clue[p]!; if (S.bets[p] >= 0) s.bet = S.bets[p]; return s;
}
/** ce que tout le monde a le droit de savoir */
export type Pub = Omit<State, 'roles' | 'picks' | 'last' | 'smoke' | 'logs' | 'kept' | 'clue' | 'votes' | 'bag' | 'flair' | 'bets' | 'log' | 'moth' | 'from' | 'sac' | 'extra' | 'prey' | 'guard' | 'heal' | 'kill' | 'love' | 'old' | 'wait' | 'spy' | 'caught' | 'chosen' | 'z' | 'vue'> & { voted: boolean[]; /** ont fini leur geste de la nuit */ done: boolean[]; /** rôles déjà révélés */ known: (Role | null)[]; /** la composition, si elle est annoncée */ comp: Role[] };
export function pub(S: State): Pub {
  const { roles, picks, last, smoke, logs, kept, clue, votes, bag: _b, flair, bets, log, moth, from, sac: cartes, extra, prey, guard, heal, kill, love, old, wait, spy, caught, chosen, z, vue, ...o } = S; void [z, extra, prey, guard, heal, kill, love, old, wait, spy, caught, chosen]; void last; void smoke; void logs; void kept; void clue; void _b; void flair; void bets; void log; void moth; void from;
  const veil = S.moon === 'voilee' ? S.news?.dead || [] : [], known = roles.map((c, i) => S.end || S.mute[i] ? c : S.alive[i] ? vue[i] : (S.bell?.p === i && S.bell.k !== 'm' && S.bell.k !== 't' && S.bell.k !== 'b' && (S.ph === 'bell' || S.bell.q !== -1)) ? c : S.cfg.show && !veil.includes(i) ? c : null);
  return { ...o, /* l'accusation du Corbeau s'apprend au matin */ corb: S.ph === 'night' ? -1 : S.corb, voted: votes.map((v, i) => v !== -1 || S.mute[i] || S.prive === i), done: picks.map(v => v !== -1), known, comp: S.cfg.b ? cartes : S.cfg.show ? [...roles].sort((a, b) => ROLES.indexOf(a) - ROLES.indexOf(b)) : [] };
}
/** classement de la soirée */
export const ranking = (P: { sc: number[] }) => P.sc.map((s, p) => ({ p, s })).sort((a, b) => b.s - a.s).map(x => ({ ...x, r: 1 + P.sc.filter(y => y > x.s).length }));
/** une partie gardée par une version plus ancienne */
export const remet = (S: State): State => { /* avant la 1.4, la Sorcière jouait au temps 2 */ if (S.cfg.b && !S.z && S.st === 2) S.st = 3; const V = vide(S.ps.length), v = { ...V, ...S }; v.z = { ...V.z, ...S.z }; v.cfg = { ...CLASSIC, ...S.cfg }; if (v.cfg.b) v.cfg.b = { ...LOUP.b!, ...v.cfg.b }; return v; };
