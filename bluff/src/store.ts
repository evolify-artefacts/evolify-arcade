/* BLUFF — tout ce qui est gardé sur l'appareil : profils, réglages, partie en cours, historique. */
import { type Cfg, CLASSIC, norm, type Player, type State } from './engine/rules.ts'; import type { Decor } from './scene/stage.ts'; import { testing } from './net/bus.ts'; import { charName, type Look, okLook, rndLook } from './content/persos.ts';
export interface Prof extends Look { id: string; name: string }
export interface Past { id: string; d: number; rd: number; far: boolean; won: boolean; mode: string; r: (Look & { r: number; name: string })[] }
export interface Tally { games: number; wins: number; /** « Menteur ! » lancés, et justes */ doubt: number; caught: number; /** annonces contestées, et vraies */ held: number; held0: number; pile: number }
export interface Data { profiles: Prof[]; me: string; decor: Decor; level: number; ambient: boolean; sound: boolean; vol: number; music: number; haptic: boolean; mode: string; cfg: Cfg; /** règles gardées sous un nom */ mine: { id: string; n: string; cfg: Cfg }[]; solo: number; table: string[]; skill: 0 | 1 | 2; /** montrer mes dés dès qu'ils sont posés */ show: boolean; /** afficher les chances */ odds: boolean; /** secouer moi-même, ou lancer automatique */ quick: boolean; /** secouer le téléphone */ motion: boolean; hist: Past[]; tally: Tally; resume: { S: State; passe: boolean; me: string } | null; seen: boolean; learnt: boolean }
export interface Mode { id: string; n: string; d: string; cfg: Cfg }
/** le jeu de base, puis les modes que Bluff ajoute */
export const BASE: Mode = { id: 'classique', n: 'Perudo', d: 'Le jeu de base, sans rien changer. Cinq dés chacun, le dernier en jeu gagne.', cfg: CLASSIC };
export const MODES: Mode[] = [
  { id: 'pile', n: 'Pile', d: 'Crie « Pile ! » si l’annonce est exacte : tu récupères un dé.', cfg: { ...CLASSIC, calza: 1 } },
  { id: 'express', n: 'Express', d: 'Trois dés, vingt secondes par tour. On perd autant de dés que l’écart.', cfg: { ...CLASSIC, d: 3, loss: 1, pal: 0, clock: 20 } },
  { id: 'manches', n: 'Dix manches', d: 'Personne n’est éliminé. Celui qui perd le moins de dés gagne.', cfg: { ...CLASSIC, rounds: 10, pal: 0 } },
  { id: 'voix', n: 'À voix haute', d: 'Le téléphone ne sert que de gobelet. Vous annoncez entre vous.', cfg: { ...CLASSIC, oral: true, pal: 0 } },
];
const KEYS = Object.keys(CLASSIC) as (keyof Cfg)[]; export const same = (a: Cfg, b: Cfg) => KEYS.every(k => a[k] === b[k]);
export const modeName = (id: string) => [BASE, ...MODES].find(m => m.id === id)?.n || 'Perudo personnalisé'; export const modeOf = (c: Cfg) => [BASE, ...MODES].find(m => same(m.cfg, c))?.id || 'perso';
/** ce qui change par rapport au jeu de base, en clair */
export const changes = (c: Cfg): string[] => { const o = CLASSIC; return [c.d !== o.d ? `${c.d} dé${c.d > 1 ? 's' : ''} chacun` : '',!c.jok ? 'sans jokers' : c.jopen ? 'ouverture avec des jokers' : '', c.free ? 'valeur libre' : '', c.any ? '« Menteur ! » à tout moment' : '', ['', '« Pile ! »', '« Pile ! » à son tour'][c.calza], ['', 'perte selon l’écart', 'deux dés perdus'][c.loss], ['', 'chacun ouvre à son tour', 'le gagnant ouvre'][c.first], c.rounds || c.oral ? '' : ['sans palifico', '', 'palifico souple'][c.pal], c.rounds ? `${c.rounds} manches` : '', c.clock ? `${c.clock} s par tour` : '', c.oral ? 'à voix haute' : ''].filter(Boolean); };
export const cfgText = (c: Cfg) => { const m = modeOf(c); return m === 'classique' ? 'Perudo, règles d’origine' : m !== 'perso' ? modeName(m) : `Perudo personnalisé : ${changes(c).join(', ')}`; };
const qui = testing() ? '.' + (new URLSearchParams(location.search).get('qui') || '') : '', KEY = 'bluff.v1' + qui, uid = () => Math.random().toString(36).slice(2, 10).padEnd(8, 'x'), A = uid(); export const NET_KEY = 'bluff.partie' + qui;
const DEF: Data = { profiles: [{ id: A, name: '', ...rndLook() }], me: '', decor: { table: 'azur', mat: 'anneau', teinte: '', fete: 'des' }, level: 2, ambient: true, sound: true, vol: .8, music: .35, haptic: true, mode: 'classique', cfg: { ...CLASSIC }, mine: [], solo: 3, table: [], skill: 1, show: true, odds: false, quick: false, motion: false, hist: [], tally: { games: 0, wins: 0, doubt: 0, caught: 0, held: 0, held0: 0, pile: 0 }, resume: null, seen: false, learnt: false };
/** les habitués : chaque robot a son allure */
export const BOTS: Player[] = ([['Baron', 'baron', 'marine', 'bois', 'noyer'], ['Odette', 'odette', 'rose', 'tricot', 'gomme'], ['Matou', 'matou', 'moutarde', 'faience', 'corail'], ['Cornu', 'cornu', 'violet', 'cuir', 'lave'], ['Diva', 'diva', 'corail', 'faience', 'or'], ['Dodo', 'dodo', 'pin', 'tricot', 'ivoire'], ['Unœil', 'cyclope', 'turquoise', 'pierre', 'granit'], ['Zinzin', 'zinzin', 'creme', 'cuir', 'jade'], ['Bip', 'antenne', 'encre', 'metal', 'neon']] as const).map(([name, ch, co, ma, de]) => ({ id: 'robot-' + ch, name, ch, co, ma, de, bot: true }));
export const robots = (n: number, no: { id: string; ch: string; name?: string }[] = []) => { const l = BOTS.filter(b => !no.some(p => p.id === b.id || p.ch === b.ch || p.name?.trim().toLowerCase() === b.name.toLowerCase())); for (let i = l.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0; [l[i], l[j]] = [l[j], l[i]]; } return l.slice(0, n).map(b => ({ ...b })); };
let D: Data; const subs = new Set<() => void>(); let timer = 0, gone = false;
function load(): Data { let o: Partial<Data> = {}; try { o = JSON.parse(localStorage.getItem(KEY) || '{}'); } catch { /* première visite */ } D = { ...DEF, ...o, decor: { ...DEF.decor, ...o.decor }, cfg: norm(o.cfg), mine: (Array.isArray(o.mine) ? o.mine : []).map(m => ({ ...m, cfg: norm(m.cfg) })), tally: { ...DEF.tally, ...o.tally } }; if (!Array.isArray(D.profiles) || !D.profiles.length) D.profiles = DEF.profiles; D.profiles = D.profiles.map(p => ({ id: String(p.id), name: String(p.name || ''), ...okLook(p) })); if (!D.profiles.some(p => p.id === D.me)) D.me = D.profiles[0].id; if (!Array.isArray(D.hist)) D.hist = []; if (!Array.isArray(D.table)) D.table = []; if (D.resume && !D.resume.S?.hand) D.resume = null; if (D.resume) D.resume.S.cfg = norm(D.resume.S.cfg); D.mode = modeOf(D.cfg); return D; }
const flush = () => { clearTimeout(timer); timer = 0; if (gone) return; try { localStorage.setItem(KEY, JSON.stringify(D)); } catch { /* stockage refusé : on joue quand même */ } };
export const store = {
  get d() { return D || load(); }, uid, flush,
  up(o: Partial<Data>) { Object.assign(D || load(), o); if (!timer) timer = window.setTimeout(flush, 200); subs.forEach(f => f()); },
  wipe() { gone = true; try { Object.keys(localStorage).filter(k => k.startsWith('bluff')).forEach(k => localStorage.removeItem(k)); sessionStorage.clear(); } catch { /* */ } location.reload(); },
  sub(f: () => void) { subs.add(f); return () => { subs.delete(f); }; },
  prof(id: string): Prof { return this.d.profiles.find(p => p.id === id) || this.d.profiles[0]; },
  setProf(id: string, o: Partial<Prof>) { this.up({ profiles: this.d.profiles.map(p => p.id === id ? { ...p, ...o } : p) }); },
};
if (typeof window !== 'undefined') { addEventListener('pagehide', flush); document.addEventListener('visibilitychange', () => { if (document.hidden && timer) flush(); }); }
export const nameOf = (p: { name: string; ch: string }) => p.name.trim() || charName(p.ch);
