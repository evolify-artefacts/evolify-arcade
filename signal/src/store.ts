/* SIGNAL — tout ce qui est gardé sur l'appareil : profils, réglages, partie en cours, historique. */
import { CLASSIC, okCfg, type Cfg, type State } from './engine/rules.ts'; import { AVATARS } from './content/avatars.ts'; import type { Look } from './scene/stage.ts'; import { testing } from './net/bus.ts';
export interface Prof { id: string; name: string; av: string }
export interface Past { id: string; d: number; rd: number; far: boolean; won: boolean; t: { f: number; s: number; ps: { name: string; av: string }[] }[] }
export interface Tally { kems: number; double: number; contre: number; faux: number; duels: number; best: number }
export interface Data { profiles: Prof[]; me: string; look: Look; level: number; ambient: boolean; sound: boolean; vol: number; haptic: boolean; mode: string; cfg: Cfg; solo: number; skill: 0 | 1 | 2; hist: Past[]; tally: Tally; resume: State | null; seen: boolean; taught: boolean; lu: boolean; left: boolean; hold: boolean; quick: boolean; hints: boolean; square: boolean; multi: boolean; /** version des règles gardées */ regles: number; victory: string }
const qui = testing() ? '.' + (new URLSearchParams(location.search).get('qui') || '') : '', KEY = 'signal.v1' + qui, uid = () => Math.random().toString(36).slice(2, 10), A = uid();
export const NET_KEY = 'signal.partie' + qui;
const DEF: Data = { profiles: [{ id: A, name: '', av: AVATARS[Math.random() * AVATARS.length | 0].id }], me: '', look: { family: 'pavillon', back: 'M', table: 'cobalt' }, level: 2, ambient: true, sound: true, vol: .7, haptic: true, mode: 'kems', cfg: { ...CLASSIC }, solo: 4, skill: 0, hist: [], tally: { kems: 0, double: 0, contre: 0, faux: 0, duels: 0, best: 0 }, resume: null, seen: false, taught: false, lu: false, left: false, hold: false, quick: false, hints: false, square: true, multi: false, regles: 2, victory: 'pavois' };
let D: Data; const subs = new Set<() => void>(); let timer = 0, gone = false;
function load(): Data { let o: Partial<Data> = {}; try { o = JSON.parse(localStorage.getItem(KEY) || '{}'); } catch { /* première visite */ } D = { ...DEF, ...o, look: { ...DEF.look, ...o.look }, cfg: okCfg(o.regles === 2 ? o.cfg : null), regles: 2, tally: { ...DEF.tally, ...o.tally } }; if (!Array.isArray(D.profiles) || !D.profiles.length) D.profiles = DEF.profiles; if (!D.profiles.some(p => p.id === D.me)) D.me = D.profiles[0].id; if (!MODES.some(m => m.id === D.mode)) D.mode = 'kems'; if (!Array.isArray(D.hist)) D.hist = []; if (![4, 6, 8].includes(D.solo)) D.solo = 4; return D; }
const flush = () => { clearTimeout(timer); timer = 0; if (gone) return; try { localStorage.setItem(KEY, JSON.stringify(D)); } catch { /* stockage refusé : on joue quand même */ } };
/** le nom affiché : sans nom choisi, celui du personnage */
export const named = (p: Prof): Prof => ({ ...p, name: p.name.trim() || AVATARS.find(a => a.id === p.av)?.n || 'Joueur' });
export const store = {
  get d() { return D || load(); }, uid, flush,
  up(o: Partial<Data>) { Object.assign(D || load(), o); if (!timer) timer = window.setTimeout(flush, 200); subs.forEach(f => f()); },
  wipe() { gone = true; try { Object.keys(localStorage).filter(k => k.startsWith('signal')).forEach(k => localStorage.removeItem(k)); sessionStorage.clear(); } catch { /* */ } location.reload(); },
  sub(f: () => void) { subs.add(f); return () => { subs.delete(f); }; },
  prof(id: string): Prof { return this.d.profiles.find(p => p.id === id) || this.d.profiles[0]; },
  setProf(id: string, o: Partial<Prof>) { this.up({ profiles: this.d.profiles.map(p => p.id === id ? { ...p, ...o } : p) }); },
};
if (typeof window !== 'undefined') { addEventListener('pagehide', flush); document.addEventListener('visibilitychange', () => { if (document.hidden && timer) flush(); }); }
/** le Kem's d'abord ; les autres modes ajoutent une seule chose par-dessus tes réglages */
export const MODES: { id: string; n: string; d: string; plus: Partial<Cfg> }[] = [
  { id: 'kems', n: 'Le Kem’s', d: '', plus: {} },
  { id: 'cadence', n: 'Cadence', d: 'La table change toutes les huit secondes, même si vous échangez encore.', plus: { beat: 8 } },
  { id: 'memoire', n: 'Mémoire', d: 'Une carte est brûlée et montrée avant chaque table. À vous de retenir ce qui est sorti.', plus: { burn: 'face' } },
  { id: 'brouillard', n: 'Brouillard', d: 'Personne ne voit qui a pris quoi. Il ne reste que les visages.', plus: { fog: true } },
];
/** les règles de la prochaine partie */
export const rules = (): Cfg => ({ ...store.d.cfg, ...MODES.find(m => m.id === store.d.mode)?.plus });
/** le jeu de base est-il resté tel quel ? */
export const pure = (c: Cfg) => JSON.stringify(okCfg(c)) === JSON.stringify(okCfg(null));
