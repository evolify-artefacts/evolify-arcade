/* INCOGNITO — ce qui est gardé sur l'appareil : profils, réglages, mots déjà sortis, listes maison, parties passées */
import { type Cfg, CLASSIC, type State } from './engine/rules.ts'; import { avName, okAv, rndAv } from './content/avatars.ts'; import { CATS, type Level, type Pack } from './content/mots.ts'; import { type Look, UNIVERS } from './scene/themes.ts'; import { testing } from './net/bus.ts';
export interface Prof { id: string; name: string; av: string }
export interface Past { id: string; d: number; rd: number; far: boolean; won: boolean; r: { s: number; name: string; av: string }[] }
export interface Tally { rounds: number; wins: number; inc: number; incw: number; flair: number }
export interface Data {
  profiles: Prof[]; me: string; table: string[]; look: Look; level: number; ambient: boolean; sound: boolean; vol: number; music: number; haptic: boolean; /** montrer le mot d'un toucher, sans maintenir */ easy: boolean; victory: string;
  mode: string; cfg: Cfg; cats: string[]; lv: Level[]; packs: Pack[]; used: string[]; /** un seul téléphone : vote à main levée ou en secret */ poll: 'main' | 'secret'; hist: Past[]; tally: Tally; enq: number[]; resume: { S: State } | null; seen: boolean; /** modes enregistrés par la personne */ rules: { id: string; n: string; cfg: Cfg }[]; v: number;
}
const qui = testing() ? '.' + (new URLSearchParams(location.search).get('qui') || '') : '', KEY = 'incognito.v1' + qui, uid = () => Math.random().toString(36).slice(2, 10).padEnd(8, 'x'), A = uid();
export const NET_KEY = 'incognito.partie2' + qui, ALL = CATS.map(c => c.id);
const DEF: Data = { profiles: [{ id: A, name: '', av: rndAv() }], me: '', table: [], look: UNIVERS[0].l, level: 2, ambient: true, sound: true, vol: .8, music: .35, haptic: true, easy: false, victory: 'chapeaux', mode: 'classique', cfg: { ...CLASSIC }, cats: ALL, lv: ['facile', 'intermediaire'], packs: [], used: [], poll: 'main', hist: [], tally: { rounds: 0, wins: 0, inc: 0, incw: 0, flair: 0 }, enq: [], resume: null, seen: false, rules: [], v: 2 };
let D: Data; const subs = new Set<() => void>(); let timer = 0, gone = false;
function load(): Data {
  let o: Partial<Data> = {}; try { o = JSON.parse(localStorage.getItem(KEY) || '{}'); } catch { /* première visite */ } /* avant la version 2, le Classique contenait des ajouts : on repart des règles d'origine */ if (o.v !== 2) o = { ...o, v: 2, mode: 'classique', cfg: { ...CLASSIC }, resume: null, rules: [] }; D = { ...DEF, ...o, look: { ...DEF.look, ...o.look }, cfg: { ...DEF.cfg, ...o.cfg }, tally: { ...DEF.tally, ...o.tally } };
  for (const k of ['table', 'cats', 'lv', 'packs', 'used', 'hist', 'enq', 'rules'] as const) if (!Array.isArray(D[k])) (D as any)[k] = DEF[k]; if (!Array.isArray(D.profiles) || !D.profiles.length) D.profiles = DEF.profiles; D.profiles.forEach(p => p.av = okAv(p.av)); if (!D.profiles.some(p => p.id === D.me)) D.me = D.profiles[0].id; if (D.resume && !D.resume.S?.pairs) D.resume = null; return D;
}
const flush = () => { clearTimeout(timer); timer = 0; if (gone) return; try { localStorage.setItem(KEY, JSON.stringify(D)); } catch { /* stockage refusé : on joue quand même */ } };
export const store = {
  get d() { return D || load(); }, uid, flush,
  up(o: Partial<Data>) { Object.assign(D || load(), o); if (!timer) timer = window.setTimeout(flush, 200); subs.forEach(f => f()); },
  wipe() { gone = true; try { Object.keys(localStorage).filter(k => k.startsWith('incognito')).forEach(k => localStorage.removeItem(k)); sessionStorage.clear(); } catch { /* */ } location.reload(); },
  sub(f: () => void) { subs.add(f); return () => { subs.delete(f); }; },
  prof(id: string): Prof { return this.d.profiles.find(p => p.id === id) || this.d.profiles[0]; },
  setProf(id: string, o: Partial<Prof>) { this.up({ profiles: this.d.profiles.map(p => p.id === id ? { ...p, ...o } : p) }); },
};
if (typeof window !== 'undefined') { addEventListener('pagehide', flush); document.addEventListener('visibilitychange', () => { if (document.hidden && timer) flush(); }); }
/** sans prénom, on porte le nom de son objet */
export const nameOf = (p: { name: string; av: string }) => p.name.trim() || avName(p.av);
export const MODES: { id: string; n: string; d: string; cfg: Cfg }[] = [
  { id: 'classique', n: 'Classique', d: 'Le jeu d’origine, sans rien d’ajouté. Tout se personnalise.', cfg: CLASSIC },
  { id: 'regards', n: 'Faux-semblants', d: 'Les regards se voient, un témoin sait quelque chose, des missions circulent et le fantôme a un indice.', cfg: { ...CLASSIC, mode: 'regards', look: true, tem: true, mis: true, hint: true, flr: 1, first: false } },
  { id: 'express', n: 'Express', d: 'Un seul tour, un seul vote. Pas de deuxième chance.', cfg: { ...CLASSIC, mode: 'express', quick: true, rounds: 5 } },
  { id: 'volte', n: 'Volte-face', d: 'Après chaque départ, tout le monde change de mot. Les camps, eux, ne bougent pas.', cfg: { ...CLASSIC, mode: 'volte', shift: true } },
  { id: 'paranoia', n: 'Paranoïa', d: 'Combien d’infiltrés ? Peut-être aucun. On peut voter « Personne », à ses risques.', cfg: { ...CLASSIC, mode: 'paranoia', doubt: true, fan: 0 } },
];
/** les réglages d'où part un mode, et ce qui en diffère */
export const baseOf = (id: string) => MODES.find(m => m.id === id)?.cfg || store.d.rules.find(r => r.id === id)?.cfg || CLASSIC;
export const changes = (c: Cfg) => { const b = baseOf(c.mode); return (Object.keys(CLASSIC) as (keyof Cfg)[]).filter(k => k !== 'mode' && JSON.stringify(c[k]) !== JSON.stringify(b[k])).length; };
export const modeName = (id: string) => MODES.find(m => m.id === id)?.n || store.d.rules.find(r => r.id === id)?.n || 'Sur mesure';
