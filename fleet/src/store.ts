/* FLEET — tout ce qui est gardé sur l'appareil : profils, réglages, partie en cours, historique. */
import type { Saved } from './engine/battle.ts'; import { CLASSIC, cleanRules, type Rules, type Side } from './engine/rules.ts'; import { MODES } from './content/modes.ts'; import type { Level } from './engine/bot.ts'; import type { Camo } from './content/camo.ts'; import { heroOf } from './content/crew.ts'; import type { Look } from './scene/stage.ts';
/** personnage et teint */
export interface Face { a: number; s: number }
export interface Prof { id: string; name: string; c: Camo; f: Face }
export interface Past { id: string; d: number; p: [Prof, Prof]; s: Saved; f: [string, string]; win: Side; why: Why; n: [number, number] }
export type Why = 'coule' | 'abandon';
export interface Resume { mode: 'solo' | 'passe'; s: Saved; f: [string, string]; p: [Prof, Prof]; lv: Level; sc: [number, number] }
export interface Data {
  profiles: Prof[]; me: string; vs: string; look: Look; level: number; ambient: boolean; flat: boolean; direct: boolean; labels: boolean; sound: boolean; vol: number; amb: number; haptic: boolean;
  rules: Rules; /** mode choisi */ mode: string; /** règles retouchées, mode par mode */ mine: Record<string, Rules>; first: 'alea' | 'moi' | 'autre'; lv: Level; hist: Past[]; resume: Resume | null; seen: boolean; knows: boolean;
}
const KEY = 'fleet.v1', uid = () => Math.random().toString(36).slice(2, 10);
const DEF = (): Data => ({ profiles: [{ id: uid(), name: 'Joueur 1', c: { m: 'dazzle', g: 'razzle' }, f: { a: 0, s: 1 } }, { id: uid(), name: 'Joueur 2', c: { m: 'chevrons', g: 'corail' }, f: { a: 2, s: 0 } }], me: '', vs: '', look: { world: 'marine', fete: 'feux' }, level: 2, ambient: true, flat: false, direct: false, labels: true, sound: true, vol: .7, amb: .5, haptic: true, rules: { ...CLASSIC }, mode: 'base', mine: {}, first: 'alea', lv: 2, hist: [], resume: null, seen: false, knows: false });
let D: Data; const subs = new Set<() => void>(); let timer = 0;
function load(): Data { let o: Partial<Data> = {}; try { o = JSON.parse(localStorage.getItem(KEY) || '{}'); } catch { /* première visite */ } const d = DEF(); D = { ...d, ...o, look: { ...d.look, ...o.look }, rules: { ...d.rules, ...o.rules } }; if (!Array.isArray(D.profiles) || D.profiles.length < 2) D.profiles = d.profiles; if (!D.profiles.some(p => p.id === D.me)) D.me = D.profiles[0].id; if (!D.profiles.some(p => p.id === D.vs) || D.vs === D.me) D.vs = D.profiles.find(p => p.id !== D.me)!.id; if (!Array.isArray(D.hist)) D.hist = []; const face = (p: Prof) => { p.f = heroOf(p.f); }; D.profiles.forEach(face); D.hist.forEach(h => { h.p.forEach(face); h.s.r = cleanRules(h.s.r); }); if (D.resume) { D.resume.p.forEach(face); D.resume.s.r = cleanRules(D.resume.s.r); } D.rules = cleanRules(D.rules); if (!MODES.some(m => m.id === D.mode)) { D.mode = 'base'; D.rules = { ...CLASSIC }; } if (!D.mine || typeof D.mine !== 'object') D.mine = {}; return D; }
const flush = () => { clearTimeout(timer); timer = 0; try { localStorage.setItem(KEY, JSON.stringify(D)); } catch { /* stockage refusé : on joue quand même */ } };
export const store = {
  get d() { return D || load(); }, uid,
  up(o: Partial<Data>) { Object.assign(D || load(), o); if (!timer) timer = window.setTimeout(flush, 200); subs.forEach(f => f()); }, flush,
  sub(f: () => void) { subs.add(f); return () => { subs.delete(f); }; },
  prof(id: string) { return this.d.profiles.find(p => p.id === id) || this.d.profiles[0]; },
  setProf(id: string, o: Partial<Prof>) { this.up({ profiles: this.d.profiles.map(p => p.id === id ? { ...p, ...o } : p) }); },
};
if (typeof window !== 'undefined') { addEventListener('pagehide', flush); document.addEventListener('visibilitychange', () => { if (document.hidden && timer) flush(); }); }
