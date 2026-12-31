/* CHROMA — sons calculés, aucun fichier audio : lames de bois, cartes, claquement de langue, glace. */
import type { Snd } from '../scene/cards.ts';
let ac: AudioContext | null = null, out: GainNode, wet: GainNode; const buf: Record<string, AudioBuffer> = {}; const S = { on: true, vol: .7, snd: 'papier' as Snd };
function ctx() {
  if (ac || !S.on) return ac; const A = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext; if (!A) return null; try { ac = new A({ latencyHint: 'interactive' }); } catch { return null; }
  out = ac.createGain(); out.gain.value = S.vol; const c = ac.createDynamicsCompressor(); c.threshold.value = -14; c.ratio.value = 4; out.connect(c); c.connect(ac.destination);
  const n = ac.sampleRate * .7 | 0, ir = ac.createBuffer(2, n, ac.sampleRate); for (let k = 0; k < 2; k++) { const d = ir.getChannelData(k); let l = 0; for (let i = 0; i < n; i++) { l += (Math.random() * 2 - 1 - l) * .24; d[i] = l * (1 - i / n) ** 3; } } const v = ac.createConvolver(); v.buffer = ir; wet = ac.createGain(); wet.gain.value = .3; wet.connect(v); v.connect(out); return ac;
}
type F = (d: Float32Array, sr: number, n: number) => void;
function render(k: string, dur: number, f: F) { if (buf[k]) return buf[k]; const sr = ac!.sampleRate, n = sr * dur | 0, b = ac!.createBuffer(1, n, sr), d = b.getChannelData(0); f(d, sr, n); let m = 0; for (const x of d) m = Math.max(m, Math.abs(x)); if (m) for (let i = 0; i < n; i++) d[i] /= m; for (let i = 0; i < 200 && i < n; i++) d[n - 1 - i] *= i / 200; return (buf[k] = b); }
function play(b: AudioBuffer, g: number, rate = 1, pan = 0, rev = 1, at = 0) { const s = ac!.createBufferSource(); s.buffer = b; s.playbackRate.value = rate; const G = ac!.createGain(); G.gain.value = g; s.connect(G); let o: AudioNode = G; if (pan && 'createStereoPanner' in ac!) { const p = ac!.createStereoPanner(); p.pan.value = Math.max(-.6, Math.min(.6, pan)); G.connect(p); o = p; } o.connect(out); if (rev) o.connect(wet); s.start(ac!.currentTime + at); }
const ready = () => S.on && !!ctx();
/* bruit filtré : hauteur (0 à 1), enveloppe */
const noise = (d: Float32Array, n: number, hi: (t: number) => number, lo: number, env: (t: number) => number) => { let l = 0, h = 0; for (let i = 0; i < n; i++) { const t = i / n; l += (Math.random() * 2 - 1 - l) * hi(t); h += (l - h) * lo; d[i] += (l - h) * env(t); } };
const tone = (d: Float32Array, sr: number, n: number, M: [number, number, number][]) => { for (const [f, a, t] of M) { const w = 2 * Math.PI * f / sr; for (let i = 0; i < n; i++) d[i] += a * Math.sin(w * i) * Math.exp(-i / (t * sr)) * Math.min(1, i / 60); } };
/* timbre de la note selon la matière des cartes : [partiels, durée] */
const TIM: Record<Snd, [number, number, number][]> = { papier: [[1, 1, .3], [2, .28, .14], [4.020, .12, .05]], bois: [[1, 1, .13], [3.930, .34, .05], [9.200, .1, .02]], verre: [[1, .9, .6], [2.760, .34, .35], [5.400, .16, .18]], metal: [[1, .8, .7], [2, .4, .5], [2.990, .22, .35], [4.160, .14, .25]], synthe: [[1, .9, .3], [1.006, .7, .3], [2, .4, .2], [3, .25, .12]], pixel: [[1, 1, .12], [3, .33, .12], [5, .2, .1], [7, .14, .08]] };
const ring = (freq: number, g: number, at = 0, long = 1) => { const k = S.snd; play(render('n' + k + long, 1.500 * long, (d, sr, n) => tone(d, sr, n, TIM[k].map(([m, a, t]) => [196 * m, a, t * long]))), g, freq / 196, 0, 1, at); };
const st = (n: number) => 2 ** (n / 12);
/* cloche : partiels désaccordés d'une vraie cloche */
const bell = (f: number, g: number, at = 0) => play(render('bell', 2.600, (d, sr, n) => tone(d, sr, n, [[440, .5, 1.300], [880, .8, .9], [1056, .5, .75], [1320, .45, .6], [1760, .4, .45], [2380, .22, .25], [3520, .14, .12]])), g, f / 880, 0, 1, at);
/* glissando : une note qui monte ou descend, douce */
const slidey = (k: string, f0: number, f1: number, dur: number, g: number, at = 0, wob = 0) => play(render('gl' + k, dur, (d, sr, n) => { let p = 0; for (let i = 0; i < n; i++) { const t = i / n, f = f0 * (f1 / f0) ** t * (1 + wob * Math.sin(t * 40)); p += 6.2832 * f / sr; d[i] = (Math.sin(p) + .22 * Math.sin(p * 2)) * Math.sin(Math.PI * Math.min(1, t * 1.050)) ** .7; } }), g, 1, 0, .8, at);
const hiss = (k: string, dur: number, hi: (t: number) => number, lo: number, env: (t: number) => number, g: number, at = 0, rate = 1, pan = 0) => play(render('h' + k, dur, (d, _, n) => noise(d, n, hi, lo, env)), g, rate, pan, .3, at);
export const sound = {
  set(on: boolean, vol: number, snd: Snd) { S.on = on; S.vol = vol; S.snd = snd; if (ac) out.gain.value = on ? vol : 0; },
  unlock() { const a = ctx(); if (a?.state === 'suspended') void a.resume().catch(() => { }); },
  tap() { if (ready()) play(render('tap', .05, (d, sr, n) => { tone(d, sr, n, [[640, .5, .01], [320, .5, .012]]); }), .12, 1, 0, 0); },
  pick() { if (ready()) ring(392, .05); }, brush() { if (ready()) hiss('br', .06, () => .5, .3, t => (1 - t) ** 2, .03, 0, 1 + Math.random() * .3); },
  slide(x = 0, k = 1) { if (ready()) play(render('sl' + (Math.random() * 3 | 0), .22, (d, _, n) => noise(d, n, t => .18 + .34 * t, .09, t => Math.sin(Math.PI * t) ** 1.400)), .14 * k, .9 + Math.random() * .25, x, 0); },
  /** une carte se pose : plus le chiffre est haut, plus la note monte ; en écho, elles forment une gamme */
  land(v: number, i = 0) { if (!ready()) return; play(render('ld', .13, (d, sr, n) => { noise(d, n, t => .3 * (1 - t), .03, t => (1 - t) ** 4); tone(d, sr, n, [[118, 1.400, .025]]); }), .2, .95 + Math.random() * .1, 0, .2); ring(196 * st([-3, 0, 2, 4, 7, 9, 12, 14, 16, 19][v] ?? 7) * st(i * 5), .07, .015); },
  mix() { if (ready()) for (let i = 0; i < 9; i++) hiss('mx', .07, () => .4, .15, t => Math.sin(Math.PI * t), .09, i * .038, .8 + i * .04); },
  nope() { if (!ready()) return; ring(196, .1); ring(147, .1, .09); },
  turn() { if (!ready()) return; ring(523, .08); ring(784, .08, .09); },
  reverse() { if (!ready()) return; slidey('rv', 740, 185, .42, .13); slidey('rw', 185, 740, .5, .13, .36); hiss('rv', .9, t => .08 + .4 * Math.sin(Math.PI * t), .05, t => Math.sin(Math.PI * t) ** 2, .12); },
  freeze() { if (!ready()) return; [0, 7, 11, 16, 19, 23].forEach((s, i) => ring(1046 * st(s), .05, i * .035, 1.200)); hiss('fz', .5, () => .8, .55, t => (1 - t) ** 2 * (.4 + .6 * Math.random()), .14); },
  lash() { if (!ready()) return; slidey('la', 210, 900, .13, .16); play(render('ls', .09, (d, sr, n) => { noise(d, n, () => .5, .1, t => (1 - t) ** 6); tone(d, sr, n, [[190, 1, .02]]); }), .26, 1, 0, .2, .13); },
  gulp() { if (!ready()) return; slidey('g1', 420, 130, .16, .2); slidey('g2', 330, 95, .2, .2, .15); },
  oops() { if (!ready()) return; slidey('oo', 392, 294, .2, .15); slidey('op', 294, 175, .34, .15, .2, .03); },
  shield() { if (!ready()) return; for (let i = 0; i < 9; i++) ring(294 * st([0, 2, 5, 7, 9, 12, 14, 17, 19][i]), .05, i * .024); play(render('sh', .5, (d, sr, n) => tone(d, sr, n, [[147, 1, .16], [220, .6, .12], [442, .3, .08]])), .22, 1, 0, 1, .2); },
  rain() { if (!ready()) return; hiss('ra', 1.200, () => .55, .25, t => Math.sin(Math.PI * t) ** .6 * (.6 + .4 * Math.random()), .13); for (let i = 0; i < 9; i++) ring(880 * st([0, 3, 7, 10, 12][i * 2 % 5]), .03, .1 + i * .08 + Math.random() * .04); },
  whirl() { if (!ready()) return; hiss('wh', .8, t => .06 + .4 * Math.sin(Math.PI * t) * (.7 + .3 * Math.sin(t * 38)), .06, t => Math.sin(Math.PI * t), .16); slidey('wh', 262, 523, .7, .07); },
  chroma() { if (!ready()) return; [0, 4, 7, 11, 14].forEach((s, i) => ring(330 * st(s), .13, i * .055, 1.200)); bell(988, .12, .28); },
  end(w: boolean) { if (!ready()) return; (w ? [0, 5, 9, 12, 17] : [0, 3, 7, 10]).forEach((s, i) => ring(262 * st(s), .13, i * .08, 1.200)); this.mix(); },
  bad() { if (!ready()) return; [0, -1, -3, -8].forEach((s, i) => ring(294 * st(s), .13, i * .16)); },
  join() { if (!ready()) return; ring(330, .11); ring(494, .11, .09); },
  win() { if (!ready()) return; [0, 4, 7, 11, 12, 7, 12, 16, 19, 23, 24].forEach((s, i) => ring(262 * st(s), .14, i * .095, 1.300)); bell(1046, .2, 1.050); },
};
let sw: HTMLLabelElement | null = null;
export const haptic = { on: true, tap(p: number | number[] = 8) { if (!this.on) return; try { if (navigator.vibrate) { navigator.vibrate(p); return; } if (!sw) { sw = document.createElement('label'); sw.setAttribute('aria-hidden', 'true'); sw.style.cssText = 'position:fixed;left:-99px;opacity:0;pointer-events:none'; const i = document.createElement('input'); i.type = 'checkbox'; i.setAttribute('switch', ''); i.tabIndex = -1; sw.append(i); document.body.append(sw); } sw.click(); } catch { /* sans vibration */ } } };
