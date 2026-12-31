/* FLEET — les règles : grille, flottes, placement, îles, tempête. Sans écran ni réseau. */
export type Side = 0 | 1;
export interface Rules {
  /** côté de la grille */ n: number;
  /** forme de chaque navire : sa longueur s'il est droit, le numéro de sa forme au-delà de dix */ fleet: number[];
  /** les navires gardent une case d'écart */ gap: boolean;
  /** touché, on rejoue */ again: boolean;
  /** tirs à chaque tour */ shots: number;
  /** couler ne s'annonce pas : on dit seulement « touché » */ hush: boolean;
  /** un tir par navire encore à flot */ salvo: boolean;
  /** coups de sonar par personne */ scans: number;
  /** îlots, les mêmes dans les deux mers */ reefs: number;
  /** une tempête traverse les deux mers */ storm: boolean;
  /** secondes par tour, 0 = sans limite */ t: number;
  /** graine des îlots et de la tempête */ seed: number;
}
/** coin haut gauche du rectangle qu'occupe le navire, et sens : quarts de tour (0 à 3), plus 4 s'il est retourné comme dans un miroir */
export interface Ship { c: number; v: Turn }
export type Turn = 0 | 1 | 2 | 3 | 4 | 5 | 6 | 7;
/** navires qui ne sont pas droits, l'avant vers la droite : cases [x, y] */
export const SHAPES: Record<number, { n: string; c: [number, number][] }> = {
  11: { n: 'Équerre', c: [[0, 0], [1, 0], [0, 1]] },
  12: { n: 'T', c: [[0, 0], [1, 0], [2, 0], [1, 1]] },
  13: { n: 'L', c: [[0, 0], [1, 0], [2, 0], [0, 1]] },
  14: { n: 'Zigzag', c: [[0, 0], [1, 0], [1, 1], [2, 1]] },
  15: { n: 'Carré', c: [[0, 0], [1, 0], [0, 1], [1, 1]] },
  16: { n: 'Croix', c: [[1, 0], [0, 1], [1, 1], [2, 1], [1, 2]] },
  17: { n: 'U', c: [[0, 0], [1, 0], [2, 0], [0, 1], [2, 1]] },
  18: { n: 'Grand angle', c: [[0, 0], [1, 0], [2, 0], [0, 1], [0, 2]] },
  19: { n: 'Deux lignes', c: [[0, 0], [1, 0], [2, 0], [0, 1], [1, 1], [2, 1]] },
  20: { n: 'Titan', c: [[0, 0], [1, 0], [2, 0], [3, 0], [0, 1], [1, 1], [2, 1], [3, 1]] },
};
/** nombre de cases d'un navire */
export const size = (l: number) => l > 10 ? SHAPES[l].c.length : l;
export const cells = (fleet: number[]) => fleet.reduce((a, l) => a + size(l), 0);
/** du plus grand au plus petit */
export const bySize = (a: number, b: number) => size(b) - size(a) || a - b;
interface Form { w: number; h: number; /** même ordre de cases dans tous les sens */ c: [number, number][] }
const forms = new Map<number, Form>();
/** un navire dans un sens donné, calé en haut à gauche */
export function form(l: number, v: number): Form {
  const id = l * 8 + v; let f = forms.get(id); if (f) return f; let c = (l > 10 ? SHAPES[l].c : Array.from({ length: l }, (_, i) => [i, 0])) as [number, number][]; if (v & 4) c = c.map(([x, y]) => [x, -y]); for (let i = 0; i < (v & 3); i++) c = c.map(([x, y]) => [y, -x]);
  const mx = Math.min(...c.map(q => q[0])), my = Math.min(...c.map(q => q[1])); c = c.map(([x, y]) => [x - mx, y - my]); f = { w: Math.max(...c.map(q => q[0])) + 1, h: Math.max(...c.map(q => q[1])) + 1, c }; forms.set(id, f); return f;
}
const uniq = new Map<number, Turn[]>();
/** sens qui donnent des cases différentes */
export function turns(l: number): Turn[] { let o = uniq.get(l); if (!o) { const seen = new Set<string>(); o = ([0, 1, 2, 3, 4, 5, 6, 7] as Turn[]).filter(v => { const k = form(l, v).c.map(q => q.join()).sort().join(' '); return !seen.has(k) && !!seen.add(k); }); uniq.set(l, o); } return o; }
/** un navire qu'on ne peut pas obtenir en miroir rien qu'en le tournant */
export const chiral = (l: number) => turns(l).some(v => v > 3);
export const FLEET = [5, 4, 3, 3, 2];
export const CLASSIC: Rules = { n: 10, fleet: FLEET, gap: false, again: false, shots: 1, hush: false, salvo: false, scans: 0, reefs: 0, storm: false, t: 0, seed: 1 };
export const SIZES: [number, number] = [6, 12];
export const LENGTHS = [6, 5, 4, 3, 2, 1];
export const MAX_SHIPS = 10;
/** au-delà, le placement devient pénible ou impossible */
export const maxCells = (n: number, gap: boolean) => Math.floor(n * n * (gap ? .2 : .3));
const legit = (l: unknown) => Number.isInteger(l) && !!SHAPES[l as number];
const int = (x: unknown, a: number, b: number, d: number) => Number.isFinite(x) ? Math.max(a, Math.min(b, Math.round(x as number))) : d;
/** remet d'aplomb des règles venues de l'extérieur */
export function cleanRules(o: Partial<Rules> | null | undefined): Rules {
  const n = Number.isInteger(o?.n) && o!.n! >= SIZES[0] && o!.n! <= SIZES[1] ? o!.n! : 10, gap = !!o?.gap;
  const fleet = (Array.isArray(o?.fleet) ? o!.fleet! : FLEET).slice(0, MAX_SHIPS).map(l => legit(l) ? l : int(l, 1, 6, 3)).sort(bySize);
  while (fleet.length > 1 && (cells(fleet) > maxCells(n, gap) || form(fleet[0], 0).w > n)) fleet.shift();
  return { n, fleet: fleet.length ? fleet : [...FLEET], gap, again: !!o?.again && !o?.salvo, shots: o?.salvo ? 1 : int(o?.shots, 1, 5, 1), hush: !!o?.hush && !o?.salvo, salvo: !!o?.salvo, scans: int(o?.scans, 0, 3, 0), reefs: int(o?.reefs, 0, Math.min(8, n * n / 12 | 0), 0), storm: !!o?.storm, t: int(o?.t, 0, 120, 0), seed: int(o?.seed, 1, 2147483646, 1) };
}
export const sameRules = (a: Rules, b: Rules) => JSON.stringify({ ...a, seed: 0 }) === JSON.stringify({ ...b, seed: 0 });
export const isClassic = (r: Rules) => sameRules(cleanRules({ ...r, t: 0 }), CLASSIC);
/** hasard reproductible */
export const rng = (s: number) => () => (s = s * 48271 % 2147483647) / 2147483647;
/** hasard sûr, pour les secrets */
export const dice = () => crypto.getRandomValues(new Uint32Array(1))[0] / 4294967296;

