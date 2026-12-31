/* MOTS D'ESPIONS — ce qui est gardé sur l'appareil : profils, réglages, mots déjà sortis, listes maison, parties passées */
import { type Cfg, CLASSIC, type State } from './engine/rules.ts'; import { avName, okAv, rndAv } from './content/animaux.ts'; import { CATS, type Pack } from './content/mots.ts'; import { type Look, UNIVERS } from './scene/themes.ts'; import { testing } from './net/bus.ts';
export interface Prof { id: string; name: string; av: string }
export interface Past { id: string; d: number; win: number; why: string; far: boolean; me: number; tm: [number, number][]; turns: number }
export interface Data {
  prof: Prof; look: Look; level: number; ambient: boolean; sound: boolean; vol: number; music: number; haptic: boolean; /** mots écrits aussi à l'envers, pour un téléphone au milieu */ twice: boolean;
  cfg: Cfg; cats: string[]; packs: Pack[]; used: string[]; hist: Past[]; resume: { S: State } | null; seen: boolean; /** la démonstration a été vue */ demo: boolean; rules: { id: string; n: string; cfg: Cfg }[]; v: number;
}
const qui = testing() ? '.' + (new URLSearchParams(location.search).get('qui') || '') : '', KEY = 'consigne.v1' + qui, uid = () => Math.random().toString(36).slice(2, 10).padEnd(8, 'x');
export const NET_KEY = 'consigne.partie' + qui, ALL = CATS.map(c => c.id);
const DEF: Data = { prof: { id: uid(), name: '', av: rndAv() }, look: UNIVERS[0].l, level: 2, ambient: true, sound: true, vol: .8, music: .3, haptic: true, twice: false, cfg: { ...CLASSIC }, cats: ALL, packs: [], used: [], hist: [], resume: null, seen: false, demo: false, rules: [], v: 1 };
let D: Data; const subs = new Set<() => void>(); let timer = 0, gone = false;
function load(): Data {
  let o: Partial<Data> = {}; try { o = JSON.parse(localStorage.getItem(KEY) || '{}'); } catch { /* première visite */ } D = { ...DEF, ...o, look: { ...DEF.look, ...o.look }, cfg: { ...DEF.cfg, ...o.cfg }, prof: { ...DEF.prof, ...o.prof } };
  for (const k of ['cats', 'packs', 'used', 'hist', 'rules'] as const) if (!Array.isArray(D[k])) (D as any)[k] = DEF[k]; D.prof.av = okAv(D.prof.av); if (D.resume && !D.resume.S?.key) D.resume = null; if (!o.prof) { timer = window.setTimeout(flush, 200); } return D;
}
const flush = () => { clearTimeout(timer); timer = 0; if (gone) return; try { localStorage.setItem(KEY, JSON.stringify(D)); } catch { /* stockage refusé : on joue quand même */ } };
export const store = {
  get d() { return D || load(); }, uid, flush,
  up(o: Partial<Data>) { Object.assign(D || load(), o); if (!timer) timer = window.setTimeout(flush, 200); subs.forEach(f => f()); },
  wipe() { gone = true; try { Object.keys(localStorage).filter(k => k.startsWith('consigne')).forEach(k => localStorage.removeItem(k)); sessionStorage.clear(); } catch { /* */ } location.reload(); },
  sub(f: () => void) { subs.add(f); return () => { subs.delete(f); }; },
};
if (typeof window !== 'undefined') { addEventListener('pagehide', flush); document.addEventListener('visibilitychange', () => { if (document.hidden && timer) flush(); }); }
export const nameOf = (p: { name: string; av: string }) => p.name.trim() || avName(p.av);
export const MODES: { id: string; n: string; d: string; cfg: Cfg }[] = [
  { id: 'classique', n: 'Classique', d: 'Deux équipes, vingt-cinq mots. Les règles d’origine, sans rien d’ajouté.', cfg: CLASSIC },
  { id: 'contre', n: 'Surprises', d: 'Quatre mots neutres cachent une surprise, bonne ou mauvaise.', cfg: { ...CLASSIC, mode: 'contre', extra: true } },
  { id: 'trois', n: 'Trois équipes', d: 'Trois équipes, deux mouffettes. Qui en touche une sort, les autres continuent.', cfg: { ...CLASSIC, mode: 'trois', teams: 3, trap: 2 } },
  { id: 'train', n: 'Tous ensemble', d: 'Dès deux personnes. Une seule équipe, qui doit finir avant un adversaire imaginaire.', cfg: { ...CLASSIC, mode: 'train', solo: true } },
  { id: 'express', n: 'Express', d: 'Seize mots, une minute pour l’indice et une pour deviner.', cfg: { ...CLASSIC, mode: 'express', cols: 4, rows: 4, tc: 60, tg: 60 } },
  { id: 'panique', n: 'Quatre mouffettes', d: 'Quatre pièges, mais un mot neutre n’arrête plus le tour.', cfg: { ...CLASSIC, mode: 'panique', trap: 4, go: true } },
];
export const baseOf = (id: string) => MODES.find(m => m.id === id)?.cfg || store.d.rules.find(r => r.id === id)?.cfg || CLASSIC;
export const changes = (c: Cfg) => { const b = baseOf(c.mode); return (Object.keys(CLASSIC) as (keyof Cfg)[]).filter(k => k !== 'mode' && k !== 'tm' && JSON.stringify(c[k]) !== JSON.stringify(b[k])).length; };
export const modeName = (id: string) => MODES.find(m => m.id === id)?.n || store.d.rules.find(r => r.id === id)?.n || 'Sur mesure';
