/* FLEET — les règles : grille, flottes, placement, îles, tempête. Sans écran ni réseau. */
export type Side = 0 | 1;
export interface Rules {
  /** côté de la grille */ n: number;
  /** longueur de chaque navire */ fleet: number[];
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
/** première case (la plus à gauche ou la plus haute) et sens : 0 couché, 1 debout */
export interface Ship { c: number; v: 0 | 1 }
export const FLEET = [5, 4, 3, 3, 2];
export const CLASSIC: Rules = { n: 10, fleet: FLEET, gap: false, again: false, shots: 1, hush: false, salvo: false, scans: 0, reefs: 0, storm: false, t: 0, seed: 1 };
export const SIZES: [number, number] = [6, 12];
export const LENGTHS = [6, 5, 4, 3, 2, 1];
export const MAX_SHIPS = 10;
/** au-delà, le placement devient pénible ou impossible */
export const maxCells = (n: number, gap: boolean) => Math.floor(n * n * (gap ? .2 : .3));
const int = (x: unknown, a: number, b: number, d: number) => Number.isFinite(x) ? Math.max(a, Math.min(b, Math.round(x as number))) : d;
/** remet d'aplomb des règles venues de l'extérieur */
export function cleanRules(o: Partial<Rules> | null | undefined): Rules {
  const n = Number.isInteger(o?.n) && o!.n! >= SIZES[0] && o!.n! <= SIZES[1] ? o!.n! : 10, gap = !!o?.gap;
  const fleet = (Array.isArray(o?.fleet) ? o!.fleet! : FLEET).slice(0, MAX_SHIPS).map(l => int(l, 1, 6, 3)).sort((a, b) => b - a);
  while (fleet.length > 1 && fleet.reduce((a, b) => a + b, 0) > maxCells(n, gap)) fleet.shift();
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
export function cellsOf(n: number, len: number, s: Ship): number[] {
  const x = s.c % n, y = s.c / n | 0; if (s.c < 0 || (s.v ? y : x) + len > n || (s.v ? x : y) >= n) return [];
  return Array.from({ length: len }, (_, i) => s.c + i * (s.v ? n : 1));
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
  for (let g = 0; g < 400; g++) { const f: Ship[] = []; for (let i = 0; i < r.fleet.length; i++) { const L: Ship[] = []; for (let c = 0; c < r.n * r.n; c++) for (const v of [0, 1] as const) if (!why(r, f, i, { c, v })) L.push({ c, v }); if (!L.length) break; f.push(L[R() * L.length | 0]); } if (f.length === r.fleet.length) return f; }
  throw new Error('flotte impossible');
}
export const packFleet = (f: Ship[]) => f.map(s => s.c + (s.v ? 'v' : 'h')).join('.');
export const unpackFleet = (s: string): Ship[] => String(s).split('.').filter(Boolean).map(x => ({ c: parseInt(x, 10), v: x.endsWith('v') ? 1 : 0 }));
