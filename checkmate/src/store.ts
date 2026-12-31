/* CHECKMATE — tout ce qui est gardé sur l'appareil : profils, réglages, partie en cours, historique. */
import type { Saved, Why } from './engine/game.ts'; import type { Side } from './engine/chess.ts'; import type { Mode, Opt } from './engine/modes.ts'; import type { Look } from './scene/stage.ts';
export interface Prof { id: string; name: string; av: string }
export interface Past { id: string; d: number; w: Prof; b: Prof; s: Saved; win: Side | 0; why: Why; far?: boolean }
export interface Resume { s: Saved; w: Prof; b: Prof; free?: boolean }
export interface Data {
  profiles: Prof[]; me: string; vs: string; look: Look; level: number; ambient: boolean; plat: boolean; orient: 'fixe' | 'tour' | 'face'; coords: boolean; hints: boolean; lastMove: boolean; confirm: boolean; victory: string; sound: boolean; vol: number; haptic: boolean; notation: 'fr' | 'en';
  cad: string; custom: { w: number; b: number; inc: number }; mode: Mode; odds: { p: number; who: 'moi' | 'autre' }; undo: boolean; touch: boolean; autoq: boolean; mine: { id: string; look: Look; img: string }[]; white: 'alea' | 'moi' | 'autre'; hist: Past[]; resume: Resume | null; done: string[]; seen: boolean; ver: number;
}
const KEY = 'checkmate.v1', uid = () => Math.random().toString(36).slice(2, 10);
const DEF: Data = { profiles: [{ id: uid(), name: 'Joueur 1', av: 'licorne' }, { id: uid(), name: 'Joueur 2', av: 'fusee' }], me: '', vs: '', look: { form: 'tournoi', matter: 'craie', board: 'terre', decor: 'horizon' }, level: 2, ambient: true, plat: false, orient: 'tour', coords: true, hints: true, lastMove: true, confirm: false, victory: 'confettis', sound: true, vol: .7, haptic: true, notation: 'fr', cad: 'sans', custom: { w: 10, b: 10, inc: 5 }, mode: 'classique', odds: { p: 0, who: 'moi' }, undo: true, touch: false, autoq: false, mine: [], white: 'alea', hist: [], resume: null, done: [], seen: false, ver: 2 };
let D: Data; const subs = new Set<() => void>(); let timer = 0;
function load(): Data { let o: Partial<Data> = {}; try { o = JSON.parse(localStorage.getItem(KEY) || '{}'); } catch { /* première visite */ } if (o.me && !o.ver) { /* réglages de la première version : le plateau tourne et les coups s'animent, sauf choix contraire fait depuis */ if (o.orient === 'fixe') o.orient = 'tour'; if (o.level === 1) o.level = 2; o.ver = 2; } D = { ...DEF, ...o, look: { ...DEF.look, ...o.look }, custom: { ...DEF.custom, ...o.custom } }; if (!Array.isArray(D.profiles) || D.profiles.length < 2) D.profiles = DEF.profiles; if (!D.profiles.some(p => p.id === D.me)) D.me = D.profiles[0].id; if (!D.profiles.some(p => p.id === D.vs) || D.vs === D.me) D.vs = D.profiles.find(p => p.id !== D.me)!.id; if (!Array.isArray(D.hist)) D.hist = []; return D; }
const flush = () => { clearTimeout(timer); timer = 0; try { localStorage.setItem(KEY, JSON.stringify(D)); } catch { /* stockage refusé : on joue quand même */ } };
export const store = {
  get d() { return D || load(); }, uid,
  up(o: Partial<Data>) { Object.assign(D || load(), o); if (!timer) timer = window.setTimeout(flush, 200); subs.forEach(f => f()); }, flush,
  sub(f: () => void) { subs.add(f); return () => { subs.delete(f); }; },
  prof(id: string) { return this.d.profiles.find(p => p.id === id) || this.d.profiles[0]; },
  setProf(id: string, o: Partial<Prof>) { this.up({ profiles: this.d.profiles.map(p => p.id === id ? { ...p, ...o } : p) }); },
};
if (typeof window !== 'undefined') { addEventListener('pagehide', flush); document.addEventListener('visibilitychange', () => { if (document.hidden && timer) flush(); }); }
/** règles choisies pour la prochaine partie ; me = camp du joueur de cet appareil */
export const optOf = (d: Data, me: 1 | -1): Opt => ({ ...(d.mode !== 'classique' ? { mode: d.mode } : {}), ...(d.odds.p ? { odds: { p: d.odds.p, c: (d.odds.who === 'moi' ? me : -me) as 1 | -1 } } : {}), ...(d.undo ? {} : { undo: false }) });
export const CAD: { id: string; n: string; g: string; b: number; i: number }[] = [
  { id: 'sans', n: 'Sans horloge', g: '', b: 0, i: 0 }, { id: '1+0', n: '1 min', g: 'Bullet', b: 60, i: 0 }, { id: '2+1', n: '2 + 1', g: 'Bullet', b: 120, i: 1 }, { id: '3+2', n: '3 + 2', g: 'Blitz', b: 180, i: 2 }, { id: '5+0', n: '5 min', g: 'Blitz', b: 300, i: 0 }, { id: '10+0', n: '10 min', g: 'Rapide', b: 600, i: 0 }, { id: '15+10', n: '15 + 10', g: 'Rapide', b: 900, i: 10 }, { id: 'perso', n: 'Au choix', g: '', b: 0, i: 0 },
];
export function clockOf(d: Data) { if (d.cad === 'sans') return null; if (d.cad === 'perso') return { base: [d.custom.w * 60000, d.custom.b * 60000] as [number, number], inc: d.custom.inc * 1000 }; const c = CAD.find(x => x.id === d.cad) || CAD[4]; return { base: [c.b * 1000, c.b * 1000] as [number, number], inc: c.i * 1000 }; }
