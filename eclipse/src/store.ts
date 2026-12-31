/* ECLIPSE — tout ce qui est gardé sur l'appareil : profils, réglages, partie en cours, historique. */
import type { Clock, Saved, Why } from './engine/game.ts'; import { CLASSIC, type Rules, type Side } from './engine/reversi.ts'; import type { Level } from './engine/bot.ts'; import type { Snd } from './audio/sound.ts'; import { modeRules } from './content/modes.ts'; import type { Look } from './scene/places.ts';
export interface Prof { id: string; name: string; av: string }
/** a = la nuit, b = le jour */
export interface Past { id: string; d: number; a: Prof; b: Prof; s: Saved; win: Side | 0; why: Why; n: [number, number] }
export interface Resume { s: Saved; a: Prof; b: Prof; bot?: Level }
export interface Data {
  profiles: Prof[]; me: string; vs: string; look: Look; level: number; ambient: boolean; flat: boolean; face: boolean; hints: boolean; counts: boolean; lastMove: boolean; preview: boolean; twice: boolean; notes: boolean; victory: string; sound: boolean; vol: number; haptic: boolean;
  /** « classique », un de nos modes, ou « perso » (alors rules sert) */ mode: string; tilt: number; hint: number; coord: number; disc: number; pace: number; snd: 'auto' | Snd; styles: { id: string; look: Look; img: string }[];
  rules: Rules; cad: string; custom: { a: number; b: number; inc: number }; first: 'alea' | 'moi' | 'autre'; bot: Level; hist: Past[]; resume: Resume | null; seen: boolean; learnt: boolean;
}
const KEY = 'eclipse.v1', uid = () => Math.random().toString(36).slice(2, 10);
const DEF: Data = { profiles: [{ id: uid(), name: 'Joueur 1', av: 'saturne' }, { id: uid(), name: 'Joueur 2', av: 'terre' }], me: '', vs: '', look: { pair: 'astres', board: 'lune', sky: 'totalite', flip: 'vague' }, level: 2, ambient: true, flat: false, face: false, hints: true, counts: false, lastMove: true, preview: true, twice: false, notes: false, victory: 'couronne', sound: true, vol: .7, haptic: true, mode: 'classique', tilt: 42, hint: 0, coord: 1, disc: 1, pace: 1, snd: 'auto', styles: [], rules: { ...CLASSIC }, cad: 'sans', custom: { a: 5, b: 5, inc: 3 }, first: 'alea', bot: 2, hist: [], resume: null, seen: false, learnt: false };
let D: Data; const subs = new Set<() => void>(); let timer = 0;
function load(): Data { let o: Partial<Data> = {}; try { o = JSON.parse(localStorage.getItem(KEY) || '{}'); } catch { /* première visite */ } D = { ...DEF, ...o, look: { ...DEF.look, ...o.look }, custom: { ...DEF.custom, ...o.custom }, rules: { ...DEF.rules, ...o.rules } }; if (!Array.isArray(D.profiles) || D.profiles.length < 2) D.profiles = DEF.profiles; if (!D.profiles.some(p => p.id === D.me)) D.me = D.profiles[0].id; if (!D.profiles.some(p => p.id === D.vs) || D.vs === D.me) D.vs = D.profiles.find(p => p.id !== D.me)!.id; if (!Array.isArray(D.hist)) D.hist = []; return D; }
const flush = () => { clearTimeout(timer); timer = 0; try { localStorage.setItem(KEY, JSON.stringify(D)); } catch { /* stockage refusé : on joue quand même */ } };
export const store = {
  get d() { return D || load(); }, uid,
  up(o: Partial<Data>) { Object.assign(D || load(), o); if (!timer) timer = window.setTimeout(flush, 200); subs.forEach(f => f()); }, flush,
  sub(f: () => void) { subs.add(f); return () => { subs.delete(f); }; },
  prof(id: string) { return this.d.profiles.find(p => p.id === id) || this.d.profiles[0]; },
  setProf(id: string, o: Partial<Prof>) { this.up({ profiles: this.d.profiles.map(p => p.id === id ? { ...p, ...o } : p) }); },
};
if (typeof window !== 'undefined') { addEventListener('pagehide', flush); document.addEventListener('visibilitychange', () => { if (document.hidden && timer) flush(); }); }
export const rulesOf = (d: Data): Rules => modeRules(d.mode, d.rules);
export const CAD: { id: string; n: string; g: string; b: number; i: number }[] = [{ id: 'sans', n: 'Sans', g: 'horloge', b: 0, i: 0 }, { id: '1', n: '1 min', g: 'Éclair', b: 60, i: 0 }, { id: '3', n: '3 min', g: 'Blitz', b: 180, i: 0 }, { id: '5', n: '5 min', g: 'Posée', b: 300, i: 0 }, { id: 'perso', n: 'Réglable', g: 'Au choix', b: 0, i: 0 }];
export function clockOf(d: Data): Clock | null { if (d.cad === 'perso') return { base: [d.custom.a * 60000, d.custom.b * 60000], inc: d.custom.inc * 1000 }; const c = CAD.find(x => x.id === d.cad); return c?.b ? { base: [c.b * 1000, c.b * 1000], inc: c.i * 1000 } : null; }