export const LETTERS = 'ABCDEFGHIJKL';
export const cellName = (n: number, c: number) => LETTERS[c % n] + ((c / n | 0) + 1);
export const near8 = (n: number, c: number) => { const o: number[] = [], x = c % n, y = c / n | 0; for (let j = -1; j < 2; j++) for (let i = -1; i < 2; i++) if ((i || j) && x + i >= 0 && x + i < n && y + j >= 0 && y + j < n) o.push(c + j * n + i); return o; };
/** cases d'un navire ; vide s'il sort de la grille */
export function cellsOf(n: number, l: number, s: Ship): number[] {
  const f = form(l, s.v), x = s.c % n, y = s.c / n | 0; if (s.c < 0 || x + f.w > n || y + f.h > n) return [];
  return f.c.map(q => s.c + q[1] * n + q[0]);
}
const memo = new Map<string, Set<number>>();
/** îlots : loin les uns des autres, placés en miroir pour ne pas créer de coin tranquille */
export function reefsOf(r: Rules): Set<number> {
  const k = [r.n, r.reefs, r.seed].join(), h = memo.get(k); if (h) return h; const R = rng(r.seed * 7 + 3), o = new Set<number>(); R(); let g = 0;
  while (o.size < r.reefs && g++ < 900) { const c = R() * r.n * r.n | 0, m = r.n * r.n - 1 - c, x = c % r.n, y = c / r.n | 0; if (x === 0 || y === 0 || x === r.n - 1 || y === r.n - 1 || o.has(c) || m === c || near8(r.n, c).some(q => o.has(q) || q === m)) continue; o.add(c); if (o.size < r.reefs && !near8(r.n, m).some(q => o.has(q))) o.add(m); }
  if (memo.size > 40) memo.clear(); memo.set(k, o); return o;
}
/** coin de la tempête (3 × 3) à une manche donnée : elle avance d'une case et rebondit aux bords, donc tout le monde peut la prévoir */
export function stormAt(r: Rules, round: number): { x: number; y: number } | null {
  if (!r.storm) return null; const m = r.n - 3, tri = (v: number) => { const q = ((v % (2 * m)) + 2 * m) % (2 * m); return q > m ? 2 * m - q : q; }, R = rng(r.seed * 13 + 5); R(); const a = R() * 2 * m | 0, b = R() * 2 * m | 0;
  return { x: tri(a + round), y: tri(b + (round >> 1)) };
}
export function stormCells(r: Rules, round: number): Set<number> { const s = stormAt(r, round), o = new Set<number>(); if (s) for (let j = 0; j < 3; j++) for (let i = 0; i < 3; i++) o.add((s.y + j) * r.n + s.x + i); return o; }

