/* BLUFF — règles, réglages, parties passées */
import { useState } from 'react'; import { store } from '../store.ts'; import { modeName } from '../store.ts'; import { canMove } from './motion.ts'; import { Ava, Bid, Btn, Face, Page, Seg, Slider, Switch, useStore } from './kit.tsx';
/** l'exemple à toucher : trois gobelets, une annonce, on soulève pour compter */
function Exemple() {
  const H = [[1, 4, 4, 6, 2], [3, 4, 5, 5, 6], [1, 2, 4, 3, 3]], [v, set] = useState(false), n = H.flat().filter(d => d === 4 || d === 1).length;
  return <div className="exemple"><p>Quelqu’un annonce <Bid q={5} v={4} wild s={26} /></p><div className={v ? 'vu' : ''}>{H.map((h, i) => <ul key={i}>{h.map((d, j) => <li key={j}><Face v={v ? d : 0} s={26} k={v ? d === 4 || d === 1 ? 'ok' : 'non' : ''} /></li>)}</ul>)}</div><button className="lien" onClick={() => set(!v)}>{v ? 'Recouvrir' : 'Soulever pour compter'}</button><p className="res" aria-live="polite">{v ? `Quatre 4 et deux jokers : ${n} dés. C’était vrai, celui qui a crié perd un dé.` : 'Tu cries « Menteur ! »'}</p></div>;
}
export function Rules({ back, play }: { back: () => void; play?: () => void }) {
  return <Page title="Règles" back={back} k="rules" foot={play && <Btn k="p big" on={play}>Essayer contre un robot</Btn>}>
    <section><h2>Personne ne voit tout</h2><p>Chacun secoue ses dés sous son gobelet et ne regarde que les siens. Puis on parie, à tour de rôle, sur les dés de <b>toute la table</b>.</p></section>
    <section><h2>Annoncer</h2><p><Bid q={5} v={4} wild s={26} /> veut dire : « il y a au moins cinq 4 sous tous les gobelets ». Le suivant doit monter : plus de dés, ou la même quantité avec une valeur plus haute.</p></section>
    <section><h2>Menteur !</h2><p>À ton tour, au lieu de monter, tu peux contester. On soulève tout et on compte. S’il y a moins de dés que prévu, le bluffeur perd un dé. Sinon, c’est toi.</p><Exemple /></section>
    <section><h2>Les jokers</h2><p className="ligne"><Face v={1} s={40} /><span>Le 1 compte avec toutes les valeurs. On ne peut pas ouvrir une manche avec lui.</span></p><p>On peut annoncer des jokers en divisant la quantité par deux, arrondie au-dessus : <Bid q={5} v={6} wild s={22} /> puis <Bid q={3} v={1} wild s={22} />. Pour revenir aux autres valeurs, il faut le double plus un : <Bid q={7} v={2} wild s={22} />.</p></section>
    <section><h2>Perdre et gagner</h2><p>Celui qui perd un dé ouvre la manche suivante. Sans dé, on est éliminé. Le dernier qui en garde un gagne.</p></section>
    <section><h2>Palifico</h2><p>Quand quelqu’un tombe à un seul dé pour la première fois, il ouvre une manche spéciale. Les jokers ne comptent plus, et tout le monde garde la valeur qu’il a choisie.</p></section>
    <h1 className="part">Modes et réglages ajoutés</h1><p>Ils ne changent rien au Perudo de base tant que tu ne les choisis pas.</p><section><h2>Pile !</h2><p>Tout le monde sauf celui qui vient d’annoncer peut crier « Pile ! », même hors de son tour. Si le compte est exact, il récupère un dé. Sinon, il en perd un.</p></section>
    <section><h2>Express</h2><p>Trois dés chacun, vingt secondes par tour. Celui qui a tort perd autant de dés que l’écart avec l’annonce.</p></section>
    <section><h2>Dix manches</h2><p>Tout le monde garde ses dés jusqu’au bout. On compte les dés perdus, et le plus petit total gagne.</p></section>
    <section><h2>À voix haute</h2><p>Les téléphones servent de gobelets et vous annoncez entre vous. Quand quelqu’un conteste, touchez « Tout soulever », puis désignez qui perd un dé.</p></section>
    <p className="note">Ce sont les règles traditionnelles du Perudo, aussi appelé Dudo. Les usages varient d’une table à l’autre : « Personnaliser le Perudo » permet de retrouver les tiens et de les garder. Les dés sont tirés au hasard avant l’animation, qui ne change jamais le résultat.</p></Page>;
}
export function Settings({ back }: { back: () => void }) {
  const d = useStore(), [ask, setAsk] = useState(false), [no, setNo] = useState(false);
  return <Page title="Réglages" back={back}>
    <h2>Son</h2><Switch l="Son" v={d.sound} on={v => store.up({ sound: v })} />{d.sound && <><Slider id="volume" l="Volume" v={Math.round(d.vol * 100)} min={10} max={100} step={5} u=" %" on={v => store.up({ vol: v / 100 })} /><Slider id="musique" l="Musique de table" v={Math.round(d.music * 100)} min={0} max={100} step={5} u=" %" on={v => store.up({ music: v / 100 })} /></>}<Switch l="Vibrations" v={d.haptic} on={v => store.up({ haptic: v })} />
    <h2>Mes dés</h2><Switch l="Les montrer tout de suite" d="Sinon, touche ton gobelet pour regarder." v={d.show} on={v => store.up({ show: v })} /><Switch l="Lancer automatique" d="Le gobelet se secoue et se pose tout seul." v={d.quick} on={v => store.up({ quick: v })} />
    {canMove() && <Switch l="Secouer le téléphone" d={no ? 'Ton téléphone a refusé l’accès au mouvement.' : 'En plus du doigt.'} v={d.motion} on={v => { if (!v) store.up({ motion: false }); else { const D = (window as any).DeviceMotionEvent; void Promise.resolve(D.requestPermission ? D.requestPermission() : 'granted').then((r: string) => { setNo(r !== 'granted'); store.up({ motion: r === 'granted' }); }, () => setNo(true)); } }} />}
    <Switch l="Afficher les chances" d="La probabilité de l’annonce, d’après tes dés." v={d.odds} on={v => store.up({ odds: v })} />
    <h2>Animations</h2><Seg l="Intensité des animations" o={[[0, 'Aucune'], [1, 'Calmes'], [2, 'Vives'], [3, 'Amples']]} v={d.level} on={v => store.up({ level: v })} /><Switch l="Décor vivant" d="À couper pour garder de la batterie." v={d.ambient} on={v => store.up({ ambient: v })} />
    <h2>Données</h2><p className="note">Tout reste sur cet appareil. Entre amis, le téléphone qui invite tient la partie et connaît tous les dés ; chaque autre téléphone ne reçoit que les siens.</p>{!ask ? <Btn i="trash" on={() => setAsk(true)}>Tout effacer</Btn> : <Btn k="warn" on={() => store.wipe()}>Oui, effacer mes gobelets et mes parties</Btn>}
  </Page>;
}
export function History({ back }: { back: () => void }) {
  const d = useStore(), t = d.tally, pc = (a: number, b: number) => b ? `${Math.round(a / b * 100)} %` : 'aucun'; return <Page title="Parties" back={back}>{!d.hist.length ? <p className="empty">Tes parties terminées arrivent ici, avec ton flair et ton culot.</p> : <>
    {t.games > 0 && <dl className="flair"><div><dt>Victoires</dt><dd>{t.wins}<small> sur {t.games}</small></dd></div><div><dt>Flair</dt><dd>{pc(t.caught, t.doubt)}</dd><small>menteurs démasqués</small></div><div><dt>Culot</dt><dd>{pc(t.held0 - t.held, t.held0)}</dd><small>annonces contestées qui étaient fausses</small></div></dl>}
    <ul className="hist">{d.hist.map(h => <li key={h.id}><span className="duo">{h.r.slice(0, 4).map((p, i) => <Ava key={i} p={p} s={i ? 34 : 50} />)}</span><span><b>{h.won ? 'Gagnée' : `${h.r[0]?.name} gagne`}</b><small>{modeName(h.mode)}, {h.rd} manches, {new Date(h.d).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long' })}</small></span></li>)}</ul></>}</Page>;
}
