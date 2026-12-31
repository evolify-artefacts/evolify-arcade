/* SIGNAL — sons calculés, aucun fichier audio : toile, poulie, cloche de bord et corne de brume. */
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
/* cloche de bord : partiels désaccordés d'une vraie cloche */
const bell = (f: number, g: number, at = 0) => play(render('bell', 2.600, (d, sr, n) => tone(d, sr, n, [[440, .5, 1.300], [880, .8, .9], [1056, .5, .75], [1320, .45, .6], [1760, .4, .45], [2380, .22, .25], [3520, .14, .12]])), g, f / 880, 0, 1, at);
/* corne de brume : dents de scie qui battent, dans le grave */
const horn = (f: number, g: number, dur: number, at = 0) => play(render('horn' + dur, dur, (d, sr, n) => { let a = 0, b = 0, l = 0; for (let i = 0; i < n; i++) { const t = i / sr, w = 1 - .05 * Math.exp(-t * 9); a += 110 * w / sr; b += 110.900 * 1.500 * w / sr; const x = (a % 1) * 2 - 1 + ((b % 1) * 2 - 1) * .7 + (((a * 2.010) % 1) * 2 - 1) * .4; l += (x - l) * .11; d[i] = Math.tanh(l * 2.400) * Math.min(1, t * 22) * Math.min(1, (dur - t) * 9); } }), g, f / 110, 0, .7, at);
export const sound = {
  set(on: boolean, vol: number, snd: Snd) { S.on = on; S.vol = vol; S.snd = snd; if (ac) out.gain.value = on ? vol : 0; },
  unlock() { const a = ctx(); if (a?.state === 'suspended') void a.resume().catch(() => { }); },
  tap() { if (ready()) play(render('tap', .05, (d, sr, n) => { tone(d, sr, n, [[640, .5, .01], [320, .5, .012]]); }), .12, 1, 0, 0); },
  pick() { if (ready()) ring(392, .05); },
  slide(x = 0, k = 1) { if (ready()) play(render('sl' + (Math.random() * 3 | 0), .22, (d, _, n) => noise(d, n, t => .18 + .34 * t, .09, t => Math.sin(Math.PI * t) ** 1.400)), .14 * k, .9 + Math.random() * .25, x, 0); },
  swap() { if (!ready()) return; this.slide(0, .9); ring(330, .07, .03); ring(440, .06, .08); },
  nope() { if (!ready()) return; ring(196, .1); ring(147, .1, .09); },
  sweep() { if (ready()) play(render('sw', .5, (d, _, n) => noise(d, n, t => .1 + .5 * t * (.6 + .4 * Math.sin(t * 60)), .06, t => Math.sin(Math.PI * t))), .13, .9, 0, .2); },
  flip(i: number) { if (!ready()) return; play(render('fl', .2, (d, _, n) => noise(d, n, t => .2 + .6 * Math.abs(Math.sin(t * 9)), .12, t => Math.sin(Math.PI * t) * (.4 + .6 * Math.abs(Math.sin(t * 14))))), .18, .9 + i * .06, 0, 0); ring(220 * st([0, 3, 7, 12][i] || 0), .1, .05); },
  count(k: number) { if (ready()) { if (k) ring(330, .13); else bell(880, .16); } },
  riffle() { if (ready()) for (let i = 0; i < 26; i++) play(render('rf', .04, (d, _, n) => noise(d, n, () => .55, .2, t => Math.exp(-t * 12))), .035 + .03 * Math.sin(i / 25 * Math.PI), .8 + i * .02, (i & 1 ? .3 : -.3), .1, i * .017 + (i > 12 ? .06 : 0)); },
  turn(k: number) { if (ready()) ring(k > 1 ? 330 : 440, .055); },
  roll() { if (ready()) for (let i = 0; i < 18; i++) play(render('rl', .05, (d, _, n) => noise(d, n, () => .3, .1, t => Math.exp(-t * 9))), .05 + i * .006, .7, 0, .3, i * .045); },
  kems() { if (!ready()) return; bell(880, .3); bell(880, .3, .2); [0, 4, 7, 12, 16].forEach((s, i) => ring(262 * st(s), .13, .3 + i * .07)); },
  double() { if (!ready()) return; [0, .18, .5, .68].forEach(t => bell(880, .3, t)); [0, 4, 7, 12, 16, 19, 24].forEach((s, i) => ring(262 * st(s), .13, .6 + i * .07)); },
  contre() { if (ready()) { horn(98, .42, 1.100); play(render('sub', .9, (d, sr, n) => { let p = 0; for (let i = 0; i < n; i++) { const t = i / sr; p += 6.2832 * (74 - 30 * Math.min(1, t * 2)) / sr; d[i] = Math.sin(p) * Math.exp(-t * 4); } }), .5, 1, 0, .3); } },
  shout() { if (ready()) { bell(1174, .2); } }, bad() { if (!ready()) return; [0, -1, -2, -7].forEach((s, i) => ring(220 * st(s), .15, i * .16)); },
  join() { if (!ready()) return; ring(330, .11); ring(494, .11, .09); },
  win() { if (!ready()) return; horn(131, .22, 1.100); [0, 4, 7, 12, 7, 12, 16, 19, 24].forEach((s, i) => ring(262 * st(s), .14, .2 + i * .1, 1.300)); bell(1046, .22, 1.100); },
};
let sw: HTMLLabelElement | null = null;
export const haptic = { on: true, tap(p: number | number[] = 8) { if (!this.on) return; try { if (navigator.vibrate) { navigator.vibrate(p); return; } if (!sw) { sw = document.createElement('label'); sw.setAttribute('aria-hidden', 'true'); sw.style.cssText = 'position:fixed;left:-99px;opacity:0;pointer-events:none'; const i = document.createElement('input'); i.type = 'checkbox'; i.setAttribute('switch', ''); i.tabIndex = -1; sw.append(i); document.body.append(sw); } sw.click(); } catch { /* sans vibration */ } } };
