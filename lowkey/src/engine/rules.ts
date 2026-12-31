/* LOWKEY — les règles. Module pur : aucune interface, aucun hasard caché, aucune dépendance.
   L'état complet (State) ne quitte jamais l'appareil qui tient la partie ; les autres ne reçoivent que la vue publique (Pub). */
export const MIN = -3, MAX = 12;
/** Les réglages. Sans rien toucher (CLASSIC), ce sont les règles de base.
    out : ce qui disparaît par trois, c colonnes, r rangées, d diagonales. shown : cartes retournées au départ. dbl : celui qui ferme sans le plus petit total double.
    call : annonce « lowkey ». low : le −3 est dans le paquet. time : secondes par tour, 0 sans limite. bots : force des robots, 0 à 2. */
export interface Cfg { cols: 3 | 4 | 5; rows: 3; target: number; rounds: number; suites: boolean; memory: boolean; out: string; call: boolean; low: boolean; dbl: boolean; shown: number; time: number; bots: number }
export interface Player { id: string; name: string; av: string; bot?: boolean }
/** s : 0 cachée, 1 visible, 2 partie. seen : déjà montrée une fois (sert au mode mémoire) */
export interface Cell { v: number; s: 0 | 1 | 2; seen: boolean }
export type Phase = 'open' | 'play' | 'score' | 'end';
export type Ev = { n: number; t: 'deal' | 'open' | 'draw' | 'take' | 'back' | 'swap' | 'drop' | 'flip' | 'trio' | 'call' | 'full' | 'turn' | 'reveal' | 'score' | 'shuffle' | 'hide'; p?: number; i?: number; v?: number; o?: number; c?: number[]; k?: string };
export interface State {
  sid: string; cfg: Cfg; ps: Player[]; rd: number; ph: Phase; turn: number; g: Cell[][]; deck: number[]; disc: number[];
  held: { v: number; from: 'deck' | 'disc' } | null; must: boolean; call: number; by: '' | 'call' | 'full'; hid: number; last: number; hist: number[][]; dbl: number[]; first: number; n: number; ev: Ev[];
}
export type Act = { k: 'open'; p: number; i: number } | { k: 'draw' | 'take' | 'back' | 'drop' | 'call'; p: number } | { k: 'swap'; p: number; i: number } | { k: 'flip'; p: number; i: number } | { k: 'next'; p: number };
export type Rng = () => number;

/** le paquet de base : 150 cartes de -2 à 12 */
export const BASE: Record<number, number> = { [-2]: 5, [-1]: 10, 0: 15, ...Object.fromEntries(Array.from({ length: 12 }, (_, i) => [i + 1, 10])) };
/** le paquet du mode Lowkey : 140 cartes de -3 à 12. Vérifié par simulation (outils/equilibre.ts) */
export const COUNTS: Record<number, number> = { [-3]: 4, [-2]: 6, [-1]: 8, 0: 14, 1: 9, 2: 9, 3: 9, 4: 9, 5: 9, 6: 9, 7: 9, 8: 9, 9: 9, 10: 9, 11: 9, 12: 9 };
export const BONUS = 5, MAXP = 8;
export const CLASSIC: Cfg = { cols: 4, rows: 3, target: 100, rounds: 0, suites: false, memory: false, out: 'c', call: false, low: false, dbl: true, shown: 2, time: 0, bots: 1 };
export const packOf = (c: Pick<Cfg, 'low'>) => c.low ? COUNTS : BASE;
/** un seul paquet, comme dans le jeu de base ; deux seulement quand la distribution en viderait plus de 100 cartes */
export const pack = (dealt = 0, counts = COUNTS) => { const one = Object.entries(counts).flatMap(([v, c]) => Array<number>(c).fill(+v)); return dealt > 100 ? [...one, ...one] : one; };
export const strong: Rng = () => { const a = new Uint32Array(1); globalThis.crypto.getRandomValues(a); return a[0] / 4294967296; };
export function shuffle<T>(a: T[], r: Rng): T[] { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }

