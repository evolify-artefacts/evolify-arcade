/* LOWKEY — régler une partie, et la partie sur un seul téléphone */
import { useState } from 'react'; import type { Cfg } from '../engine/rules.ts'; import { BOTS } from '../content/avatars.ts'; import { MODES, store } from '../store.ts'; import { Ava, Btn, Icon, Page, Seg, Switch, tap, useStore } from './kit.tsx'; import { newProf, PlayerSheet } from './players.tsx';
export const setCfg = (o: Partial<Cfg>) => store.up({ custom: true, cfg: { ...store.d.cfg, ...o } });
const LEV = ['faciles', 'normaux', 'forts'];
/** ce qui diffère des règles de base, en une ligne */
export const cfgText = (c: Cfg) => [c.cols * 3 + ' cartes', c.rounds ? `${c.rounds} manche${c.rounds > 1 ? 's' : ''}` : '', c.target ? `${c.target} points` : '', c.out !== 'c' ? [c.out.includes('c') && 'colonnes', c.out.includes('r') && 'rangées', c.out.includes('d') && 'diagonales'].filter(Boolean).join(', ') || 'rien ne disparaît' : '', c.call ? 'annonce' : '', c.low ? 'avec le −3' : '', c.dbl ? '' : 'sans score doublé', c.shown !== 2 ? `${c.shown} au départ` : '', c.time ? `${c.time} s par tour` : '', c.suites ? 'suites' : '', c.memory ? 'mémoire' : ''].filter(Boolean).join(', ');
const M = ({ id }: { id: string }) => { const d = useStore(), m = MODES.find(x => x.id === id)!, on = d.mode === id; return <li><button aria-pressed={on} onClick={tap(() => store.up({ mode: id, custom: false, cfg: { ...m.cfg } }))}><b>{m.n}{on && d.custom && <em>personnalisé</em>}</b><small>{on && d.custom ? cfgText(d.cfg) : m.d}</small></button></li>; };
export function Modes() {
  const d = useStore(), [more, setMore] = useState(d.custom), c = d.cfg, out = (k: string, v: boolean) => setCfg({ out: [...'crd'].filter(x => x === k ? v : c.out.includes(x)).join('') });
  return <><h2>Le jeu de base</h2><ul className="modes"><M id="classique" /></ul>
    <button className="more" aria-expanded={more} onClick={tap(() => setMore(!more))}>{more ? 'Fermer les réglages' : 'Personnaliser les règles'}<Icon n={more ? 'close' : 'next'} s={20} /></button>
    {more && <div className="box">
      <h3>Cartes par joueur</h3><Seg l="Cartes par joueur" o={[[3, '9'], [4, '12'], [5, '15']]} v={c.cols} on={v => setCfg({ cols: v })} />
      <h3>Cartes retournées au départ</h3><Seg l="Cartes retournées au départ" o={[[0, '0'], [1, '1'], [2, '2'], [3, '3'], [4, '4']]} v={c.shown} on={v => setCfg({ shown: v })} />
      <h3>Trois pareilles disparaissent</h3><Switch l="En colonne" v={c.out.includes('c')} on={v => out('c', v)} /><Switch l="En rangée" v={c.out.includes('r')} on={v => out('r', v)} /><Switch l="En diagonale" v={c.out.includes('d')} on={v => out('d', v)} /><Switch l="Les suites aussi" d="Comme 4 5 6, dans les mêmes sens." v={c.suites} on={v => setCfg({ suites: v })} />
      <h3>Fin de partie</h3><Seg l="Limite de points" o={[[50, '50 pts'], [100, '100 pts'], [150, '150 pts'], [0, 'Sans']]} v={c.target} on={v => setCfg({ target: v, rounds: v || c.rounds ? c.rounds : 3 })} /><Seg l="Nombre de manches" o={[[1, '1'], [3, '3'], [5, '5'], [10, '10'], [0, 'Libre']]} v={c.rounds} on={v => setCfg({ rounds: v, target: v || c.target ? c.target : 100 })} />
      <h3>Fermer la manche</h3><Switch l="Score doublé" d="Pour qui ferme sans avoir le plus petit total." v={c.dbl} on={v => setCfg({ dbl: v })} /><Switch l="Annonce lowkey" d="Parier sur son total avant d’avoir tout retourné." v={c.call} on={v => setCfg({ call: v })} />
      <h3>Temps par tour</h3><Seg l="Temps par tour" o={[[0, 'Libre'], [15, '15 s'], [30, '30 s'], [60, '60 s']]} v={c.time} on={v => setCfg({ time: v })} />
      <h3>Le paquet et la mémoire</h3><Switch l="Ajouter le −3" d="140 cartes, de −3 à 12." v={c.low} on={v => setCfg({ low: v })} /><Switch l="Mémoire" d="Les cartes vues se recachent." v={c.memory} on={v => setCfg({ memory: v })} />
      <h3>Robots</h3><Seg l="Force des robots" o={LEV.map((n, i) => [i, n[0].toUpperCase() + n.slice(1)] as [number, string])} v={c.bots} on={v => setCfg({ bots: v })} />
      {d.custom && <Btn i="rep" on={() => store.up({ custom: false, cfg: { ...MODES.find(m => m.id === d.mode)!.cfg } })}>{d.mode === 'classique' ? 'Remettre les règles de base' : 'Remettre les règles du mode'}</Btn>}</div>}
    <h2>Autres modes</h2><ul className="modes">{MODES.slice(1).map(m => <M key={m.id} id={m.id} />)}</ul></>;
}
export function Setup({ back, start }: { back: () => void; start: () => void }) {
  const d = useStore(), [ed, setEd] = useState<number | null>(null), S = d.seats, used = S.map(s => s.bot ? '' : store.prof(s.id).av), free = BOTS.filter(b => !S.some(s => s.id === b.id)).sort((a, b) => +used.includes(a.av) - +used.includes(b.av)), full = S.length >= 8;
  const add = () => { const p = d.profiles.find(x => !S.some(s => s.id === x.id)) || newProf(); store.up({ seats: [...S, { id: p.id }] }); setEd(S.length); };
  return <Page title="Un seul téléphone" back={back} foot={<Btn k="p big" on={start}>Distribuer</Btn>}>
    <ul className="seats">{S.map((s, i) => { const p = s.bot ? BOTS.find(b => b.id === s.id) || BOTS[0] : store.prof(s.id); return <li key={s.id}><button disabled={s.bot} onClick={tap(() => setEd(i))}><Ava id={p.av} s={52} /><b>{p.name || 'Joueur'}</b>{s.bot && <small>joue tout seul</small>}</button>{S.length > 2 && <button className="ib" aria-label={`Retirer ${p.name}`} onClick={tap(() => store.up({ seats: S.filter((_, k) => k !== i) }))}><Icon n="close" /></button>}</li>; })}</ul>
    <div className="duo-b"><Btn i="plus" off={full} on={add}>Un joueur</Btn><Btn i="bot" off={full || !free.length} on={() => store.up({ seats: [...S, { id: free[0].id, bot: true }] })}>Un robot</Btn></div>
    <Modes />
    {ed !== null && S[ed] && <PlayerSheet cur={S[ed].id} title="Qui joue ici ?" taken={S.map(s => s.id)} pick={id => store.up({ seats: store.d.seats.map((s, k) => k === ed ? { id } : s) })} close={() => setEd(null)} />}</Page>;
}
