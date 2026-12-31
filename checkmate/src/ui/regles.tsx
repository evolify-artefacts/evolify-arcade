/* CHECKMATE — choix du jeu : le classique d'abord, les modes à part, puis tout ce qu'on peut régler */
import { useEffect, useState } from 'react'; import { MODES } from '../engine/modes.ts'; import { store } from '../store.ts'; import { Icon, Piece, SIL, Seg, Switch, tap, useStore } from './kit.tsx';
/** on revient toujours au classique sans handicap : un mode se choisit exprès, à chaque fois */
export function GamePick() {
  const d = useStore(); useEffect(() => { store.up({ mode: 'classique', odds: { ...store.d.odds, p: 0 } }); }, []); const cl = d.mode === 'classique';
  return <><Seg l="Jeu" o={[['c', 'Échecs classiques'], ['m', 'Modes']]} v={cl ? 'c' : 'm'} on={v => store.up({ mode: v === 'c' ? 'classique' : cl ? '960' : d.mode })} />
    {cl ? <p className="note">{d.odds.p ? 'Les règles officielles, avec un handicap.' : 'Les règles officielles, sans rien changer.'}</p> : <ul className="modes">{MODES.map(m => <li key={m.id}><button aria-pressed={d.mode === m.id} onClick={tap(() => store.up({ mode: m.id }))}><Board id={m.id} /><span><b>{m.n}</b><small>{m.d}</small></span></button></li>)}</ul>}</>;
}
/** petit dessin de chaque mode, sur neuf cases */
function Board({ id }: { id: string }) {
  return <svg className="mini" viewBox="0 0 48 48" width="56" height="56" aria-hidden="true"><rect width="48" height="48" fill="#f1cfa3" />{[0, 1, 2, 3, 4, 5, 6, 7].map(i => <rect key={i} x={(i * 2 + (i >> 1) % 2) % 4 * 12} y={(i >> 1) * 12} width="12" height="12" fill="#c8673f" />)}
    {id === 'colline' ? <><rect x="12" y="12" width="24" height="24" fill="none" stroke="#ffb02e" strokeWidth="3" /><g transform="translate(14.500 10) scale(.6)"><g transform="translate(-5 -2)"><Sil p={6} /></g></g></> : id === 'trois' ? [0, 1, 2].map(i => <path key={i} d={`M${5 + i * 14} 16l5 9-5 9`} fill="none" stroke="#fff8ec" strokeWidth="5" />) : [[2, 3], [6, 17], [3, 31]].map(([p, x]) => <g key={p} transform={`translate(${x} 15) scale(.5)`}><g transform="translate(-5 -2)"><Sil p={p} /></g></g>)}</svg>;
}
const Sil = ({ p }: { p: number }) => <path d={SIL[p]} fillRule="evenodd" fill="#1d1830" stroke="#fff8ec" strokeWidth="1.500" />;
const WHAT: Record<number, string> = { 1: 'un pion', 2: 'un cavalier', 4: 'une tour', 5: 'la dame' };
export function Tune({ me, vs }: { me: string; vs: string }) {
  const d = useStore(), [open, setOpen] = useState(false), who = d.odds.who === 'moi' ? me : vs, L = [d.odds.p ? `${who} joue sans ${WHAT[d.odds.p]}` : '', !d.undo && 'sans reprise de coup', d.touch && 'pièce touchée, pièce jouée', d.confirm && 'coup à confirmer', d.autoq && 'dame automatique', !d.hints && 'sans coups possibles', !d.lastMove && 'sans dernier coup'].filter(Boolean) as string[], t = L.join(', ');
  return <section className="tune"><button className="line" aria-expanded={open} onClick={tap(() => setOpen(!open))}><span><b>Personnaliser la partie</b><small>{t ? t[0].toUpperCase() + t.slice(1) + '.' : 'Handicap, reprises, aides, confirmation.'}</small></span><Icon n={open ? 'close' : 'plus'} /></button>
    {open && <div className="box"><h2>Handicap</h2><div className="odds" role="group" aria-label="Pièce retirée au départ">{[0, 1, 2, 4, 5].map(p => <button key={p} aria-pressed={d.odds.p === p} aria-label={p ? `Sans ${WHAT[p]}` : 'Aucun'} onClick={tap(() => store.up({ odds: { ...d.odds, p } }))}>{p ? <Piece p={p} s={34} /> : 'Aucun'}</button>)}</div>
      {d.odds.p > 0 && <><Seg l="Qui joue avec une pièce en moins" o={[['moi', me], ['autre', vs]]} v={d.odds.who} on={v => store.up({ odds: { ...d.odds, who: v } })} /><p className="note">{who} commence sans {WHAT[d.odds.p]}. Le handicap suit ce joueur à la revanche.</p></>}
      <h2>À la table</h2><Switch l="Reprendre un coup" d="Le bouton d’annulation reste disponible pendant la partie." v={d.undo} on={v => store.up({ undo: v })} /><Switch l="Pièce touchée, pièce jouée" d="Comme en tournoi : on ne change plus de pièce après l’avoir touchée." v={d.touch} on={v => store.up({ touch: v })} /><Switch l="Confirmer chaque coup" d="Touche deux fois la case d’arrivée pour jouer." v={d.confirm} on={v => store.up({ confirm: v })} /><Switch l="Promotion en dame directe" v={d.autoq} on={v => store.up({ autoq: v })} />
      <h2>Aides</h2><Switch l="Montrer les coups possibles" v={d.hints} on={v => store.up({ hints: v })} /><Switch l="Montrer le dernier coup" v={d.lastMove} on={v => store.up({ lastMove: v })} />
      {t && <button className="btn" onClick={tap(() => store.up({ odds: { p: 0, who: 'moi' }, undo: true, touch: false, confirm: false, autoq: false, hints: true, lastMove: true }))}>Remettre la partie d’origine</button>}</div>}</section>;
}
