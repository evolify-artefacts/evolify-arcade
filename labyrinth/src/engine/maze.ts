/* LABYRINTH — les règles du labyrinthe. Ni écran, ni réseau, ni horloge.
   Une case est un nombre (ligne × n + colonne). Un pivot est un croisement entre quatre cases : c'est là que se plante une porte, longue de deux cases,
   qui tourne autour de son milieu. Un côté sépare deux cases voisines : c'est là que se pose une passerelle. */
export interface Rules { /** cases par côté */ n: 5 | 7 | 9 | 11 | 13; /** joueurs */ p: 2 | 3 | 4; /** portes, clés, passerelles par joueur */ w: number; k: number; b: number; /** plaques tournantes */ r: boolean; /** sauts : 0 la règle, 1 droit seulement, 2 aucun */ j: 0 | 1 | 2; /** nulle quand la même position revient trois fois */ z: boolean; /** barrières de plus, place par place */ x: number[] }
export const H = 1, V = 2;
export interface Bridge { e: number; /** tombe quand ply dépasse ce nombre */ t: number }
export interface State { r: Rules; pos: number[]; wall: Uint8Array; /** qui a posé la porte */ own: Int8Array; br: Bridge[]; left: { w: number; k: number; b: number }[]; turn: number; ply: number; /** -1 : en cours, -2 : nulle */ win: number; out: boolean[]; /** dernier pivot touché, et quand */ hot: number; hotAt: number }
/** m : avancer, h / v : planter une porte, k : la faire pivoter, r / l : tourner une plaque, b : passerelle, x : abandon, t : temps écoulé, d : nulle */
export type Kind = 'm' | 'h' | 'v' | 'k' | 'r' | 'l' | 'b' | 'x' | 't' | 'd';
export const kind = (a: string) => a[0] as Kind, arg = (a: string) => +a.slice(1);

export const cleanRules = (o: Partial<Rules> | undefined): Rules => { const i = (x: unknown, a: number, b: number, d: number) => Number.isInteger(x) ? Math.max(a, Math.min(b, x as number)) : d, n = [5, 7, 9, 11, 13].includes(o?.n as number) ? o!.n! : 9, p = i(o?.p, 2, 4, 2) as 2, x = Array.isArray(o?.x) ? o.x.slice(0, p).map(v => i(v, 0, 5, 0)) : []; return { n, p, w: i(o?.w, 0, 20, 10), k: i(o?.k, 0, 9, 0), b: i(o?.b, 0, 5, 0), r: !!o?.r, j: i(o?.j, 0, 2, 0) as 0, z: !!o?.z, x: x.some(v => v) ? x : [] }; };
/** côté de départ de chaque joueur : 0 bas, 1 gauche, 2 haut, 3 droite */
export const sideOf = (np: number, p: number) => np === 2 ? p * 2 : np === 3 ? [0, 1, 3][p] : p;
export const startOf = (n: number, side: number) => { const m = n >> 1; return [(n - 1) * n + m, m * n, m, m * n + n - 1][side]; };
/** l'arrivée est le côté d'en face */
export const isGoal = (n: number, side: number, c: number) => side === 0 ? c < n : side === 2 ? c >= n * (n - 1) : side === 1 ? c % n === n - 1 : c % n === 0;
export const goalCells = (n: number, side: number) => Array.from({ length: n * n }, (_, c) => c).filter(c => isGoal(n, side, c));
export const platesOf = (r: Rules): number[] => { if (!r.r) return []; const m = r.n - 1, a = (r.n - 5) >> 1, b = m - 1 - a; return [a * m + a, a * m + b, b * m + a, b * m + b]; };
/** les quatre cases autour d'un pivot : haut gauche, haut droite, bas droite, bas gauche */
export const around = (n: number, s: number): [number, number, number, number] => { const m = n - 1, c = (s / m | 0) * n + s % m; return [c, c + 1, c + n + 1, c + n]; };
/** les deux côtés que ferme une porte */
export const edgesOf = (n: number, s: number, o: number): [number, number] => { const c = around(n, s)[0]; return o === H ? [c, c + 1] : [n * n + c, n * n + c + n]; };
export const edgeCells = (n: number, e: number): [number, number] => e < n * n ? [e, e + n] : [e - n * n, e - n * n + 1];
/* directions : 0 haut, 1 droite, 2 bas, 3 gauche */
export const step = (n: number, c: number, d: number) => d === 0 ? (c >= n ? c - n : -1) : d === 2 ? (c < n * (n - 1) ? c + n : -1) : d === 1 ? (c % n < n - 1 ? c + 1 : -1) : c % n ? c - 1 : -1;
export const edge = (n: number, c: number, d: number) => d === 0 ? c - n : d === 2 ? c : d === 1 ? n * n + c : n * n + c - 1;

