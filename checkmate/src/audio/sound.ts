/* CHECKMATE — sons calculés, aucun fichier audio. Même principe qu'Aplomb : on additionne les vibrations propres de chaque matière. */
import type { Snd } from '../scene/themes.ts';
type Ctx = AudioContext;
let ac: Ctx | null = null, out: GainNode, wet: GainNode; const buf: Record<string, AudioBuffer> = {}; const S = { on: true, vol: .7 };
function ctx() {
  if (ac || !S.on) return ac; const A = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext; if (!A) return null; try { ac = new A({ latencyHint: 'interactive' }); } catch { return null; }
  out = ac.createGain(); out.gain.value = S.vol; const c = ac.createDynamicsCompressor(); c.threshold.value = -14; c.ratio.value = 4; out.connect(c); c.connect(ac.destination);
  const n = ac.sampleRate * .5 | 0, ir = ac.createBuffer(2, n, ac.sampleRate); for (let k = 0; k < 2; k++) { const d = ir.getChannelData(k); let l = 0; for (let i = 0; i < n; i++) { l += (Math.random() * 2 - 1 - l) * .3; d[i] = l * (1 - i / n) ** 3; } } const v = ac.createConvolver(); v.buffer = ir; wet = ac.createGain(); wet.gain.value = .28; wet.connect(v); v.connect(out); return ac;
}
type Mode = [number, number, number];
function render(k: string, dur: number, f: (d: Float32Array, sr: number, n: number) => void) { if (buf[k]) return buf[k]; const sr = ac!.sampleRate, n = sr * dur | 0, b = ac!.createBuffer(1, n, sr), d = b.getChannelData(0); f(d, sr, n); let m = 0; for (const x of d) m = Math.max(m, Math.abs(x)); if (m) for (let i = 0; i < n; i++) d[i] /= m; for (let i = 0; i < 200 && i < n; i++) d[n - 1 - i] *= i / 200; return (buf[k] = b); }
const modes = (d: Float32Array, sr: number, n: number, M: Mode[], nz?: Mode) => { for (const [f, a, t] of M) { const w = 2 * Math.PI * f / sr, p = Math.random(); for (let i = 0; i < n; i++) d[i] += a * Math.sin(w * i + p) * Math.exp(-i / (t * sr)); } if (nz) { const [a, t, hp] = nz, k = Math.exp(-2 * Math.PI * hp / sr); let x0 = 0, y = 0; for (let i = 0; i < n; i++) { const x = Math.random() * 2 - 1; y = k * (y + x - x0); x0 = x; d[i] += a * y * Math.exp(-i / (t * sr)); } } };
function play(b: AudioBuffer, g: number, rate = 1, pan = 0, rev = 1, at = 0) { const s = ac!.createBufferSource(); s.buffer = b; s.playbackRate.value = rate; const G = ac!.createGain(); G.gain.value = g; s.connect(G); let o: AudioNode = G; if (pan && 'createStereoPanner' in ac!) { const p = ac!.createStereoPanner(); p.pan.value = Math.max(-.6, Math.min(.6, pan * .5)); G.connect(p); o = p; } o.connect(out); if (rev) o.connect(wet); s.start(ac!.currentTime + at); }
const MAT: Record<Snd, { m: Mode[]; n: Mode; d: number }> = {
  bois: { m: [[410, 1, .035], [930, .55, .022], [1720, .28, .012], [165, .7, .05]], n: [.5, .004, 900], d: .3 },
  pierre: { m: [[1180, .7, .022], [2630, .5, .016], [4100, .25, .010], [140, .8, .035]], n: [.6, .004, 1800], d: .25 },
  metal: { m: [[760, .6, .22], [1893, .45, .17], [3460, .3, .11], [5210, .16, .07], [180, .5, .04]], n: [.4, .003, 2500], d: .7 },
  verre: { m: [[1870, .7, .16], [3980, .4, .10], [6240, .2, .06], [310, .3, .03]], n: [.3, .002, 3500], d: .5 },
  synthe: { m: [[220, .8, .07], [440, .5, .06], [881, .3, .05], [1770, .15, .04]], n: [.2, .003, 2000], d: .3 },
  doux: { m: [[262, 1, .045], [540, .3, .025], [130, .6, .05]], n: [.18, .005, 500], d: .25 },
  laque: { m: [[620, .9, .030], [1490, .5, .020], [2900, .2, .010], [200, .6, .05]], n: [.45, .003, 1300], d: .28 },
};
const WGT: Record<number, number> = { 1: .62, 2: .85, 3: .8, 4: 1.1, 5: .95, 6: 1.15 };
const bell = (notes: number[], o: { gap?: number; g?: number; t?: number } = {}) => { if (!S.on || !ctx()) return; const t = o.t || .4; notes.forEach((n, i) => play(render('b' + t, 1.6, (d, sr, N) => modes(d, sr, N, [[392, .7, t], [784, .25, t * .6], [1176, .1, t * .35], [1571, .06, .06]], [.03, .003, 2000])), o.g || .16, 2 ** (n / 12), 0, 1, i * (o.gap || .09))); };
export const sound = {
  set(on: boolean, vol: number) { S.on = on; S.vol = vol; if (ac) out.gain.value = on ? vol : 0; },
  unlock() { const a = ctx(); if (a?.state === 'suspended') void a.resume().catch(() => { }); },
  /** pièce posée : la matière de la pièce et celle du plateau se répondent */
  place(p: Snd, b: Snd, piece: number, x = 0, k = 1) { if (!S.on || !ctx()) return; const M = MAT[p], v = Math.random() * 3 | 0, w = WGT[piece] || 1; play(render('p' + p + v, M.d, (d, sr, n) => modes(d, sr, n, M.m, M.n)), .34 * k * Math.sqrt(w), 1.14 - .2 * w + Math.random() * .04, x); const Q = MAT[b].m; play(render('q' + b, .25, (d, sr, n) => modes(d, sr, n, [[Q[Q.length - 1][0] * .8, 1, .05], [Q[0][0] * .5, .3, .03]])), .26 * k * w, 1, x); },
  capture(fx: string, p: Snd, piece: number, x = 0) {
    if (!S.on || !ctx()) return; this.place(p, p, piece, x, 1.15);
    if (fx === 'eclats') play(render('ecl' + p, .8, (d, sr, n) => { for (let k = 0; k < 34; k++) { const o = Math.random() ** 1.8 * .5 * sr | 0, f = (p === 'verre' ? 2600 : 1100) + Math.random() * 3600, a = .2 + Math.random() * .7; for (let i = 0; i < .06 * sr && o + i < n; i++) d[o + i] += a * Math.sin(2 * Math.PI * f * i / sr) * Math.exp(-i / ((p === 'verre' ? .016 : .005) * sr)); } modes(d, sr, n, [], [.7, .03, 900]); }), .24, 1, x);
    else if (fx === 'fusion') play(render('fus', .8, (d, sr, n) => { let l = 0; for (let i = 0; i < n; i++) { const t = i / n; l += (Math.random() * 2 - 1 - l) * (.35 * (1 - t) + .03); d[i] = l * Math.sin(Math.PI * Math.min(1, t * 1.6)) * (1 - t); } }), .26, 1, x);
    else if (fx === 'eau') play(render('eau', .8, (d, sr, n) => { let l = 0, h = 0; for (let i = 0; i < n; i++) { const t = i / n; l += (Math.random() * 2 - 1 - l) * (.10 + .35 * (1 - t)); h += (l - h) * .06; d[i] = (l - h) * Math.exp(-t * 7) * Math.min(1, t * 60); } for (let k = 0; k < 9; k++) { const o = (.08 + Math.random() * .5) * sr | 0, f = 500 + Math.random() * 900; let ph = 0; for (let i = 0; i < .07 * sr && o + i < n; i++) { ph += 2 * Math.PI * f * (1 + i / sr * 14) / sr; d[o + i] += .28 * Math.sin(ph) * Math.exp(-i / (.018 * sr)); } } }), .34, 1, x);
    else if (fx === 'pop') play(render('pop', .2, (d, sr, n) => { let ph = 0; for (let i = 0; i < n; i++) { const t = i / sr; ph += 2 * Math.PI * (320 + 1500 * Math.min(1, t / .05)) / sr; d[i] = Math.sin(ph) * Math.exp(-t / .03); } }), .34, 1, x);
    else if (fx === 'dissolution') play(render('dis', .9, (d, sr, n) => { for (let k = 0; k < 26; k++) { const o = k / 26 * .6 * sr | 0, f = 900 * 2 ** ((k % 13) / 6) * (1 + Math.random() * .02); for (let i = 0; i < .2 * sr && o + i < n; i++) d[o + i] += .4 * Math.sin(2 * Math.PI * f * i / sr) * Math.exp(-i / (.035 * sr)); } }), .13, 1, x);
    else play(render('roul', .5, (d, sr, n) => { for (const [o, a] of [[.12, .6], [.24, .4], [.31, .3], [.36, .2]]) { const t = new Float32Array(n); modes(t, sr, n, MAT.bois.m, MAT.bois.n); for (let i = o * sr | 0; i < n; i++) d[i] += a * t[i - (o * sr | 0)]; } }), .22, 1, x);
  },
  slide(ms: number) { if (!S.on || !ctx()) return; const b = render('sl', .6, (d, sr, n) => { let l = 0, h = 0; for (let i = 0; i < n; i++) { l += (Math.random() * 2 - 1 - l) * .25; h += (l - h) * .05; const t = i / n; d[i] = (l - h) * Math.sin(Math.PI * t) ** .7; } }); play(b, .055, .6 / Math.max(.2, ms / 1000), 0, 0); },
  jump() { if (!S.on || !ctx()) return; play(render('sw', .3, (d, sr, n) => { let l = 0, h = 0; for (let i = 0; i < n; i++) { const t = i / n; l += (Math.random() * 2 - 1 - l) * (.08 + .3 * t); h += (l - h) * .08; d[i] = (l - h) * Math.sin(Math.PI * t); } }), .10); },
  thud() { if (!S.on || !ctx()) return; play(render('th', .5, (d, sr, n) => modes(d, sr, n, [[62, 1, .11], [98, .6, .07], [210, .25, .03]], [.18, .012, 200])), .5); },
  promo() { bell([0, 4, 7, 11, 14, 19], { gap: .075, g: .15, t: .55 }); }, check() { bell([12, 6], { gap: .1, g: .17, t: .22 }); }, castle() { bell([0, 7], { gap: .12, g: .07, t: .2 }); },
  start() { bell([0, 7, 12], { gap: .1, g: .13 }); }, win() { bell([0, 4, 7, 12, 16, 19], { gap: .12, g: .18, t: .6 }); }, draw() { bell([0, 5, 0], { gap: .16, g: .13 }); }, lose() { bell([7, 3, -2], { gap: .2, g: .15, t: .5 }); }, good() { bell([12, 19], { gap: .08, g: .14, t: .3 }); }, bad() { bell([-5, -6], { gap: .11, g: .13, t: .2 }); }, join() { bell([7, 12], { gap: .09, g: .13 }); }, low() { bell([24], { g: .07, t: .06 }); },
  tap() { if (!S.on || !ctx()) return; play(render('tap', .06, (d, sr, n) => modes(d, sr, n, [[1240, .5, .008], [620, .4, .012]], [.2, .002, 2000])), .09, 1, 0, 0); },
};
let sw: HTMLLabelElement | null = null; export const haptic = { on: true, tap(p: number | number[] = 8) { if (!this.on) return; try { if (navigator.vibrate) { navigator.vibrate(p); return; } if (!sw) { sw = document.createElement('label'); sw.setAttribute('aria-hidden', 'true'); sw.style.cssText = 'position:fixed;left:-99px;opacity:0;pointer-events:none'; const i = document.createElement('input'); i.type = 'checkbox'; i.setAttribute('switch', ''); i.tabIndex = -1; sw.append(i); document.body.append(sw); } sw.click(); } catch { /* sans vibration */ } } };
