/* MOTS D'ESPIONS — les mots des étiquettes. Un fichier par thème, séparés par des virgules ; listes maison en plus. */
import doubles from './mots/doubles.txt'; import animaux from './mots/animaux.txt'; import cuisine from './mots/cuisine.txt'; import maison from './mots/maison.txt'; import nature from './mots/nature.txt'; import voyage from './mots/voyage.txt'; import metiers from './mots/metiers.txt'; import corps from './mots/corps.txt'; import sport from './mots/sport.txt'; import sciences from './mots/sciences.txt'; import arts from './mots/arts.txt'; import histoire from './mots/histoire.txt'; import quotidien from './mots/quotidien.txt'; import droles from './mots/droles.txt'; import esprit from './mots/esprit.txt';
import { norm as brut, shuffle } from '../engine/rules.ts';
/** des milliers de mots relus à chaque tirage : on garde leur forme simple */
const vu = new Map<string, string>(), norm = (w: string) => { let k = vu.get(w); if (k === undefined) vu.set(w, k = brut(w)); return k; };
export interface Pack { id: string; n: string; mots: string[]; on: boolean }
const cut = (s: string) => s.split(',').map(x => x.trim()).filter(Boolean);
export const CATS: { id: string; n: string; mots: string[] }[] = ([['doubles', 'À double sens', doubles], ['animaux', 'Animaux', animaux], ['cuisine', 'À table', cuisine], ['maison', 'À la maison', maison], ['nature', 'Nature', nature], ['voyage', 'Voyages', voyage], ['metiers', 'Métiers', metiers], ['corps', 'Corps et santé', corps], ['sport', 'Sports et jeux', sport], ['sciences', 'Sciences', sciences], ['arts', 'Arts et spectacle', arts], ['histoire', 'Histoire et légendes', histoire], ['quotidien', 'Tous les jours', quotidien], ['droles', 'N’importe quoi', droles], ['esprit', 'Idées et sentiments', esprit]] as [string, string, string][]).map(([id, n, s]) => ({ id, n, mots: cut(s) }));
export const TOTAL = CATS.reduce((a, c) => a + c.mots.length, 0);
/** relit une liste écrite à la main : une ligne ou une virgule par mot */
export const parse = (s: string) => { const seen = new Set<string>(); return s.split(/[\n,;|]+/).map(x => x.trim().replace(/\s+/g, ' ').slice(0, 20)).filter(x => { const k = norm(x); if (!k || seen.has(k)) return false; seen.add(k); return true; }).slice(0, 1000); };
export const pool = (cats: string[], packs: Pack[]) => [...CATS.filter(c => cats.includes(c.id)).map(c => c.mots), ...packs.filter(p => p.on && p.mots.length).map(p => p.mots)];
/** tire n mots : thèmes mélangés à parts égales, jamais deux fois le même sur cet appareil tant qu'il en reste, jamais deux mots de la même famille sur une grille */
export function draw(P: string[][], used: string[], n: number): string[] {
  if (P.reduce((a, l) => a + l.length, 0) < n) P = [...P, CATS[0].mots]; const old = new Map(used.map((w, i) => [w, i])), Q = P.map(l => { const s = shuffle(l); return [...s.filter(w => !old.has(norm(w))), ...s.filter(w => old.has(norm(w))).sort((a, b) => old.get(norm(a))! - old.get(norm(b))!)]; });
  const out: string[] = [], ks: string[] = [], close = (k: string) => ks.some(x => { const [s, l] = x.length < k.length ? [x, k] : [k, x]; return s === l || (s.length >= 4 && l.startsWith(s)); }); let bag: number[] = [], late: string[] = [];
  /* d'abord les mots neufs de tous les thèmes, puis les plus anciens */
  for (const neuf of [true, false]) { bag = []; const has = (i: number) => Q[i].length > 0 && (!neuf || !old.has(norm(Q[i][0]))); while (out.length < n) { if (!bag.length) bag = shuffle(Q.map((_, i) => i)).filter(has); if (!bag.length) break; const i = bag.pop()!; if (!has(i)) continue; const w = Q[i].shift()!, k = norm(w); if (close(k)) { late.push(w); continue; } ks.push(k); out.push(w); } }
  for (const w of late) if (out.length < n && !ks.includes(norm(w))) { ks.push(norm(w)); out.push(w); } let i = 0; while (out.length < n) { const w = CATS[0].mots[i++]; if (!ks.includes(norm(w))) { ks.push(norm(w)); out.push(w); } } return shuffle(out);
}