/** les groupes de trois qui peuvent partir : les colonnes, et selon « out » les rangées et les diagonales */
const memo = new Map<string, number[][]>();
export function lines(cols: number, rows = 3, out = 'c') {
  const key = cols + out + rows; let L = memo.get(key); if (L) return L; L = [];
  for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) for (const [dx, dy] of [...(out.includes('r') ? [[1, 0]] : []), ...(out.includes('c') ? [[0, 1]] : []), ...(out.includes('d') ? [[1, 1], [-1, 1]] : [])]) { const ex = x + 2 * dx, ey = y + 2 * dy; if (ex >= 0 && ex < cols && ey < rows) L.push([0, 1, 2].map(k => (y + k * dy) * cols + x + k * dx)); }
  memo.set(key, L); return L;
}
export const isTrio = (a: number, b: number, c: number) => a === b && b === c;
export const isSuite = (a: number, b: number, c: number) => Math.abs(b - a) === 1 && c - b === b - a;
export const sum = (g: Cell[]) => g.reduce((s, c) => s + (c.s === 2 ? 0 : c.v), 0);
export const shownSum = (g: Cell[]) => g.reduce((s, c) => s + (c.s === 1 ? c.v : 0), 0);
export const totals = (hist: number[][], n: number) => Array.from({ length: n }, (_, p) => hist.reduce((s, h) => s + h[p], 0));

const KEEP = 40;
const emit = (S: State, e: Omit<Ev, 'n'>) => { S.ev.push({ n: ++S.n, ...e } as Ev); if (S.ev.length > KEEP) S.ev.splice(0, S.ev.length - KEEP); };
const now = (S: State) => S.ph === 'open' ? S.g.findIndex(g => g.filter(c => c.seen).length < S.cfg.shown) : S.turn;

