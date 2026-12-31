/* LABYRINTH — les portraits : les mêmes coureurs en 3D, photographiés une fois puis gardés en image */
import * as T from 'three'; import { color, figure } from './chars.ts'; import { Kit, matter, TEX } from './geo.ts'; import { bar, cap, world } from './worlds.ts'; import { store } from '../store.ts';
let R: T.WebGLRenderer | null = null, off = 0, S: T.Scene, C_: T.PerspectiveCamera, G: T.Group; const done = new Map<string, string>();
const boot = () => {
  if (!R) { try { R = new T.WebGLRenderer({ alpha: true, antialias: true, preserveDrawingBuffer: true }); } catch { return false; } R.setSize(176, 176, false); R.setClearColor(0, 0); S = new T.Scene(); C_ = new T.PerspectiveCamera(20, 1, .1, 20); G = new T.Group(); S.add(G); const l = new T.DirectionalLight('#fff4e0', 2.3); l.position.set(-2, 4, 4); S.add(l, new T.HemisphereLight('#ffffff', '#a898b8', 1.5)); MA.clear(); } return true; };
const later = () => { clearTimeout(off); off = window.setTimeout(() => { R?.dispose(); R?.forceContextLoss(); R = null; }, 8000); };
const MA = new Map<string, T.Material>();
export function portrait(ch: string, co: string, hat: string, tex = 'uni'): string {
  const k = [ch, co, hat, tex].join(), h = done.get(k); if (h) return h;
  if (!boot()) return ''; let m = MA.get(tex)!; if (!m) MA.set(tex, m = matter({ rough: .7, tex, sur: 1 }));
  const f = figure(ch, co, hat); G.clear(); for (const g of [f.body, f.eyes, f.hat]) if (g) G.add(new T.Mesh(g, m)); G.rotation.y = -.32; const tall = hat !== 'aucun' || ['lapin', 'sorciere', 'chef', 'alien', 'licorne'].includes(ch) ? .12 : 0; C_.position.set(0, .95 + tall, 2.95 + tall * 2.6); C_.lookAt(0, .41 + tall * .8, 0); R!.render(S, C_); const u = R!.domElement.toDataURL('image/png'); done.set(k, u); later(); return u;
}
const skin = (t: string, sur: 0 | 2) => { const k = t + sur; let m = MA.get(k); if (!m) MA.set(k, m = matter({ rough: .75, tex: t, sur })); return m; };
/** échantillon de barrière ou de dalles */
export function swatch(id: string, w: 'b' | 't', co: string): string {
  const W = world(store.d.look.world), k = ['ech', id, w, w === 'b' ? co : '', id === 'univers' ? W.id : ''].join(), h = done.get(k); if (h) return h; if (!boot()) return ''; const C = color(co), K = new Kit(4); G.clear(); G.rotation.y = 0;
  if (w === 'b') { if (id === 'univers') { W.door(K, C.c, C.d); cap(K, C.c, C.d, .16); } else bar(K, C.c, C.d); G.add(new T.Mesh(K.geo(), skin(id, 0))); G.rotation.y = -.5; C3(1.75, 5, .24); }
  else { const t = TEX.find(x => x.id === id)?.t || W.tile; K.skin = [...t]; for (let i = 0; i < 9; i++) K.box(.9, .14, .9, t[i & 1], { p: [i % 3 - 1, 0, (i / 3 | 0) - 1], b: .03 }); G.add(new T.Mesh(K.geo(), skin(id, 2))); G.rotation.y = .4; C3(4.6, 4.6, 0); }
  R!.render(S, C_); const u = R!.domElement.toDataURL('image/png'); done.set(k, u); later(); return u;
}
const C3 = (y: number, z: number, t: number) => { C_.position.set(0, y, z); C_.lookAt(0, t, 0); };
