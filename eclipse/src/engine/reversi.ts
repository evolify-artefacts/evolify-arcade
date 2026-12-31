/* ECLIPSE — les règles du Reversi. Fonctions pures : ni écran, ni réseau, ni hasard.
   1 = la nuit (jetons sombres, elle commence), -1 = le jour (jetons clairs), 0 = case libre, 2 = cratère (case interdite). */
export type Side = 1 | -1;
export type Start = 'croix' | 'para' | 'libre';
export type Rocks = 'non' | 'coins' | 'gardiens' | 'bords';
/** réglages d'une partie ; coins = nombre de coins offerts, à qui */
export interface Rules { n: number; start: Start; rocks: Rocks; gift: number; to: Side; inv: boolean }
export interface Position { n: number; b: Int8Array; turn: Side; /** pions encore à poser librement au centre */ free: number }
export const CLASSIC: Rules = { n: 8, start: 'croix', rocks: 'non', gift: 0, to: -1, inv: false };
export const SIZES = [6, 8, 10, 12];
export const isClassic = (r: Rules) => r.n === 8 && r.start === 'croix' && r.rocks === 'non' && !r.gift && !r.inv;
const DIRS = [[1, 0], [1, 1], [0, 1], [-1, 1], [-1, 0], [-1, -1], [0, -1], [1, -1]] as const;

export function rocksOf(n: number, k: Rocks): number[] {
  const m = n - 1, s = new Set<number>(), put = (x: number, y: number) => { for (const [a, b] of [[x, y], [m - x, y], [x, m - y], [m - x, m - y]]) s.add(b * n + a); };
  if (k === 'coins') put(0, 0); else if (k === 'gardiens') put(1, 1); else if (k === 'bords') { put(2, 0); put(0, 2); }
  return [...s].sort((a, b) => a - b);
}
/** les quatre cases du centre, de haut-gauche à bas-droite (y = 0 est la première rangée, en haut) */
export const centre = (n: number) => { const h = n / 2; return [(h - 1) * n + h - 1, (h - 1) * n + h, h * n + h - 1, h * n + h]; };
export const corners = (n: number) => [0, n - 1, n * (n - 1), n * n - 1];

export function begin(r: Rules): Position {
  const n = r.n, b = new Int8Array(n * n), c = centre(n); for (const i of rocksOf(n, r.rocks)) b[i] = 2;
  if (r.start === 'croix') { b[c[0]] = b[c[3]] = -1; b[c[1]] = b[c[2]] = 1; } else if (r.start === 'para') { b[c[0]] = b[c[1]] = -1; b[c[2]] = b[c[3]] = 1; }
  const k = corners(n); [0, 3, 1, 2].slice(0, r.gift).forEach(i => { if (!b[k[i]]) b[k[i]] = r.to; });
  return { n, b, turn: 1, free: r.start === 'libre' ? 4 : 0 };
}
/** jetons retournés par un coup, rangés par distance ; vide = coup interdit */
export function flips(p: Position, at: number, side: Side = p.turn): number[] {
  const { n, b } = p; if (at < 0 || at >= b.length || b[at]) return []; const X = at % n, Y = (at / n) | 0, out: [number, number][] = [];
  for (const [dx, dy] of DIRS) { let x = X + dx, y = Y + dy, k = 0; while (x >= 0 && y >= 0 && x < n && y < n && b[y * n + x] === -side) { x += dx; y += dy; k++; } if (!k || x < 0 || y < 0 || x >= n || y >= n || b[y * n + x] !== side) continue; for (let i = 1; i <= k; i++) out.push([i, (Y + dy * i) * n + X + dx * i]); }
  return out.sort((a, c) => a[0] - c[0]).map(x => x[1]);
}
export function legal(p: Position, side: Side = p.turn): number[] {
  if (p.free) return centre(p.n).filter(i => !p.b[i]); const o: number[] = []; for (let i = 0; i < p.b.length; i++) if (!p.b[i] && flips(p, i, side).length) o.push(i); return o;
}
export const any = (p: Position, side: Side) => { for (let i = 0; i < p.b.length; i++) if (!p.b[i] && flips(p, i, side).length) return true; return false; };
export interface Step { pos: Position; flipped: number[]; /** l'adversaire n'a aucun coup : il passe */ pass: boolean; end: boolean }
/** joue un coup ; rend null s'il est interdit */
export function play(p: Position, at: number): Step | null {
  const s = p.turn;
  if (p.free) { if (!centre(p.n).includes(at) || p.b[at]) return null; const b = p.b.slice(); b[at] = s; return { pos: { n: p.n, b, turn: p.free === 1 ? 1 : -s as Side, free: p.free - 1 }, flipped: [], pass: false, end: false }; }
  const f = flips(p, at); if (!f.length) return null; const b = p.b.slice(); b[at] = s; for (const i of f) b[i] = s;
  const q: Position = { n: p.n, b, turn: -s as Side, free: 0 }; if (any(q, q.turn)) return { pos: q, flipped: f, pass: false, end: false };
  q.turn = s; const more = any(q, s); return { pos: q, flipped: f, pass: more, end: !more };
}
export function count(b: ArrayLike<number>): { nuit: number; jour: number; vide: number } { let nuit = 0, jour = 0, vide = 0; for (let i = 0; i < b.length; i++) if (b[i] === 1) nuit++; else if (b[i] === -1) jour++; else if (!b[i]) vide++; return { nuit, jour, vide }; }
/** notation habituelle : a1 en haut à gauche */
export const name = (n: number, i: number) => String.fromCharCode(97 + i % n) + ((i / n | 0) + 1);
/** deux lettres par coup, pour l'envoi et la sauvegarde */
export const pack = (n: number, i: number) => String.fromCharCode(97 + i % n, 97 + (i / n | 0));
export const unpack = (n: number, s: string) => { const x = s.charCodeAt(0) - 97, y = s.charCodeAt(1) - 97; return s.length === 2 && x >= 0 && y >= 0 && x < n && y < n ? y * n + x : -1; };
export const cleanRules = (r: any): Rules => ({ n: SIZES.includes(r?.n) ? r.n : 8, start: ['croix', 'para', 'libre'].includes(r?.start) ? r.start : 'croix', rocks: ['non', 'coins', 'gardiens', 'bords'].includes(r?.rocks) ? r.rocks : 'non', gift: Math.max(0, Math.min(4, r?.gift | 0)), to: r?.to === 1 ? 1 : -1, inv: !!r?.inv });
