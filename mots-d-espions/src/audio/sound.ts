/* MOTS D'ESPIONS — bruits de gare et petite musique de salle d'attente. Tout est calculé, aucun fichier son. */
import { A, live, noise, play, render, sweep, tone, unlock } from './core.ts';
const st = (n: number) => 2 ** (n / 12), t0 = () => A.ac!.currentTime;
const vibe = (n: number, g: number, at = 0, to?: AudioNode) => play(render('vibe', 1.8, (d, sr, k) => { tone(d, sr, k, [[330, 1, .55], [1320, .28, .16], [3300, .07, .05]]); for (let i = 0; i < k; i++) d[i] *= 1 + .22 * Math.sin(i / sr * 34); }), g, { rate: st(n), rev: .5, at: t0() + at, to });
const clac = (g: number, r = 1, at = 0) => play(render('clac', .12, (d, sr, n) => { noise(d, n, () => .85, .3, t => Math.exp(-t * 34)); tone(d, sr, n, [[1450, .5, .008], [820, .5, .012], [230, .5, .02]]); }), g, { rate: r, at: t0() + at, rev: .12 });
const boum = (g: number, r = 1, at = 0) => play(render('boum', .5, (d, sr, n) => { sweep(d, sr, n, t => 120 - 74 * t, t => Math.exp(-t * 8)); noise(d, n, () => .3, .08, t => .5 * Math.exp(-t * 30)); }), g, { rate: r, at: t0() + at, rev: .25 });
const flap = (g: number, at = 0) => play(render('flap', .05, (d, sr, n) => { noise(d, n, () => .7, .4, t => Math.exp(-t * 14)); tone(d, sr, n, [[620, .4, .006]]); }), g, { rate: .85 + Math.random() * .4, at: t0() + at });
const wind = (g: number, dur: number, r = 1, at = 0) => play(render('wind' + dur, dur, (d, _, n) => noise(d, n, t => .1 + .4 * Math.sin(Math.PI * t), .04, t => Math.sin(Math.PI * t) ** 1.3)), g, { rate: r, at: t0() + at });
const brush = (g: number, at: number, r: number) => play(render('brush', .16, (d, _, n) => noise(d, n, () => .55, .28, t => Math.sin(Math.PI * Math.min(1, t * 1.6)) * Math.exp(-t * 4))), g, { rate: r, at: t0() + at, to: A.mus });
const bass = (n: number, g: number, at: number) => play(render('bass', .7, (d, sr, k) => tone(d, sr, k, [[82.400, 1, .24], [164.800, .5, .14], [247, .2, .07]])), g, { rate: st(n), at: t0() + at, to: A.mus });
let iv = 0, on = false, at = 0, beat = 0;
/* le roulement d'un train, une basse qui marche, un vibraphone qui répond : quatre accords à nous */
const CH = [[0, 3, 7, 10, 14], [5, 8, 12, 15, 19], [-2, 2, 5, 8, 12], [3, 7, 10, 14, 17]], MEL = [0, -1, 3, -1, 2, 4, -1, 1, -1, 3, -1, 2, 0, -1, -1, -1, 4, -1, 2, -1, 3, 1, -1, 0, -1, 2, -1, 4, -1, -1, 3, -1];
function walk() { if (!live() || document.hidden) { at = 0; return; } const n = t0(), q = .27; if (!at || at < n) at = n + .1; while (at < n + .7) { const o = at - n, b = beat % 8, c = CH[(beat >> 3) % 4]; brush(b % 4 === 0 ? .30 : b % 4 === 1 ? .20 : .07, o, b % 4 === 1 ? 1.2 : 1); if (b % 2 === 0) bass(c[[0, 2, 0, 3][b / 2]] - (c[0] > 2 ? 12 : 0), .5, o); const m = MEL[beat % 32]; if (m >= 0 && (beat >> 5) % 3 < 2) vibe(c[m] + 12, .15, o, A.mus); if (b === 0) [1, 2, 3].forEach(i => vibe(c[i], .06, o + i * .03, A.mus)); beat++; at += q * (beat % 2 ? 1.12 : .88); } }
export const sound = {
  set(v: boolean, vol: number, mus: number) { A.on = v; A.vol = vol; A.music = mus; if (A.ac) { A.out.gain.value = v ? vol : 0; A.mus.gain.value = mus; } }, unlock,
  music(m: boolean) { if (m === on) return; on = m; clearInterval(iv); at = 0; if (m) iv = window.setInterval(walk, 250); },
  tap() { if (live()) clac(.1, 1.3); }, pick() { if (live()) { clac(.22, .9); vibe(12, .06); } }, nope() { if (live()) { vibe(-7, .2); vibe(-8, .2, .12); } },
  flaps(n: number) { if (live()) for (let i = 0; i < Math.min(46, n * 4); i++) flap(.16, i * .021 + Math.random() * .01); },
  /** le carillon maison : une montée, puis un pas de côté */
  gong(o = 0) { if (live()) [2, 6, 11, 9].forEach((n, i) => vibe(n + o, .17, i * .19)); }, join() { if (live()) { vibe(9, .13); vibe(14, .13, .1); } }, tick() { if (live()) clac(.2, .7); },
  shake() { if (live()) [0, .09, .18, .27].forEach((x, i) => boum(.16 + i * .05, 1.6 + i * .1, x)); }, latch(r = 1) { if (live()) { clac(.5, .8 * r); clac(.5, .95 * r, .07); wind(.12, .5, 1.5, .08); } },
  found(k: number) { if (live()) [0, 4, 7, 12].forEach((n, i) => vibe(n + 5 + Math.min(7, k * 2), .19, i * .065)); }, other() { if (live()) { boum(.4, .9); [5, 3, -1].forEach((n, i) => vibe(n, .19, i * .13)); } },
  /** pouic : un bagage perdu */
  lost() { if (live()) { play(render('pouic', .3, (d, sr, n) => sweep(d, sr, n, t => 520 + 560 * Math.sin(Math.PI * t), t => Math.sin(Math.PI * t) ** .6, 2.5)), .13); vibe(-3, .13, .22); } },
  skunk() { if (!live()) return; boum(.9, .6); play(render('spray', 1.6, (d, _, n) => noise(d, n, t => .85 - .45 * t, .3, t => Math.min(1, t * 26) * Math.exp(-t * 2.6))), .5, { at: t0() + .16 }); [0, 1, 2, 3, 4].forEach(i => play(render('alarme', .24, (d, sr, n) => sweep(d, sr, n, t => t < .5 ? 740 : 590, t => Math.min(1, t * 20) * (1 - t) ** .3, 3)), .11, { at: t0() + .5 + i * .27 })); [2, 1, 0, -5].forEach((n, i) => vibe(n - 5, .22, 1.95 + i * .2)); },
  whistle() { if (live()) play(render('siff', .7, (d, sr, n) => sweep(d, sr, n, t => 2100 + 130 * Math.sin(t * 150), t => Math.min(1, t * 24) * (1 - t) ** .5)), .12, { rev: .3 }); }, ticket() { if (live()) { clac(.4, 1.7); clac(.4, 2, .1); vibe(16, .13, .16); } },
  win() { if (live()) { [[0, 0], [4, .1], [7, .2], [12, .32], [9, .5], [12, .62], [16, .74], [19, .9]].forEach(([n, x]) => vibe(n, .22, x)); [0, .32, .9].forEach(x => boum(.4, 1, x)); play(render('sifflet', 1.1, (d, sr, n) => { for (const f of [466, 587, 698]) sweep(d, sr, n, () => f, t => .33 * Math.min(1, t * 14) * Math.min(1, (1 - t) * 6), 1.4); noise(d, n, () => .5, .2, t => .12 * Math.sin(Math.PI * t)); }), .16, { at: t0() + 1.1, rev: .5 }); } }, lose() { if (live()) [7, 4, 2, 0, -5].forEach((n, i) => vibe(n - 5, .2, i * .2)); },
};
export const haptic = { on: true, tap(p: number | number[]) { if (this.on) try { navigator.vibrate?.(p); } catch { /* */ } } };
