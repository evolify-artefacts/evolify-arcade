/* OVERLIMIT — les bruitages : platine, montée de tension, membrane qui cède */
import { A, live, noise, play, render, sweep, tone, unlock } from './core.ts';
const st = (n: number) => 2 ** (n / 12), t0 = () => A.ac!.currentTime;
/* note claire de métal, base la */
const ting = (n: number, g: number, at = 0, long = 1) => play(render('ting' + long, 1.3 * long, (d, sr, k) => tone(d, sr, k, [[440, 1, .32 * long], [880, .4, .2 * long], [1318, .22, .12 * long], [2640, .1, .05]])), g, { rate: st(n), rev: .5, at: t0() + at });
const click = (g: number, r = 1, at = 0) => play(render('clk', .05, (d, sr, n) => { noise(d, n, () => .8, .3, t => Math.exp(-t * 14)); tone(d, sr, n, [[1900, .5, .004], [420, .7, .012]]); }), g, { rate: r, at: t0() + at });
let riser: { s: AudioBufferSourceNode; g: GainNode } | null = null;
export const sound = {
  set(on: boolean, vol: number, mus: number) { A.on = on; A.vol = vol; A.music = mus; if (A.ac) { A.out.gain.value = on ? vol : 0; A.mus.gain.value = mus; } }, unlock,
  tap() { if (live()) click(.14); }, brush() { if (live()) click(.05, 1.6); },
  slide(x = 0, k = 1) { if (live()) play(render('sl' + (Math.random() * 3 | 0), .2, (d, _, n) => noise(d, n, t => .2 + .35 * t, .09, t => Math.sin(Math.PI * t) ** 1.4)), .16 * k, { rate: .9 + Math.random() * .25, pan: x }); },
  /** la tension avant de retourner la carte : d, durée ; k, danger */
  rise(d: number, k: number) { if (!live()) return; this.hush(); const b = render('rise', 2, (x, sr, n) => { noise(x, n, t => .03 + .5 * t * t, .06, t => .2 + .8 * t * t); sweep(x, sr, n, t => 90 * 2 ** (t * 2.6), t => .5 * t * (.6 + .4 * Math.sin(t * t * 260)), 2); }), s = A.ac!.createBufferSource(), g = A.ac!.createGain(); s.buffer = b; s.playbackRate.value = 2 / d; g.gain.value = .06 + .3 * k; s.connect(g); g.connect(A.fx); s.start(); riser = { s, g }; },
  hush() { if (riser) { try { riser.g.gain.setTargetAtTime(0, t0(), .008); riser.s.stop(t0() + .06); } catch { /* finie */ } riser = null; } },
  flip(k: number) { if (live()) { play(render('fl', .16, (d, sr, n) => { noise(d, n, t => .7 - .4 * t, .08, t => (1 - t) ** 3); tone(d, sr, n, [[140, 1, .03]]); }), .3 + k * .2, { rate: .95 + Math.random() * .1, rev: .3 }); } },
  /** la carte entre dans sa voie */
  plug(f: number, hot: boolean) { if (!live()) return; play(render('pg', .3, (d, sr, n) => { sweep(d, sr, n, t => 46 + 130 * Math.exp(-t * 30), t => Math.exp(-t * 8), 2); noise(d, n, () => .6, .2, t => .5 * Math.exp(-t * 70)); }), hot ? .62 : .42, { rate: 1 + f * .06, rev: .2 }); if (hot) { ting(12, .16, .02); ting(19, .14, .08); ting(24, .12, .14); } else ting([0, 3, 7, 10, 12][f], .09, .02); },
  bonus() { if (live()) [0, 4, 7, 12, 16, 19, 24].forEach((n, i) => ting(n, .15, i * .055)); },
  /** la membrane cède : larsen, déchirure, silence */
  blow() { if (!live()) return; this.hush(); play(render('blow', 1.5, (d, sr, n) => { noise(d, n, t => .75 * (1 - t) ** 2 + .02, .02, t => Math.exp(-t * 7)); sweep(d, sr, n, t => 30 + 120 * Math.exp(-t * 14), t => 1.2 * Math.exp(-t * 5), 4); for (let i = 0; i < n; i++) if (Math.random() < .004 * (1 - i / n) ** 3) d[i] += (Math.random() - .5) * 2.4; }), .95, { rev: .5 }); play(render('lars', 1, (d, sr, n) => sweep(d, sr, n, t => 2300 + 90 * Math.sin(t * 40) - 900 * t, t => Math.min(1, t * 30) * (1 - t) ** 2, 3)), .13, { rev: .7, at: t0() + .03 }); },
  fuse() { if (!live()) return; play(render('zap', .5, (d, sr, n) => { for (let i = 0; i < n; i++) { const t = i / n; d[i] = (Math.sin(i * 2 * Math.PI * 100 / sr) > .2 ? 1 : -1) * Math.random() * (1 - t) ** 2 * (Math.sin(t * 90) > -.3 ? 1 : .1); } }), .3, { rev: .3 }); ting(-5, .2, .28); ting(2, .2, .36); },
  /** points à l'abri */
  lock() { if (!live()) return; click(.4, .5); click(.3, .7, .09); [0, 7, 12].forEach((n, i) => ting(n, .17, .05 + i * .06, 1)); },
  coin(i = 0) { if (live()) ting(12 + [0, 2, 4, 7, 9, 12, 14, 16][i % 8], .06, 0); },
  turn() { if (live()) { ting(7, .12); ting(12, .12, .09); } }, nope() { if (live()) { ting(-12, .2); ting(-13, .2, .07); } }, join() { if (live()) { ting(0, .15); ting(7, .15, .09); } },
  peek() { if (live()) for (let i = 0; i < 5; i++) ting(24 + i * 2, .05, i * .05); }, screech() { if (live()) play(render('scr', .7, (d, sr, n) => sweep(d, sr, n, t => 700 + 1900 * t * t + 60 * Math.sin(t * 70), t => Math.sin(Math.PI * t) ** .6, 3)), .16, { rev: .5 }); },
  shuffle() { if (live()) for (let i = 0; i < 9; i++) play(render('mx', .07, (d, _, n) => noise(d, n, () => .4, .15, t => Math.sin(Math.PI * t))), .13, { at: t0() + i * .036, rate: .8 + i * .04 }); },
  win() { if (live()) [0, 4, 7, 12, 7, 12, 16, 19, 24, 28, 31].forEach((n, i) => ting(n, .17, i * .09, 1)); }, lose() { if (live()) [7, 3, 0, -5].forEach((n, i) => ting(n, .15, i * .14)); },
  over() { if (!live()) return; for (let i = 0; i < 16; i++) ting([0, 4, 7, 12, 16, 19, 24, 28][i % 8] + (i > 7 ? 5 : 0), .15, i * .06); },
};
let sw: HTMLLabelElement | null = null;
export const haptic = { on: true, tap(p: number | number[] = 8) { if (!this.on) return; try { if (navigator.vibrate) { navigator.vibrate(p); return; } if (!sw) { sw = document.createElement('label'); sw.setAttribute('aria-hidden', 'true'); sw.style.cssText = 'position:fixed;left:-99px;opacity:0;pointer-events:none'; const i = document.createElement('input'); i.type = 'checkbox'; i.setAttribute('switch', ''); i.tabIndex = -1; sw.append(i); document.body.append(sw); } sw.click(); } catch { /* sans vibration */ } } };