export function start(r0: Partial<Rules>): State { const r = cleanRules(r0), m = (r.n - 1) ** 2, P = [...Array(r.p).keys()]; return { r, pos: P.map(p => startOf(r.n, sideOf(r.p, p))), wall: new Uint8Array(m), own: new Int8Array(m).fill(-1), br: [], left: P.map(p => { /* avec les passerelles, partir le premier aide trop : le second a une clé de plus, ou une passerelle s'il n'y a pas de clé */ const plus = r.p === 2 && r.b > 0 && p === 1 ? 1 : 0; return { w: r.w + (r.x[p] || 0), k: r.k + (r.k ? plus : 0), b: r.b + (r.k ? 0 : plus) }; }), turn: 0, ply: 0, win: -1, out: P.map(() => false), hot: -1, hotAt: -9 }; }
export const clone = (s: State): State => ({ ...s, pos: s.pos.slice(), wall: s.wall.slice(), own: s.own.slice(), br: s.br.slice(), left: s.left.map(l => ({ ...l })), out: s.out.slice() });

/** un côté est-il fermé par une porte ? */
export function shut(s: State, e: number): boolean {
  const n = s.r.n, m = n - 1; if (e < n * n) { const r = e / n | 0, c = e % n; if (r >= m) return true; return (c < m && s.wall[r * m + c] === H) || (c > 0 && s.wall[r * m + c - 1] === H); }
  const q = e - n * n, r = q / n | 0, c = q % n; if (c >= m) return true; return (r < m && s.wall[r * m + c] === V) || (r > 0 && s.wall[(r - 1) * m + c] === V);
}
const spanned = (s: State, e: number) => s.br.some(b => b.e === e);
const free = (s: State, e: number) => !shut(s, e) || (s.br.length > 0 && spanned(s, e));

