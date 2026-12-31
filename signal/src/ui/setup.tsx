/* SIGNAL — régler une partie, et l'entraînement contre des robots */
import { useState } from 'react'; import { type Cfg, okCfg } from '../engine/rules.ts'; import { MODES, pure, named, store } from '../store.ts'; import { Ava, Btn, Icon, Page, Seg, Switch, tap, useStore } from './kit.tsx'; import { PlayerSheet } from './players.tsx';
export { cfgText } from './texte.ts';
export const setCfg = (o: Partial<Cfg>) => store.up({ cfg: { ...store.d.cfg, ...o } });
const Val = ({ l, i, o }: { l: string; i: number; o: number[] }) => { const c = store.d.cfg; return <><h4>{l}</h4><Seg l={l} o={o.map(x => [x, String(x)] as [number, string])} v={c.pts[i]} on={v => setCfg({ pts: c.pts.map((p, k) => k === i ? v : p) as Cfg['pts'] })} /></>; };
/** le Kem's d'abord, entièrement réglable ; les modes ajoutés viennent après, par-dessus */
export function Modes() {
  const d = useStore(), [open, setOpen] = useState(false), c = d.cfg, own = pure(c);
  return <><ul className="modes base"><li><button aria-pressed={d.mode === 'kems'} onClick={tap(() => store.up({ mode: 'kems' }))}><b>Le Kem’s</b><small>{own ? 'Les règles d’origine, sans rien d’ajouté.' : 'Avec tes réglages.'} {c.letters ? 'On épelle K, E, M, S.' : c.rounds ? `En ${c.rounds} manches.` : `Premiers à ${c.target} points.`}</small></button></li></ul>
    <div className="regle"><Btn i="gear" on={() => setOpen(!open)}>{open ? 'Fermer les réglages' : 'Personnaliser le Kem’s'}</Btn>{!own && <button className="lien" onClick={tap(() => store.up({ cfg: okCfg(null) }))}>Règles d’origine</button>}</div>
    {open && <div className="fin">
      <h3>Fin de la partie</h3><Seg l="Fin de la partie" o={[['p', 'Aux points'], ['m', 'En manches'], ['l', 'K, E, M, S']]} v={c.letters ? 'l' : c.rounds ? 'm' : 'p'} on={v => setCfg({ letters: v === 'l', rounds: v === 'm' ? 8 : 0 })} />
      {c.letters ? <p className="note">Chaque manche perdue donne une lettre. Quatre lettres, et c’est perdu.</p> : c.rounds ? <Seg l="Nombre de manches" o={[4, 8, 12].map(x => [x, `${x} manches`] as [number, string])} v={c.rounds} on={v => setCfg({ rounds: v })} /> : <Seg l="Points à atteindre" o={[5, 10, 15, 20].map(x => [x, `${x} points`] as [number, string])} v={c.target} on={v => setCfg({ target: v })} />}
      {!c.letters && <><h3>Points</h3><div className="pts"><div><Val l="Kem’s" i={0} o={[1, 2, 3]} /></div>{c.double !== 'non' && <div><Val l="Double Kem’s" i={1} o={[2, 4, 6]} /></div>}<div><Val l="Contre-Kem’s" i={2} o={[1, 2, 3]} /></div><div><Val l="Faux Kem’s, pour les autres" i={3} o={[0, 1, 2]} /></div></div></>}
      <h3>Double Kem’s</h3><Seg l="Double Kem’s" o={[['dit', 'S’annonce'], ['auto', 'Compté seul'], ['non', 'Sans']]} v={c.double} on={v => setCfg({ double: v })} />
      <h3>Contre-Kem’s faux</h3><Seg l="Contre faux" o={[['montre', 'Montrer 2 cartes'], ['points', 'Donner des points']]} v={c.faux} on={v => setCfg({ faux: v })} /><p className="note">{c.faux === 'montre' ? 'L’équipe accusée voit deux cartes au hasard. Plus de contre pour cette personne jusqu’à la fin de la manche.' : 'La manche s’arrête et l’équipe accusée marque.'}</p>
      <h3>Le paquet</h3><Seg l="Le paquet" o={[[52, '52 cartes'], [32, '32 cartes']]} v={c.deck} on={v => setCfg({ deck: v })} />{c.deck === 32 && <p className="note">Du 7 à l’as. À huit joueurs, on repasse à 52 cartes.</p>}
      <h3>Cartes au milieu</h3><Seg l="Cartes au milieu" o={[3, 4, 5, 6].map(x => [x, String(x)] as [number, string])} v={c.market} on={v => setCfg({ market: v })} />
      <h3>Changer les cartes du milieu</h3><Seg l="Changer les cartes" o={[['un', 'Une demande suffit'], ['tous', 'Accord de tous']]} v={c.ask} on={v => setCfg({ ask: v })} /><p className="note">{c.ask === 'un' ? 'Le compte démarre. Pour refuser, il faut faire un échange.' : 'Le compte démarre quand tout le monde a demandé.'}</p>
      <h4>Compte avant de changer</h4><Seg l="Compte" o={[[0, 'Aucun'], [3, '3, 2, 1'], [5, '5 secondes']]} v={c.cd} on={v => setCfg({ cd: v })} />
      <h4>Aussi sans demander, si personne n’échange</h4><Seg l="Changement automatique" o={[[0, 'Non'], [6, '6 s'], [10, '10 s'], [15, '15 s']]} v={c.calm} on={v => setCfg({ calm: v })} />
      <h3>Trois cartes pareilles au milieu</h3><Seg l="Trois pareilles" o={[['stop', 'Manche arrêtée'], ['change', 'Table changée'], ['rien', 'Rien']]} v={c.tri} on={v => setCfg({ tri: v })} />
      <h3>Carte brûlée avant chaque changement</h3><Seg l="Carte brûlée" o={[['non', 'Sans'], ['dos', 'Cachée'], ['face', 'Montrée']]} v={c.burn} on={v => setCfg({ burn: v })} />
      <Switch l="Dernière carte du paquet visible" v={c.last} on={v => setCfg({ last: v })} /><Switch l="Rendre trois cartes pareilles reçues d’entrée" d="Elles retournent sous le paquet, et on en repioche autant." v={c.redo} on={v => setCfg({ redo: v })} /></div>}
    <h2>Modes en plus</h2><p className="note">Chacun ajoute une seule règle à ton Kem’s.</p><ul className="modes">{MODES.slice(1).map(m => <li key={m.id}><button aria-pressed={d.mode === m.id} onClick={tap(() => store.up({ mode: m.id }))}><b>{m.n}</b><small>{m.d}</small></button></li>)}</ul></>;
}
export function Setup({ back, start }: { back: () => void; start: () => void }) {
  const d = useStore(), [who, setWho] = useState(false), me = store.prof(d.me);
  return <Page title="S’entraîner" back={back} foot={<Btn k="p big" on={start}>Distribuer</Btn>}>
    <p>Toi et un robot, contre les autres. Leurs visages bougent tout le temps : un seul geste compte.</p>
    <button className="who" onClick={tap(() => setWho(true))}><Ava id={me.av} s={52} /><span><b>{named(me).name}</b><small>C’est toi. Touche pour changer.</small></span><Icon n="next" /></button>
    <h2>Les robots</h2><Seg l="Force des robots" o={[[0, 'Tranquilles'], [1, 'Vifs'], [2, 'Redoutables']]} v={d.skill} on={v => store.up({ skill: v })} /><Seg l="Nombre de joueurs" o={[[4, '4 joueurs'], [6, '6 joueurs'], [8, '8 joueurs']]} v={d.solo} on={v => store.up({ solo: v })} />
    <h2>Le jeu</h2><Modes />
    {who && <PlayerSheet cur={d.me} title="Qui es-tu ?" taken={[]} pick={id => store.up({ me: id })} close={() => setWho(false)} />}</Page>;
}
