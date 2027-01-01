/* OVERLIMIT — tout ce qui est gardé sur l'appareil : profils, réglages, partie en cours, historique. */
import { CLASSIC, type Cfg, ORIGINE, type State } from './engine/rules.ts'; import { BAD, DROP, DUO, FOUR, GIFT, GOLD, HALF, LUCK, MINUS, MORE, RING, SHIELD, STEAL, SWAP, TWIN, xset, ZERO } from './engine/base.ts'; import type { Look } from './scene/stage.ts'; import { testing } from './net/bus.ts'; import { AVATARS } from './content/avatars.ts';
export interface Prof { id: string; name: string; av: string }
export interface Past { id: string; d: number; rd: number; far: boolean; won: boolean; r: { s: number; name: string; av: string }[] }
export interface Tally { rounds: number; /** manches mises à l'abri */ safe: number; /** meilleur score d'une manche */ best: number }
export interface Resume { S: State; passe: boolean; me: string }
export interface Data { profiles: Prof[]; me: string; look: Look; level: number; ambient: boolean; sound: boolean; vol: number; haptic: boolean; mode: string; cfg: Cfg; solo: number; table: string[]; skill: 0 | 1 | 2; music: number; kit: string; hist: Past[]; tally: Tally; resume: Resume | null; seen: boolean; taught: boolean; /** règles que l'on a gardées */ mine: { id: string; n: string; cfg: Cfg }[]; /** 2 : depuis que le jeu de base est le choix d'office */ v: number; victory: string }
const qui = testing() ? '.' + (new URLSearchParams(location.search).get('qui') || '') : '', KEY = 'overlimit.v1' + qui, uid = () => Math.random().toString(36).slice(2, 10), A = uid();
export const NET_KEY = 'overlimit.partie' + qui;
const DEF: Data = { profiles: [{ id: A, name: '', av: AVATARS[Math.random() * AVATARS.length | 0].id }], me: '', look: { cards: 'onde', back: 'cible', wall: 'scene', ground: 'ondes' }, level: 2, ambient: true, sound: true, vol: .8, music: .6, kit: 'sono', haptic: true, mode: 'base', cfg: { ...ORIGINE }, solo: 4, table: [], skill: 1, hist: [], tally: { rounds: 0, safe: 0, best: 0 }, resume: null, seen: false, taught: false, mine: [], v: 2, victory: 'confettis' };
let D: Data; const subs = new Set<() => void>(); let timer = 0, gone = false;
function load(): Data { let o: Partial<Data> = {}; try { o = JSON.parse(localStorage.getItem(KEY) || '{}'); } catch { /* première visite */ } D = { ...DEF, ...o, look: { ...DEF.look, ...o.look }, cfg: { ...DEF.cfg, ...o.cfg }, tally: { ...DEF.tally, ...o.tally } }; if (o.cfg && o.v !== 2) { D.v = 2; D.mode = 'base'; D.cfg = { ...ORIGINE }; D.taught = false; } if (!Array.isArray(D.mine)) D.mine = []; if (!Array.isArray(D.profiles) || !D.profiles.length) D.profiles = DEF.profiles; if (!D.profiles.some(p => p.id === D.me)) D.me = D.profiles[0].id; if (!Array.isArray(D.hist)) D.hist = []; if (!(D.solo >= 2 && D.solo <= 8)) D.solo = 4; if (!Array.isArray(D.table)) D.table = []; if (D.resume && !D.resume.S?.racks) D.resume = null; return D; }
const flush = () => { clearTimeout(timer); timer = 0; if (gone) return; try { localStorage.setItem(KEY, JSON.stringify(D)); } catch { /* stockage refusé : on joue quand même */ } };
export const store = {
  get d() { return D || load(); }, uid, flush,
  up(o: Partial<Data>) { Object.assign(D || load(), o); if (!timer) timer = window.setTimeout(flush, 200); subs.forEach(f => f()); },
  wipe() { gone = true; try { Object.keys(localStorage).filter(k => k.startsWith('overlimit')).forEach(k => localStorage.removeItem(k)); sessionStorage.clear(); } catch { /* */ } location.reload(); },
  sub(f: () => void) { subs.add(f); return () => { subs.delete(f); }; },
  prof(id: string): Prof { return this.d.profiles.find(p => p.id === id) || this.d.profiles[0]; },
  setProf(id: string, o: Partial<Prof>) { this.up({ profiles: this.d.profiles.map(p => p.id === id ? { ...p, ...o } : p) }); },
};
if (typeof window !== 'undefined') { addEventListener('pagehide', flush); document.addEventListener('visibilitychange', () => { if (document.hidden && timer) flush(); }); }
/** sans prénom, on porte le nom de son animal */
export const nameOf = (p: { name: string; av: string }) => p.name.trim() || AVATARS.find(a => a.id === p.av)?.n || 'Joueur';
/** le jeu de base, règles d'origine */
export const BASE = { id: 'base', n: 'Jeu de base', d: 'Réunis sept numéros différents sans tirer de double. Premier à 200 points.', cfg: ORIGINE };
export const isOrigine = (c: Cfg) => (Object.keys(ORIGINE) as (keyof Cfg)[]).every(k => c[k] === ORIGINE[k]);
/** des points de départ pour régler le jeu de base */
export const IDEES: { n: string; o: Partial<Cfg> }[] = [{ n: 'Partie courte', o: { goal: 100 } }, { n: 'Sans effets', o: { stop: 0, three: 0, life: 0 } }, { n: 'Chaos', o: { stop: 6, three: 6, life: 5 } }, { n: 'Sans filet', o: { life: 0, blind: true, nomem: true } }, { n: 'Cagnotte', o: { pot: true, prime: 25 } }];
/** les coups bas : le même jeu, avec des cartes à jouer contre les autres. 108 cartes : treize 13, douze 12… un 1, un 0 */
const XB = xset('', [[ZERO, 1], [BAD, 1], [LUCK, 1], [MINUS, 1], [HALF, 1], [MORE, 2], [SWAP, 2], [STEAL, 2], [DROP, 2], [FOUR, 2]]);
const SALE: Cfg = { ...ORIGINE, top: 13, mods: false, stop: 0, three: 0, life: 0, x: XB };
export const COUPS: { id: string; n: string; d: string; cfg: Cfg }[] = [
  { id: 'coups', n: 'Coups bas', d: 'Vole, échange, donne des moins. Un 7 porte malheur, un 13 porte chance.', cfg: SALE },
  { id: 'bazar', n: 'Grand bazar', d: 'Les coups bas, plus nos cartes : Manège, Duo, Cadeau piégé, Blindage, 1 en or, 5 double.', cfg: { ...SALE, mods: true, stop: 2, life: 2, x: xset(XB, [[TWIN, 1], [GOLD, 1], [GIFT, 2], [RING, 2], [DUO, 2], [SHIELD, 2]]) } },
  { id: 'brutal', n: 'Sans pitié', d: 'Les coups bas, et les scores peuvent passer sous zéro, même pour ceux qui ont sauté.', cfg: { ...SALE, brut: true } },
];
/** nos modes : un autre jeu, avec les cinq voies et le multiplicateur */
export const MODES: { id: string; n: string; d: string; cfg: Cfg }[] = [
  { id: 'classique', n: 'Mur de son', d: 'Deux cartes d’un même instrument multiplient ton score, une troisième fait tout sauter. 500 points.', cfg: CLASSIC },
  { id: 'express', n: 'Express', d: 'Tout le monde choisit en même temps, en huit secondes. 300 points.', cfg: { ...CLASSIC, goal: 300, sync: true, clock: 8 } },
  { id: 'tension', n: 'Haute tension', d: 'Pas de fusible, danger caché, et le multiplicateur monte deux fois plus vite. 800 points.', cfg: { ...CLASSIC, goal: 800, fuse: false, blind: true, steep: true } },
  { id: 'tournoi', n: 'Tournoi', d: 'À chaque manche, le plus petit total sort. Dès trois joueurs.', cfg: { ...CLASSIC, cup: true } },
  { id: 'atouts', n: 'Atouts', d: 'Trois coups spéciaux par personne, une seule fois chacun dans la partie.', cfg: { ...CLASSIC, tools: true } },
];
/** le mode en une ligne, pour ceux qui rejoignent */
export const cfgText = (c: Cfg) => c.base ? [c.x ? COUPS.find(m => m.cfg.x === c.x && m.cfg.brut === c.brut)?.n || 'avec des coups bas' : 'jeu de base', c.cup ? 'tournoi, un départ par manche' : c.rounds ? `${c.rounds} manches` : `premier à ${c.goal} points`, c.need !== 7 ? `${c.need} numéros à réunir` : '', c.prime !== 15 ? c.prime ? `prime de ${c.prime}` : 'sans prime' : '', c.top !== 12 && !c.x ? `numéros jusqu’à ${c.top}` : '', c.mods || c.x ? '' : 'sans cartes bonus', ...([['stop', 'Stop'], ['three', 'Trois cartes'], ['life', 'Seconde chance']] as const).map(([k, n]) => c[k] !== 3 && !c.x ? c[k] ? `${n} ×${c[k]}` : `sans ${n}` : ''), c.decks > 1 ? 'deux paquets' : '', c.fresh ? 'remélangé à chaque manche' : '', c.clock ? `${c.clock} secondes pour choisir` : '', c.blind ? 'danger caché' : '', c.nomem ? 'cartes sorties cachées' : '', c.pot ? 'avec cagnotte' : '', c.brut && COUPS.every(m => m.cfg.x !== c.x || !m.cfg.brut) ? 'scores sous zéro' : ''].filter(Boolean).join(', ') : [c.cup ? 'tournoi, un départ par manche' : `premier à ${c.goal} points`, c.sync ? 'tous en même temps' : '', c.clock ? `${c.clock} secondes pour choisir` : '', c.fuse ? '' : 'sans fusible', c.blind ? 'danger caché' : '', c.steep ? 'multiplicateur double' : '', c.tools ? 'avec atouts' : ''].filter(Boolean).join(', ');
