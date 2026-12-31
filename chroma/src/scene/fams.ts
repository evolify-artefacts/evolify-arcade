/* CHROMA — les quatre familles et les pouvoirs : leurs noms, leurs signes. Chaque famille a une forme, pour qu'on la reconnaisse sans la couleur. */
import { AVERSE, BOUCLIER, CAMELEON, GEL, MANEGE, PLUS, QUATRE, TOUR, TROC } from '../engine/rules.ts'; import { cham, isHead, type Skin } from './cham.ts'; import type { C2 } from './paint.ts';
export const FAMN = ['Braise', 'Zeste', 'Lagon', 'Minuit'];
export const PNAME: Record<number, string> = { [CAMELEON]: 'Caméléon', [QUATRE]: '+4', [GEL]: 'Gel', [TOUR]: 'Demi-tour', [PLUS]: '+2', [BOUCLIER]: 'Bouclier', [AVERSE]: 'Averse', [TROC]: 'Troc', [MANEGE]: 'Manège' };
export const PDESC: Record<number, string> = { [CAMELEON]: 'Va sur tout. Tu choisis la famille.', [QUATRE]: 'Tu choisis la famille, et le suivant pioche quatre cartes et passe son tour.', [GEL]: 'Le joueur suivant passe son tour.', [TOUR]: 'On repart dans l’autre sens.', [PLUS]: 'Le suivant pioche deux cartes et passe son tour.', [BOUCLIER]: 'Arrête les +2 et les +4. Personne ne pioche.', [AVERSE]: 'Tous tes adversaires piochent une carte.', [TROC]: 'Tu échanges ta main avec quelqu’un.', [MANEGE]: 'Chaque main passe au joueur suivant.' };
/* signes dans un carré de 100, centrés sur 0 */
const wedge = (a: number, b: number, r0: number, r1: number) => { const p = (r: number, t: number) => `${(Math.cos(t) * r).toFixed(1)} ${(Math.sin(t) * r).toFixed(1)}`; return `M${p(r0, (a + b) / 2)}L${p(r1, a)}A${r1} ${r1} 0 0 1 ${p(r1, b)}Z`; };
const wav = (y: number) => { let s = ''; const n = 24, f = (x: number) => Math.sin((x + 48) / 96 * Math.PI * 3) * 11; for (let i = 0; i <= n; i++) { const x = -48 + i * 4; s += `${i ? 'L' : 'M'}${x} ${(y - 9 + f(x)).toFixed(1)}`; } for (let i = n; i >= 0; i--) { const x = -48 + i * 4; s += `L${x} ${(y + 9 + f(x)).toFixed(1)}`; } return s + 'Z'; };
export const SYM = [
  'M4-50C10-26 38-16 38 14 38 36 21 50 0 50S-38 36-38 14C-38 0-31-12-22-24-20-14-15-9-8-8-13-24-10-38 4-50ZM2 40C13 40 20 33 20 23 20 12 9 7 5-5-1 5-3 10-7 14-10 13-12 11-13 8-17 13-19 18-19 23-19 33-11 40 2 40Z',
  'M-48 0A48 48 0 1 0 48 0 48 48 0 1 0-48 0Z' + Array.from({ length: 7 }, (_, i) => { const a = i / 7 * 6.2832 - 1.571; return wedge(a + .11, a + .787, 11, 37); }).join(''),
  wav(-26) + wav(0) + wav(26),
  'M14-49A50 50 0 1 0 47 24 41 41 0 1 1 14-49Z',
];
const P2 = new Map<string, Path2D>(), pt = (d: string) => { let p = P2.get(d); if (!p) P2.set(d, p = new Path2D(d)); return p; };
export function sym(c: C2, f: number, x: number, y: number, s: number, col: string | CanvasGradient, rot = 0, line = 0) { c.save(); c.translate(x, y); c.rotate(rot); c.scale(s / 100, s / 100); if (line) { c.strokeStyle = col; c.lineWidth = line * 100 / s; c.lineJoin = 'round'; c.stroke(pt(SYM[f])); } else { c.fillStyle = col; c.fill(pt(SYM[f]), 'evenodd'); } c.restore(); }
/* pouvoirs : des tracés pleins, sans détail inutile. « o » marque un trait */
const arm = (n: number, f: (i: number) => string) => Array.from({ length: n }, (_, i) => f(i)).join('');
const rot = (x: number, y: number, a: number) => `${(x * Math.cos(a) - y * Math.sin(a)).toFixed(1)} ${(x * Math.sin(a) + y * Math.cos(a)).toFixed(1)}`;
export const ICON: Record<number, { d: string; w?: number }[]> = {
  [GEL]: [{ w: 9, d: arm(6, i => { const a = i / 6 * 6.2832; return `M0 0L${rot(0, -46, a)}M${rot(-14, -40, a)}L${rot(0, -27, a)}L${rot(14, -40, a)}`; }) }],
  [TOUR]: [{ w: 14, d: 'M-34-8A35 35 0 0 1 27-24M34 8A35 35 0 0 1-27 24' }, { d: 'M44-46 42-6 8-26ZM-44 46-42 6-8 26Z' }],
  [BOUCLIER]: [{ d: 'M0-50C14-40 30-36 42-36 44 4 32 34 0 50-32 34-44 4-42-36-30-36-14-40 0-50ZM0-34C-10-28-20-25-28-24-28 4-20 22 0 34Z' }],
  [AVERSE]: [{ d: 'M-26 6A19 19 0 0 1-28-31 26 26 0 0 1 20-36 21 21 0 0 1 26 6Z' }, { w: 10, d: 'M-22 20l-8 24M2 20l-8 24M26 20l-8 24' }],
  [TROC]: [{ d: 'M-46-22H14V-42L48-12 14 14V-4H-46ZM46 22H-14V42L-48 12-14-14V4H46Z' }],
  [MANEGE]: [{ w: 11, d: arm(3, i => { const a = i / 3 * 6.2832 - 1.2; return `M${rot(37, 0, a)}A37 37 0 0 1 ${rot(37, 0, a + 1.350)}`; }) }, { d: arm(3, i => { const a = i / 3 * 6.2832 - 1.2 + 1.350; return `M${rot(18, -2, a)}L${rot(56, -2, a)}L${rot(37, 25, a)}Z`; }) }],
};
export function icon(c: C2, v: number, x: number, y: number, s: number, col: string | CanvasGradient, line = 0) { c.save(); c.translate(x, y); c.scale(s / 100, s / 100); c.lineCap = c.lineJoin = 'round'; c.fillStyle = c.strokeStyle = col; for (const p of ICON[v] || []) if (p.w) { c.lineWidth = p.w; c.stroke(pt(p.d)); } else if (line) { c.lineWidth = line * 100 / s; c.stroke(pt(p.d)); } else c.fill(pt(p.d), 'evenodd'); c.restore(); }
/** tête du caméléon dans un carré de côté s */
export const head = (c: C2, x: number, y: number, s: number, k: Skin, o: { flip?: boolean; line?: number; look?: [number, number]; rot?: number } = {}) => { const z = s / 200; c.save(); c.translate(x, y); cham(c, (o.flip ? 1 : -1) * 108 * z, 38 * z, z, k, { ...o, only: isHead }); c.restore(); };
/** pour l'interface : le signe en SVG */
export const symSvg = (f: number) => `<path fill-rule="evenodd" d="${SYM[f]}"/>`;
export const iconSvg = (v: number) => (ICON[v] || []).map(p => p.w ? `<path d="${p.d}" fill="none" stroke="currentColor" stroke-width="${p.w}" stroke-linecap="round" stroke-linejoin="round"/>` : `<path fill-rule="evenodd" d="${p.d}"/>`).join('');