export function create(ps: Player[], cfg: Cfg, r: Rng = strong, sid = Math.random().toString(36).slice(2, 10)): State {
  const S: State = { sid, cfg: { ...cfg }, ps, rd: 0, ph: 'open', turn: 0, g: [], deck: [], disc: [], held: null, must: false, call: -1, by: '', hid: 0, last: 0, hist: [], dbl: [], first: -1, n: 0, ev: [] }; deal(S, r); return S;
}
function deal(S: State, r: Rng) {
  const N = S.cfg.cols * S.cfg.rows; S.rd++; S.ph = 'open'; S.deck = shuffle(pack(N * S.ps.length, packOf(S.cfg)), r); S.g = S.ps.map(() => Array.from({ length: N }, () => ({ v: S.deck.pop()!, s: 0 as const, seen: false }))); S.disc = [S.deck.pop()!];
  S.held = null; S.must = false; S.call = -1; S.by = ''; S.hid = 0; S.last = 0; S.dbl = []; emit(S, { t: 'deal' }); S.turn = now(S);
  if (!S.cfg.shown) { if (S.first < 0) S.first = 0; S.ph = 'play'; S.turn = S.first; emit(S, { t: 'turn', p: S.turn }); }
}
/** retire les trios (et les suites si la variante est active) ; en mode mémoire, compte aussi les cartes déjà vues */
function clear(S: State, p: number, known = false) {
  const g = S.g[p]; for (let again = true; again;) { again = false; for (const l of lines(S.cfg.cols, S.cfg.rows, S.cfg.out)) { const c = l.map(i => g[i]); if (c.some(x => x.s === 2 || !(x.s === 1 || known || (S.cfg.memory && x.seen)))) continue; const [a, b, d] = c.map(x => x.v), k = isTrio(a, b, d) ? 'trio' : S.cfg.suites && isSuite(a, b, d) ? 'suite' : ''; if (!k) continue; c.forEach(x => { x.s = 2; x.seen = true; if (S.ph !== 'score') S.disc.push(x.v); }); emit(S, { t: 'trio', p, c: l, v: a, o: d, k }); again = true; } }
}
const left = (S: State, p: number) => S.g[p].filter(c => c.s !== 2 && !c.seen).length;
/** une carte peut être jouée par p en ce moment ? */
export function can(S: State, a: Act): boolean {
  const p = a.p; if (p < 0 || p >= S.ps.length) return false; if (a.k === 'next') return S.ph === 'score' || S.ph === 'end';
  if (a.k === 'open') { const c = S.g[p]?.[a.i]; return S.ph === 'open' && !!c && !c.seen && S.g[p].filter(x => x.seen).length < S.cfg.shown; }
  if (S.ph !== 'play' || p !== S.turn) return false; const c = a.k === 'swap' || a.k === 'flip' ? S.g[p][a.i] : null;
  switch (a.k) {
    case 'draw': case 'take': return !S.held && !S.must; case 'call': return S.cfg.call && !S.held && !S.must && S.call < 0; case 'back': return S.held?.from === 'disc'; case 'drop': return S.held?.from === 'deck';
    case 'swap': return !!S.held && !!c && c.s !== 2; case 'flip': return S.must && !!c && c.s === 0 && !c.seen;
  }
}
export function act(S: State, a: Act, r: Rng = strong): boolean {
  if (!can(S, a)) return false; const p = a.p, g = S.g[p];
  if (a.k === 'next') { if (S.ph === 'end') return false; deal(S, r); return true; }
  if (a.k === 'open') {
    const c = g[a.i]; c.s = 1; c.seen = true; emit(S, { t: 'open', p, i: a.i, v: c.v }); const n = now(S); if (n >= 0) { S.turn = n; return true; }
    if (S.first < 0) { const s = S.g.map(x => x.reduce((m, y) => m + (y.seen ? y.v : 0), 0)); S.first = s.indexOf(Math.max(...s)); } if (S.cfg.memory) S.g.forEach((x, q) => hide(S, q)); S.ph = 'play'; S.turn = S.first; emit(S, { t: 'turn', p: S.turn }); return true;
  }
  if (a.k === 'draw') { if (!S.deck.length) { const top = S.disc.pop()!; S.deck = shuffle(S.disc, r); S.disc = [top]; emit(S, { t: 'shuffle' }); } S.held = { v: S.deck.pop()!, from: 'deck' }; emit(S, { t: 'draw', p, v: S.held.v }); return true; }
  if (a.k === 'take') { S.held = { v: S.disc.pop()!, from: 'disc' }; emit(S, { t: 'take', p, v: S.held.v }); return true; }
  if (a.k === 'back') { S.disc.push(S.held!.v); emit(S, { t: 'back', p, v: S.held!.v }); S.held = null; return true; }
  if (a.k === 'call') { S.call = p; S.by = 'call'; S.hid = g.filter(c => c.s !== 2 && !c.seen).length; S.last = S.ps.length - 1; emit(S, { t: 'call', p }); pass(S); return true; }
  if (a.k === 'drop') { S.disc.push(S.held!.v); emit(S, { t: 'drop', p, v: S.held!.v }); S.held = null; if (left(S, p)) { S.must = true; return true; } return done(S, p); }
  if (a.k === 'swap') { const c = g[a.i], o = c.v; c.v = S.held!.v; c.s = 1; c.seen = true; S.held = null; S.disc.push(o); emit(S, { t: 'swap', p, i: a.i, v: c.v, o }); return done(S, p); }
  if (a.k !== 'flip') return false; const c = g[a.i]; c.s = 1; c.seen = true; S.must = false; emit(S, { t: 'flip', p, i: a.i, v: c.v }); return done(S, p);
}
const hide = (S: State, p: number) => { const c = S.g[p].map((x, i) => x.s === 1 ? i : -1).filter(i => i >= 0); if (c.length) { c.forEach(i => { S.g[p][i].s = 0; }); emit(S, { t: 'hide', p, c }); } };
function done(S: State, p: number) {
  clear(S, p); if (S.cfg.memory) hide(S, p); if (S.call < 0 && !left(S, p)) { S.call = p; S.by = 'full'; S.last = S.ps.length - 1; emit(S, { t: 'full', p }); pass(S); return true; } if (S.call >= 0) S.last--; pass(S); return true;
}
function pass(S: State) { if (S.call >= 0 && S.last <= 0) { finish(S); return; } S.turn = (S.turn + 1) % S.ps.length; emit(S, { t: 'turn', p: S.turn }); }
/** on retourne tout ; celui qui a fermé double ses points si quelqu'un fait aussi bien ou mieux ; un Lowkey réussi rapporte le bonus.
   Sans annonce, règle de base : un total nul ou négatif ne double pas. */
function finish(S: State) {
  S.ph = 'score'; S.held = null; S.must = false; S.g.forEach((g, p) => { const c = g.map((x, i) => x.s === 0 ? i : -1).filter(i => i >= 0); c.forEach(i => { g[i].s = 1; g[i].seen = true; }); if (c.length) emit(S, { t: 'reveal', p }); clear(S, p, true); });
  const raw = S.g.map(sum), s = [...raw], q = S.call, beat = raw.some((x, i) => i !== q && x <= raw[q]); S.dbl = raw.map(() => 0);
  if (beat && !S.cfg.dbl && S.by === 'full') { /* réglage : fermer ne coûte rien */ } else if (beat) { S.dbl[q] = S.by === 'call' || S.cfg.call ? Math.max(BONUS, raw[q]) : Math.max(0, raw[q]); s[q] += S.dbl[q]; } else if (S.by === 'call') { s[q] -= BONUS; S.dbl[q] = -BONUS; }
  S.hist.push(s); S.first = q; const t = totals(S.hist, S.ps.length); if ((S.cfg.target && Math.max(...t) >= S.cfg.target) || (S.cfg.rounds && S.rd >= S.cfg.rounds)) S.ph = 'end'; emit(S, { t: 'score' });
}

