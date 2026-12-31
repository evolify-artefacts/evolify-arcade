/* SHÉRIF — tout ce qui est gardé sur l'appareil : profils, réglages, partie en cours, historique. */
import { type Cfg, CLASSIC, norm, type Player, type State } from './engine/rules.ts'; import type { Decor } from './scene/stage.ts'; import { testing } from './net/bus.ts'; import { persoName, type Look, okLook, rndLook } from './content/persos.ts';
export interface Prof extends Look { id: string; name: string }
export interface Past { id: string; d: number; rd: number; far: boolean; won: boolean; mode: string; r: (Look & { r: number; name: string })[] }
export interface Tally { games: number; wins: number; /** paris relevés, et réussis */ dares: number; made: number; /** joueurs touchés par ma balle */ shots: number; /** fois où j'ai été touché */ ouch: number }
export interface Data { profiles: Prof[]; me: string; decor: Decor; level: number; ambient: boolean; sound: boolean; vol: number; music: number; haptic: boolean; mode: string; cfg: Cfg; /** règles gardées sous un nom */ mine: { id: string; n: string; cfg: Cfg }[]; solo: number; table: string[]; skill: 0 | 1 | 2; /** ma main reste visible */ show: boolean; hist: Past[]; tally: Tally; resume: { S: State; passe: boolean; me: string } | null; seen: boolean; learnt: boolean }
export interface Mode { id: string; n: string; d: string; cfg: Cfg }
/** le jeu de base, puis les modes que Shérif ajoute */
export const BASE: Mode = { id: 'classique', n: 'Classique', d: 'Le jeu de base, sans rien changer. Trois chapeaux, une balle, deux étoiles pour devenir shérif. De trois à six.', cfg: CLASSIC };
export const MODES: Mode[] = [
  { id: 'dore', n: 'Chapeau d’or', d: 'Un de tes trois chapeaux devient un chapeau d’or. Retourné, il compte pour deux.', cfg: { ...CLASSIC, dore: true } },
  { id: 'longue', n: 'Longue-vue', d: 'Une fois par partie, tu regardes en secret le jeton du dessus chez quelqu’un.', cfg: { ...CLASSIC, spy: true } },
  { id: 'equipes', n: 'Par équipes', d: 'Deux équipes, les étoiles s’additionnent : il en faut trois. À quatre ou six.', cfg: { ...CLASSIC, teams: true, stars: 3 } },
  { id: 'grande', n: 'Grande table', d: 'Les mêmes règles à deux, sept ou huit. Le jeu d’origine se joue de trois à six.', cfg: { ...CLASSIC, grand: true } },
  { id: 'express', n: 'Express', d: 'Une seule étoile suffit, vingt secondes par tour.', cfg: { ...CLASSIC, stars: 1, clock: 20 } },
];
const KEYS = Object.keys(CLASSIC) as (keyof Cfg)[]; export const same = (a: Cfg, b: Cfg) => KEYS.every(k => a[k] === b[k]);
export const modeName = (id: string) => [BASE, ...MODES].find(m => m.id === id)?.n || 'Règles maison'; export const modeOf = (c: Cfg) => [BASE, ...MODES].find(m => same(m.cfg, c))?.id || 'perso';
/** ce qui change par rapport au jeu de base, en clair */
export const changes = (c: Cfg): string[] => { const o = CLASSIC; return [c.stars !== o.stars ? `${c.stars} étoile${c.stars > 1 ? 's' : ''} pour gagner` : '', c.chap !== o.chap ? `${c.chap} chapeaux chacun` : '', c.balle !== o.balle ? 'deux balles chacun' : '', ['', 'le hasard retire le jeton', 'on choisit toujours ce qu’on perd'][c.loss], c.self ? 'sa propre balle retire au hasard' : '', c.last ? 'chapeau de secours' : '', ['', 'chacun commence à son tour', 'le hasard dit qui commence'][c.first], c.safe ? 'personne n’est éliminé' : '', !c.see ? 'on ne revoit pas ses jetons' : '', c.show ? 'tout se retourne à la fin' : '', c.clock ? `${c.clock} s par tour` : '', c.dore ? 'chapeau d’or' : '', c.spy ? 'longue-vue' : '', c.teams ? 'par équipes' : '', c.grand ? 'de 2 à 8 autour de la table' : ''].filter(Boolean); };
export const cfgText = (c: Cfg) => { const m = modeOf(c); return m === 'classique' ? 'Règles d’origine' : m !== 'perso' ? modeName(m) : `Règles maison : ${changes(c).join(', ')}`; };
const qui = testing() ? '.' + (new URLSearchParams(location.search).get('qui') || '') : '', KEY = 'sherif.v1' + qui, uid = () => Math.random().toString(36).slice(2, 10).padEnd(8, 'x'), A = uid(); export const NET_KEY = 'sherif.partie' + qui;
const DEF: Data = { profiles: [{ id: A, name: '', ...rndLook() }], me: '', decor: { lieu: 'rue', nappe: 'feutre', teinte: '', fete: 'etoiles' }, level: 2, ambient: true, sound: true, vol: .8, music: .35, haptic: true, mode: 'classique', cfg: { ...CLASSIC }, mine: [], solo: 3, table: [], skill: 1, show: true, hist: [], tally: { games: 0, wins: 0, dares: 0, made: 0, shots: 0, ouch: 0 }, resume: null, seen: false, learnt: false };
/** les habitués : chaque robot a son allure */
export const BOTS: Player[] = ([['Gaston', 'chercheur', 'cuivre', 'pot', 'filon', 'dynamite'], ['Colette', 'cowgirl', 'turquoise', 'blanc', 'couverture', 'laiton'], ['Marcel', 'barman', 'ecarlate', 'melon', 'noyer', 'bouchon'], ['Zoé', 'joueuse', 'prune', 'plumes', 'soleil', 'argent'], ['Barbe', 'vaquero', 'moutarde', 'sombrero', 'bandana', 'boulet'], ['Olga', 'veuve', 'charbon', 'haut', 'dollar', 'argent'], ['Titus', 'cactus', 'rose', 'sombrero', 'cactus', 'tarte'], ['Hector', 'vautour', 'charbon', 'haut', 'serpent', 'laiton'], ['Nina', 'maitresse', 'olive', 'paille', 'corde', 'tarte'], ['Rosalie', 'docteur', 'os', 'melon', 'fer', 'bouchon'], ['Rocky', 'coyote', 'indigo', 'cheminot', 'cuir', 'dynamite']] as const).map(([name, an, co, ac, al, gu]) => ({ id: 'robot-' + an, name, an, co, ac, al, gu, bot: true }));
export const robots = (n: number, no: { id: string; an: string; name?: string }[] = []) => { const l = BOTS.filter(b => !no.some(p => p.id === b.id || p.an === b.an || p.name?.trim().toLowerCase() === b.name.toLowerCase())); for (let i = l.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0; [l[i], l[j]] = [l[j], l[i]]; } return l.slice(0, n).map(b => ({ ...b })); };
let D: Data; const subs = new Set<() => void>(); let timer = 0, gone = false;
function load(): Data { let o: Partial<Data> = {}; try { o = JSON.parse(localStorage.getItem(KEY) || '{}'); } catch { /* première visite */ } D = { ...DEF, ...o, decor: { ...DEF.decor, ...o.decor }, cfg: norm(o.cfg), mine: (Array.isArray(o.mine) ? o.mine : []).map(m => ({ ...m, cfg: norm(m.cfg) })), tally: { ...DEF.tally, ...o.tally } }; if (!Array.isArray(D.profiles) || !D.profiles.length) D.profiles = DEF.profiles; D.profiles = D.profiles.map(p => ({ id: String(p.id), name: String(p.name || ''), ...okLook(p) })); if (!D.profiles.some(p => p.id === D.me)) D.me = D.profiles[0].id; if (!Array.isArray(D.hist)) D.hist = []; if (!Array.isArray(D.table)) D.table = []; if (D.resume && !D.resume.S?.own) D.resume = null; if (D.resume) D.resume.S.cfg = norm(D.resume.S.cfg); D.mode = modeOf(D.cfg); return D; }
const flush = () => { clearTimeout(timer); timer = 0; if (gone) return; try { localStorage.setItem(KEY, JSON.stringify(D)); } catch { /* stockage refusé : on joue quand même */ } };
export const store = {
  get d() { return D || load(); }, uid, flush,
  up(o: Partial<Data>) { Object.assign(D || load(), o); if (!timer) timer = window.setTimeout(flush, 200); subs.forEach(f => f()); },
  wipe() { gone = true; try { Object.keys(localStorage).filter(k => k.startsWith('sherif')).forEach(k => localStorage.removeItem(k)); sessionStorage.clear(); } catch { /* */ } location.reload(); },
  sub(f: () => void) { subs.add(f); return () => { subs.delete(f); }; },
  prof(id: string): Prof { return this.d.profiles.find(p => p.id === id) || this.d.profiles[0]; },
  setProf(id: string, o: Partial<Prof>) { this.up({ profiles: this.d.profiles.map(p => p.id === id ? { ...p, ...o } : p) }); },
};
if (typeof window !== 'undefined') { addEventListener('pagehide', flush); document.addEventListener('visibilitychange', () => { if (document.hidden && timer) flush(); }); }
export const nameOf = (p: { name: string; an: string }) => p.name.trim() || persoName(p.an);
