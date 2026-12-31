/* MIDNIGHT — bruitages, musique et narration. La musique et les bruitages sont calculés sur l'appareil ; le conteur et les bêtes sont enregistrés (banque.ts). */
import { A, live, noise, play, render, sweep, tone, unlock as un } from './core.ts'; import { charge, dans, extrait } from './banque.ts'; import { joue, va } from './musique.ts'; import { cle, modele, PAQUETS } from '../content/worlds.ts';
const st = (n: number) => 2 ** (n / 12), t0 = () => A.ac!.currentTime;
/* un instrument par univers : boîte à musique, onde pure, clavecin, synthé, lames de bois */
const INST: Record<string, [number, [number, number, number][], number]> = { village: [1.7, [[440, 1, .5], [1760, .3, .16], [2637, .16, .07], [880, .2, .3]], 72], station: [2.4, [[440, 1, .9], [442.5, .6, .9], [880, .1, .4]], 60], manoir: [1.2, [[440, 1, .3], [880, .8, .24], [1320, .6, .18], [1760, .45, .12], [2640, .25, .07]], 84], cite: [1.1, [[440, 1, .22], [660, .4, .2], [1318, .5, .12], [441.5, .7, .24]], 96], brume: [1.1, [[440, 1, .16], [1740, .3, .05], [445, .3, .2]], 66], port: [1.8, [[440, 1, .55], [442, .7, .6], [880, .34, .4], [1320, .18, .24]], 58], cirque: [1, [[440, 1, .3], [880, .55, .26], [1320, .4, .2], [1760, .3, .16], [446, .5, .28]], 90] };
let inst = 'village', heart = 0, ronde = 0, chut = false;
const note = (n: number, g: number, when = 0, to?: AudioNode, k = inst) => play(render('i' + k, INST[k][0], (d, sr, m) => { tone(d, sr, m, INST[k][1]); if (k === 'brume' || k === 'manoir') noise(d, m, () => .5, .2, t => .25 * Math.exp(-t * 180)); }), g, { rate: st(n), rev: .7, at: t0() + when, to });
const low = (n: number, g: number, when = 0) => play(render('low', 3, (d, sr, m) => { tone(d, sr, m, [[55, 1, 1.1], [110, .4, .6], [165, .14, .3]]); }), g, { rate: st(n), rev: .4, at: t0() + when });
const bell = (g: number, r = 1, when = 0) => play(render('bell', 5, (d, sr, m) => tone(d, sr, m, [[110, .7, 1.8], [220, 1, 1.5], [264, .7, 1.1], [330, .4, .9], [440, .55, .8], [586, .3, .5], [880, .2, .3], [1174, .12, .15]])), g, { rate: r, rev: .9, at: t0() + when });
const wind = (g: number, d: number, r = 1, when = 0) => play(render('wind' + d, d, (b, _, n) => noise(b, n, t => .06 + .32 * Math.sin(Math.PI * Math.min(1, t * 1.2)) ** 2, .025, t => Math.sin(Math.PI * t) ** 1.4 * (.75 + .25 * Math.sin(t * 34)))), g, { rate: r, at: t0() + when, rev: .3 });
const thud = (g: number, r = 1, when = 0) => play(render('thud', .7, (d, sr, n) => { sweep(d, sr, n, t => 95 * Math.exp(-t * 3) + 34, t => Math.exp(-t * 7)); noise(d, n, () => .12, .02, t => .5 * Math.exp(-t * 30)); }), g, { rate: r, rev: .35, at: t0() + when });
const wood = (g: number, r = 1, when = 0) => play(render('wood', .25, (d, sr, n) => { tone(d, sr, n, [[210, 1, .04], [420, .6, .02], [900, .3, .01]]); noise(d, n, () => .4, .08, t => .6 * Math.exp(-t * 70)); }), g, { rate: r, rev: .25, at: t0() + when });
/** un son enregistré ; sans lui, le son calculé prend sa place */
const bete = (k: string, g: number, when = 0, sinon?: () => void) => { const at = t0() + when; void extrait('bruits', k).then(b => { if (!live()) return; if (b) play(b, g, { at, rev: .12 }); else sinon?.(); }); };
const hurleur = (w = .55) => play(render('hurle', 2.6, (d, sr, n) => { sweep(d, sr, n, t => 220 + 250 * Math.min(1, t * 4.5) - 240 * Math.max(0, t - .6) + 7 * Math.sin(t * 88), t => .5 * Math.sin(Math.PI * t) ** .6, 2); }), .34, { rev: 1, at: t0() + w });
export const sound = {
  unlock() { un(); }, set(on: boolean, vol: number, mus: number) { A.on = on; A.vol = vol; A.music = mus; if (A.ac) { A.out.gain.value = on ? vol : 0; A.mus.gain.value = mus; } },
  world(u: string) { if (INST[u]) { inst = u; va(u); } },
  /** 'nuit', 'jour', 'vote' ou '' */
  mood(m: string) { joue(A.music > 0 ? m : ''); },
  /** en pleine nuit, de loin en loin, une bête se fait entendre. Le hasard seul décide : rien ne dépend de ce que font les joueurs */
  veille(qui: '' | 'loups' | 'nuit') { clearTimeout(ronde); if (!qui) return; const f = () => { if (live() && !document.hidden) { const h = Math.random(); if (qui === 'loups' && h < .6) bete(h < .3 ? 'loin1' : 'loin2', .3); else if (h < .85) bete('hibou', .22); else wind(.16, 3); } ronde = window.setTimeout(f, 11000 + Math.random() * 14000); }; ronde = window.setTimeout(f, 12000 + Math.random() * 8000); },
  /** tout le monde a les yeux fermés : les touchers ne font plus aucun bruit, sinon on saurait qui est encore en vie */
  silence(on: boolean) { chut = on; }, get sourd() { return chut; },
  /** la nuit tombe sur un hurlement */
  hurle(g = .6, when = 0) { if (live()) bete('meute', g, when, () => hurleur(when)); }, gronde(g = .5) { if (live()) bete('gronde', g); }, repas(g = .8, when = 0) { if (live()) bete('repas', g, when); },
  /** la musique s'efface sous la voix */
  duck(on: boolean) { if (A.ac) A.mus.gain.setTargetAtTime(on ? A.music * .3 : A.music, t0(), .25); },
  tap() { if (live() && !chut) wood(.16, 1.6); }, pick() { if (live() && !chut) { note(12, .1); wood(.12, 2); } }, ok() { if (live() && !chut) { note(7, .1); note(12, .12, .09); } }, nope() { if (live() && !chut) { low(1, .3); } }, join() { if (live() && !chut) { note(12, .12); note(19, .1, .12); } },
  volets(open: boolean) { if (!live() || chut) return; play(render('grince', .42, (d, sr, n) => { sweep(d, sr, n, t => 260 + 190 * t + 26 * Math.sin(t * 70), t => Math.sin(Math.PI * t) * .35, 4); noise(d, n, () => .3, .1, t => .35 * Math.sin(Math.PI * t)); }), .1, { rate: open ? 1 : .8 }); wood(.3, open ? .8 : .65, open ? .03 : .2); },
  night(loups = false) { if (live()) { if (loups) this.hurle(.62, .2); [0, 3, 7, 14].forEach((n, i) => note(n - 12, .16, i * .22)); wind(.16, 3); } }, dawn() { if (live()) { [0, 4, 7, 11, 16].forEach((n, i) => note(n, .1, i * .16)); } },
  midnight(n = 3) { if (live()) for (let i = 0; i < n; i++) bell(.34, .75, i * 1.1); }, bell() { if (live()) { bell(.6, 1); bell(.5, 1, .8); } },
  gust() { if (live()) { wind(.7, 1.6, .9); wind(.45, 1.6, 1.3, .35); } }, out() { if (live()) { thud(.8, .8); low(-5, .5, .05); play(render('pfut', .5, (d, _, n) => noise(d, n, t => .5 * (1 - t), .1, t => Math.exp(-t * 6))), .3, { rev: .4 }); } },
  lantern(i: number) { if (live()) { note(-5 + Math.min(i, 14) * 2, .13); wind(.08, .7, 1.8); } }, land(i: number) { if (live()) thud(.3 + Math.min(i, 8) * .05, 1.2 + i * .06); },
  heart(on: boolean) { clearInterval(heart); if (on) { const f = () => { if (live()) { thud(.5, .75); thud(.32, .7, .22); } }; f(); heart = window.setInterval(f, 860); } },
  reveal(k: 'v' | 's' | 'n') { if (!live()) return; if (k === 's') { [0, 1, 6].forEach(n => low(n + 7, .35)); [12, 13, 18].forEach((n, i) => note(n, .12, i * .05)); } else if (k === 'n') [0, 4, 8, 12, 16, 20].forEach((n, i) => note(n, .12, i * .08)); else [0, 3, 7, 12].forEach((n, i) => note(n, .13, i * .1)); },
  thunder() { if (live()) play(render('ton', 3.5, (d, _, n) => noise(d, n, t => .07 * (1 - t) + .01, .003, t => (t < .03 ? t / .03 : Math.exp(-t * 3)) * (.7 + .3 * Math.sin(t * 50) * Math.sin(t * 17)))), .6, { at: t0() + .5 }); },
  /** un bruit par grand moment */
  choc(k: string) {
    if (!live()) return; const rale = (g: number, r: number, w: number) => play(render('rale', 1.3, (d, sr, n) => { for (let i = 0; i < n; i++) { const t = i / sr, e = Math.sin(Math.PI * Math.min(1, t / 1.3)) ** .7; d[i] += e * .55 * Math.sin(6.283 * (62 + 14 * Math.sin(t * 5)) * t + 2.2 * Math.sin(6.283 * 31 * t)) * (.6 + .4 * Math.sin(6.283 * 23 * t)); } noise(d, n, () => .12, .03, t => .3 * Math.sin(Math.PI * Math.min(1, t))); }), g, { rate: r, rev: .4, at: t0() + w });
    const pouf = (g: number, w: number, r = 1) => play(render('coup', .9, (d, sr, n) => { noise(d, n, t => .6 * Math.exp(-t * 6), .2, t => 1.2 * Math.exp(-t * 9)); sweep(d, sr, n, t => 130 * Math.exp(-t * 5) + 30, t => Math.exp(-t * 6)); }), g, { rate: r, rev: .8, at: t0() + w });
    if (k === 'gueule') { bete('repas', 1, 0, () => rale(.8, 1, 0)); wood(.9, .5, 1.1); pouf(.8, 1.1, .8); thud(1, .6, 1.12); [0, 1, 2, 3].forEach(i => wind(.3, .7, 3, 1.4 + i * .05)); } else if (k === 'pan') { wood(.5, 2.2, .4); wood(.5, 1.8, .55); pouf(1, .84); } else if (k === 'coeur') { thud(.6, .8, .3); thud(.4, .75, .5); thud(.6, .8, .8); wood(.8, .8, 1.14); [12, 8, 3, 0, -4].forEach((n, i) => note(n, .14, 1.2 + i * .16)); } else if (k === 'elu') [0, 4, 7, 12, 7, 12, 16].forEach((n, i) => note(n, .17, .2 + i * .11)); else if (k === 'vote') { wind(.3, .7, 1.6); wood(1, .5, .6); thud(1, .9, .62); } else if (k === 'rire') [12, 9, 12, 9, 14, 11, 14].forEach((n, i) => note(n, .14, .1 + i * .12)); else if (k === 'coq') { this.dawn(); bete('coq', .6, .35, () => [[7, 0], [12, .16], [16, .3], [14, .62]].forEach(([n, w]) => note(n + 5, .16, .5 + w))); }
    else if (k === 'hurle') this.hurle(1, .3); else if (k === 'cloche') this.bell(); else if (k === 'souffle') this.gust(); else if (k === 'nuit') { bell(.3, .75); wind(.14, 3); } else if (k === 'jour') this.dawn(); else if (k === 'geste') { note(7, .1, .3); note(14, .12, .5); }
  },
  tick() { if (live()) wood(.2, 2.4); }, win(v: boolean) { if (!live()) return; bell(.35, v ? 1 : .7); (v ? [0, 4, 7, 12, 16, 19, 24] : [0, 3, 6, 9, 12, 15]).forEach((n, i) => note(n, .16, .15 + i * .13)); },
};
export const haptic = { on: true, tap(p: number | number[]) { if (this.on && !chut) try { navigator.vibrate?.(p); } catch { /* */ } } };
/* ——— le conteur : des phrases enregistrées, livrées avec le jeu. La voix de l'appareil ne sert que si le fichier manque ——— */
let fr: SpeechSynthesisVoice | null = null; const syn = typeof speechSynthesis === 'undefined' ? null : speechSynthesis; const look = () => { const l = syn?.getVoices().filter(v => /^fr/i.test(v.lang)) || [], s = (v: SpeechSynthesisVoice) => +v.localService * 2 + +/premium|enhanced|améliorée|siri|audrey|aurélie|thomas|google/i.test(v.name) * 3 + +/fr.FR/i.test(v.lang); fr = l.sort((a, b) => s(b) - s(a))[0] || null; }; if (syn) { look(); syn.addEventListener?.('voiceschanged', look); }
let tour = 0, src: AudioBufferSourceNode | null = null; const ou = (t: string): [string, string] | null => { const k = cle(modele(t)), p = PAQUETS.find(p => dans(p, k)); return p ? [p, k] : null; };
const robot = (t: string): Promise<void> => new Promise(ok => { if (!syn || !fr) { ok(); return; } try { syn.cancel(); const u = new SpeechSynthesisUtterance(t.replace(/…/g, ', ')); u.voice = fr; u.lang = fr.lang; u.rate = .92; u.pitch = .8; u.volume = Math.min(1, A.vol + .2); u.onend = u.onerror = () => ok(); syn.speak(u); setTimeout(ok, 3000 + t.length * 120); } catch { ok(); } });
export const voice = {
  on: false,
  /** le conteur parle-t-il vraiment, là, maintenant ? */
  get parle() { return this.on && A.on; },
  /** va chercher les phrases de la partie avant d'en avoir besoin */
  prepare(p: string) { void charge('bruits'); if (this.on) void charge(p); },
  /** dit une phrase ; la promesse rend la main quand elle est finie */
  async say(t: string, apres = 0): Promise<void> {
    this.stop(); const moi = tour; if (!this.parle || !t || !A.ac) return; const x = ou(t), b = x && await extrait(...x); if (moi !== tour || !this.parle) return;
    sound.duck(true); try {
      if (!b) { await robot(t); return; } const ac = A.ac, s = ac.createBufferSource(), g = ac.createGain(), r = ac.createGain(); s.buffer = b; g.gain.value = 1.5; r.gain.value = .1; s.connect(g); g.connect(A.fx); g.connect(r); r.connect(A.wet); src = s;
      await new Promise<void>(ok => { const h = setTimeout(ok, (apres + b.duration) * 1000 + 700); s.onended = () => { clearTimeout(h); ok(); }; s.start(ac.currentTime + apres); });
    } finally { if (moi === tour) { src = null; sound.duck(false); } }
  },
  /** dit une phrase et attend qu'elle soit finie ; sans la voix, le temps de la lire */
  async tell(t: string): Promise<void> { const ms = 900 + t.length * 62, t0 = Date.now(); if (this.parle) await this.say(t); const fait = Date.now() - t0, w = fait > 500 ? 0 : ms - fait; if (w > 0) await new Promise(ok => setTimeout(ok, w)); },
  stop() { tour++; try { src?.stop(); } catch { /* déjà finie */ } src = null; try { syn?.cancel(); } catch { /* */ } if (A.ac) sound.duck(false); },
};
