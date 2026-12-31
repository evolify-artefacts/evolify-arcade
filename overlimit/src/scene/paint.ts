/* OVERLIMIT — outils de dessin partagés par les cartes, les dos et les tables */
export type C2 = CanvasRenderingContext2D;
export const W = 320, H = 448;
export const mk = (w: number, h: number) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
export const ctx = (c: HTMLCanvasElement) => c.getContext('2d', { willReadFrequently: true })!;
const px = (h: string) => { const n = parseInt(h.slice(1), 16); return [n >> 16, n >> 8 & 255, n & 255]; };
export const mix = (a: string, b: string, t: number) => { const A = px(a), B = px(b); return '#' + A.map((x, i) => Math.round(x + (B[i] - x) * t).toString(16).padStart(2, '0')).join(''); };
export const rand = (s: number) => () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
export const fill = (c: C2, col: string | CanvasGradient | CanvasPattern, w = W, h = H) => { c.fillStyle = col; c.fillRect(0, 0, w, h); };
export const disc = (c: C2, x: number, y: number, r: number, col?: string) => { c.beginPath(); c.arc(x, y, Math.max(0, r), 0, 7); if (col) { c.fillStyle = col; c.fill(); } };
export const rr = (c: C2, x: number, y: number, w: number, h: number, r: number) => { c.beginPath(); c.roundRect(x, y, w, h, r); };
export function poly(c: C2, p: number[], col?: string) { c.beginPath(); for (let i = 0; i < p.length; i += 2) c.lineTo(p[i], p[i + 1]); c.closePath(); if (col) { c.fillStyle = col; c.fill(); } }
/** grain de papier très léger */
export function grain(c: C2, k: number, seed = 1, w = W, h = H) { const r = rand(seed); for (let i = 0; i < w * h / 90; i++) { c.fillStyle = r() < .5 ? `rgba(255,255,255,${k * r()})` : `rgba(30,0,30,${k * r()})`; c.fillRect(r() * w, r() * h, 1 + r() * 1.600, 1 + r() * 1.600); } }
/** le rang en blanc sur transparent, ajusté à la boîte demandée */
export function glyph(font: string, t: string, o: { x?: number; y?: number; w?: number; h?: number; weight?: string; stroke?: number; stretch?: string } = {}) {
  const k = mk(W, H), c = ctx(k), mw = o.w || 230, mh = o.h || 230, f = (s: number) => `${o.weight || '400'} ${s}px "${font}"`; if (o.stretch) k.style.fontStretch = o.stretch; try { if (o.stretch) (c as unknown as { fontStretch: string }).fontStretch = o.stretch; } catch { /* ancien navigateur */ } c.font = f(200); c.textBaseline = 'alphabetic';
  const m = c.measureText(t), gw = m.actualBoundingBoxLeft + m.actualBoundingBoxRight, gh = m.actualBoundingBoxAscent + m.actualBoundingBoxDescent, sx = Math.min(mw / gw, mh / gh * 1.350), sy = Math.min(mh / gh, sx * 1.500), X = (o.x ?? W / 2) - gw * sx / 2 + m.actualBoundingBoxLeft * sx, Y = (o.y ?? H / 2) + gh * sy / 2 - m.actualBoundingBoxDescent * sy;
  c.translate(X, Y); c.scale(sx, sy); c.fillStyle = c.strokeStyle = '#fff'; c.lineJoin = 'round'; if (o.stroke) { c.lineWidth = o.stroke / sx; c.strokeText(t, 0, 0); } else c.fillText(t, 0, 0); return k;
}
/** colorie un chiffre blanc */
export function tint(g: HTMLCanvasElement, paint: string | ((c: C2) => void)) { const k = mk(g.width, g.height), c = ctx(k); if (typeof paint === 'string') fill(c, paint); else paint(c); c.globalCompositeOperation = 'destination-in'; c.drawImage(g, 0, 0); return k; }
/** distance de chaque pixel au motif, calculée une seule fois par motif (transformée exacte, deux passes) : tous les contours en découlent */
const DIST = new WeakMap<HTMLCanvasElement, Float32Array>();
export function dist(g: HTMLCanvasElement): Float32Array {
  const old = DIST.get(g); if (old) return old; const w = g.width, h = g.height, a = ctx(g).getImageData(0, 0, w, h).data, D = new Float32Array(w * h), n = Math.max(w, h), f = new Float64Array(n), v = new Int32Array(n), z = new Float64Array(n + 1); for (let i = 0; i < D.length; i++) { const k = a[i * 4 + 3] / 255; D[i] = k > .02 ? (1 - k) ** 2 : 1e9; }
  const line = (o: number, st: number, m: number) => { for (let i = 0; i < m; i++) f[i] = D[o + i * st]; let k = 0; v[0] = 0; z[0] = -Infinity; z[1] = Infinity; for (let q = 1; q < m; q++) { let s; do { const r = v[k]; s = (f[q] + q * q - f[r] - r * r) / (2 * q - 2 * r); } while (s <= z[k] && --k >= 0); k++; v[k] = q; z[k] = s; z[k + 1] = Infinity; } k = 0; for (let q = 0; q < m; q++) { while (z[k + 1] < q) k++; D[o + q * st] = (q - v[k]) ** 2 + f[v[k]]; } };
  for (let x = 0; x < w; x++) line(x, w, h); for (let y = 0; y < h; y++) line(y * w, 1, w); for (let i = 0; i < D.length; i++) D[i] = Math.sqrt(D[i]); DIST.set(g, D); return D;
}
/** élargit un chiffre de r pixels, pour les contours */
export function fat(g: HTMLCanvasElement, r: number) { const k = mk(g.width, g.height), c = ctx(k), d = dist(g), I = c.createImageData(k.width, k.height), o = I.data; for (let i = 0; i < d.length; i++) { const a = r + .5 - d[i]; if (a > 0) { o[i * 4] = o[i * 4 + 1] = o[i * 4 + 2] = 255; o[i * 4 + 3] = a < 1 ? a * 255 : 255; } } c.putImageData(I, 0, 0); return k; }
/** n contours du même motif, de plus en plus larges, deux couleurs en alternance */
export function echo(g: HTMLCanvasElement, n: number, step: number, a: string, b: string) { const k = mk(g.width, g.height), c = ctx(k), d = dist(g), I = c.createImageData(k.width, k.height), o = I.data, A = px(a), B = px(b); for (let i = 0; i < d.length; i++) { const x = d[i] / step, j = Math.max(1, Math.ceil(x)); if (j > n) continue; const e = Math.min(1, Math.max(0, (d[i] - (j - 1) * step) + .5)), P = j % 2 ? A : B, Q = j % 2 ? B : A, t = j > 1 ? e : 1; for (let q = 0; q < 3; q++) o[i * 4 + q] = P[q] * t + Q[q] * (1 - t); o[i * 4 + 3] = 255; } c.putImageData(I, 0, 0); return k; }
/** veines du bois */
export function wood(c: C2, x: number, y: number, w: number, h: number, a: string, b: string, seed: number, ang = 0, n = 26) { c.save(); c.beginPath(); c.rect(x, y, w, h); c.clip(); c.fillStyle = a; c.fillRect(x, y, w, h); c.translate(x + w / 2, y + h / 2); c.rotate(ang); const r = rand(seed), R = Math.hypot(w, h) / 2; for (let i = 0; i < n; i++) { const yy = -R + (i + r()) * 2 * R / n, p = r() * 6, q = 3 + r() * 8; c.beginPath(); for (let t = -R; t <= R; t += 12) c.lineTo(t, yy + Math.sin(t / 70 + p) * q + Math.sin(t / 23 + p * 2) * 1.500); c.strokeStyle = mix(a, b, .25 + r() * .7); c.globalAlpha = .35 + r() * .4; c.lineWidth = 1 + r() * 4; c.stroke(); } c.restore(); }
/** flou qui marche partout (Safari n'applique pas les filtres sur un canvas) : réduit, puis agrandit en plusieurs passes décalées */
export function soft(k: HTMLCanvasElement, r: number) { const s = Math.max(.06, 1 / (1 + r * .6)), a = mk(Math.max(2, k.width * s | 0), Math.max(2, k.height * s | 0)), c = ctx(a); c.drawImage(k, 0, 0, a.width, a.height); const o = mk(k.width, k.height), q = ctx(o); q.globalAlpha = .3; for (let i = 0; i < 9; i++) q.drawImage(a, Math.cos(i * .7) * r * .8 * (i ? 1 : 0), Math.sin(i * .7) * r * .8 * (i ? 1 : 0), k.width, k.height); return o; }
