/* INCOGNITO — la bibliothèque de mots : des fichiers JSON embarqués, un tirage qui évite les répétitions, et les listes maison */
import animaux from './mots/animaux.json'; import concepts from './mots/concepts.json'; import cuisine from './mots/cuisine.json'; import culture from './mots/culture.json'; import humour from './mots/humour.json'; import lieux from './mots/lieux.json'; import metiers from './mots/metiers.json';
import nature from './mots/nature.json'; import objets from './mots/objets.json'; import relations from './mots/relations.json'; import situations from './mots/situations.json'; import sport from './mots/sport.json'; import technologies from './mots/technologies.json'; import voyage from './mots/voyage.json';
import type { Pair } from '../engine/rules.ts';
export type Level = 'facile' | 'intermediaire' | 'difficile' | 'absurde';
type Lib = Record<string, string[][]>;
export const CATS: { id: string; n: string; l: Lib }[] = [
  { id: 'animaux', n: 'Animaux', l: animaux }, { id: 'objets', n: 'Objets', l: objets }, { id: 'cuisine', n: 'Cuisine', l: cuisine }, { id: 'sport', n: 'Sport', l: sport }, { id: 'voyage', n: 'Voyage', l: voyage }, { id: 'metiers', n: 'Métiers', l: metiers }, { id: 'culture', n: 'Culture générale', l: culture },
  { id: 'technologies', n: 'Technologies', l: technologies }, { id: 'nature', n: 'Nature', l: nature }, { id: 'situations', n: 'Situations', l: situations }, { id: 'lieux', n: 'Lieux', l: lieux }, { id: 'relations', n: 'Relations', l: relations }, { id: 'concepts', n: 'Concepts abstraits', l: concepts }, { id: 'humour', n: 'Humour', l: humour },
];
export const LEVELS: { id: Level; n: string; d: string; ex: [string, string] }[] = [
  { id: 'facile', n: 'Facile', d: 'Des mots éloignés. L’infiltré se trahit vite.', ex: ['Abeille', 'Papillon'] },
  { id: 'intermediaire', n: 'Intermédiaire', d: 'Des cousins. Il faut bien écouter.', ex: ['Chien', 'Loup'] },
  { id: 'difficile', n: 'Difficile', d: 'Presque jumeaux. Tout est dans la nuance.', ex: ['Commode', 'Buffet'] },
  { id: 'absurde', n: 'Absurde', d: 'Rien à voir, et pourtant.', ex: ['Imprimante', 'Animal sauvage'] },
];
export interface Pack { id: string; n: string; on: boolean; l: [string, string][] }
export interface Choice { cats: string[]; lv: Level[]; packs: Pack[] }
const key = (a: string, b: string) => [a, b].sort().join('|');
/** identifiant stable : il dépend des mots, pas de leur place dans le fichier */
export const pid = (a: string, b: string) => { let h = 5381; for (const c of key(a, b)) h = (h * 33 ^ c.codePointAt(0)!) >>> 0; return h.toString(36); };
export const TOTAL = CATS.reduce((t, c) => t + Object.values(c.l).reduce((a, l) => a + l.length, 0), 0);
export function pool(c: Choice): Pair[] {
  const o: Pair[] = []; for (const k of CATS) if (c.cats.includes(k.id)) for (const v of c.lv) for (const [a, b] of k.l[v] || []) o.push({ id: pid(a, b), a, b, cat: k.n });
  for (const p of c.packs) if (p.on) for (const [a, b] of p.l) o.push({ id: pid(a, b), a, b, cat: p.n }); return o;
}
/** tire au hasard parmi ce qui n'est jamais sorti ; quand tout est sorti, on reprend par le plus ancien. used : du plus ancien au plus récent.
    On choisit d'abord la catégorie, pour qu'une petite liste maison ne soit pas noyée. */
export function draw(P: Pair[], used: string[], r: () => number = Math.random): Pair {
  const seen = new Set(used), one = (l: Pair[]) => { const c = [...new Set(l.map(p => p.cat))], k = c[Math.floor(r() * c.length)], m = l.filter(p => p.cat === k); return m[Math.floor(r() * m.length)]; };
  const fresh = P.filter(p => !seen.has(p.id)); if (fresh.length) return one(fresh); const at = new Map(used.map((u, i) => [u, i])), old = [...P].sort((a, b) => at.get(a.id)! - at.get(b.id)!); return one(old.slice(0, Math.max(1, Math.ceil(old.length / 3))));
}
/** lit une liste collée : une paire par ligne, séparée par / | ; , ou un tiret entouré d'espaces */
export function parse(t: string): { ok: [string, string][]; bad: string[] } {
  const ok: [string, string][] = [], bad: string[] = [], had = new Set<string>(); for (const l of t.split('\n')) { const s = l.trim(); if (!s) continue; const p = s.split(/\s*[|/;,\t]\s*|\s+[-–—]\s+/).map(x => x.trim().slice(0, 40)); if (p.length !== 2 || !p[0] || !p[1] || p[0].toLowerCase() === p[1].toLowerCase()) { bad.push(s.slice(0, 60)); continue; } const k = key(p[0].toLowerCase(), p[1].toLowerCase()); if (!had.has(k)) { had.add(k); ok.push([p[0], p[1]]); } } return { ok, bad };
}