/* ——— la vue publique : c'est tout ce que l'écran et les autres téléphones reçoivent ——— */
export interface Pub { sid: string; cfg: Cfg; ps: Player[]; rd: number; ph: Phase; turn: number; g: string[]; dk: number; dc: number; ds: number | null; held: [number, 'deck' | 'disc'] | null; must: boolean; call: number; by: '' | 'call' | 'full'; left: number[]; hist: number[][]; dbl: number[]; n: number; ev: Ev[] }
/** une case par lettre : ? cachée, ! cachée mais déjà vue, a… visible, A… partie */
const enc = (c: Cell) => c.s === 0 ? (c.seen ? '!' : '?') : String.fromCharCode((c.s === 1 ? 97 : 65) + c.v - MIN);
export type View = { v: number | null; s: 0 | 1 | 2; seen: boolean };
export const dec = (g: string): View[] => [...g].map(ch => { if (ch === '?' || ch === '!') return { v: null, s: 0, seen: ch === '!' }; const u = ch >= 'a'; return { v: ch.charCodeAt(0) - (u ? 97 : 65) + MIN, s: u ? 1 : 2, seen: true }; });
export const pub = (S: State, evs = KEEP): Pub => ({ sid: S.sid, cfg: S.cfg, ps: S.ps, rd: S.rd, ph: S.ph, turn: S.turn, g: S.g.map(g => g.map(enc).join('')), dk: S.deck.length, dc: S.disc.length, ds: S.disc.length ? S.disc[S.disc.length - 1] : null, held: S.held ? [S.held.v, S.held.from] : null, must: S.must, call: S.call, by: S.by, left: S.g.map((_, p) => left(S, p)), hist: S.hist.slice(), dbl: S.dbl, n: S.n, ev: S.ev.slice(-evs) });
/** la même vérification, à partir de la vue publique : sert à l'écran et aux téléphones invités */
export function canPub(P: Pub, a: Act): boolean {
  const p = a.p; if (p < 0 || p >= P.ps.length) return false; if (a.k === 'next') return P.ph === 'score' || P.ph === 'end'; const c = 'i' in a ? P.g[p][a.i] : ''; if (a.k === 'open') return P.ph === 'open' && c === '?' && [...P.g[p]].filter(x => x !== '?').length < P.cfg.shown;
  if (P.ph !== 'play' || p !== P.turn) return false; switch (a.k) { case 'draw': case 'take': return !P.held && !P.must; case 'call': return P.cfg.call && !P.held && !P.must && P.call < 0; case 'back': return P.held?.[1] === 'disc'; case 'drop': return P.held?.[1] === 'deck'; case 'swap': return !!P.held && !!c && !(c >= 'A' && c <= 'Z'); case 'flip': return P.must && c === '?'; }
}
/** ce que change une carte posée à une place : l'écart de points, et si elle complète une ligne */
export function preview(P: Pub, p: number, i: number, v: number): { d: number | null; line: boolean } { const g = dec(P.g[p]), c = g[i], h = g.map((x, k) => k === i ? { v, s: 1 as const, seen: true } : x); let cut = 0; for (const l of lines(P.cfg.cols, P.cfg.rows, P.cfg.out)) if (l.includes(i)) { const q = l.map(k => h[k]); if (q.every(x => x.s === 1) && (isTrio(q[0].v!, q[1].v!, q[2].v!) || P.cfg.suites && isSuite(q[0].v!, q[1].v!, q[2].v!))) cut = Math.max(cut, 1); } return { d: c.s === 1 ? v - c.v! : null, line: cut > 0 }; }
export const ranking = (hist: number[][], n: number) => { const t = totals(hist, n); return t.map((s, p) => ({ p, s, r: 1 + t.filter(x => x < s).length })).sort((a, b) => a.s - b.s || a.p - b.p); };
