/* MIDNIGHT — bruitages, musique et narration. Tout est calculé sur l'appareil ; la voix est celle du téléphone. */
import { A, live, noise, play, render, sweep, tone, unlock as un } from './core.ts';
const st = (n: number) => 2 ** (n / 12), t0 = () => A.ac!.currentTime;
/* un instrument par univers : boîte à musique, onde pure, clavecin, synthé, lames de bois */
const INST: Record<string, [number, [number, number, number][], number]> = { village: [1.7, [[440, 1, .5], [1760, .3, .16], [2637, .16, .07], [880, .2, .3]], 72], station: [2.4, [[440, 1, .9], [442.5, .6, .9], [880, .1, .4]], 60], manoir: [1.2, [[440, 1, .3], [880, .8, .24], [1320, .6, .18], [1760, .45, .12], [2640, .25, .07]], 84], cite: [1.1, [[440, 1, .22], [660, .4, .2], [1318, .5, .12], [441.5, .7, .24]], 96], brume: [1.1, [[440, 1, .16], [1740, .3, .05], [445, .3, .2]], 66] };
/* harmonies : quatre accords mineurs par univers, en demi-tons depuis la */
const MODE: Record<string, number[][]> = { village: [[0, 3, 7, 14], [-4, 3, 8, 12], [-7, 5, 8, 12], [-5, 2, 7, 11]], station: [[0, 7, 14, 16], [-2, 5, 12, 14], [-4, 3, 10, 15], [-2, 5, 9, 14]], manoir: [[0, 3, 7, 12], [-1, 5, 8, 14], [0, 3, 9, 12], [-5, 2, 7, 11]], cite: [[0, 3, 7, 10], [-4, 0, 3, 7], [-2, 2, 5, 10], [-5, 0, 2, 7]], brume: [[0, 2, 7, 9], [-2, 3, 7, 10], [-5, 2, 5, 9], [-4, 1, 5, 8]] };
let inst = 'village', mood = '', iv = 0, at = 0, step = 0, pad: { g: GainNode; o: OscillatorNode[] } | null = null, heart = 0;
const note = (n: number, g: number, when = 0, to?: AudioNode, k = inst) => play(render('i' + k, INST[k][0], (d, sr, m) => { tone(d, sr, m, INST[k][1]); if (k === 'brume' || k === 'manoir') noise(d, m, () => .5, .2, t => .25 * Math.exp(-t * 180)); }), g, { rate: st(n), rev: .7, at: t0() + when, to });
const low = (n: number, g: number, when = 0) => play(render('low', 3, (d, sr, m) => { tone(d, sr, m, [[55, 1, 1.1], [110, .4, .6], [165, .14, .3]]); }), g, { rate: st(n), rev: .4, at: t0() + when });
const bell = (g: number, r = 1, when = 0) => play(render('bell', 5, (d, sr, m) => tone(d, sr, m, [[110, .7, 1.8], [220, 1, 1.5], [264, .7, 1.1], [330, .4, .9], [440, .55, .8], [586, .3, .5], [880, .2, .3], [1174, .12, .15]])), g, { rate: r, rev: .9, at: t0() + when });
const wind = (g: number, d: number, r = 1, when = 0) => play(render('wind' + d, d, (b, _, n) => noise(b, n, t => .06 + .32 * Math.sin(Math.PI * Math.min(1, t * 1.2)) ** 2, .025, t => Math.sin(Math.PI * t) ** 1.4 * (.75 + .25 * Math.sin(t * 34)))), g, { rate: r, at: t0() + when, rev: .3 });
const thud = (g: number, r = 1, when = 0) => play(render('thud', .7, (d, sr, n) => { sweep(d, sr, n, t => 95 * Math.exp(-t * 3) + 34, t => Math.exp(-t * 7)); noise(d, n, () => .12, .02, t => .5 * Math.exp(-t * 30)); }), g, { rate: r, rev: .35, at: t0() + when });
const wood = (g: number, r = 1, when = 0) => play(render('wood', .25, (d, sr, n) => { tone(d, sr, n, [[210, 1, .04], [420, .6, .02], [900, .3, .01]]); noise(d, n, () => .4, .08, t => .6 * Math.exp(-t * 70)); }), g, { rate: r, rev: .25, at: t0() + when });
function music() {
  if (!live() || document.hidden) { at = 0; return; } const n = t0(), q = 60 / INST[inst][2] / (mood === 'vote' ? 1.25 : 1); if (!at || at < n) at = n + .1; const M = MODE[inst];
  while (at < n + .8) { const o = at - n, b = step % 8, c = M[(step >> 3) % 4], v = mood === 'jour' ? .4 : 1; if (b === 0) { play(render('low', 3, (d, sr, m) => tone(d, sr, m, [[55, 1, 1.1], [110, .4, .6], [165, .14, .3]])), .34 * v, { rate: st(c[0]), at: at, to: A.mus, rev: .3 }); chord(c); }
    if (mood === 'vote') { if (b % 2 === 0) play(render('thud', .7, (d, sr, m) => { sweep(d, sr, m, t => 95 * Math.exp(-t * 3) + 34, t => Math.exp(-t * 7)); }), .3, { at, to: A.mus }); if (b % 4 === 3) note(c[1] - 12, .09, o, A.mus); }
    else if (mood !== 'jour') { const P = [0, -1, 2, 1, 3, -1, 1, 2], p = P[(b + (step >> 5)) % 8]; if (p >= 0 && Math.random() < .82) note(c[p] + (Math.random() < .12 ? 12 : 0), .085 + Math.random() * .03, o + (Math.random() - .5) * .03, A.mus); }
    step++; at += q * (inst === 'manoir' || inst === 'cite' ? .5 : .75); } }
