/* LOWKEY — outils de dessin partagés par les cartes, les dos et les tables */
export type C2 = CanvasRenderingContext2D;
export const W = 320, H = 448;
export const mk = (w: number, h: number) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
export const ctx = (c: HTMLCanvasElement) => c.getContext('2d')!;
const px = (h: string) => { const n = parseInt(h.slice(1), 16); return [n >> 16, n >> 8 & 255, n & 255]; };
export const mix = (a: string, b: string, t: number) => { const A = px(a), B = px(b); return '#' + A.map((x, i) => Math.round(x + (B[i] - x) * t).toString(16).padStart(2, '0')).join(''); };
export const rand = (s: number) => () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
/** la couleur de chaque valeur, de -3 à 12 : du soir au brûlant */
export const HUE = ['#9b86f5', '#7f93f8', '#68a9fb', '#5cc4f2', '#4fd3d3', '#4fd3a6', '#74d672', '#a9dc55', '#dbe04a', '#ffd83f', '#ffbd3c', '#ffa23f', '#ff854a', '#ff6b57', '#f94f68', '#e23a78'];
/** autres couleurs au choix. « contraste » va du bleu à l'orange : l'ordre se lit aussi avec un daltonisme rouge-vert */
const ramp = (p: string[]) => Array.from({ length: 16 }, (_, i) => { const t = i / 15 * (p.length - 1), k = Math.min(p.length - 2, t | 0); return mix(p[k], p[k + 1], t - k); });
export const PALS: { id: string; n: string; c: string[] }[] = [
  { id: 'vif', n: 'Vives', c: HUE }, { id: 'pastel', n: 'Pastel', c: HUE.map(h => mix(h, '#fff4ea', .46)) },
  { id: 'contraste', n: 'Daltonien', c: ramp(['#4f7df0', '#86b0fb', '#dfe8f2', '#fde08e', '#fbab2c', '#d0500f']) },
  { id: 'crepuscule', n: 'Crépuscule', c: ramp(['#7d8bff', '#b18cff', '#f08be0', '#ff8f9c', '#ffb070', '#ffe27a']) },
  { id: 'recif', n: 'Récif', c: ramp(['#d9f7e2', '#93e6cf', '#4fcdd2', '#48a8ea', '#7f8cf4', '#f07fb4']) }];
