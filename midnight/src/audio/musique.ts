/* MIDNIGHT — la musique, composée pour le jeu et jouée par le code.
   La nuit : une valse lente en mineur, cordes pincées, boîte à musique et souffle grave ; elle s'interrompt et laisse des silences.
   Le jour : un air de village en majeur, luth, flûte et tambourin. Le vote : la valse, tendue, sur un tambour qui presse. */
import { A, live, noise, play, render, sweep, tone } from './core.ts';
const st = (n: number) => 2 ** (n / 12), LA = 220;
/** chaque univers a sa hauteur, son allure et son timbre de mélodie */
type Timbre = 'boite' | 'verre' | 'clavecin' | 'synthe' | 'bois' | 'concertina' | 'orgue';
const LIEU: Record<string, [ton: number, allure: number, Timbre]> = { village: [0, 1, 'boite'], station: [-5, .84, 'verre'], manoir: [2, 1.06, 'clavecin'], cite: [-2, 1.12, 'synthe'], brume: [-3, .94, 'bois'], port: [-1, .92, 'concertina'], cirque: [3, 1.14, 'orgue'] };
/* un instrument se calcule à trois hauteurs, puis se transpose un peu */
const PART: Record<Timbre, [number, number, number][]> = { boite: [[1, 1, .5], [4, .3, .16], [5.99, .16, .07], [2, .2, .3]], verre: [[1, 1, .9], [1.006, .6, .9], [2, .1, .4]], clavecin: [[1, 1, .3], [2, .8, .24], [3, .6, .18], [4, .45, .12], [6, .25, .07]], synthe: [[1, 1, .24], [2, .5, .2], [3, .4, .14], [1.004, .7, .24]], bois: [[1, 1, .18], [3.95, .3, .05], [1.01, .3, .2]], concertina: [[1, 1, .6], [1.005, .7, .6], [2, .5, .5], [3, .3, .3], [4, .14, .2]], orgue: [[1, 1, .4], [2, .55, .34], [3, .4, .26], [4, .3, .2], [1.012, .5, .38]] };
const base = (n: number) => Math.round(n / 9) * 9;
function chante(k: Timbre, n: number, g: number, at: number, to: AudioNode) { const b = base(n); play(render(`m${k}${b}`, 1.7, (d, sr, m) => { tone(d, sr, m, PART[k].map(([r, a, t]) => [LA * st(b) * r, a, t])); if (k === 'bois' || k === 'clavecin') noise(d, m, () => .5, .2, t => .2 * Math.exp(-t * 180)); }), g, { rate: st(n - b), rev: .8, at, to }); }
/** corde pincée : le bruit tourne dans une boucle qui s'adoucit */
function corde(n: number, g: number, at: number, to: AudioNode, doux = .5) { const b = base(n); play(render(`c${doux}${b}`, 1.8, (d, sr, m) => { const N = boucle(sr, b, doux), L = new Float32Array(N); let l = 0; for (let i = 0; i < N; i++) { l += (Math.random() * 2 - 1 - l) * (1 - doux * .8); L[i] = l; } for (let i = 0; i < m; i++) { const j = i % N, x = L[j]; d[i] = x; L[j] = (x * (1 - doux * .5) + L[(j + 1) % N] * doux * .5) * .996; } }), g, { rate: LA * st(n) * (boucle(A.ac!.sampleRate, b, doux) + doux * .5) / A.ac!.sampleRate, rev: .45, at, to }); }
/** longueur de la boucle ; l'arrondi se rattrape à la lecture, pour rester juste */
const boucle = (sr: number, b: number, doux: number) => Math.round(sr / (LA * st(b)) - doux * .5);
/** note tenue : archet ou flûte */
function tenue(n: number, g: number, at: number, dur: number, to: AudioNode, flute = false) {
  const ac = A.ac!, o = ac.createOscillator(), G = ac.createGain(), f = ac.createBiquadFilter(), v = ac.createOscillator(), vg = ac.createGain(); o.type = flute ? 'triangle' : 'sawtooth'; o.frequency.value = LA * st(n); f.type = 'lowpass'; f.frequency.value = flute ? 1800 : 420 + n * 6; v.frequency.value = flute ? 5.2 : 4.1; vg.gain.value = LA * st(n) * (flute ? .006 : .004); v.connect(vg); vg.connect(o.frequency);
  G.gain.setValueAtTime(0, at); G.gain.linearRampToValueAtTime(g, at + (flute ? .05 : dur * .45)); G.gain.setValueAtTime(g * .9, at + dur * .7); G.gain.linearRampToValueAtTime(0, at + dur * (flute ? 1 : 1.25)); o.connect(f); f.connect(G); G.connect(to); const r = ac.createGain(); r.gain.value = flute ? .5 : .7; G.connect(r); r.connect(A.wet); o.start(at); v.start(at); o.stop(at + dur * 1.3); v.stop(at + dur * 1.3);
}
const tambour = (g: number, at: number, to: AudioNode, r = 1) => play(render('tamb', .9, (d, sr, n) => { sweep(d, sr, n, t => 88 * Math.exp(-t * 3) + 36, t => Math.exp(-t * 6)); noise(d, n, () => .14, .02, t => .4 * Math.exp(-t * 30)); }), g, { rate: r, rev: .5, at, to }), grelot = (g: number, at: number, to: AudioNode) => play(render('grelot', .16, (d, sr, n) => { noise(d, n, () => .95, .7, t => Math.exp(-t * 9)); tone(d, sr, n, [[5200, .2, .03], [6900, .16, .03]]); }), g, { at, to, rev: .2 });
/* ——— les partitions, en demi-tons depuis la ——— */
const o = null;
/** huit mesures à trois temps : basse, accord, mélodie */
const VALSE: { b: number; c: number[]; m: (number | null)[] }[] = [{ b: -12, c: [0, 3, 7], m: [12, 15, 19] }, { b: -13, c: [-1, 3, 7], m: [20, 19, o] }, { b: -16, c: [-4, 0, 3], m: [17, 15, 12] }, { b: -17, c: [-1, 2, 8], m: [11, o, o] }, { b: -19, c: [-7, 0, 5], m: [14, 17, 20] }, { b: -12, c: [0, 3, 7], m: [19, 15, o] }, { b: -10, c: [-4, 2, 5], m: [14, 11, 8] }, { b: -17, c: [-5, -1, 2], m: [7, o, o] }];
/** huit mesures à quatre temps, en croches */
const DANSE: { b: number; c: number[]; m: (number | null)[] }[] = [{ b: -9, c: [3, 7, 10], m: [10, o, 7, 8, 10, o, 15, o] }, { b: -4, c: [3, 8, 12], m: [12, o, 12, 14, 15, o, 12, o] }, { b: -9, c: [3, 7, 10], m: [10, o, 7, 8, 10, o, 7, o] }, { b: -2, c: [2, 5, 10], m: [5, o, 7, 8, 5, o, o, o] }, { b: -12, c: [3, 7, 12], m: [12, o, 15, 14, 12, o, 7, o] }, { b: -4, c: [3, 8, 12], m: [8, o, 12, 10, 8, o, 12, o] }, { b: -2, c: [2, 5, 10], m: [10, o, 14, 12, 10, 8, 7, 5] }, { b: -9, c: [3, 7, 10], m: [3, o, o, o, 3, o, o, o] }];
/** joue une mesure et rend sa durée */
export function mesure(mood: string, lieu: string, n: number, at: number, to: AudioNode): number {
  const [T, v, k] = LIEU[lieu] || LIEU.village, h = () => (Math.random() - .5) * .025;
  if (mood === 'jour') {
    const q = .29 / v, M = DANSE[n % 8], tour = (n >> 3) % 4, seul = tour === 3; [0, 4].forEach((e, i) => corde(M.b + T + (i ? 7 : 0), .24, at + e * q, to, .7)); [2, 6].forEach(e => M.c.forEach((x, i) => corde(x + T, .1, at + e * q + i * .018, to, .45))); [2, 3, 6].forEach(e => grelot(.03, at + e * q, to)); if (n % 2 === 0) tambour(.1, at, to, 1.5);
    if (!seul) M.m.forEach((x, e) => { if (x === null) return; const d = M.m[e + 1] === null ? 2 : 1; if (tour === 1) chante(k, x + T, .11, at + e * q + h(), to); else tenue(x + T, .055, at + e * q, d * q * .95, to, true); }); return q * 8;
  }
  const vote = mood === 'vote', q = (vote ? .4 : .68) / v, M = VALSE[n % 8], tour = (n >> 3) % 4, vide = !vote && tour % 2 === 1;
  tenue(M.b + T, vote ? .1 : .085, at, q * 3, to); if (!vide || n % 2 === 0) tenue(M.c[(n + tour) % 3] + T, .03, at, q * 3, to);
  if (vote) { [0, 1, 2].forEach(b => tambour(b ? .16 : .34, at + b * q, to, b ? 1.25 : 1)); if (n % 4 === 3) tambour(.22, at + q * 2.5, to, 1.4);[0, 1, 2, 3, 4, 5].forEach(e => corde(M.c[0] + 12 + T + (e % 3 === 1 ? 1 : 0), .06, at + e * q / 2, to, .4)); if (n % 2 === 0) chante(k, (M.m[0] ?? 12) + T, .06, at, to); return q * 3; }
  corde(M.b + T, .26, at + h(), to, .7); if (!vide) [1, 2].forEach(b => M.c.slice(1).forEach((x, i) => corde(x + T, .085, at + b * q + i * .02 + h(), to, .55)));
  /* la mélodie s'avance, s'arrête, puis revient plus haut, avec une ombre */
  if (!vide) M.m.forEach((x, b) => { if (x === null) return; chante(k, x + T, .13, at + b * q + h(), to); if (tour === 2) chante(k, x + T + 12, .045, at + b * q + .11, to); });
  else if (n % 8 === 3 || n % 8 === 6) chante(k, M.m[0]! + T - (n % 8 === 6 ? 0 : 12), .1, at + q * 1.5, to); if (vide && n % 4 === 2) tambour(.12, at + q * 2, to, .8);
  return q * 3;
}
let mood = '', lieu = 'village', iv = 0, at = 0, n = 0;
function avance() { if (!live() || document.hidden) { at = 0; return; } const t = A.ac!.currentTime; if (!at || at < t) at = t + .12; while (at < t + 1.1) { at += mesure(mood, lieu, n++, at, A.mus); } }
/** 'nuit', 'jour', 'vote' ou '' */
export function joue(m: string) { if (m === mood) return; mood = m; n = 0; clearInterval(iv); if (m) { at = 0; iv = window.setInterval(avance, 300); } }
export const va = (u: string) => { if (LIEU[u]) lieu = u; };
