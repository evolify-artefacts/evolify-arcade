/* ECLIPSE — sons calculés, aucun fichier audio. Même principe qu'Aplomb : on additionne les vibrations propres de chaque matière. */
export type Snd = 'bois' | 'pierre' | 'metal' | 'verre' | 'synthe' | 'laque' | 'doux';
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
const bell = (notes: number[], o: { gap?: number; g?: number; t?: number } = {}) => { if (!S.on || !ctx()) return; const t = o.t || .4; notes.forEach((n, i) => play(render('b' + t, 1.6, (d, sr, N) => modes(d, sr, N, [[392, .7, t], [784, .25, t * .6], [1176, .1, t * .35], [1571, .06, .06]], [.03, .003, 2000])), o.g || .16, 2 ** (n / 12), 0, 1, i * (o.gap || .09))); };
export const sound = {
  set(on: boolean, vol: number) { S.on = on; S.vol = vol; if (ac) out.gain.value = on ? vol : 0; },
  unlock() { const a = ctx(); /* iPhone : « interrupted » après un appel ou un passage en arrière-plan */ if (a && a.state !== 'running' && a.state !== 'closed') void a.resume().catch(() => { }); },
  /** jeton posé : sa matière et celle du plateau se répondent */
  place(p: Snd, b: Snd, x = 0, k = 1) { if (!S.on || !ctx()) return; const M = MAT[p], v = Math.random() * 3 | 0; play(render('p' + p + v, M.d, (d, sr, n) => modes(d, sr, n, M.m, M.n)), .34 * k, .96 + Math.random() * .05, x); const Q = MAT[b].m; play(render('q' + b, .25, (d, sr, n) => modes(d, sr, n, [[Q[Q.length - 1][0] * .7, 1, .06], [Q[0][0] * .45, .35, .03]])), .34 * k, 1, x); },
  /** retournement : chaque jeton de la chaîne monte d'une note, dans la matière du couple */
  flip(p: Snd, i: number, n: number, x = 0) { if (!S.on || !ctx()) return; const G = [0, 2, 4, 7, 9], k = Math.min(i, 14), semi = G[k % 5] + 12 * Math.floor(k / 5), key = 'f' + p; play(render(key, 1.1, (d, sr, N) => { const T: Record<Snd, Mode[]> = { pierre: [[440, 1, .10], [1318, .32, .05], [2650, .12, .02]], bois: [[440, 1, .07], [1175, .4, .03], [1760, .15, .015]], metal: [[440, .8, .34], [1214, .4, .22], [2377, .2, .12]], verre: [[440, .8, .24], [1240, .45, .14], [2900, .15, .06]], synthe: [[440, .8, .12], [880, .5, .09], [1320, .3, .06], [2200, .15, .04]], laque: [[440, 1, .09], [1100, .35, .04], [3080, .1, .02]], doux: [[440, 1, .13], [880, .12, .05]] }; modes(d, sr, N, T[p], [.10, .003, 2600]); }), .17 / Math.sqrt(1 + n * .05), 2 ** (semi / 12), x, 1.2); },
  land(p: Snd, x = 0) { this.place(p, 'doux', x, .30); },
  sweep() { if (!S.on || !ctx()) return; play(render('sw', .5, (d, sr, n) => { let l = 0, h = 0; for (let i = 0; i < n; i++) { const t = i / n; l += (Math.random() * 2 - 1 - l) * (.06 + .5 * t); h += (l - h) * .08; d[i] = (l - h) * Math.sin(Math.PI * t) ** 1.4; } }), .16); },
  /** coin pris : deux notes tenues */
  corner() { bell([12, 19], { gap: .07, g: .15, t: .6 }); }, pass() { bell([7, 0], { gap: .15, g: .15, t: .3 }); },
  count(i: number) { if (!S.on || !ctx()) return; play(render('ct', .3, (d, sr, n) => modes(d, sr, n, [[523, 1, .045], [1046, .3, .02]], [.12, .002, 2000])), .13, 2 ** (Math.min(i, 40) / 24), 0, .6); },
  start() { bell([0, 7, 12], { gap: .1, g: .13 }); }, win() { bell([0, 4, 7, 12, 16, 19], { gap: .12, g: .18, t: .6 }); }, draw() { bell([0, 5, 0], { gap: .16, g: .13 }); }, lose() { bell([7, 3, -2], { gap: .2, g: .15, t: .5 }); }, good() { bell([12, 19], { gap: .08, g: .14, t: .3 }); }, bad() { bell([-5, -6], { gap: .11, g: .13, t: .2 }); }, join() { bell([7, 12], { gap: .09, g: .13 }); }, low() { bell([24], { g: .07, t: .06 }); },
  tap() { if (!S.on || !ctx()) return; play(render('tap', .06, (d, sr, n) => modes(d, sr, n, [[1240, .5, .008], [620, .4, .012]], [.2, .002, 2000])), .09, 1, 0, 0); },
};
let sw: HTMLLabelElement | null = null; export const haptic = { on: true, tap(p: number | number[] = 8) { if (!this.on) return; try { if (navigator.vibrate) { navigator.vibrate(p); return; } if (!sw) { sw = document.createElement('label'); sw.setAttribute('aria-hidden', 'true'); sw.style.cssText = 'position:fixed;left:-99px;opacity:0;pointer-events:none'; const i = document.createElement('input'); i.type = 'checkbox'; i.setAttribute('switch', ''); i.tabIndex = -1; sw.append(i); document.body.append(sw); } sw.click(); } catch { /* sans vibration */ } } };
