/* BAC — ce qui est gardé sur l'appareil : profils, réglages, feuille, colonnes maison, parties passées */
import { type Cfg, CLASSIC, type State } from './engine/rules.ts'; import { avName, okAv, rndAv } from './content/avatars.ts'; import { BASE, FAMILLES } from './content/colonnes.ts'; import type { Melange } from './content/tirage.ts'; import { type Look, UNIVERS } from './scene/themes.ts'; import { testing } from './net/bus.ts';
export interface Prof { id: string; name: string; av: string }
export interface Past { id: string; d: number; rd: number; far: boolean; won: boolean; r: { s: number; name: string; av: string }[] }
export interface Tally { rounds: number; wins: number; words: number; seuls: number; stops: number }
export interface Data {
  profiles: Prof[]; me: string; table: string[]; look: Look; level: number; sound: boolean; vol: number; music: number; haptic: boolean; victory: string;
  mode: string; cfg: Cfg; /** la feuille choisie à la main */ cols: string[]; mel: Melange; vues: string[]; feuilles: { id: string; n: string; c: string[] }[];
  /** entraînement : nombre de pigeons, force */ bots: number; force: number; /** colonnes variées contre les pigeons, au lieu des six classiques */ melange: boolean; hist: Past[]; tally: Tally; resume: { S: State } | null; seen: boolean; rules: { id: string; n: string; cfg: Cfg; mel: Melange }[]; v: number;
}
const qui = testing() ? '.' + (new URLSearchParams(location.search).get('qui') || '') : '', KEY = 'bac.v1' + qui, uid = () => Math.random().toString(36).slice(2, 10).padEnd(8, 'x'), A = uid();
export const NET_KEY = 'bac.partie' + qui, DRAFT_KEY = 'bac.brouillon' + qui, FAMS = FAMILLES.filter(f => f.g < 2).map(f => f.id);
const MEL: Melange = { fam: FAMS, mix: 2, own: [] };
const DEF: Data = { profiles: [{ id: A, name: '', av: rndAv() }], me: '', table: [], look: UNIVERS[0].l, level: 2, sound: true, vol: .8, music: .35, haptic: true, victory: 'lettres', mode: 'classique', cfg: { ...CLASSIC }, cols: BASE, mel: MEL, vues: [], feuilles: [], bots: 2, force: 1, melange: false, hist: [], tally: { rounds: 0, wins: 0, words: 0, seuls: 0, stops: 0 }, resume: null, seen: false, rules: [], v: 1 };
let D: Data; const subs = new Set<() => void>(); let timer = 0, gone = false;
function load(): Data {
  let o: Partial<Data> = {}; try { o = JSON.parse(localStorage.getItem(KEY) || '{}'); } catch { /* première visite */ } D = { ...DEF, ...o, look: { ...DEF.look, ...o.look }, cfg: { ...DEF.cfg, ...o.cfg }, tally: { ...DEF.tally, ...o.tally }, mel: { ...DEF.mel, ...o.mel } };
  for (const k of ['table', 'cols', 'vues', 'feuilles', 'hist', 'rules'] as const) if (!Array.isArray(D[k])) (D as any)[k] = DEF[k]; if (!Array.isArray(D.profiles) || !D.profiles.length) D.profiles = DEF.profiles; D.profiles.forEach(p => p.av = okAv(p.av)); if (!D.profiles.some(p => p.id === D.me)) D.me = D.profiles[0].id; if (D.resume && !D.resume.S?.words) D.resume = null; return D;
}
const flush = () => { clearTimeout(timer); timer = 0; if (gone) return; try { localStorage.setItem(KEY, JSON.stringify(D)); } catch { /* stockage refusé : on joue quand même */ } };
export const store = {
  get d() { return D || load(); }, uid, flush,
  up(o: Partial<Data>) { Object.assign(D || load(), o); if (!timer) timer = window.setTimeout(flush, 200); subs.forEach(f => f()); },
  wipe() { gone = true; try { Object.keys(localStorage).filter(k => k.startsWith('bac')).forEach(k => localStorage.removeItem(k)); sessionStorage.clear(); } catch { /* */ } location.reload(); },
  sub(f: () => void) { subs.add(f); return () => { subs.delete(f); }; },
  prof(id: string): Prof { return this.d.profiles.find(p => p.id === id) || this.d.profiles[0]; },
  setProf(id: string, o: Partial<Prof>) { this.up({ profiles: this.d.profiles.map(p => p.id === id ? { ...p, ...o } : p) }); },
};
if (typeof window !== 'undefined') { addEventListener('pagehide', flush); document.addEventListener('visibilitychange', () => { if (document.hidden && timer) flush(); }); }
export const nameOf = (p: { name: string; av: string }) => p.name.trim() || avName(p.av);
export interface Mode { id: string; i?: string; n: string; d: string; cfg: Cfg; mel?: Partial<Melange> }
export const MODES: Mode[] = [
  { id: 'classique', i: 'stylo', n: 'Classique', d: 'Le vrai petit bac, sans rien d’ajouté. Tout se personnalise.', cfg: CLASSIC },
  { id: 'express', i: 'eclair', n: 'Express', d: 'Une seule colonne, quinze secondes, douze manches. Ça part tout seul.', cfg: { ...CLASSIC, mode: 'express', nb: 1, src: 'hasard', change: true, timer: 15, stop: false, draw: 1, rounds: 12 }, mel: { mix: 2 } },
  { id: 'coeurs', i: 'coeur', n: 'Coup de cœur', d: 'Que des colonnes drôles. Chacun donne un cœur par colonne, et un cœur vaut 10 points.', cfg: { ...CLASSIC, mode: 'coeurs', nb: 5, src: 'hasard', change: true, timer: 120, stop: false, love: 10, rounds: 4 }, mel: { mix: 1 } },
  { id: 'bannie', i: 'interdit', n: 'Lettre bannie', d: 'Une lettre pour commencer, une autre interdite partout dans le mot.', cfg: { ...CLASSIC, mode: 'bannie', nb: 5, ban: true, timer: 120, grace: 10 } },
  { id: 'colis', i: 'cadeau', n: 'Pochette surprise', d: 'Nouvelles colonnes à chaque manche. L’une d’elles vaut triple, mais laquelle ?', cfg: { ...CLASSIC, mode: 'colis', nb: 7, src: 'hasard', change: true, gold: true, grace: 10, pts: [20, 10, 5, 10], risk: true }, mel: { mix: 2 } },
];
export const baseOf = (id: string) => MODES.find(m => m.id === id)?.cfg || store.d.rules.find(r => r.id === id)?.cfg || CLASSIC;
export const changes = (c: Cfg) => { const b = baseOf(c.mode); return (Object.keys(CLASSIC) as (keyof Cfg)[]).filter(k => !['mode', 'src', 'nb'].includes(k) && JSON.stringify(c[k]) !== JSON.stringify(b[k])).length; };
export const modeName = (id: string) => MODES.find(m => m.id === id)?.n || store.d.rules.find(r => r.id === id)?.n || 'Sur mesure';
