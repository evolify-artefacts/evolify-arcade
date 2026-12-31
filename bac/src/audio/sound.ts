/* BAC — bruits de bureau de poste : touches, tampons, clochette de chariot, enveloppes, télégraphe, pigeons. Et une petite marche de facteur. Tout est calculé. */
import { A, live, noise, play, render, sweep, tone, unlock } from './core.ts';
const st = (n: number) => 2 ** (n / 12), t0 = () => A.ac!.currentTime;
const touche = (g: number, r = 1, at = 0) => play(render('touche', .09, (d, sr, n) => { noise(d, n, () => .85, .3, t => Math.exp(-t * 22)); tone(d, sr, n, [[1900, .35, .006], [620, .5, .01]]); }), g, { rate: r, at: t0() + at });
const coup = (g: number, r = 1, at = 0) => play(render('coup', .4, (d, sr, n) => { sweep(d, sr, n, t => 150 - 90 * t, t => Math.exp(-t * 11)); noise(d, n, () => .4, .06, t => .8 * Math.exp(-t * 55)); }), g, { rate: r, rev: .25, at: t0() + at });
const cloche = (n: number, g: number, at = 0, to?: AudioNode) => play(render('cloche', 1.4, (d, sr, k) => tone(d, sr, k, [[880, 1, .3], [2429, .4, .16], [4760, .18, .07]])), g, { rate: st(n), rev: .4, at: t0() + at, to });
const papier = (g: number, r = 1, at = 0) => play(render('papier', .3, (d, _, n) => noise(d, n, t => .35 + .5 * Math.sin(Math.PI * t), .22, t => Math.sin(Math.PI * t) ** .8 * (.55 + .45 * Math.abs(Math.sin(t * 31))))), g, { rate: r, at: t0() + at });
const flute = (n: number, d: number, g: number, at: number, to?: AudioNode) => play(render('flute' + d, d, (x, sr, k) => { sweep(x, sr, k, t => 523 * (1 + .006 * Math.sin(t * d * 34)), t => Math.min(1, t * 14) * Math.min(1, (1 - t) * 6)); sweep(x, sr, k, () => 1046, t => .16 * Math.min(1, t * 14) * (1 - t)); noise(x, k, () => .5, .3, t => .1 * Math.exp(-t * 18)); }), g, { rate: st(n), rev: .25, at: t0() + at, to });
const basse = (n: number, g: number, at: number, to?: AudioNode) => play(render('basse', .42, (d, sr, k) => tone(d, sr, k, [[131, 1, .13], [262, .5, .07], [393, .22, .04]])), g, { rate: st(n), at: t0() + at, to });
/* do majeur, seize croches de tournée : tuba, sifflotement, sonnette de vélo */
const TUBA = [0, 7, 0, 7, 5, 12, 5, 12, 2, 9, 7, 11, 0, 7, 0, -5], AIR: ([number, number] | 0)[] = [[7, .32], 0, [4, .16], [5, .16], [7, .32], 0, [12, .32], 0, [9, .32], 0, [7, .16], [5, .16], [4, .32], 0, 0, 0, [5, .32], 0, [2, .16], [4, .16], [5, .32], 0, [11, .32], 0, [9, .16], [7, .16], [5, .16], [2, .16], [0, .32], 0, 0, 0];
let iv = 0, mood = '', at = 0, b = 0;
function pas() { if (!live() || document.hidden) { at = 0; return; } const n = t0(), q = mood === 'ecrit' ? .2 : .235; if (!at || at < n) at = n + .1; while (at < n + .7) { const o = at - n; if (b % 2 === 0) basse(TUBA[(b >> 1) % 16], .5, o, A.mus); else touche(.1, 1.3, o); if (mood === 'menu') { const m = AIR[b % 32]; if (m && (b >> 5) % 3 !== 2) flute(m[0], m[1], .17, o, A.mus); if (b % 32 === 28) cloche(3, .06, o, A.mus); } at += q; b++; } }
export const sound = {
  set(on: boolean, vol: number, mus: number) { A.on = on; A.vol = vol; A.music = mus; if (A.ac) { A.out.gain.value = on ? vol : 0; A.mus.gain.value = mus; } }, unlock,
  /** 'menu', 'ecrit' ou '' : on se tait pendant que la table discute */
  mood(m: string) { if (m === mood) return; mood = m; clearInterval(iv); at = 0; if (m && A.music > 0) iv = window.setInterval(pas, 250); },
  tap() { if (live()) touche(.16); }, key() { if (live()) touche(.13, .85 + Math.random() * .35); }, line() { if (live()) { papier(.1, 1.6); cloche(0, .1, .03); } }, nope() { if (live()) { basse(3, .5, 0); basse(-3, .5, .13); } },
  join() { if (live()) { cloche(-5, .14); cloche(0, .14, .11); } }, roue(k: number) { if (live()) touche(.12, .8 + (k % 4) * .12); }, pli(i = 0) { if (live()) papier(.17, .9 + i * .06, i * .07); }, tick(k = 0) { if (live()) touche(.3, k ? .7 : .55); },
  /** la lettre tombe */
  tampon(g = 1) { if (live()) { coup(.95 * g); touche(.3 * g, .5, .01); } }, lettre() { if (live()) { coup(1, .8); coup(.4, 1.3, .06); cloche(-12, .16, .1); cloche(-5, .13, .17); } },
  /** S T O P en morse, puis le coup */
  stop() { if (!live()) return; let x = 0; for (const c of '... - --- .--.') { if (c === ' ') { x += .05; continue; } const d = c === '-' ? .1 : .035; play(render('morse' + d, d, (y, sr, n) => sweep(y, sr, n, () => 760, t => Math.min(1, t * 12, (1 - t) * 12), 3)), .1, { at: t0() + x }); x += d + .028; } coup(1, .65); cloche(-7, .2, .02); },
  bon(k: string, i = 0) { if (!live()) return; if (k === 's') { cloche(0, .12, i); cloche(4, .12, i + .07); cloche(7, .14, i + .14); } else if (k === 'u') cloche(0, .12, i); else if (k === 'p') cloche(-5, .07, i); }, refus() { if (live()) { coup(.8, 1.15); basse(-1, .5, .04); } }, coeur() { if (live()) { flute(7, .16, .2, 0); flute(12, .32, .2, .1); } },
  pigeon() { if (live()) play(render('rou', .75, (d, sr, n) => sweep(d, sr, n, t => 330 + 50 * Math.sin(t * 9) + 22 * Math.sin(t * 150), t => Math.sin(Math.PI * Math.min(1, t * 1.02)) * (t > .32 && t < .4 ? .15 : 1))), .24, { rate: .9 + Math.random() * .25, rev: .2 }); },
  win() { if (live()) { [[0, 0], [4, .13], [7, .26], [12, .39], [7, .6], [12, .73]].forEach(([n, x]) => { flute(n, .32, .22, x); basse(n - 12, .4, x); }); [12, 16, 19].forEach((n, i) => cloche(n - 12, .13, .8 + i * .08)); } }, compte(i: number) { if (live()) { touche(.24, 1, i); cloche(-3, .05, i + .02); } },
};
export const haptic = { on: true, tap(p: number | number[]) { if (this.on) try { navigator.vibrate?.(p); } catch { /* */ } } };
