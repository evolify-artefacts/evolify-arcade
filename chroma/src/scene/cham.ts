/* CHROMA — le caméléon, dessiné une seule fois et partagé par le logo, l'accueil, les cartes et les dos.
   Repère 400 × 320, tourné vers la droite. Chaque pièce porte un rôle de couleur : la peau change, le dessin reste. */
import type { C2 } from './paint.ts';
export interface Skin { a: string; /** peau */ b: string; /** ombre */ c: string; /** clair */ d: string; /** motif */ e: string; /** œil */ k: string /** trait */ }
/** ruban en spirale : la queue enroulée. a0 et tours en radians, w0 vers w1 en largeur */
export function curl(cx: number, cy: number, r0: number, r1: number, a0: number, turns: number, w0: number, w1: number, n = 72): string {
  const L: string[] = [], M: string[] = []; for (let i = 0; i <= n; i++) { const t = i / n, a = a0 + turns * t, r = r0 + (r1 - r0) * t ** .8, w = (w0 + (w1 - w0) * t) / 2, c = Math.cos(a), s = Math.sin(a); L.push(`${(cx + c * (r + w)).toFixed(1)} ${(cy + s * (r + w)).toFixed(1)}`); M.unshift(`${(cx + c * (r - w)).toFixed(1)} ${(cy + s * (r - w)).toFixed(1)}`); }
  const [ex, ey] = M[0].split(' '), l = L[L.length - 1]; void l; return `M${L.join('L')}A${w1 / 2} ${w1 / 2} 0 0 1 ${ex} ${ey}L${M.slice(1).join('L')}Z`;
}
const BODY = 'M112 176C96 128 132 72 194 62c34-6 62 6 82 26l10 96c-22 30-58 44-98 40-38-4-66-18-76-48z';
const HEAD = 'M232 104C214 78 206 44 214 18c34 2 70 22 96 52 16 10 40 22 58 38 14 12 16 26 8 36-6 8-14 12-22 13-4 18-26 32-56 34-34 2-60-8-66-32z';
const JAW = 'M246 158c24 18 62 20 108-1-4 18-26 32-56 34-28 2-46-10-52-33z';
const TAIL = curl(80, 204, 52, 6, -.95, -10.6, 38, 7), RUMP = 'M168 92C128 96 92 128 78 170l34 28 60-20z';
const THIGH = 'M150 158c26-6 48 10 48 34 0 20-14 34-26 42l4 22h-34l-2-30c-16-20-18-60 10-68z', ARM = 'M250 178c18 2 26 16 22 32l-8 24 6 22h-32l-6-26c-6-24-2-50 18-52z';
const FOOT = (x: number) => `M${x - 22} 250q22-10 44 0l6 22q-6 14-16 8l-6-14h-10l-6 14q-12 6-18-8z`;
const BUMPS = Array.from({ length: 7 }, (_, i) => { const t = i / 6, a = Math.PI * (1.080 + t * .62); return [198 + Math.cos(a) * 94, 146 + Math.sin(a) * 84]; });
export interface Piece { d: string; f: keyof Skin; o?: number; g?: 'queue' | 'tete' | 'oeil' | 'pupille' }
export const PIECES: Piece[] = [
  { d: RUMP, f: 'a' }, { d: TAIL, f: 'a', g: 'queue' }, { d: BUMPS.map(([x, y]) => `M${(x - 10).toFixed(1)} ${y.toFixed(1)}a10 10 0 1 1 20 0 10 10 0 1 1-20 0z`).join(''), f: 'd' }, { d: BODY, f: 'a' },
  { d: 'M118 186c26 26 96 34 166-14l2 12c-22 30-58 44-98 40-32-3-58-14-70-38z', f: 'b' },
  { d: 'M150 78c14 18 12 60-6 88l-22 2c12-30 14-62 8-72zM196 62c14 26 14 74-2 116l-24 2c14-40 14-84 2-112zM240 68c12 28 12 76 0 118l-24 2c10-40 12-88 0-124z', f: 'd' },
  { d: THIGH, f: 'a' }, { d: 'M142 226q16 12 30 8l4 22h-34z', f: 'b' }, { d: FOOT(158), f: 'a' }, { d: ARM, f: 'a' }, { d: 'M232 230q14 10 32 4l6 22h-32z', f: 'b' }, { d: FOOT(254), f: 'a' },
  { d: HEAD, f: 'a', g: 'tete' }, { d: 'M214 18c34 2 70 22 96 52l-22 4C268 50 244 36 222 34c-2 26 6 48 20 66l-10 4C214 78 206 44 214 18z', f: 'd', g: 'tete' }, { d: JAW, f: 'c', g: 'tete' }, { d: 'M376 143c-34 22-88 32-130 14l-4-9c44 14 94 8 132-14z', f: 'k', g: 'tete' }, { d: 'M356 113a4.500 4.500 0 1 0 9 0 4.500 4.500 0 1 0-9 0z', f: 'k', g: 'tete' },
  { d: 'M258 108a34 34 0 1 0 68 0 34 34 0 1 0-68 0z', f: 'b', g: 'oeil' }, { d: 'M263 106a29 29 0 1 0 58 0 29 29 0 1 0-58 0z', f: 'c', g: 'oeil' }, { d: 'M272 106a20 20 0 1 0 40 0 20 20 0 1 0-40 0z', f: 'e', g: 'oeil' }, { d: 'M285 106a11 11 0 1 0 22 0 11 11 0 1 0-22 0z', f: 'k', g: 'pupille' }, { d: 'M298 101a4 4 0 1 0 8 0 4 4 0 1 0-8 0z', f: 'e', g: 'pupille' },
];
/** seulement la tête, cadrée : repère 0 à 200 */
export const isHead = (p: Piece) => p.g === 'tete' || p.g === 'oeil' || p.g === 'pupille';
export const svgCham = (vars = true, only?: (p: Piece) => boolean) => PIECES.filter(p => !only || only(p)).map(p => `<path d="${p.d}" ${vars ? `style="fill:var(--${p.f}s)"` : ''}${p.g ? ` class="${p.g}"` : ''}/>`).join('');
const cache = new Map<string, Path2D>(); const path = (d: string) => { let p = cache.get(d); if (!p) cache.set(d, p = new Path2D(d)); return p; };
/** peint le caméléon dans un canvas ; look : décalage du regard */
export function cham(c: C2, x: number, y: number, s: number, k: Skin, o: { flip?: boolean; only?: (p: Piece) => boolean; look?: [number, number]; rot?: number; line?: number } = {}) {
  c.save(); c.translate(x, y); if (o.rot) c.rotate(o.rot); c.scale(o.flip ? -s : s, s); c.translate(-200, -150); if (o.line) { c.lineWidth = o.line; c.lineJoin = 'round'; c.strokeStyle = k.k; for (const p of PIECES) if ((!o.only || o.only(p)) && 'adk'.includes(p.f) && p.g !== 'pupille') c.stroke(path(p.d)); }
  for (const p of PIECES) { if (o.only && !o.only(p)) continue; c.fillStyle = k[p.f]; if (p.g === 'pupille' && o.look) { c.save(); c.translate(...o.look); c.fill(path(p.d)); c.restore(); } else c.fill(path(p.d)); } c.restore();
}
/** la silhouette seule, pour les dos et les gravures */
export function shade(c: C2, x: number, y: number, s: number, col: string, eye: string, flip = false, rot = 0) { cham(c, x, y, s, { a: col, b: col, c: col, d: col, e: eye, k: eye }, { flip, rot, only: p => p.f !== 'k' || p.g === 'pupille' }); }
/** langue collante : de (x0,y0) vers (x1,y1), avec sa ventouse */
export function tongue(c: C2, x0: number, y0: number, x1: number, y1: number, w: number, col: string, dark: string) { const mx = (x0 + x1) / 2 + (y1 - y0) * .18, my = (y0 + y1) / 2 - (x1 - x0) * .18; c.lineCap = 'round'; for (const [q, l] of [[dark, w + w * .5], [col, w]] as const) { c.strokeStyle = q; c.lineWidth = l; c.beginPath(); c.moveTo(x0, y0); c.quadraticCurveTo(mx, my, x1, y1); c.stroke(); c.fillStyle = q; c.beginPath(); c.arc(x1, y1, l * 1.150, 0, 7); c.fill(); } }
