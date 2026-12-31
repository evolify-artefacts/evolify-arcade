/* CHROMA — tout ce qui est gardé sur l'appareil : profils, réglages, partie en cours, historique. */
import { CLASSIC, type Cfg, JEU, okCfg, type State } from './engine/rules.ts'; import type { Look } from './scene/stage.ts'; import { testing } from './net/bus.ts'; import { AVATARS } from './content/avatars.ts';
export interface Prof { id: string; name: string; av: string }
export interface Past { id: string; d: number; rd: number; far: boolean; won: boolean; r: { s: number; ps: { name: string; av: string }[] }[] }
export interface Tally { rounds: number; won: number; pts: number }
export interface Resume { S: State; passe: boolean; me: string }
export interface Data { profiles: Prof[]; me: string; look: Look; level: number; ambient: boolean; sound: boolean; vol: number; haptic: boolean; mode: string; cfg: Cfg; /** règles gardées sous un nom */ mine: { id: string; n: string; cfg: Cfg }[]; solo: number; table: string[]; skill: 0 | 1 | 2; hist: Past[]; tally: Tally; resume: Resume | null; seen: boolean; taught: boolean; /** a lu l'explication de Chroma et Contre-Chroma */ duel: boolean; quick: boolean; hints: boolean; sort: 'f' | 'v'; victory: string }
const qui = testing() ? '.' + (new URLSearchParams(location.search).get('qui') || '') : '', KEY = 'chroma.v1' + qui, uid = () => Math.random().toString(36).slice(2, 10), A = uid();
export const NET_KEY = 'chroma.partie2' + qui;
const DEF: Data = { profiles: [{ id: A, name: '', av: AVATARS[Math.random() * AVATARS.length | 0].id }], me: '', look: { family: 'cameleon', back: 'spirale', table: 'ecailles' }, level: 2, ambient: true, sound: true, vol: .7, haptic: true, mode: 'classique', cfg: { ...JEU }, mine: [], solo: 4, table: [], skill: 1, hist: [], tally: { rounds: 0, won: 0, pts: 0 }, resume: null, seen: false, taught: false, duel: false, quick: false, hints: true, sort: 'f', victory: 'pluie' };
let D: Data; const subs = new Set<() => void>(); let timer = 0, gone = false;
function load(): Data { let o: Partial<Data> = {}; try { o = JSON.parse(localStorage.getItem(KEY) || '{}'); } catch { /* première visite */ } D = { ...DEF, ...o, look: { ...DEF.look, ...o.look }, cfg: okCfg(o.cfg || JEU), tally: { ...DEF.tally, ...o.tally } }; if (!Array.isArray(D.profiles) || !D.profiles.length) D.profiles = DEF.profiles; if (!D.profiles.some(p => p.id === D.me)) D.me = D.profiles[0].id; if (!Array.isArray(D.hist)) D.hist = []; if (!(D.solo >= 2 && D.solo <= 8)) D.solo = 4; if (!Array.isArray(D.table)) D.table = []; /* réglages d'avant le jeu d'origine : on repart du mode Classique */ if (o.cfg && !('goal' in o.cfg)) { D.mode = 'classique'; D.cfg = { ...JEU }; } /* réglages d'avant le Doublé d'office et la seconde d'avance */ else if (o.cfg && !('lead' in o.cfg)) { const m = [BASE, NOTICE, ...MODES].find(x => x.id === D.mode); D.cfg = m ? { ...m.cfg } : { ...D.cfg, lead: 1 }; } D.mine = Array.isArray(D.mine) ? D.mine.slice(0, 12).map(m => ({ id: String(m.id), n: String(m.n).slice(0, 24), cfg: okCfg(m.cfg) })) : []; if (D.resume && (!D.resume.S?.hands || !('goal' in D.resume.S.cfg))) D.resume = null; return D; }
const flush = () => { clearTimeout(timer); timer = 0; if (gone) return; try { localStorage.setItem(KEY, JSON.stringify(D)); } catch { /* stockage refusé : on joue quand même */ } };
export const store = {
  get d() { return D || load(); }, uid, flush,
  up(o: Partial<Data>) { Object.assign(D || load(), o); if (!timer) timer = window.setTimeout(flush, 200); subs.forEach(f => f()); },
  wipe() { gone = true; try { Object.keys(localStorage).filter(k => k.startsWith('chroma')).forEach(k => localStorage.removeItem(k)); sessionStorage.clear(); } catch { /* */ } location.reload(); },
  sub(f: () => void) { subs.add(f); return () => { subs.delete(f); }; },
  prof(id: string): Prof { return this.d.profiles.find(p => p.id === id) || this.d.profiles[0]; },
  setProf(id: string, o: Partial<Prof>) { this.up({ profiles: this.d.profiles.map(p => p.id === id ? { ...p, ...o } : p) }); },
};
if (typeof window !== 'undefined') { addEventListener('pagehide', flush); document.addEventListener('visibilitychange', () => { if (document.hidden && timer) flush(); }); }
/** sans prénom, on porte le nom de son animal */
export const nameOf = (p: { name: string; av: string }) => p.name.trim() || AVATARS.find(a => a.id === p.av)?.n || 'Joueur';
export interface Mode { id: string; n: string; d: string; cfg: Cfg }
/** le mode choisi au départ */
export const BASE: Mode = { id: 'classique', n: 'Classique', d: 'Le jeu d’origine en 500 points. Deux cartes pareilles se posent ensemble si tu veux.', cfg: JEU };
/** la notice, sans rien changer */
export const NOTICE: Mode = { id: 'notice', n: 'À la lettre', d: 'La notice d’origine, sans rien changer. Une seule carte à la fois.', cfg: CLASSIC };
const ECHO: Cfg = { ...JEU, score: 'cartes', goal: 5, first: false, once: true, stack: 1, cap: 6, quatre: 0, echo: true, shield: true };
export const MODES: Mode[] = [
  { id: 'echo', n: 'Écho', d: 'Pose ensemble tes chiffres identiques, et pare les +2 au Bouclier.', cfg: ECHO },
  { id: 'reflexe', n: 'Réflexe', d: 'Tu as la même carte que la pile ? Pose-la tout de suite, même hors de ton tour.', cfg: { ...JEU, jump: true } },
  { id: 'sept', n: 'Sept et zéro', d: 'Un 7 échange deux mains. Un 0 les fait toutes tourner.', cfg: { ...JEU, seven: true } },
  { id: 'express', n: 'Express', d: 'Cinq cartes, dix secondes par tour, une seule manche.', cfg: { ...JEU, hand: 5, goal: 0, clock: 10 } },
  { id: 'equipes', n: 'Équipes', d: 'Deux par deux, partenaires face à face. À 4, 6 ou 8.', cfg: { ...JEU, teams: true } },
  { id: 'tempete', n: 'Tempête', d: 'Le mode Écho avec Averse, Troc et Manège. On peut jouer hors de son tour.', cfg: { ...ECHO, extra: true, jump: true } },
];
/** ce qui change par rapport au jeu d'origine */
export function changes(c: Cfg): string[] {
  const D = CLASSIC, n = (k: 'gel' | 'tour' | 'plus' | 'wild' | 'quatre') => c[k] !== D[k]; return [
    c.hand !== D.hand && `${c.hand} cartes au départ`, !c.goal && 'une seule manche', c.goal && c.score !== 'cartes' && c.goal !== D.goal && `${c.goal} points`, c.score === 'bas' && 'le plus bas score gagne', c.score === 'cartes' && 'un point par carte', c.teams && 'en équipes', c.clock && `${c.clock} secondes par tour`,
    !c.first && 'première carte sans effet', c.until && 'piocher jusqu’à pouvoir jouer', c.must && 'obligé de jouer si on peut', c.once && 'pioche refaite une seule fois', c.stack === 1 && 'on répond à un + par le même', c.stack === 2 && 'on répond à un + par n’importe quel +', c.stack && c.cap && `${c.cap} cartes au plus d’un coup`, c.quatre && c.four === 'strict' && '+4 seulement sans la famille', c.quatre && c.four === 'libre' && '+4 sans contestation',
    !c.call && 'sans annonce', c.call && c.fine !== D.fine && `contre à ${c.fine} carte${c.fine > 1 ? 's' : ''}`, c.call && c.lead && `${c.lead} seconde${c.lead > 1 ? 's' : ''} d’avance pour annoncer`, c.pure && 'pas de pouvoir en dernière carte', c.packs > 1 && 'deux paquets', (n('gel') || n('tour') || n('plus') || n('wild') || n('quatre')) && 'paquet modifié', c.echo && 'Écho', c.pair && 'deux cartes pareilles ensemble', c.jump && 'Rapidité', c.seven && 'sept et zéro', c.shield && 'Bouclier', c.extra && 'Averse, Troc et Manège',
  ].filter(Boolean) as string[];
}
/** le mode en une ligne, pour ceux qui rejoignent */
export const cfgText = (c: Cfg) => changes(c).join(', ') || 'le jeu d’origine, sans rien changer';