let pal = HUE; export const setPal = (id?: string) => { pal = (PALS.find(p => p.id === id) || PALS[0]).c; };
export const hue = (v: number) => pal[v + 3];
export const inkOf = (v: number) => mix(hue(v), '#1c0626', .84);
/** même teinte, assez foncée pour se lire sur du blanc */
export const deep = (h: string) => { for (let i = 0; i < 12; i++) { const [r, g, b] = px(h); if (r * .3 + g * .59 + b * .11 < 142) break; h = mix(h, '#2a0a30', .1); } return h; };
/** hauteur relative d'une valeur, de 0 à 1 */
export const lvl = (v: number) => (v + 3) / 15;
export const fill = (c: C2, col: string | CanvasGradient | CanvasPattern, w = W, h = H) => { c.fillStyle = col; c.fillRect(0, 0, w, h); };
export const disc = (c: C2, x: number, y: number, r: number, col?: string) => { c.beginPath(); c.arc(x, y, Math.max(0, r), 0, 7); if (col) { c.fillStyle = col; c.fill(); } };
export const rr = (c: C2, x: number, y: number, w: number, h: number, r: number) => { c.beginPath(); c.roundRect(x, y, w, h, r); };
export function poly(c: C2, p: number[], col?: string) { c.beginPath(); for (let i = 0; i < p.length; i += 2) c.lineTo(p[i], p[i + 1]); c.closePath(); if (col) { c.fillStyle = col; c.fill(); } }
/** grain de papier très léger */
export function grain(c: C2, k: number, seed = 1, w = W, h = H) { const r = rand(seed); for (let i = 0; i < w * h / 90; i++) { c.fillStyle = r() < .5 ? `rgba(255,255,255,${k * r()})` : `rgba(30,0,30,${k * r()})`; c.fillRect(r() * w, r() * h, 1 + r() * 1.600, 1 + r() * 1.600); } }
/** le chiffre, en blanc sur transparent, ajusté pour tenir dans la carte. Le signe moins est dessiné pour rester franc dans toutes les écritures */
export function glyph(font: string, v: number, o: { w?: number; h?: number; y?: number; bar?: number; mode?: 'fill' | 'stroke'; lw?: number; weight?: string } = {}) {
  const k = mk(W, H), c = ctx(k), t = String(Math.abs(v)), mw = o.w || 250, mh = o.h || 250, f = (s: number) => `${o.weight || '400'} ${s}px "${font}"`; c.font = f(200); c.textBaseline = 'alphabetic'; const m = c.measureText(t), gw = m.actualBoundingBoxLeft + m.actualBoundingBoxRight, gh = m.actualBoundingBoxAscent + m.actualBoundingBoxDescent, neg = v < 0, bw = neg ? gh * .36 : 0, sp = neg ? gh * .1 : 0;
  const s = Math.min(mw / (gw + bw + sp), mh / gh), x0 = W / 2 - (gw + bw + sp) * s / 2, y0 = (o.y || H / 2) + gh * s / 2 - m.actualBoundingBoxDescent * s; c.font = f(200 * s); c.fillStyle = c.strokeStyle = '#fff'; c.lineJoin = c.lineCap = 'round'; c.lineWidth = o.lw || 10;
  const x = x0 + (bw + sp + m.actualBoundingBoxLeft) * s, bh = gh * s * (o.bar || .19), by = (o.y || H / 2) - bh / 2; if (o.mode === 'stroke') { c.strokeText(t, x, y0); if (neg) { c.beginPath(); c.moveTo(x0 + 4, by + bh / 2); c.lineTo(x0 + bw * s - 4, by + bh / 2); c.stroke(); } } else { c.fillText(t, x, y0); if (neg) { rr(c, x0, by, bw * s, bh, o.bar && o.bar < .12 ? 1 : bh * .3); c.fill(); } } return k;
}
/** colorie un chiffre blanc */
export function tint(g: HTMLCanvasElement, paint: string | ((c: C2) => void)) { const k = mk(g.width, g.height), c = ctx(k); if (typeof paint === 'string') fill(c, paint); else paint(c); c.globalCompositeOperation = 'destination-in'; c.drawImage(g, 0, 0); return k; }
/** élargit un chiffre de r pixels, pour les contours */
export function fat(g: HTMLCanvasElement, r: number) { const k = mk(g.width, g.height), c = ctx(k); for (let a = 0; a < 24; a++) c.drawImage(g, Math.cos(a / 24 * 6.2832) * r, Math.sin(a / 24 * 6.2832) * r); return k; }
/** crête de vague : remplit de y jusqu'en bas */
export function wave(c: C2, y: number, amp: number, n: number, ph: number, col: string, w = W, h = H) { c.beginPath(); c.moveTo(0, h); for (let x = 0; x <= w; x += 4) c.lineTo(x, y + Math.sin(x / w * n * 6.2832 + ph) * amp); c.lineTo(w, h); c.closePath(); c.fillStyle = col; c.fill(); }
/** écailles japonaises */
export function scales(c: C2, x0: number, y0: number, w: number, h: number, r: number, cols: string[], line: string) { for (let y = y0, k = 0; y < y0 + h + r * 2; y += r / 2, k++) for (let x = x0 - r + (k % 2 ? r : 0); x < x0 + w + r; x += r * 2) cols.forEach((q, i) => { disc(c, x, y + r, r * (1 - i / cols.length), q); c.strokeStyle = line; c.lineWidth = r * .05; c.stroke(); }); }
/** cuir grainé : des petites bosses serrées, qui se raccordent d'un bord à l'autre */
export function leather(c: C2, w: number, h: number, col: string, seed: number, s = 20) { fill(c, mix(col, '#1c0803', .2), w, h); const r = rand(seed), nx = Math.round(w / s), ny = Math.round(h / s / 2) * 2, a = w / nx, b = h / ny; for (let y = 0; y < ny; y++) for (let x = 0; x < nx; x++) { const X = (x + (y % 2 ? .5 : 0) + (r() - .5) * .34) * a, Y = (y + .5 + (r() - .5) * .34) * b, R = a * (.5 + r() * .1), k = mix(col, r() < .5 ? '#ffffff' : '#1c0803', r() * .05), hi = mix(k, '#ffffff', .07), an = r() * 3; for (const dx of [-w, 0, w]) for (const dy of [-h, 0, h]) { const u = X + dx, v = Y + dy; if (u < -a || u > w + a || v < -b || v > h + b) continue; c.fillStyle = k; c.beginPath(); c.ellipse(u, v, R, R * .84, an, 0, 7); c.fill(); c.fillStyle = hi; c.beginPath(); c.ellipse(u - R * .18, v - R * .24, R * .55, R * .4, an, 0, 7); c.fill(); } } }
/** couture : un fil clair au fond d'un sillon */
export function stitch(c: C2, path: () => void, col: string, w = 5) { c.save(); c.lineCap = 'round'; c.beginPath(); path(); c.strokeStyle = 'rgba(25,8,2,.42)'; c.lineWidth = w * 2.200; c.stroke(); c.setLineDash([w * 3, w * 2.600]); c.strokeStyle = 'rgba(25,8,2,.5)'; c.lineWidth = w; c.translate(1, 2); c.stroke(); c.translate(-1, -2); c.strokeStyle = col; c.stroke(); c.restore(); }
/** veines du bois */
export function wood(c: C2, x: number, y: number, w: number, h: number, a: string, b: string, seed: number, ang = 0, n = 26) { c.save(); c.beginPath(); c.rect(x, y, w, h); c.clip(); c.fillStyle = a; c.fillRect(x, y, w, h); c.translate(x + w / 2, y + h / 2); c.rotate(ang); const r = rand(seed), R = Math.hypot(w, h) / 2; for (let i = 0; i < n; i++) { const yy = -R + (i + r()) * 2 * R / n, p = r() * 6, q = 3 + r() * 8; c.beginPath(); for (let t = -R; t <= R; t += 12) c.lineTo(t, yy + Math.sin(t / 70 + p) * q + Math.sin(t / 23 + p * 2) * 1.500); c.strokeStyle = mix(a, b, .25 + r() * .7); c.globalAlpha = .35 + r() * .4; c.lineWidth = 1 + r() * 4; c.stroke(); } c.restore(); }
/** flou qui marche partout (Safari n'applique pas les filtres sur un canvas) : réduit, puis agrandit en plusieurs passes décalées */
export function soft(k: HTMLCanvasElement, r: number) { const s = Math.max(.06, 1 / (1 + r * .6)), a = mk(Math.max(2, k.width * s | 0), Math.max(2, k.height * s | 0)), c = ctx(a); c.drawImage(k, 0, 0, a.width, a.height); const o = mk(k.width, k.height), q = ctx(o); q.globalAlpha = .3; for (let i = 0; i < 9; i++) q.drawImage(a, Math.cos(i * .7) * r * .8 * (i ? 1 : 0), Math.sin(i * .7) * r * .8 * (i ? 1 : 0), k.width, k.height); return o; }