const Q = new Int16Array(169), D = new Int16Array(169);
/** nombre de pas jusqu'à l'arrivée, sans compter les autres personnages ; -1 si tout est fermé */
export function dist(s: State, p: number, br = true, from = s.pos[p]): number {
  const n = s.r.n, side = sideOf(s.r.p, p); D.fill(-1); let a = 0, z = 0; Q[z++] = from; D[from] = 0;
  while (a < z) { const c = Q[a++]; if (isGoal(n, side, c)) return D[c]; for (let d = 0; d < 4; d++) { const t = step(n, c, d); if (t < 0 || D[t] >= 0) continue; const e = edge(n, c, d); if (br ? !free(s, e) : shut(s, e)) continue; D[t] = D[c] + 1; Q[z++] = t; } } return -1;
}
/** un chemin le plus court, du personnage à l'arrivée */
export function path(s: State, p: number, br = true): number[] {
  const n = s.r.n, side = sideOf(s.r.p, p), from = new Int16Array(n * n).fill(-1), q = [s.pos[p]]; from[q[0]] = q[0];
  /* on explore d'abord vers l'arrivée : à longueur égale, le fil va droit */
  const o = [[0, 1, 3, 2], [1, 0, 2, 3], [2, 1, 3, 0], [3, 0, 2, 1]][side];
  for (let i = 0; i < q.length; i++) { const c = q[i]; if (isGoal(n, side, c)) { const L = [c]; let x = c; while (from[x] !== x) L.push(x = from[x]); return L.reverse(); } for (const d of o) { const t = step(n, c, d); if (t >= 0 && from[t] < 0 && (br ? free : (S: State, e: number) => !shut(S, e))(s, edge(n, c, d))) { from[t] = c; q.push(t); } } } return [];
}
export interface Move { to: number; /** cases traversées, départ compris */ via: number[]; /** côtés franchis */ e: number[] }
/** où peut aller un personnage : une case, ou par-dessus un voisin ; de biais si une barrière ou le bord est derrière lui. Jamais par-dessus deux personnages. */
export function moves(s: State, p = s.turn): Move[] {
  const n = s.r.n, c = s.pos[p], out: Move[] = [], busy = (x: number) => s.pos.some((q, i) => q === x && !s.out[i]); if (c < 0) return out; const add = (m: Move) => { if (!out.some(o => o.to === m.to)) out.push(m); };
  for (let d = 0; d < 4; d++) { const t = step(n, c, d), e = edge(n, c, d); if (t < 0 || !free(s, e)) continue; if (!busy(t)) { add({ to: t, via: [c, t], e: [e] }); continue; } if (s.r.j === 2) continue;
    const j = step(n, t, d), f = edge(n, t, d); if (j >= 0 && free(s, f) && !busy(j)) { add({ to: j, via: [c, t, j], e: [e, f] }); continue; } if (s.r.j === 1 || (j >= 0 && free(s, f))) continue;
    for (const k of [(d + 1) & 3, (d + 3) & 3]) { const u = step(n, t, k), g = edge(n, t, k); if (u >= 0 && free(s, g) && !busy(u)) add({ to: u, via: [c, t, u], e: [e, g] }); } }
  return out;
}
/** chacun garde un chemin, passerelles non comptées ; sinon, le premier joueur enfermé */
export function enclosed(s: State): number { for (let p = 0; p < s.r.p; p++) if (!s.out[p] && dist(s, p, false) < 0) return p; return -1; }
/** une porte peut-elle tenir ici, sans parler des chemins ? */
export function fits(s: State, i: number, o: number, plates = platesOf(s.r)): boolean {
  const m = s.r.n - 1, r = i / m | 0, c = i % m; if (s.wall[i]) return false; if (o === H ? (c > 0 && s.wall[i - 1] === H) || (c < m - 1 && s.wall[i + 1] === H) : (r > 0 && s.wall[i - m] === V) || (r < m - 1 && s.wall[i + m] === V)) return false;
  /* pas de porte à cheval sur le bord d'une plaque */
  for (const q of plates) { const a = q / m | 0, b = q % m; if (o === H ? r === a && Math.abs(c - b) === 1 : c === b && Math.abs(r - a) === 1) return false; } return true;
}
export type No = '' | 'fini' | 'reste' | 'place' | 'plaque' | 'chemin' | 'vide' | 'chaud' | 'pont' | 'loin' | 'mur';
/** pourquoi une action est refusée ; '' si elle est permise */
export function why(s: State, a: string): { no: No; who?: number } {
  const k = kind(a), i = arg(a), n = s.r.n, m = (n - 1) ** 2, L = s.left[s.turn]; if (s.win !== -1) return { no: 'fini' }; if (k === 'd') return { no: '' }; if (k === 'x' || k === 't') return { no: Number.isInteger(i) && i >= 0 && i < s.r.p && !s.out[i] ? '' : 'fini' }; if (!Number.isInteger(i) || i < 0) return { no: 'loin' };
  if (k === 'm') return { no: moves(s).some(x => x.to === i) ? '' : 'loin' };
  if (k === 'b') { if (!L.b) return { no: 'reste' }; if (i >= 2 * n * n || (i < n * n ? i >= n * (n - 1) : (i - n * n) % n === n - 1) || !shut(s, i)) return { no: 'mur' }; return { no: spanned(s, i) ? 'pont' : '' }; }
  if (i >= m) return { no: 'loin' }; const P = platesOf(s.r);
  if (k === 'h' || k === 'v') { if (!L.w) return { no: 'reste' }; const o = k === 'h' ? H : V; if (!fits(s, i, o, P)) return { no: s.wall[i] || fits(s, i, o, []) === false ? 'place' : 'plaque' }; const t = { ...s, wall: s.wall.slice() }; t.wall[i] = o; const w = enclosed(t); return w < 0 ? { no: '' } : { no: 'chemin', who: w }; }
  if (!L.k) return { no: 'reste' }; if (s.hot === i && s.ply - s.hotAt < s.r.p) return { no: 'chaud' };
  if (k === 'k') { const o = s.wall[i]; if (!o || P.includes(i)) return { no: 'vide' }; if (edgesOf(n, i, o).some(e => spanned(s, e))) return { no: 'pont' }; const t = { ...s, wall: s.wall.slice() }; t.wall[i] = 0; if (!fits(t, i, 3 - o, P)) return { no: fits(t, i, 3 - o, []) ? 'plaque' : 'place' }; t.wall[i] = 3 - o; const w = enclosed(t); return w < 0 ? { no: '' } : { no: 'chemin', who: w }; }
  if (k === 'r' || k === 'l') { if (!P.includes(i)) return { no: 'vide' }; const q = around(n, i); if (!s.wall[i] && !s.pos.some((c, p) => !s.out[p] && q.includes(c))) return { no: 'vide' }; if ([H, V].some(o => edgesOf(n, i, o).some(e => spanned(s, e)))) return { no: 'pont' }; const t = clone(s); spin(t, i, k === 'r' ? 1 : -1); const w = enclosed(t); return w < 0 ? { no: '' } : { no: 'chemin', who: w }; }
  return { no: 'loin' };
}
function spin(s: State, i: number, d: number) { const q = around(s.r.n, i); s.pos = s.pos.map((c, p) => { const j = s.out[p] ? -1 : q.indexOf(c); return j < 0 ? c : q[(j + d + 4) % 4]; }); if (s.wall[i]) s.wall[i] = 3 - s.wall[i]; }
/** joue sans vérifier ; rend un nouvel état */
export function apply(s0: State, a: string): State {
  const s = clone(s0), k = kind(a), i = arg(a), p = s.turn, L = s.left[p];
  if (k === 'd') { s.win = -2; return s; } if (k === 'x' || k === 't') { s.out[i] = true; s.pos[i] = -1; const on = s.out.map((o, q) => o ? -1 : q).filter(q => q >= 0); if (on.length === 1) { s.win = on[0]; return s; } if (i === s.turn) pass(s); return s; }
  if (k === 'm') { const m = moves(s).find(x => x.to === i)!; s.pos[p] = i; if (s.br.length) s.br = s.br.filter(b => !m.e.includes(b.e)); if (isGoal(s.r.n, sideOf(s.r.p, p), i)) { s.win = p; s.ply++; return s; } }
  else if (k === 'b') { s.br.push({ e: i, t: s.ply + 2 * s.r.p }); L.b--; } else if (k === 'h' || k === 'v') { s.wall[i] = k === 'h' ? H : V; s.own[i] = p; L.w--; } else { if (k === 'k') s.wall[i] = 3 - s.wall[i]; else spin(s, i, k === 'r' ? 1 : -1); L.k--; s.hot = i; s.hotAt = s.ply; }
  pass(s); return s;
}
function pass(s: State) { for (let g = 0; g < 8; g++) { do { s.turn = (s.turn + 1) % s.r.p; } while (s.out[s.turn]); s.ply++; if (s.br.length) s.br = s.br.filter(b => b.t >= s.ply); if (moves(s).length || (s.left[s.turn].w + s.left[s.turn].k + s.left[s.turn].b > 0 && legal(s).length)) return; } s.win = -2; }
export function legal(s: State): string[] { if (s.win !== -1) return []; const L = moves(s).map(m => 'm' + m.to), l = s.left[s.turn], n = s.r.n, m = (n - 1) ** 2, ok = (a: string) => { if (!why(s, a).no) L.push(a); }; if (l.w) for (let i = 0; i < m; i++) { ok('h' + i); ok('v' + i); } if (l.k) { for (let i = 0; i < m; i++) if (s.wall[i]) ok('k' + i); for (const i of platesOf(s.r)) { ok('r' + i); ok('l' + i); } } if (l.b) for (let e = 0; e < 2 * n * n; e++) ok('b' + e); return L; }
/** nom lisible d'une case : colonne en lettre, ligne comptée depuis le bas */
export const cellName = (n: number, c: number) => 'ABCDEFGHIJKLM'[c % n] + (n - (c / n | 0));
