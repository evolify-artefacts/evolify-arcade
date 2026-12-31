/* MOTS D'ESPIONS — les règles, sans écran ni réseau. Un seul appareil tient l'état complet ; pub() en retire ce qui est secret.
   Contenu d'une valise : 0, 1, 2 = un réseau ; 3 = bagage perdu ; 4 = mouffette ; 5, 6, 7 = surprises du mode Contrebande (billet, sifflet, double fond). */
export const LOST = 3, TRAP = 4, TICKET = 5, WHISTLE = 6, DOUBLE = 7, MAX = 20, FREE = 99;
export interface Cfg {
  mode: string; cols: number; rows: number; teams: 2 | 3; /** valises du réseau qui commence, 0 = automatique */ first: number; /** avance donnée à qui commence */ gap: number; trap: number;
  /** qui ouvre la partie : 0 hasard, 1 chacun son tour, 2 le perdant */ start: number; /** ouvertures en plus du nombre annoncé */ bonus: number; /** 0 et illimité permis */ zero: boolean; /** une ouverture au moins */ must: boolean;
  tc: number; tg: number; /** la mouffette : 0 fait perdre, 1 arrête le tour et offre une valise à l'autre réseau */ fx: number; /** un bagage perdu n'arrête pas le tour */ go: boolean;
  /** qui ouvre : 0 une personne suffit, 1 la majorité, 2 tout le monde */ vote: number; /** la consigne doit être écrite */ write: boolean; /** un seul mot */ one: boolean; /** les chefs changent à chaque grille */ spin: boolean; /** victoires à atteindre, 0 = libre */ goal: number;
  /** surprises */ extra: boolean; /** un seul réseau contre l'horloge */ solo: boolean; /** allure des réseaux : [animal, couleur] */ tm: [number, number][];
}
export const CLASSIC: Cfg = { mode: 'classique', cols: 5, rows: 5, teams: 2, first: 0, gap: 1, trap: 1, start: 0, bonus: 1, zero: true, must: true, tc: 0, tg: 0, fx: 0, go: false, vote: 0, write: false, one: true, spin: true, goal: 0, extra: false, solo: false, tm: [[0, 0], [1, 1], [2, 2]] };
/** t : réseau, -1 = pas encore choisi ; tab : cet appareil est le plateau commun, au milieu de la table */
export interface Player { id: string; name: string; av: string; t: number; chef: boolean; tab?: boolean }
export interface Clue { w: string; n: number } /** n : 0 à 9, -1 = illimité */
export interface Turn { t: number; w: string; n: number; r: number[]; /** consigne annulée */ v?: 1 }
export interface Last { i: number; c: number; k: number; by: number; /** valises ouvertes toutes seules à la suite */ x: number[] }
export type Phase = 'clue' | 'guess' | 'end';
export interface Pub { sid: string; n: number; cfg: Cfg; ph: Phase; rd: number; words: string[]; /** contenu des valises ouvertes, -1 sinon ; tout est montré à la fin */ seen: number[]; open: boolean[]; ps: Player[]; turn: number; clue: Clue | null; left: number; made: number; log: Turn[]; sc: number[]; out: boolean[]; win: number; why: string; last: Last | null; start: number; mark: number[]; yes: boolean[]; whis: boolean[]; rest: number[]; over: boolean }
export interface State extends Omit<Pub, 'seen' | 'rest'> { key: number[] }
/** ce qu'un chef reçoit, et lui seul : le registre de la grille en cours */
export interface Secret { k: string; key: number[] }
export type Act = { p: number } & ({ k: 'clue'; w: string; n: number } | { k: 'mark' | 'open'; c: number } | { k: 'stop' | 'void' });

