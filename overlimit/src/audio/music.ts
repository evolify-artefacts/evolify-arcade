/* OVERLIMIT — la musique joue ce qu'on a devant soi. Chaque voie est un instrument : une carte le fait entrer, deux le poussent dans le rouge.
   Le même battement fait bouger les membranes à l'écran, même quand le son est coupé. */
import { A, audio, live, noise, play, render, sweep, tone } from './core.ts';
interface Kit { id: string; n: string; bpm: number; /** notes de base des quatre mesures, en demi-tons depuis la1 */ roots: number[]; third: number[]; lead: OscillatorType; pad: OscillatorType; dirt: number; swing: number; drum: 'club' | 'peau' | 'puce' | 'timbale'; long: number }
export const KITS: (Kit & { d: string })[] = [
  { id: 'sono', n: 'Sono', d: 'Basse ronde, grosse caisse, voix coupées.', bpm: 116, roots: [0, 0, 8, 10], third: [3, 3, 4, 4], lead: 'sawtooth', pad: 'sawtooth', dirt: 3, swing: 0, drum: 'club', long: .22 },
  { id: 'salon', n: 'Salon', d: 'Un groupe des années 70, chaud et un peu en retard.', bpm: 102, roots: [0, 5, 10, 3], third: [3, 3, 4, 4], lead: 'triangle', pad: 'triangle', dirt: 1.4, swing: .16, drum: 'peau', long: .34 },
  { id: 'puces', n: 'Puces', d: 'Une vieille console qui s’emballe.', bpm: 138, roots: [0, 8, 3, 10], third: [3, 4, 4, 4], lead: 'square', pad: 'square', dirt: 1, swing: 0, drum: 'puce', long: .1 },
  { id: 'orchestre', n: 'Orchestre', d: 'Cordes pincées, timbales et chœur.', bpm: 108, roots: [0, 8, 5, 7], third: [3, 4, 3, 4], lead: 'triangle', pad: 'sawtooth', dirt: 1, swing: 0, drum: 'timbale', long: .5 },
  { id: 'blues', n: 'Blues', d: 'Une guitare qui sature dans un club enfumé.', bpm: 104, roots: [0, 5, 0, 7], third: [4, 4, 4, 4], lead: 'sawtooth', pad: 'triangle', dirt: 2.4, swing: .24, drum: 'peau', long: .3 },
  { id: 'lagune', n: 'Lagune', d: 'Des notes rondes et lentes, au bord de l’eau.', bpm: 92, roots: [0, 5, 3, 7], third: [4, 4, 4, 4], lead: 'sine', pad: 'triangle', dirt: 1, swing: .1, drum: 'club', long: .46 },
];
/* motifs sur seize temps : force de 1 à 9, un point pour le silence. [une carte, deux cartes] */
const PAT: [string, string][] = [['9.....7...6.....', '9..7..9.7.6.9.7.'], ['9.......9.......', '9..5.39.9.73.59.'], ['....7.......7...', '..7..7..7..7..76'], ['..............7.', '7.57.57.7.57.5.7'], ['7...............', '7..6..7...6.7...']];
const BASS = [0, 0, 12, 0, 0, 0, 7, 0, 0, 0, 12, 0, 10, 0, 7, 0], LEAD = [0, 3, 7, 12, 10, 7, 3, 7, 0, 3, 7, 15, 12, 10, 7, 3];
const hz = (n: number) => 55 * 2 ** (n / 12), now = () => performance.now() / 1000;
let kit: Kit = KITS[0], lv = [0, 0, 0, 0, 0], step = 0, next = 0, timer = 0, playing = false, quiet = false, rush = 0; const env = [0, 0, 0, 0, 0], hits: { f: number; t: number; v: number }[] = [];
const curves = new Map<number, Float32Array<ArrayBuffer>>(); const curve = (k: number) => { let c = curves.get(k); if (!c) { c = new Float32Array(257); for (let i = 0; i < 257; i++) c[i] = Math.tanh((i / 128 - 1) * k) / Math.tanh(k); curves.set(k, c); } return c; };
/** une note : deux oscillateurs, un filtre qui s'ouvre, une saturation quand la voie est dans le rouge */
function note(f: number, o: { at: number; d: number; g: number; w: OscillatorType; cut: number; hot?: boolean; q?: number; det?: number; rev?: number; ah?: boolean }) {
  const ac = A.ac!, g = ac.createGain(), b = ac.createBiquadFilter(), end = o.at + o.d + .12; g.gain.setValueAtTime(0, o.at); g.gain.linearRampToValueAtTime(o.g, o.at + .008); g.gain.exponentialRampToValueAtTime(.0008, o.at + o.d + .1); b.type = 'lowpass'; b.Q.value = o.q ?? 3; b.frequency.setValueAtTime(o.cut, o.at); b.frequency.exponentialRampToValueAtTime(Math.max(90, o.cut * .3), o.at + o.d);
  let into: AudioNode = b; if (o.hot && kit.dirt > 1) { const s = ac.createWaveShaper(); s.curve = curve(kit.dirt); s.connect(b); into = s; } for (const x of o.det ? [-o.det, o.det] : [0]) { const s = ac.createOscillator(); s.type = o.w; s.frequency.value = f; s.detune.value = x; s.connect(into); s.start(o.at); s.stop(end); }
  let tail: AudioNode = b; if (o.ah) { const m = ac.createGain(); for (const [F, G] of [[730, 1], [1090, .5], [2440, .25]]) { const p = ac.createBiquadFilter(); p.type = 'bandpass'; p.frequency.value = F; p.Q.value = 9; const k = ac.createGain(); k.gain.value = G * 2.6; b.connect(p); p.connect(k); k.connect(m); } tail = m; } tail.connect(g); g.connect(A.mus); if (o.rev) { const r = ac.createGain(); r.gain.value = o.rev; g.connect(r); r.connect(A.wet); }
}
const drums = {
  kick: () => render('k' + kit.drum, kit.drum === 'timbale' ? 1.1 : .42, (d, sr, n) => { const [a, b, k] = ({ club: [150, 44, 5], peau: [120, 62, 6], puce: [300, 50, 5], timbale: [98, 82, 4] } as const)[kit.drum]; sweep(d, sr, n, t => b + (a - b) * Math.exp(-t * 26), t => Math.exp(-t * k), kit.drum === 'puce' ? 6 : 1.4); noise(d, n, () => .5, .1, t => .4 * Math.exp(-t * 90)); }),
  snare: () => render('s' + kit.drum, .26, (d, sr, n) => { noise(d, n, () => kit.drum === 'peau' ? .5 : .8, .12, t => Math.exp(-t * (kit.drum === 'puce' ? 11 : 15))); tone(d, sr, n, [[188, .8, .05], [286, .4, .03]]); }),
  hat: () => render('h' + kit.drum, .07, (d, _, n) => noise(d, n, () => .95, .7, t => Math.exp(-t * 9))),
};
function hit(f: number, i: number, bar: number, at: number, v: number, hot: boolean) {
  const r = kit.roots[bar % 4], t3 = kit.third[bar % 4], g = v / 9;
  if (f === 0) note(hz(r + BASS[i]) * (r > 5 ? .5 : 1), { at, d: .2 + kit.long * .5, g: .5 * g, w: kit.id === 'sono' || kit.id === 'puces' ? 'square' : 'triangle', cut: hot ? 900 : 420, hot, q: 5 });
  else if (f === 1) { const D = i % 8 === 4 ? 'snare' : g > .75 && i % 4 === 0 ? 'kick' : hot && i % 8 === 6 ? 'snare' : 'hat'; play(drums[i === 0 || (i === 8 && !hot) ? 'kick' : D](), D === 'hat' ? .16 * g : .62 * g, { at, to: A.mus, rev: kit.drum === 'timbale' ? .7 : .12 }); if (!hot) { play(drums.hat(), .13, { at: at + 15 / kit.bpm, to: A.mus }); } }
  else if (f === 2) for (const n of [24, 24 + t3, 31, ...(hot ? [34] : [])]) note(hz(r + n), { at, d: kit.long, g: .1 * g, w: kit.pad, cut: hot ? 3400 : 1700, hot, det: kit.id === 'puces' ? 0 : 7, rev: .25 });
  else if (f === 3) { const L = hot ? [LEAD[i]] : [12, 7]; L.forEach((n, k) => note(hz(r + 24 + n), { at: at + k * 15 / kit.bpm, d: hot ? .11 : .24, g: .17 * g, w: kit.lead, cut: hot ? 4200 : 2400, hot, q: 7, rev: .3, det: hot ? 5 : 0 })); }
  else for (const n of hot ? [24, 24 + t3, 31] : [24 + t3]) note(hz(r + n), { at, d: hot ? .3 : 1.3, g: hot ? .3 : .34, w: 'sawtooth', cut: 5200, ah: true, det: 9, rev: .5 });
}
function tick() {
  const t = now(); if (next < t - .3) next = t + .02; const on = live(), ac = A.ac; while (next < t + .13) { const i = step % 16, bar = step / 16 | 0, bpm = kit.bpm * (1 + rush * .16), sw = i % 2 ? kit.swing * 15 / bpm : 0; for (let f = 0; f < 5; f++) if (lv[f]) { const hot = lv[f] > 1, c = PAT[f][+hot][i]; if (c !== '.') { hits.push({ f, t: next + sw, v: +c / 9 * (hot ? 1 : .62) }); if (on && A.music > 0) hit(f, i, bar, ac!.currentTime + (next + sw - t), +c, hot); } } step++; next += 15 / bpm; }
  if (!playing || !lv.some(x => x)) { clearInterval(timer); timer = 0; }
}
const lp = (f: number, s: number) => { if (A.ac) { const p = A.lp.frequency, t = A.ac.currentTime; p.cancelScheduledValues(t); p.setValueAtTime(p.value, t); p.exponentialRampToValueAtTime(f, t + s); } };
export const music = {
  kit(id: string) { kit = KITS.find(k => k.id === id) || KITS[0]; },
  /** volume, et niveau de chaque voie (0, 1 ou 2) */
  set(v: number[]) { lv = v.map(x => Math.min(2, x)); if (playing && !timer && lv.some(x => x)) { next = now() + .02; timer = window.setInterval(tick, 45); tick(); } },
  play(v: boolean) { playing = v; if (v) { audio(); this.set(lv); } else { lv = [0, 0, 0, 0, 0]; clearInterval(timer); timer = 0; } },
  /** plus le danger monte, plus le tempo accélère */
  rush(d: number) { rush = d; }, top() { step = 0; next = now() + .02; },
  /** avant une révélation, tout s'étouffe ; après, tout s'ouvre */
  hold(s: number) { lp(240, s); }, open() { lp(quiet ? 700 : 18000, .06); }, far(v: boolean) { if (quiet === v) return; quiet = v; lp(v ? 700 : 18000, .4); },
  /** la membrane de chaque voie, entre 0 et 1 : suit exactement ce qui sonne */
  level(dt: number): number[] { const t = now(); for (let f = 0; f < 5; f++) env[f] *= Math.exp(-dt * 9); while (hits.length && hits[0].t < t - .5) hits.shift(); for (let i = 0; i < hits.length; i++) { const h = hits[i]; if (h.t <= t) { env[h.f] = Math.max(env[h.f], h.v); hits.splice(i--, 1); } } return env; },
  get moving() { return !!timer || env.some(e => e > .02); },
};
