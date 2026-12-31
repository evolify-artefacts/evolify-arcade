/* LOWKEY — tout ce qui est gardé sur l'appareil : profils, réglages, partie en cours, historique. */
import { CLASSIC, type Cfg, type State } from './engine/rules.ts'; import type { Look } from './scene/stage.ts';
export interface Prof { id: string; name: string; av: string }
export interface Seat { id: string; bot?: boolean }
export interface Past { id: string; d: number; r: { name: string; av: string; s: number }[]; rd: number; far?: boolean }
export interface Data { profiles: Prof[]; me: string; seats: Seat[]; look: Look; level: number; ambient: boolean; follow: boolean; hints: boolean; confirm: boolean; victory: string; sound: boolean; vol: number; haptic: boolean; mode: string; custom: boolean; cfg: Cfg; hist: Past[]; resume: State | null; seen: boolean; taught: boolean }
const KEY = 'lowkey.v1', uid = () => Math.random().toString(36).slice(2, 10), A = uid(), B = uid();
const DEF: Data = { profiles: [{ id: A, name: 'Joueur 1', av: 'sieste' }, { id: B, name: 'Joueur 2', av: 'fantome' }], me: '', seats: [], look: { family: 'maree', back: 'dormeur', table: 'guimauve' }, level: 2, ambient: true, follow: true, hints: true, confirm: false, victory: 'cascade', sound: true, vol: .7, haptic: true, mode: 'classique', custom: false, cfg: { ...CLASSIC }, hist: [], resume: null, seen: false, taught: false };
let D: Data; const subs = new Set<() => void>(); let timer = 0;
function load(): Data { let o: Partial<Data> = {}; try { o = JSON.parse(localStorage.getItem(KEY) || '{}'); } catch { /* première visite */ } D = { ...DEF, ...o, look: { ...DEF.look, ...o.look }, cfg: { ...DEF.cfg, ...o.cfg } }; if (!MODES.some(m => m.id === D.mode)) D.mode = 'classique'; D.cfg = D.custom ? { ...CLASSIC, ...D.cfg } : { ...MODES.find(m => m.id === D.mode)!.cfg }; /* parties gardées avant le mode de base : elles finissent avec leurs règles d'origine */ if (D.resume?.cfg && D.resume.cfg.out === undefined) D.resume.cfg = { ...CLASSIC, ...D.resume.cfg, out: 'crd', call: true, low: true }; if (!Array.isArray(D.profiles) || !D.profiles.length) D.profiles = DEF.profiles; if (!D.profiles.some(p => p.id === D.me)) D.me = D.profiles[0].id; D.seats = (Array.isArray(D.seats) ? D.seats : []).filter(s => s?.bot || D.profiles.some(p => p.id === s?.id)).slice(0, 8); if (D.seats.length < 2) D.seats = D.profiles.length > 1 ? D.profiles.slice(0, 2).map(p => ({ id: p.id })) : [{ id: D.me }, { id: 'bot-citron', bot: true }]; if (!Array.isArray(D.hist)) D.hist = []; return D; }
let gone = false; const flush = () => { clearTimeout(timer); timer = 0; if (gone) return; try { localStorage.setItem(KEY, JSON.stringify(D)); } catch { /* stockage refusé : on joue quand même */ } };
export const store = {
  get d() { return D || load(); }, uid, flush,
  up(o: Partial<Data>) { Object.assign(D || load(), o); if (!timer) timer = window.setTimeout(flush, 200); subs.forEach(f => f()); },
  wipe() { gone = true; try { Object.keys(localStorage).filter(k => k.startsWith('lowkey')).forEach(k => localStorage.removeItem(k)); } catch { /* */ } location.reload(); },
  sub(f: () => void) { subs.add(f); return () => { subs.delete(f); }; },
  prof(id: string): Prof { return this.d.profiles.find(p => p.id === id) || this.d.profiles[0]; },
  setProf(id: string, o: Partial<Prof>) { this.up({ profiles: this.d.profiles.map(p => p.id === id ? { ...p, ...o } : p) }); },
};
if (typeof window !== 'undefined') { addEventListener('pagehide', flush); document.addEventListener('visibilitychange', () => { if (document.hidden && timer) flush(); }); }
export const MODES: { id: string; n: string; d: string; cfg: Cfg }[] = [
  { id: 'classique', n: 'Classique', d: 'Les règles de base, sans rien de modifié. Trois pareilles dans une colonne, elle disparaît.', cfg: CLASSIC },
  { id: 'lowkey', n: 'Lowkey', d: 'Lignes et diagonales partent aussi, et tu peux annoncer que tu as le moins.', cfg: { ...CLASSIC, out: 'crd', call: true, low: true, target: 80 } },
  { id: 'rapide', n: 'Rapide', d: 'Trois manches et on compte.', cfg: { ...CLASSIC, target: 0, rounds: 3 } },
  { id: 'petite', n: 'Petite grille', d: 'Neuf cartes chacun, jusqu’à 60 points.', cfg: { ...CLASSIC, cols: 3, target: 60 } },
  { id: 'suites', n: 'Suites', d: 'Trois valeurs qui se suivent dans une colonne, comme 4 5 6, partent aussi.', cfg: { ...CLASSIC, suites: true } },
  { id: 'memoire', n: 'Mémoire', d: 'Tes cartes se recachent après chaque tour. À toi de t’en souvenir.', cfg: { ...CLASSIC, memory: true } },
];
