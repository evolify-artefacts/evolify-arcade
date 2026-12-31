/* SIGNAL — les phrases de la partie */
import { type Cfg, isSquare, mate, members, type Pub, rank } from '../engine/rules.ts'; import { pure } from '../store.ts'; import { NAME, PLUR } from '../scene/cards.ts';
export const de = (n: string) => (/^[aeiouyhàâéèêëîïôûœ]/i.test(n) ? 'd’' : 'de ') + n;
export const nameOf = (P: Pub, p: number, me: number) => p === me ? 'Toi' : P.ps[p]?.name || 'Joueur';
export const teamName = (P: Pub, t: number, me = -1) => { const m = members(t, P.ps.length); if (m[1] === me) m.reverse(); return m.map(p => nameOf(P, p, me)).join(' et '); };
export const endText = (c: Cfg) => c.letters ? 'K, E, M, S' : c.rounds ? `${c.rounds} manches` : `premiers à ${c.target} points`;
export const cfgText = (c: Cfg) => [c.beat ? 'Cadence' : c.fog ? 'Brouillard' : pure({ ...c, target: 10 }) ? 'Kem’s d’origine' : 'Kem’s personnalisé', endText(c), c.burn === 'face' ? 'brûlée montrée' : ''].filter(Boolean).join(', ');
const pl = (n: number, s: string) => `${n} ${s}${n > 1 ? 's' : ''}`;
/** la manche résumée : un titre, une explication, et le détail qui fait parler */
export function verdict(P: Pub, me: number): { t: string; s: string; f: string; good: boolean } {
  const R = P.res!, H = P.hands!, N = P.ps.length, T = N / 2, by = R.by, you = by === me, n = (p: number) => p === me ? 'toi' : P.ps[p].name, mine = me >= 0 ? me % T : -1, L = P.cfg.letters, sq = (p: number) => H[p] && isSquare(H[p]) ? 'Carré ' + (NAME[rank(H[p][0])] === 'As' ? 'd’As' : 'de ' + PLUR[rank(H[p][0])]) : '';
  const gain = R.pts.flatMap((x, t) => x ? [L ? `${pl(x, 'lettre')} pour ${teamName(P, t, me).replace(/^Toi/, 'toi').replace(' et Toi', ' et toi')}` : `${pl(x, 'point')} pour ${teamName(P, t, me).replace(/^Toi/, 'toi')}`] : []).join(', '), m = mate(by, N), tg = members(R.team, N);
  let t = '', s = ''; if (R.k === 'contre') { const h = tg.filter(p => R.sq.includes(p)); if (R.ok) { t = 'Démasqués'; s = `${sq(h[0])} chez ${n(h[0])}.`; } else if (h.length === 2) { t = 'Deux carrés'; s = 'Contre un double Kem’s, le contre ne vaut rien.'; } else { t = 'Fausse alerte'; s = `Pas de carré chez ${tg.map(n).join(' ni ')}.`; } }
  else if (R.ok) { t = R.k === 'double' ? 'Double Kem’s' : sq(m); s = R.k === 'double' ? `${sq(by)}, et ${sq(m).toLowerCase()}.` : `${you ? 'Tu as' : P.ps[by].name + ' a'} bien lu ${m === me ? 'ton signe' : `le signe ${de(n(m))}`}.`; } else { t = 'Raté'; s = R.k === 'double' ? 'Il fallait deux carrés.' : `Pas de carré chez ${n(m)}.`; }
  const l = R.late, f = l !== undefined && R.ms !== undefined ? `${l === me ? 'Tu criais' : P.ps[l].name + ' criait'} aussi, ${R.ms < 1000 ? `${R.ms} ms` : (R.ms / 1000).toFixed(1).replace('.', ',') + ' s'} trop tard.` : R.sq.filter(p => p % T !== R.team && p % T !== by % T || (R.k === 'contre' ? p % T === by % T : false)).slice(0, 1).map(p => `${p === me ? 'Tu avais' : P.ps[p].name + ' avait'} aussi un carré, sans que personne ne le voie.`)[0] || '';
  return { t, s: `${s} ${gain}.`, f, good: mine >= 0 && (L ? !R.pts[mine] : !!R.pts[mine]) };
}
