/* ECLIPSE — outils WebGL 2 : programmes, maillages, matrices, cuisson des matières */
import { NOISE, QUAD } from './glsl.ts';
export type M4 = Float32Array; export type V3 = [number, number, number];
export const rgb = (h: string): V3 => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255) as V3;
export const linr = (h: string): V3 => rgb(h).map(x => x ** 2.2) as V3;
export const mul = (a: M4, b: M4): M4 => { const o = new Float32Array(16); for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) { let s = 0; for (let k = 0; k < 4; k++) s += a[k * 4 + r] * b[c * 4 + k]; o[c * 4 + r] = s; } return o; };
export const norm = (v: V3): V3 => { const l = Math.hypot(...v) || 1; return [v[0] / l, v[1] / l, v[2] / l]; };
export const cross = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const dot = (a: V3, b: V3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const look = (e: V3, t: V3, u: V3): M4 => { const z = norm([e[0] - t[0], e[1] - t[1], e[2] - t[2]]), x = norm(cross(u, z)), y = cross(z, x); return new Float32Array([x[0], y[0], z[0], 0, x[1], y[1], z[1], 0, x[2], y[2], z[2], 0, -dot(x, e), -dot(y, e), -dot(z, e), 1]); };
export const ortho = (r: number, n: number, f: number): M4 => new Float32Array([1 / r, 0, 0, 0, 0, 1 / r, 0, 0, 0, 0, -2 / (f - n), 0, 0, 0, -(f + n) / (f - n), 1]);
/** perspective décentrée : sx, sy déplacent l'image, en unités d'écran */
export const persp = (fx: number, fy: number, n: number, f: number, sx: number, sy: number): M4 => new Float32Array([fx, 0, 0, 0, 0, fy, 0, 0, -sx, -sy, -(f + n) / (f - n), -1, 0, 0, -2 * f * n / (f - n), 0]);
export const project = (m: M4, p: V3): [number, number, number] => { const w = m[3] * p[0] + m[7] * p[1] + m[11] * p[2] + m[15]; return [(m[0] * p[0] + m[4] * p[1] + m[8] * p[2] + m[12]) / w, (m[1] * p[0] + m[5] * p[1] + m[9] * p[2] + m[13]) / w, w]; };

export class Prog {
  p: WebGLProgram; private u = new Map<string, WebGLUniformLocation | null>();
  constructor(public g: WebGL2RenderingContext, vs: string, fs: string) {
    const mk = (t: number, s: string) => { const h = g.createShader(t)!; g.shaderSource(h, s); g.compileShader(h); return h; }, a = mk(g.VERTEX_SHADER, vs), b = mk(g.FRAGMENT_SHADER, fs), p = this.p = g.createProgram()!; g.attachShader(p, a); g.attachShader(p, b); g.linkProgram(p);
    if (!g.getProgramParameter(p, g.LINK_STATUS) && !g.isContextLost()) { const m = g.getShaderInfoLog(a) || '' + g.getShaderInfoLog(b) || '' + g.getProgramInfoLog(p); throw new Error('shader : ' + m); } g.deleteShader(a); g.deleteShader(b);
  }
  l(n: string) { let v = this.u.get(n); if (v === undefined) { v = this.g.getUniformLocation(this.p, n); this.u.set(n, v); } return v; }
  use() { this.g.useProgram(this.p); return this; }
  f(n: string, ...v: number[]) { const l = this.l(n), g = this.g; if (l) v.length === 1 ? g.uniform1f(l, v[0]) : v.length === 2 ? g.uniform2f(l, v[0], v[1]) : v.length === 3 ? g.uniform3f(l, v[0], v[1], v[2]) : g.uniform4f(l, v[0], v[1], v[2], v[3]); return this; }
  fv(n: string, k: 3 | 4, v: number[]) { const l = this.l(n); if (l) k === 3 ? this.g.uniform3fv(l, v) : this.g.uniform4fv(l, v); return this; }
  m(n: string, v: M4) { const l = this.l(n); if (l) this.g.uniformMatrix4fv(l, false, v); return this; }
  t(n: string, unit: number, tex: WebGLTexture | null, target: number = this.g.TEXTURE_2D) { const l = this.l(n), g = this.g; if (l) { g.activeTexture(g.TEXTURE0 + unit); g.bindTexture(target, tex); g.uniform1i(l, unit); } return this; }
}
/** solide de révolution : profil [rayon, hauteur, normale r, normale z] */
export function lathe(seg: number, pr: number[][]): { v: Float32Array; i: Uint16Array } {
  const v: number[] = [], ix: number[] = []; for (let s = 0; s <= seg; s++) { const a = s / seg * Math.PI * 2, c = Math.cos(a), d = Math.sin(a); for (const [r, z, nr, nz] of pr) v.push(r * c, r * d, z, nr * c, nr * d, nz); }
  const n = pr.length; for (let s = 0; s < seg; s++) for (let k = 0; k < n - 1; k++) { const a = s * n + k, b = a + n; ix.push(a, a + 1, b, b, a + 1, b + 1); } return { v: new Float32Array(v), i: new Uint16Array(ix) };
}
/** galet à tranche arrondie, rayon 1, demi-épaisseur h */
export function galet(h: number, seg: number, k: number) {
  const pr: number[][] = [[0, h, 0, 1], [.5, h, 0, 1], [.84, h, 0, 1]], r0 = .84, w = .16; for (let i = 1; i < k; i++) { const a = i / k * Math.PI, c = Math.cos(a), s = Math.sin(a); const e = .62, x = Math.abs(s) ** e, z = Math.sign(c) * Math.abs(c) ** e; const nx = Math.abs(s) ** (2 - e) / w, nz = Math.sign(c) * Math.abs(c) ** (2 - e) / h, l = Math.hypot(nx, nz); pr.push([r0 + w * x, h * z, nx / l, nz / l]); } pr.push([.84, -h, 0, -1], [.5, -h, 0, -1], [0, -h, 0, -1]); return lathe(seg, pr);
}
/** dalle à coins arrondis et arêtes adoucies ; dessus en z = 0 */
export function slab(E: number, R: number, H: number, bev: number) {
  const out: number[][] = [], q = 8; for (let c = 0; c < 4; c++) for (let i = 0; i <= q; i++) { const a = (c + i / q) * Math.PI / 2, x = Math.cos(a), y = Math.sin(a), cx = c === 0 || c === 3 ? 1 : -1, cy = c < 2 ? 1 : -1; out.push([cx * (E - R), cy * (E - R), x, y]); }
  const pf: number[][] = []; for (let i = 0; i <= 5; i++) { const a = i / 5 * Math.PI / 2; pf.push([R - bev + bev * Math.sin(a), -bev + bev * Math.cos(a), Math.sin(a), Math.cos(a)]); } pf.push([R, -H + bev, 1, 0], [R - bev, -H, .7, -.7]);
  const v: number[] = [0, 0, 0, 0, 0, 1], ix: number[] = [], n = pf.length, m = out.length; for (const [cx, cy, x, y] of out) for (const [r, z, nr, nz] of pf) v.push(cx + x * r, cy + y * r, z, x * nr, y * nr, nz);
  for (let s = 0; s < m; s++) { const a = 1 + s * n, b = 1 + (s + 1) % m * n; ix.push(0, a, b); for (let k = 0; k < n - 1; k++) ix.push(a + k, a + k + 1, b + k, b + k, a + k + 1, b + k + 1); } return { v: new Float32Array(v), i: new Uint16Array(ix) };
}
/** cuit une matière : deux images (couleur + lueur ; normale + rugosité + métal). ext = demi-taille du carré dessiné */
export function bake(g: WebGL2RenderingContext, size: number, layers: string[], head: string, ext: number, relief: number): [WebGLTexture, WebGLTexture] {
  const arr = layers.length > 1, T = arr ? g.TEXTURE_2D_ARRAY : g.TEXTURE_2D, lv = Math.floor(Math.log2(size)) + 1, an = g.getExtension('EXT_texture_filter_anisotropic');
  const mk = () => { const t = g.createTexture()!; g.activeTexture(g.TEXTURE0); g.bindTexture(T, t); if (arr) g.texStorage3D(T, lv, g.RGBA8, size, size, layers.length); else g.texStorage2D(T, lv, g.RGBA8, size, size); g.texParameteri(T, g.TEXTURE_MIN_FILTER, g.LINEAR_MIPMAP_LINEAR); g.texParameteri(T, g.TEXTURE_WRAP_S, g.CLAMP_TO_EDGE); g.texParameteri(T, g.TEXTURE_WRAP_T, g.CLAMP_TO_EDGE); if (an) g.texParameterf(T, an.TEXTURE_MAX_ANISOTROPY_EXT, 4); return t; }, A = mk(), B = mk(), fb = g.createFramebuffer();
  const vao = g.createVertexArray(), qb = g.createBuffer(); g.bindVertexArray(vao); g.bindBuffer(g.ARRAY_BUFFER, qb); g.bufferData(g.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), g.STATIC_DRAW); g.enableVertexAttribArray(0); g.vertexAttribPointer(0, 2, g.FLOAT, false, 0, 0);
  g.bindFramebuffer(g.FRAMEBUFFER, fb); g.viewport(0, 0, size, size); g.disable(g.DEPTH_TEST); g.disable(g.BLEND); g.disable(g.CULL_FACE);
  layers.forEach((code, i) => { const p = new Prog(g, QUAD, `#version 300 es\nprecision highp float; in vec2 v; layout(location=0) out vec4 a; layout(location=1) out vec4 b; struct S{ vec3 c; float h; float r; float m; float e; }; ${NOISE}
S mat(vec2 x){ S s=S(vec3(.5),0.,.5,0.,0.); ${head} ${code} return s; }
void main(){ vec2 p=v*${ext.toFixed(4)}; float d=${(ext * 2 / size * 1.5).toFixed(6)}; S s=mat(p); float hx=mat(p+vec2(d,0.)).h-mat(p-vec2(d,0.)).h,hy=mat(p+vec2(0.,d)).h-mat(p-vec2(0.,d)).h; vec2 n=-vec2(hx,hy)/(2.*d)*${relief.toFixed(3)}; n/=sqrt(1.+dot(n,n)); a=vec4(clamp(s.c,0.,1.),clamp(s.e,0.,1.)); b=vec4(n*.5+.502,clamp(s.r,0.,1.),clamp(s.m,0.,1.)); }`);
    if (arr) { g.framebufferTextureLayer(g.FRAMEBUFFER, g.COLOR_ATTACHMENT0, A, 0, i); g.framebufferTextureLayer(g.FRAMEBUFFER, g.COLOR_ATTACHMENT1, B, 0, i); } else { g.framebufferTexture2D(g.FRAMEBUFFER, g.COLOR_ATTACHMENT0, T, A, 0); g.framebufferTexture2D(g.FRAMEBUFFER, g.COLOR_ATTACHMENT1, T, B, 0); }
    g.drawBuffers([g.COLOR_ATTACHMENT0, g.COLOR_ATTACHMENT1]); p.use(); g.drawArrays(g.TRIANGLE_STRIP, 0, 4); g.deleteProgram(p.p); });
  g.bindFramebuffer(g.FRAMEBUFFER, null); g.deleteFramebuffer(fb); g.deleteVertexArray(vao); g.deleteBuffer(qb); for (const t of [A, B]) { g.bindTexture(T, t); g.generateMipmap(T); } return [A, B];
}