/* hasard cryptographique, pris par paquets : un appel par nombre serait lent sur quelques milliers de mots */
const sac = new Uint32Array(1024); let reste = 0;
const rnd = (n: number) => { const m = Math.floor(2 ** 32 / n) * n; for (;;) { if (!reste) { crypto.getRandomValues(sac); reste = sac.length; } const x = sac[--reste]; if (x < m) return x % n; } };
export const shuffle = <T,>(l: T[]) => { const a = [...l]; for (let i = a.length - 1; i > 0; i--) { const j = rnd(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; };
/** combien de valises de chaque sorte : [celui qui commence, le suivant, le troisième, perdues, mouffettes] */
export function counts(c: Cfg): number[] {
  const N = c.cols * c.rows, tr = Math.min(c.trap, N - 8), g = c.gap, auto = Math.round(N * (c.teams === 3 ? .28 : .36)); let f = c.first || auto; const sum = (f: number) => c.teams === 3 ? f + Math.max(1, f - g) + Math.max(1, f - 2 * g) : f + Math.max(1, f - g);
  while (f > 2 && sum(f) + tr > N) f--; return [f, Math.max(1, f - g), c.teams === 3 ? Math.max(1, f - 2 * g) : 0, N - sum(f) - tr, tr];
}
export const size = (c: Cfg) => c.cols * c.rows;
export function deal(c: Cfg, start: number): number[] {
  const [a, b, d, l, t] = counts(c), k: number[] = [], put = (v: number, n: number) => { for (let i = 0; i < n; i++) k.push(v); }; [a, b, d].forEach((n, i) => put((start + i) % c.teams, n));
  const x = c.extra ? Math.min(l, 4) : 0, sp = shuffle([TICKET, WHISTLE, DOUBLE, TICKET]).slice(0, x); sp.forEach(v => put(v, 1)); put(LOST, l - x); put(TRAP, t); return shuffle(k);
}
const uid = () => Math.random().toString(36).slice(2, 9);
const fresh = (cfg: Cfg, ps: Player[], words: string[], start: number) => ({ cfg, ps, words, key: deal(cfg, start), open: words.map(() => false), turn: start, start, ph: 'clue' as Phase, clue: null, left: 0, made: 0, log: [], out: Array(cfg.teams).fill(false), win: -1, why: '', last: null, mark: ps.map(() => -1), yes: ps.map(() => false), whis: Array(cfg.teams).fill(false), over: false });
export function create(ps: Player[], cfg: Cfg, words: string[]): State { const start = cfg.solo ? 0 : rnd(cfg.teams); return { sid: uid(), n: 1, rd: 1, sc: Array(cfg.teams).fill(0), ...fresh(cfg, ps.map(p => ({ ...p })), words, start) }; }
export const remain = (S: Pick<State, 'key' | 'open'>, t: number) => S.key.reduce((a, k, i) => a + +(k === t && !S.open[i]), 0);
export const rkey = (S: { sid: string; rd: number }) => S.sid + '.' + S.rd;
export function pub(S: State): Pub { const { key, ...o } = S; return structuredClone({ ...o, seen: key.map((k, i) => S.open[i] || S.ph === 'end' ? k : -1), rest: S.sc.map((_, t) => remain(S, t)) }); }
/** le registre ne part que vers les chefs */
export const secret = (S: State, p: number): Secret | null => S.ph !== 'end' && S.ps[p]?.chef && S.ps[p].t >= 0 ? { k: rkey(S), key: [...S.key] } : null;
/* ——— la consigne ——— */
export const norm = (s: string) => s.toLowerCase().replace(/œ/g, 'oe').replace(/æ/g, 'ae').normalize('NFD').replace(/[^a-z0-9]/g, '');
const stem = (s: string) => { const x = norm(s); return x.length > 3 ? x.replace(/[sx]$/, '') : x; };
/** refus : un mot qu'on lit encore sur une valise fermée, ou plusieurs mots ; doute : un mot de la même famille */
export function check(S: { words: string[]; open: boolean[]; cfg: Cfg }, w: string): { bad?: string; warn?: string } {
  const t = w.trim(); if (!t) return S.cfg.write ? { bad: 'Écris ton indice.' } : {}; if (S.cfg.one && /\s/.test(t)) return { bad: 'Un seul mot, sans espace.' }; const a = stem(t); if (!a) return { bad: 'Il faut des lettres.' }; let warn: string | undefined;
  for (let i = 0; i < S.words.length; i++) { if (S.open[i]) continue; const L = S.words[i].split(/[\s’'-]+/).map(stem), all = stem(S.words[i]); if (all === a || L.some(x => x.length > 3 && x === a)) return { bad: `« ${S.words[i]} » est écrit sur la grille : trouve un autre mot.` }; const [s, l] = a.length < all.length ? [a, all] : [all, a]; if (s.length >= 4 && l.startsWith(s)) warn = `« ${S.words[i]} » semble de la même famille. L’autre équipe peut refuser.`; }
  return { warn };
}
/* ——— le tour ——— */
export const agent = (S: Pick<Pub, 'ps' | 'turn'>, p: number) => { const x = S.ps[p]; return !!x && (!!x.tab || x.t === S.turn && !x.chef); };
/** combien d'accords il faut, parmi les personnes reliées */
export const need = (S: Pick<Pub, 'ps' | 'turn' | 'cfg'>, on: (p: number) => boolean) => { const n = S.ps.filter((x, p) => !x.tab && x.t === S.turn && !x.chef && on(p)).length; return S.cfg.vote === 2 ? Math.max(1, n) : S.cfg.vote === 1 ? Math.floor(n / 2) + 1 : 1; };
const clear = (S: State) => { S.mark = S.ps.map(() => -1); S.yes = S.ps.map(() => false); };
const end = (S: State, win: number, why: string) => { S.ph = 'end'; S.win = win; S.why = why; S.clue = null; clear(S); if (win >= 0) S.sc[win]++; S.over = S.cfg.goal > 0 && S.sc.some(x => x >= S.cfg.goal); };
const pick = (S: State, t: number) => { const l = S.key.flatMap((k, i) => k === t && !S.open[i] ? [i] : []); return l.length ? l[rnd(l.length)] : -1; };
/** ouvre toute seule une valise du réseau t ; vrai si c'était la dernière */
const auto = (S: State, t: number) => { const c = pick(S, t); if (c < 0) return false; S.open[c] = true; S.last?.x.push(c); if (!remain(S, t)) { end(S, t, 'all'); return true; } return false; };
function pass(S: State) {
  if (S.ph === 'end') return; S.clue = null; S.ph = 'clue'; S.left = S.made = 0; clear(S);
  if (S.cfg.solo) { S.last = { i: S.n, c: -1, k: 1, by: -1, x: S.last?.i === S.n ? S.last.x : [], ...(S.last?.i === S.n ? { c: S.last.c, k: S.last.k, by: S.last.by } : {}) }; auto(S, 1); return; }
  do S.turn = (S.turn + 1) % S.cfg.teams; while (S.out[S.turn]);
}
function reveal(S: State, c: number, by: number) {
  const t = S.turn, k = S.key[c]; S.open[c] = true; S.made++; S.left = Math.max(0, S.left - +(k !== TICKET)); S.last = { i: S.n, c, k, by, x: [] }; S.log[S.log.length - 1]?.r.push(c); clear(S);
  if (k === t) { if (!remain(S, t)) return end(S, t, 'all'); if (!S.left) pass(S); return; }
  if (k < 3) { if (!remain(S, k)) return end(S, k, S.cfg.solo ? 'late' : 'gift'); return pass(S); }
  if (k === TRAP) {
    if (S.cfg.fx) { if (!S.cfg.solo) { let o = t; do o = (o + 1) % S.cfg.teams; while (S.out[o]); if (auto(S, o)) return; } return pass(S); }
    if (S.cfg.solo) return end(S, 1, 'trap'); S.out[t] = true; const l = S.out.flatMap((x, i) => x ? [] : [i]); if (l.length === 1) return end(S, l[0], 'trap'); return pass(S);
  }
  if (k === TICKET) { S.left = Math.max(1, S.left); return; } if (k === WHISTLE) S.whis[t] = true; if (k === DOUBLE && auto(S, t)) return;
  if (k === LOST && S.cfg.go && S.left) return; pass(S);
}
/** un geste. p = -1 : le téléphone unique, qui parle pour tout le monde. Rend vrai si l'état a changé */
export function act(S: State, a: Act, on: (p: number) => boolean = () => true): boolean {
  const all = a.p === -1, me = S.ps[a.p]; if (S.ph === 'end' || (!all && !me)) return false; const done = () => { S.n++; return true; };
  if (a.k === 'clue') {
    if (S.ph !== 'clue' || !(all || (me.chef && me.t === S.turn)) || !Number.isInteger(a.n) || a.n < -1 || a.n > 9 || (a.n < 1 && !S.cfg.zero)) return false; const w = String(a.w || '').trim().replace(/\s+/g, ' ').slice(0, 24); if (check(S, w).bad) return false;
    S.n++; S.clue = { w, n: a.n }; S.ph = 'guess'; S.made = 0; S.left = a.n < 1 ? FREE : a.n + (S.whis[S.turn] ? 0 : S.cfg.bonus); S.whis[S.turn] = false; S.last = null; S.log.push({ t: S.turn, w, n: a.n, r: [] }); clear(S); return true;
  }
  if (S.ph !== 'guess') return false;
  if (a.k === 'void') { /* consigne interdite : le tour passe et le réseau suivant gagne une valise */ if (S.made || !(all || (me.chef && me.t === S.turn))) return false; S.n++; const L = S.log[S.log.length - 1]; if (L) L.v = 1; S.last = { i: S.n, c: -1, k: LOST, by: a.p, x: [] }; if (S.cfg.solo) pass(S); else { let o = S.turn; do o = (o + 1) % S.cfg.teams; while (S.out[o]); if (!auto(S, o)) pass(S); } return true; }
  if (!all && !agent(S, a.p)) return false;
  if (a.k === 'stop') { if (S.cfg.must && !S.made) return false; S.n++; pass(S); return true; }
  if (a.k !== 'mark' && a.k !== 'open') return false; const c = a.c; if (!Number.isInteger(c) || c < -1 || c >= S.words.length || (c >= 0 && S.open[c])) return false;
  if (a.k === 'mark') { if (all || S.mark[a.p] === c) return false; S.mark[a.p] = c; S.yes[a.p] = false; return done(); }
  if (c < 0) return false; if (!all && S.cfg.vote && !me.tab) { if (S.yes[a.p] && S.mark[a.p] === c) return false; S.mark[a.p] = c; S.yes[a.p] = true; const n = S.ps.filter((x, p) => x.t === S.turn && !x.chef && S.yes[p] && S.mark[p] === c && on(p)).length; if (n < need(S, on)) return done(); }
  S.n++; reveal(S, c, a.p); return true;
}
/** le temps est écoulé, ou l'hôte fait avancer une table bloquée */
export function skip(S: State): boolean { if (S.ph === 'end') return false; S.n++; if (S.ph === 'clue') S.log.push({ t: S.turn, w: '', n: 0, r: [], v: 1 }); S.last = null; pass(S); return true; }
/** arrêter la grille sans vainqueur */
export function abort(S: State): boolean { if (S.ph === 'end') return false; S.n++; S.last = null; end(S, -1, 'stop'); return true; }
/** quelqu'un arrive en cours de grille : il rejoint son réseau, jamais comme chef */
export function enter(S: State, p: Player) { if (S.ps.length >= MAX || S.ps.some(x => x.id === p.id)) return false; S.ps.push({ ...p, chef: false }); S.mark.push(-1); S.yes.push(false); S.n++; return true; }
/** le chef est parti : quelqu'un de son réseau prend le registre */
export function relay(S: State, p: number) { const o = S.ps[p]; if (!o?.chef || S.ph === 'end') return false; const q = (on: (i: number) => boolean) => S.ps.findIndex((x, i) => i !== p && x.t === o.t && !x.tab && on(i)); return (on: (i: number) => boolean) => { const i = q(on); if (i < 0) return false; o.chef = false; S.ps[i].chef = true; S.n++; clear(S); return true; }; }
/** les chefs tournent à l'intérieur de chaque réseau */
export const spin = (ps: Player[], teams: number) => { const l = ps.map(p => ({ ...p })); for (let t = 0; t < teams; t++) { const m = l.filter(p => p.t === t && !p.tab), i = m.findIndex(p => p.chef); if (m.length > 1 && i >= 0) { m[i].chef = false; m[(i + 1) % m.length].chef = true; } } return l; };
/** la grille suivante ; ps : la table a changé entre-temps */
export function next(S: State, words: string[], cfg: Cfg = S.cfg, ps: Player[] = S.ps): boolean {
  if (S.ph !== 'end') return false; const keep = !S.over && cfg.teams === S.cfg.teams && cfg.solo === S.cfg.solo, sc = keep ? S.sc : Array(cfg.teams).fill(0), start = cfg.solo ? 0 : cfg.start === 1 ? (S.start + 1) % cfg.teams : cfg.start === 2 && S.win >= 0 && cfg.teams === 2 ? 1 - S.win : rnd(cfg.teams);
  Object.assign(S, fresh(cfg, ps.map(p => ({ ...p })), words, start), { n: S.n + 1, rd: S.rd + 1, sc }); return true;
}
/* ——— la composition ——— */
/** range une personne qui arrive : le réseau le moins rempli, chef si la place est libre */
export function seat(ps: Player[], c: Cfg): Player[] { const T = c.solo ? 1 : c.teams, l = ps.map(p => ({ ...p, t: p.t >= T ? -1 : p.t })); for (const p of l) if (p.t < 0 && !p.tab) { const n = Array.from({ length: T }, (_, t) => l.filter(x => x.t === t).length); p.t = n.indexOf(Math.min(...n)); p.chef = false; } for (let t = 0; t < T; t++) { const m = l.filter(p => p.t === t); m.filter(p => p.chef).slice(1).forEach(p => { p.chef = false; }); if (m.length && !m.some(p => p.chef)) m[0].chef = true; } l.forEach(p => { if (p.tab) { p.t = -1; p.chef = false; } }); return l; }
/** met quelqu'un à une place ; l'ancien chef redevient équipier */
export function place(ps: Player[], id: string, t: number, chef: boolean, tab: boolean, c: Cfg): Player[] { const l = ps.map(p => ({ ...p })), me = l.find(p => p.id === id); if (!me) return ps; if (tab) { l.forEach(p => { if (p.tab) delete p.tab; }); me.tab = true; me.t = -1; me.chef = false; return seat(l, c); } delete me.tab; if (chef) l.forEach(p => { if (p.t === t) p.chef = false; }); me.t = t; me.chef = chef; return seat(l, c); }
export function mix(ps: Player[], c: Cfg): Player[] { const T = c.solo ? 1 : c.teams, o = shuffle(ps.filter(p => !p.tab).map(p => p.id)); return seat(ps.map(p => p.tab ? p : { ...p, t: o.indexOf(p.id) % T, chef: o.indexOf(p.id) < T }), c); }
/** ce qui empêche de commencer, en clair */
export function missing(ps: Player[], c: Cfg, on: (p: Player) => boolean = () => true): string {
  const T = c.solo ? 1 : c.teams, l = ps.filter(on), tab = l.some(p => p.tab); for (let t = 0; t < T; t++) { const m = l.filter(p => p.t === t && !p.tab); if (!m.length) return `Il manque ${tab ? 'une personne' : 'deux personnes'} dans une équipe.`; if (!m.some(p => p.chef)) return 'Chaque équipe a besoin d’un chef.'; if (!tab && m.length < 2) return 'Il faut au moins deux personnes par équipe : un chef, et quelqu’un qui devine.'; } return '';
}