/* nappe tenue sous la mélodie */
function chord(c: number[]) { const ac = A.ac!; if (!pad) { const g = ac.createGain(), f = ac.createBiquadFilter(); g.gain.value = 0; f.type = 'lowpass'; f.frequency.value = inst === 'cite' ? 900 : 520; g.connect(f); f.connect(A.mus); pad = { g, o: [0, 1, 2].map(i => { const o = ac.createOscillator(); o.type = inst === 'cite' || inst === 'manoir' ? 'sawtooth' : 'triangle'; o.detune.value = (i - 1) * 7; o.connect(g); o.start(); return o; }) }; } pad.g.gain.setTargetAtTime(mood === 'jour' ? .02 : .05, t0(), 1.2); pad.o.forEach((o, i) => o.frequency.setTargetAtTime(110 * st(c[i]), t0(), .5)); }
const hushPad = () => { if (!pad) return; const p = pad; pad = null; try { p.g.gain.setTargetAtTime(0, t0(), .5); p.o.forEach(o => o.stop(t0() + 3)); } catch { /* fini */ } };
export const sound = {
  unlock() { un(); voice.unlock(); }, set(on: boolean, vol: number, mus: number) { A.on = on; A.vol = vol; A.music = mus; if (A.ac) { A.out.gain.value = on ? vol : 0; A.mus.gain.value = mus; } },
  world(u: string) { if (INST[u] && u !== inst) { inst = u; hushPad(); } },
  /** 'nuit', 'jour', 'vote' ou '' */
  mood(m: string) { if (m === mood) return; mood = m; clearInterval(iv); at = 0; if (m && A.music > 0) iv = window.setInterval(music, 250); else if (A.ac) hushPad(); },
  /** la musique s'efface sous la voix */
  duck(on: boolean) { if (A.ac) A.mus.gain.setTargetAtTime(on ? A.music * .3 : A.music, t0(), .25); },
  tap() { if (live()) wood(.16, 1.6); }, pick() { if (live()) { note(12, .1); wood(.12, 2); } }, ok() { if (live()) { note(7, .1); note(12, .12, .09); } }, nope() { if (live()) { low(1, .3); } }, join() { if (live()) { note(12, .12); note(19, .1, .12); } },
  volets(open: boolean) { if (!live()) return; play(render('grince', .42, (d, sr, n) => { sweep(d, sr, n, t => 260 + 190 * t + 26 * Math.sin(t * 70), t => Math.sin(Math.PI * t) * .35, 4); noise(d, n, () => .3, .1, t => .35 * Math.sin(Math.PI * t)); }), .1, { rate: open ? 1 : .8 }); wood(.3, open ? .8 : .65, open ? .03 : .2); },
  night() { if (live()) { [0, 3, 7, 14].forEach((n, i) => note(n - 12, .16, i * .22)); wind(.16, 3); } }, dawn() { if (live()) { [0, 4, 7, 11, 16].forEach((n, i) => note(n, .1, i * .16)); } },
  midnight(n = 3) { if (live()) for (let i = 0; i < n; i++) bell(.34, .75, i * 1.1); }, bell() { if (live()) { bell(.6, 1); bell(.5, 1, .8); } },
  gust() { if (live()) { wind(.7, 1.6, .9); wind(.45, 1.6, 1.3, .35); } }, out() { if (live()) { thud(.8, .8); low(-5, .5, .05); play(render('pfut', .5, (d, _, n) => noise(d, n, t => .5 * (1 - t), .1, t => Math.exp(-t * 6))), .3, { rev: .4 }); } },
  lantern(i: number) { if (live()) { note(-5 + Math.min(i, 14) * 2, .13); wind(.08, .7, 1.8); } }, land(i: number) { if (live()) thud(.3 + Math.min(i, 8) * .05, 1.2 + i * .06); },
  heart(on: boolean) { clearInterval(heart); if (on) { const f = () => { if (live()) { thud(.5, .75); thud(.32, .7, .22); } }; f(); heart = window.setInterval(f, 860); } },
  reveal(k: 'v' | 's' | 'n') { if (!live()) return; if (k === 's') { [0, 1, 6].forEach(n => low(n + 7, .35)); [12, 13, 18].forEach((n, i) => note(n, .12, i * .05)); } else if (k === 'n') [0, 4, 8, 12, 16, 20].forEach((n, i) => note(n, .12, i * .08)); else [0, 3, 7, 12].forEach((n, i) => note(n, .13, i * .1)); },
  thunder() { if (live()) play(render('ton', 3.5, (d, _, n) => noise(d, n, t => .07 * (1 - t) + .01, .003, t => (t < .03 ? t / .03 : Math.exp(-t * 3)) * (.7 + .3 * Math.sin(t * 50) * Math.sin(t * 17)))), .6, { at: t0() + .5 }); },
  tick() { if (live()) wood(.2, 2.4); }, win(v: boolean) { if (!live()) return; bell(.35, v ? 1 : .7); (v ? [0, 4, 7, 12, 16, 19, 24] : [0, 3, 6, 9, 12, 15]).forEach((n, i) => note(n, .16, .15 + i * .13)); },
};
export const haptic = { on: true, tap(p: number | number[]) { if (this.on) try { navigator.vibrate?.(p); } catch { /* */ } } };
/* ——— la voix du maître du jeu : synthèse vocale de l'appareil, si elle existe en français ——— */
let fr: SpeechSynthesisVoice | null = null, warm = false; const syn = typeof speechSynthesis === 'undefined' ? null : speechSynthesis; const look = () => { const l = syn?.getVoices().filter(v => /^fr/i.test(v.lang)) || [], s = (v: SpeechSynthesisVoice) => +v.localService * 2 + +/premium|enhanced|améliorée|siri|audrey|aurélie|thomas|google/i.test(v.name) * 3 + +/fr.FR/i.test(v.lang); fr = l.sort((a, b) => s(b) - s(a))[0] || null; }; if (syn) { look(); syn.addEventListener?.('voiceschanged', look); }
export const voice = {
  on: false, get has() { return !!syn && !!fr; }, unlock() { if (warm || !syn || !this.on) return; warm = true; try { const u = new SpeechSynthesisUtterance(' '); u.volume = 0; syn.speak(u); } catch { /* */ } },
  say(t: string) { if (!this.on || !syn || !fr || !A.on || !t) return; try { syn.cancel(); const u = new SpeechSynthesisUtterance(t.replace(/…/g, ', ')); u.voice = fr; u.lang = fr.lang; u.rate = .92; u.pitch = .8; u.volume = Math.min(1, A.vol + .2); u.onstart = () => sound.duck(true); u.onend = u.onerror = () => sound.duck(false); syn.speak(u); } catch { /* voix refusée */ } },
  /** dit une phrase et attend qu'elle soit finie ; sans voix, le temps de la lire */
  tell(t: string): Promise<void> { return new Promise(ok => { const ms = 900 + t.length * 62; if (!this.on || !syn || !fr || !A.on) { setTimeout(ok, ms); return; } this.say(t); const t0 = Date.now(), h = setInterval(() => { if (Date.now() - t0 > ms * 2.2 || (Date.now() - t0 > 700 && !syn.speaking)) { clearInterval(h); ok(); } }, 120); }); },
  stop() { try { syn?.cancel(); } catch { /* */ } },
};
