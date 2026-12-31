/* LOWKEY — sons calculés, aucun fichier audio. Chaque valeur a sa note : plus la carte est basse, plus la note est grave. */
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
const TIM: Record<Snd, [number, number, number][]> = { papier: [[1, 1, .42], [2, .28, .2], [4.020, .12, .07]], doux: [[1, 1, .5], [2, .14, .25], [3, .05, .12]], bois: [[1, 1, .16], [3.930, .34, .06], [9.200, .1, .025]], verre: [[1, .9, .7], [2.760, .34, .4], [5.400, .16, .2]], metal: [[1, .8, .8], [2, .4, .55], [2.990, .22, .4], [4.160, .14, .3]], synthe: [[1, .9, .4], [1.006, .7, .4], [2, .4, .25], [3, .25, .16]], pixel: [[1, 1, .16], [3, .33, .16], [5, .2, .14], [7, .14, .12]] };
const SEMI = [0, 3, 5, 7, 10, 12, 15, 17, 19, 22, 24, 27, 29, 31, 34, 36], note = (v: number) => 98 * 2 ** (SEMI[Math.max(0, Math.min(15, v + 3))] / 12);
const ring = (freq: number, g: number, at = 0, long = 1) => { const k = S.snd; play(render('n' + k + long, 1.800 * long, (d, sr, n) => tone(d, sr, n, TIM[k].map(([m, a, t]) => [196 * m, a, t * long]))), g, freq / 196, 0, 1, at); };
const hit = (hard: number, x: number) => { const k = 'h' + S.snd + (Math.random() * 3 | 0); play(render(k, .12, (d, sr, n) => { noise(d, n, () => .5, .06, t => Math.exp(-t * 26)); tone(d, sr, n, S.snd === 'bois' ? [[320, .7, .02], [810, .4, .012]] : S.snd === 'verre' || S.snd === 'metal' ? [[1900, .4, .02], [260, .5, .02]] : [[150, .7, .018]]); }), .3 * hard, .92 + Math.random() * .16, x, .5); };
export const sound = {
  set(on: boolean, vol: number, snd: Snd) { S.on = on; S.vol = vol; S.snd = snd; if (ac) out.gain.value = on ? vol : 0; },
  unlock() { const a = ctx(); if (a?.state === 'suspended') void a.resume().catch(() => { }); },
  tap() { if (ready()) play(render('tap', .05, (d, sr, n) => { tone(d, sr, n, [[640, .5, .01], [320, .5, .012]]); }), .12, 1, 0, 0); },
  slide(x = 0, k = 1) { if (ready()) play(render('sl' + (Math.random() * 3 | 0), .26, (d, _, n) => noise(d, n, t => .18 + .34 * t, .09, t => Math.sin(Math.PI * t) ** 1.400)), .13 * k, .9 + Math.random() * .25, x, 0); },
  turnover(x = 0) { if (ready()) play(render('fl' + (Math.random() * 3 | 0), .2, (d, _, n) => noise(d, n, t => .2 + .6 * Math.abs(Math.sin(t * 9)), .12, t => Math.sin(Math.PI * t) * (.4 + .6 * Math.abs(Math.sin(t * 14))))), .15, .9 + Math.random() * .2, x, 0); },
  land(x = 0, k = 1) { if (ready()) hit(k, x); },
  value(v: number) { if (ready()) ring(note(v), .15); },
  shuffle() { if (ready()) for (let i = 0; i < 16; i++) play(render('sh', .05, (d, _, n) => noise(d, n, () => .5, .1, t => Math.exp(-t * 9))), .09, .8 + Math.random() * .5, (i % 2 ? .3 : -.3), 0, i * .032); },
  trio(v: number) { if (!ready()) return; const f = note(v); [1, 1.5, 2, 3].forEach((m, i) => ring(f * m, .13, i * .085)); },
  call() { if (!ready()) return; [0, 1, 2, 3].forEach(i => ring(392 / 2 ** (i * 5 / 12), .17, i * .13)); play(render('sub', 1.600, (d, sr, n) => { let p = 0; for (let i = 0; i < n; i++) { const t = i / sr; p += 2 * Math.PI * (70 - 22 * Math.min(1, t * 1.200)) / sr; d[i] = Math.sin(p) * Math.exp(-t * 2.200) * Math.min(1, t * 40); } }), .5, 1, 0, .5, .4); },
  turn() { if (!ready()) return; ring(294, .08); ring(392, .08, .09); }, good() { if (!ready()) return; [0, 4, 7, 12].forEach((s, i) => ring(220 * 2 ** (s / 12), .12, i * .07)); }, bad() { if (!ready()) return; [0, -1, -6].forEach((s, i) => ring(165 * 2 ** (s / 12), .15, i * .15)); },
  join() { if (!ready()) return; ring(330, .11); ring(494, .11, .09); }, tick(k: number) { if (ready()) ring(130 * 2 ** (k / 12), .05); },
  win() { if (!ready()) return; [0, 4, 7, 11, 12, 16, 19, 24].forEach((s, i) => ring(165 * 2 ** (s / 12), .14, i * .11, 1.600)); },
};
let sw: HTMLLabelElement | null = null;
export const haptic = { on: true, tap(p: number | number[] = 8) { if (!this.on) return; try { if (navigator.vibrate) { navigator.vibrate(p); return; } if (!sw) { sw = document.createElement('label'); sw.setAttribute('aria-hidden', 'true'); sw.style.cssText = 'position:fixed;left:-99px;opacity:0;pointer-events:none'; const i = document.createElement('input'); i.type = 'checkbox'; i.setAttribute('switch', ''); i.tabIndex = -1; sw.append(i); document.body.append(sw); } sw.click(); } catch { /* sans vibration */ } } };
