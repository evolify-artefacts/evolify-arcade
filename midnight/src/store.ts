/* MIDNIGHT — ce qui est gardé sur l'appareil : profils, réglages, parties passées */
import { type Camp, type Cfg, CLASSIC, type Role, type State, type Winner } from './engine/rules.ts'; import { LOUP } from './engine/loup.ts'; import { okAv } from './engine/wire.ts'; import { avName, rndAv } from './content/shadows.ts'; import { testing } from './net/bus.ts';
export interface Prof { id: string; name: string; av: string }
export interface Past { id: string; d: number; n: number; nights: number; win: Winner; uni: string; mode: string; /** Loup-Garou */ b?: 1; me?: { r: Role; won: boolean }; ps: { name: string; av: string; r: Role; pts: number }[] }
export interface Tally { games: number; wins: number; s: number; sw: number; flair: number }
export interface Data {
  profiles: Prof[]; me: string; table: string[]; uni: string; /** matière du décor */ mat: string; level: number; ambient: boolean; sound: boolean; vol: number; music: number; voice: boolean; haptic: boolean; /** ouvrir les volets d'un toucher, sans maintenir */ easy: boolean;
  mode: string; cfg: Cfg; /** un seul téléphone, la nuit : posé au centre avec la voix, ou de main en main ; '' : selon la voix de l'appareil */ nuit: '' | 'centre' | 'main'; v: number; /** un seul téléphone : vote à main levée ou en secret */ poll: 'main' | 'secret'; hist: Past[]; tally: Tally; resume: { S: State } | null; seen: boolean;
}
const qui = testing() ? '.' + (new URLSearchParams(location.search).get('qui') || '') : '', KEY = 'midnight.v1' + qui, uid = () => Math.random().toString(36).slice(2, 10).padEnd(8, 'x'), A = uid();
export const NET_KEY = 'midnight.partie' + qui;
const DEF: Data = { profiles: [{ id: A, name: '', av: rndAv() }], me: '', table: [], uni: 'village', mat: 'papier', level: 2, ambient: true, sound: true, vol: .8, music: .45, voice: true, haptic: true, easy: false, mode: 'loup', cfg: { ...LOUP }, nuit: '', v: 2, poll: 'main', hist: [], tally: { games: 0, wins: 0, s: 0, sw: 0, flair: 0 }, resume: null, seen: false };
let D: Data; const subs = new Set<() => void>(); let timer = 0, gone = false;
function load(): Data {
  let o: Partial<Data> = {}; try { o = JSON.parse(localStorage.getItem(KEY) || '{}'); } catch { /* première visite */ } /* version 1 : le jeu de base devient le Loup-Garou */ if ((o.v || 1) < 2) { delete o.mode; delete o.cfg; o.v = 2; } D = { ...DEF, ...o, cfg: { ...CLASSIC, ...(o.cfg || DEF.cfg) }, tally: { ...DEF.tally, ...o.tally } };
  for (const k of ['table', 'hist'] as const) if (!Array.isArray(D[k])) (D as any)[k] = DEF[k]; if (!Array.isArray(D.profiles) || !D.profiles.length) D.profiles = DEF.profiles; D.profiles.forEach(p => p.av = okAv(p.av)); if (!D.profiles.some(p => p.id === D.me)) D.me = D.profiles[0].id; if (D.resume && !D.resume.S?.roles) D.resume = null; return D;
}
const flush = () => { clearTimeout(timer); timer = 0; if (gone) return; try { localStorage.setItem(KEY, JSON.stringify(D)); } catch { /* stockage refusé : on joue quand même */ } };
export const store = {
  get d() { return D || load(); }, uid, flush,
  up(o: Partial<Data>) { Object.assign(D || load(), o); if (!timer) timer = window.setTimeout(flush, 200); subs.forEach(f => f()); },
  wipe() { gone = true; try { Object.keys(localStorage).filter(k => k.startsWith('midnight')).forEach(k => localStorage.removeItem(k)); sessionStorage.clear(); } catch { /* */ } location.reload(); },
  sub(f: () => void) { subs.add(f); return () => { subs.delete(f); }; },
  prof(id: string): Prof { return this.d.profiles.find(p => p.id === id) || this.d.profiles[0]; },
  setProf(id: string, o: Partial<Prof>) { this.up({ profiles: this.d.profiles.map(p => p.id === id ? { ...p, ...o } : p) }); },
};
if (typeof window !== 'undefined') { addEventListener('pagehide', flush); document.addEventListener('visibilitychange', () => { if (document.hidden && timer) flush(); }); }
/** sans prénom, on porte le nom de sa coiffe */
export const nameOf = (p: { name: string; av: string }) => p.name.trim() || avName(p.av).slice(0, 12);
export const MODES: { id: string; n: string; d: string; cfg: Cfg }[] = [
  { id: 'loup', n: 'Loup-Garou', d: 'Le jeu d’origine et ses règles. Chaque carte se choisit, extensions comprises.', cfg: LOUP },
  { id: 'classique', n: 'Midnight', d: 'Nos sept rôles, dont le Fumiste et le Papillon. Chacun agit chaque nuit.', cfg: CLASSIC },
  { id: 'blanche', n: 'Nuit blanche', d: 'Dix minutes, dès quatre. Chacun fait un rêve, dont certains sont faux. Un débat, un seul vote.', cfg: { ...CLASSIC, mode: 'blanche', one: true, clock: 300 } },
  { id: 'brouillard', n: 'Brouillard', d: 'Quand une lampe s’éteint, personne ne sait qui elle éclairait. La composition reste secrète.', cfg: { ...CLASSIC, mode: 'brouillard', show: false } },
  { id: 'ephemeride', n: 'Éphéméride', d: 'Chaque nuit a sa lune, annoncée la veille : rousse, noire, double, voilée…', cfg: { ...CLASSIC, mode: 'ephemeride', moons: true } },
];
export const modeName = (id: string) => MODES.find(m => m.id === id)?.n || 'Sur mesure';
export const won = (r: Camp, win: Winner, moth: boolean) => r === 'n' ? moth : r === win;