export type No = '' | 'bord' | 'navire' | 'ile' | 'contact';
/** pourquoi un navire ne peut pas être là */
export function why(r: Rules, fleet: (Ship | null)[], i: number, s: Ship): No {
  const C = cellsOf(r.n, r.fleet[i], s); if (!C.length) return 'bord'; const R = reefsOf(r); if (C.some(c => R.has(c))) return 'ile';
  let near = false; for (let j = 0; j < fleet.length; j++) { const o = fleet[j]; if (j === i || !o) continue; const O = new Set(cellsOf(r.n, r.fleet[j], o)); if (C.some(c => O.has(c))) return 'navire'; if (r.gap && C.some(c => near8(r.n, c).some(q => O.has(q)))) near = true; }
  return near ? 'contact' : '';
}
export const okFleet = (r: Rules, f: (Ship | null)[]) => f.length === r.fleet.length && f.every((s, i) => !!s && !why(r, f, i, s));
/** flotte tirée au sort, toujours valide */
export function randomFleet(r: Rules, R: () => number = dice): Ship[] {
  const reef = reefsOf(r), N = r.n * r.n; for (let g = 0; g < 600; g++) { const no = new Uint8Array(N), f: Ship[] = []; reef.forEach(c => no[c] = 1);
    for (const l of r.fleet) { const L: Ship[] = []; for (const v of turns(l)) for (let c = 0; c < N; c++) { const C = cellsOf(r.n, l, { c, v }); if (C.length && C.every(x => !no[x])) L.push({ c, v }); } if (!L.length) break; const s = L[R() * L.length | 0], C = cellsOf(r.n, l, s); if (l < 11 && R() < .5) s.v = s.v + 2 as Turn; f.push(s); for (const x of C) { no[x] = 1; if (r.gap) for (const q of near8(r.n, x)) no[q] = 1; } }
    if (f.length === r.fleet.length) return f; }
  throw new Error('flotte impossible');
}
/** lettres des huit sens ; h et v sont celles des premières versions */
export const TURN = 'hvklmnop';
export const packFleet = (f: Ship[]) => f.map(s => s.c + TURN[s.v]).join('.');
export const unpackFleet = (s: string): Ship[] => String(s).split('.').filter(Boolean).map(x => ({ c: parseInt(x, 10), v: Math.max(0, TURN.indexOf(x.slice(-1))) as Turn }));
