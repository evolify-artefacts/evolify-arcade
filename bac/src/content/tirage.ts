/* BAC — composer la feuille : colonnes choisies, ou tirées dans les familles retenues, sans revoir de sitôt celles qui viennent de sortir */
import { BASE, COLONNES, FAMILLES, parTitre, TITRE_MAX } from './colonnes.ts'; import { CONNUES } from './lexique.ts'; import { shuffle } from '../engine/rules.ts';
/** normales, drôles, moitié-moitié : la part de chaque genre dans un tirage */
export interface Melange { fam: string[]; mix: 0 | 1 | 2; own: string[]; /** seulement celles que les pigeons connaissent */ sur?: boolean }
export const reserve = (m: Melange) => { const own = m.own.filter(t => !parTitre.has(t)), l = m.sur ? COLONNES.filter(c => CONNUES.includes(c.t)) : COLONNES.filter(c => m.fam.includes(c.f)); return { norm: l.filter(c => c.g === 0 || c.g === 2).map(c => c.t), fun: [...l.filter(c => c.g === 1 || c.g === 3).map(c => c.t), ...own] }; };
export function tirer(n: number, m: Melange, vues: string[], sauf: string[] = []): string[] {
  const { norm, fun } = reserve(m), out: string[] = [], bad = new Set(sauf), vu = new Map(vues.map((t, i) => [t, i])), pick = (l: string[]) => { const L = l.filter(t => !out.includes(t) && !bad.has(t) && !proche(t, out)); if (!L.length) return false; const s = shuffle(L).sort((a, b) => (vu.get(a) ?? -1) - (vu.get(b) ?? -1)); /* parmi les jamais vues, ou les plus anciennes */ const k = L.filter(t => !vu.has(t)).length || Math.min(12, s.length); out.push(s[Math.floor(Math.random() * k)]); return true; };
  const want = m.mix === 1 ? n : m.mix === 2 ? Math.floor(n / 2) : 0; /* mix 0 : normales, 1 : drôles, 2 : les deux */
  for (let i = 0; i < want && pick(fun); i++); while (out.length < n && pick(m.mix === 1 ? fun : norm)); while (out.length < n && pick(fun)); while (out.length < n && pick(norm));
  if (out.length < n) { bad.clear(); while (out.length < n && pick([...norm, ...fun, ...BASE])); } return out;
}
/** évite deux colonnes jumelles sur la même feuille : « Prénom » et « Prénom féminin », trois « Chose à ne pas… » */
const tete = (t: string) => t.split(' ').slice(0, /^(Prénom|Pays|Fleur|Animal|Métier)/.test(t) ? 1 : 4).join(' ');
const proche = (t: string, l: string[]) => l.some(x => tete(x) === tete(t)) || (t.startsWith('Mot ') && l.filter(x => x.startsWith('Mot ')).length > 1);
export const propre = (s: string) => s.replace(/\s+/g, ' ').trim().slice(0, TITRE_MAX);
export const nomFamille = (t: string) => { const c = parTitre.get(t); return c ? FAMILLES.find(f => f.id === c.f)!.n : 'À vous'; };
