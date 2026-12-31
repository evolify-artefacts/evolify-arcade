/* LABYRINTH — tout ce qui est gardé sur l'appareil : profils, réglages, partie en cours, historique. */
import type { Clock, Saved } from './engine/game.ts'; import { cleanRules, type Rules } from './engine/maze.ts'; import type { Look } from './scene/stage.ts'; import { testing } from './net/bus.ts'; import { TEX } from './scene/geo.ts'; import { CHARS, charName, COLORS, HATS } from './scene/chars.ts';
export interface Prof { id: string; name: string; ch: string; co: string; hat: string; /** matière */ tex?: string } export interface Player extends Prof { bot?: boolean }
export interface Cfg extends Omit<Rules, 'p' | 'x'> { /** secondes par joueur, 0 : sans horloge */ t: number; inc: number; /** qui commence */ f: 'sort' | 'moi' | 'autre'; /** barrières de plus : pour les autres si positif, pour soi si négatif */ av: number }
export interface Past { id: string; d: number; far: boolean; ps: Player[]; s: Saved; win: number; me: number }
export interface Resume { s: Saved; ps: Player[]; mode: 'solo' | 'passe'; me: string; sid: string; cfg?: Cfg }
export interface Data { profiles: Prof[]; me: string; look: Look; level: number; ambient: boolean; sound: boolean; vol: number; amb: number; haptic: boolean; mode: string; cfg: Cfg; /** les réglages gardés pour chaque mode */ perso: Record<string, Cfg>; v: number; solo: 2 | 3 | 4; table: string[]; skill: 0 | 1 | 2; flat: boolean; hints: boolean; steps: boolean; effects: boolean; twice: boolean; follow: boolean; face: boolean; hist: Past[]; resume: Resume | null; seen: boolean; learnt: boolean; far: boolean; /** le geste pour tourner a été montré */ tip: boolean }
/** la règle du jeu de base, telle quelle */
const BASE: Cfg = { n: 9, w: 10, k: 0, b: 0, r: false, t: 0, inc: 0, j: 0, z: false, f: 'sort', av: 0 };
/** le premier est le jeu de base ; les autres sont des ajouts */
export const MODES: { id: string; n: string; d: string; cfg: Cfg }[] = [
  { id: 'classique', n: 'Classique', d: 'Dix barrières chacun, rien d’autre.', cfg: BASE },
  { id: 'cles', n: 'Clés', d: 'Deux clés chacun pour faire pivoter une barrière.', cfg: { ...BASE, k: 2 } },
  { id: 'ponts', n: 'Passerelles', d: 'Une passerelle chacun pour enjamber une barrière.', cfg: { ...BASE, b: 1 } },
  { id: 'rouages', n: 'Rouages', d: 'Trois clés chacun, et quatre plaques du sol qui tournent.', cfg: { ...BASE, k: 3, r: true } },
  { id: 'eclair', n: 'Éclair', d: 'Petit plateau, six barrières, deux minutes chacun.', cfg: { ...BASE, n: 7, w: 6, t: 120, inc: 2 } },
];
export const modeOf = (id: string) => MODES.find(m => m.id === id) || MODES[0];
/** les règles d'un mode ont-elles été changées ? */
export const custom = (id: string, c: Cfg) => { const o = modeOf(id).cfg; return (Object.keys(o) as (keyof Cfg)[]).some(k => o[k] !== c[k]); };
/** à trois ou quatre, chacun a moins de barrières : le plateau ne se bouche pas */
export const share = (w: number, p: number) => p === 2 ? w : Math.max(w ? 1 : 0, Math.round(w * 2 / p));
/** `ids` : les joueurs dans l'ordre des places, `me` : celui qui règle la partie */
export const rulesFor = (c: Cfg, p: number, ids: string[] = [], me = ''): Rules => cleanRules({ n: c.n, p: p as 2, k: c.k, b: c.b, r: c.r, j: c.j, z: c.z, w: share(c.w, p), x: c.av ? ids.map(id => (id === me) === (c.av < 0) ? Math.abs(c.av) : 0) : [] });
/** l'ordre des places : le premier commence */
export const seated = (c: Cfg, l: Player[]): Player[] => { const k = c.f === 'moi' ? 0 : c.f === 'autre' ? 1 : Math.random() * l.length | 0; return [...l.slice(k), ...l.slice(0, k)]; };
export const clockFor = (c: Cfg): Clock | null => c.t ? { t: c.t * 1000, inc: c.inc * 1000 } : null;
export const cfgText = (c: Cfg) => [`plateau de ${c.n} cases`, `${c.w} barrière${c.w > 1 ? 's' : ''}`, c.k ? `${c.k} clé${c.k > 1 ? 's' : ''}` : '', c.b ? `${c.b} passerelle${c.b > 1 ? 's' : ''}` : '', c.r ? 'plaques tournantes' : '', c.t ? `${c.t / 60} min` : '', ['', 'sauts droits', 'sans saut'][c.j], c.z ? 'nulle après trois répétitions' : '', c.av ? `${Math.abs(c.av)} barrière${Math.abs(c.av) > 1 ? 's' : ''} de plus pour ${c.av < 0 ? 'l’hôte' : 'les autres'}` : ''].filter(Boolean).join(', ');
const pick = <T,>(l: T[]) => l[Math.random() * l.length | 0], qui = testing() ? '.' + (new URLSearchParams(location.search).get('qui') || '') : '', KEY = 'labyrinth.v1' + qui, uid = () => Math.random().toString(36).slice(2, 10), A = uid(); export const NET_KEY = 'labyrinth.partie' + qui;
const DEF: Data = { profiles: [{ id: A, name: '', ch: pick(CHARS).id, co: pick(COLORS.slice(0, 8)).id, hat: 'aucun' }], me: '', look: { world: 'jardin', thread: 'fil', victory: 'fil', wall: 'univers', tile: 'univers' }, level: 2, ambient: true, sound: true, vol: .8, amb: .5, haptic: true, mode: 'classique', cfg: { ...MODES[0].cfg }, perso: {}, v: 3, solo: 2, table: [], skill: 1, flat: false, hints: true, steps: true, effects: true, twice: false, follow: true, face: false, hist: [], resume: null, seen: false, learnt: false, far: false, tip: false };
export const okPlayer = (p: any, id?: string): Player => ({ id: String(id ?? p?.id ?? '').slice(0, 24), name: String(p?.name || '').trim().slice(0, 14) || charName(p?.ch), ch: (CHARS.find(c => c.id === p?.ch) || CHARS[0]).id, co: (COLORS.find(c => c.id === p?.co) || COLORS[0]).id, hat: (HATS.find(h => h.id === p?.hat) || HATS[0]).id, tex: TEX.some(t => t.p && t.id === p?.tex) ? p.tex : 'uni', ...(p?.bot ? { bot: true } : {}) });
/** deux coureurs n'ont jamais la même couleur */
const NEAR: Record<string, string> = { rouge: 'orange rose', orange: 'rouge jaune', jaune: 'orange', rose: 'rouge violet', violet: 'bleu rose', bleu: 'violet cyan', cyan: 'bleu menthe', menthe: 'cyan' };
export const dressed = (l: Player[]): Player[] => { const used = new Set<string>(), far = (id: string) => ![...used, ...l.filter(q => !q.bot).map(q => q.co)].some(u => u === id || NEAR[u]?.includes(id)); return l.map(p => { /* un robot évite aussi les couleurs trop proches */ const alt = p.bot && !far(p.co) ? COLORS.slice(0, 8).find(c => far(c.id))?.id : undefined, co = alt ? alt : used.has(p.co) ? COLORS.find(c => !used.has(c.id) && !l.some(q => q.co === c.id))?.id || COLORS.find(c => !used.has(c.id))!.id : p.co; used.add(co); return { ...p, co }; }); };
/** deux téléphones neufs peuvent tirer le même coureur : le dernier arrivé prend un numéro, et une couleur libre */
export const apart = (p: Player, l: Player[]): Player => { const low = (s: string) => s.trim().toLowerCase(), has = (s: string) => l.some(q => low(q.name) === low(s)), used = (id: string) => l.some(q => q.co === id); let name = p.name; for (let i = 2; has(name); i++) name = `${p.name.slice(0, 12).trim()} ${i}`; return { ...p, name, co: used(p.co) ? COLORS.find(c => !used(c.id))?.id || p.co : p.co }; };
export const BOTS: Player[] = [['Astérion', 'minotaure', 'violet', 'cuir'], ['Dédale', 'hibou', 'cyan'], ['Icare', 'pingouin', 'orange'], ['Pelote', 'escargot', 'rose', 'tricot'], ['Méandre', 'renard', 'jaune'], ['Bobine', 'robot', 'menthe', 'metal'], ['Ragnar', 'viking', 'bleu', 'cuir'], ['Moka', 'chat', 'jaune'], ['Braise', 'dragon', 'rouge', 'ecailles'], ['Encre', 'pieuvre', 'violet', 'pois'], ['Zed', 'alien', 'menthe'], ['Grimoire', 'sorciere', 'orange']].map(([name, ch, co, tex]) => ({ id: 'robot-' + ch, name, ch, co, hat: 'aucun', tex: tex || 'uni', bot: true }));
export const robots = (n: number, no: Player[] = []) => { const l = BOTS.filter(b => !no.some(p => p.id === b.id || p.ch === b.ch || p.name === b.name)); for (let i = l.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0; [l[i], l[j]] = [l[j], l[i]]; } return l.slice(0, n).map(b => ({ ...b })); };
let D: Data; const subs = new Set<() => void>(); let timer = 0, gone = false;
function load(): Data { let o: Partial<Data> = {}; try { o = JSON.parse(localStorage.getItem(KEY) || '{}'); } catch { /* première visite */ } D = { ...DEF, ...o, look: { ...DEF.look, ...o.look }, cfg: { ...DEF.cfg, ...o.cfg } }; /* le plateau se tourne vers celui qui joue, sauf en face à face */ if ((o.v || 0) < 3) { if (!D.face) D.follow = true; D.v = 3; } /* avant la version 2, Classique avait des clés : on repart de la vraie règle */ if (!((o.v || 0) >= 2)) { D.perso = {}; D.mode = MODES.some(m => m.id === o.mode) ? o.mode! : 'classique'; D.cfg = { ...modeOf(D.mode).cfg }; } if (!Array.isArray(D.profiles) || !D.profiles.length) D.profiles = DEF.profiles; if (!D.profiles.some(p => p.id === D.me)) D.me = D.profiles[0].id; if (!Array.isArray(D.hist)) D.hist = []; if (!Array.isArray(D.table)) D.table = []; if (D.resume && !D.resume.s?.r) D.resume = null; return D; }
const flush = () => { clearTimeout(timer); timer = 0; if (gone) return; try { localStorage.setItem(KEY, JSON.stringify(D)); } catch { /* stockage refusé : on joue quand même */ } };
export const store = {
  get d() { return D || load(); }, uid, flush,
  up(o: Partial<Data>) { Object.assign(D || load(), o); if (!timer) timer = window.setTimeout(flush, 200); subs.forEach(f => f()); },
  wipe() { gone = true; try { Object.keys(localStorage).filter(k => k.startsWith('labyrinth')).forEach(k => localStorage.removeItem(k)); sessionStorage.clear(); } catch { /* */ } location.reload(); },
  sub(f: () => void) { subs.add(f); return () => { subs.delete(f); }; },
  prof(id: string): Prof { return this.d.profiles.find(p => p.id === id) || this.d.profiles[0]; },
  setProf(id: string, o: Partial<Prof>) { this.up({ profiles: this.d.profiles.map(p => p.id === id ? { ...p, ...o } : p) }); },
};
if (typeof window !== 'undefined') { addEventListener('pagehide', flush); document.addEventListener('visibilitychange', () => { if (document.hidden && timer) flush(); }); }
export const nameOf = (p: { name: string; ch: string }) => p.name.trim() || charName(p.ch);
