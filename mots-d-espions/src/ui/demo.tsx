/* MOTS D'ESPIONS — la démonstration : une manche en six images, avant la première partie */
import { useEffect, useMemo, useState } from 'react'; import { pub, type Pub } from '../engine/rules.ts'; import { essai, ESSAIS } from '../content/essais.ts'; import { MOUFFETTE } from '../content/contenu.ts'; import { sound } from '../audio/sound.ts'; import { store } from '../store.ts'; import { equipe } from '../scene/themes.ts';
import { Btn, Dessin, Icon, tap, teint, Tete, Volets } from './kit.tsx'; import { Grille } from './scene.tsx'; import { Legende } from './game.tsx';
export function Demo({ done, train }: { done: () => void; train?: () => void }) {
  const [i, setI] = useState(0), [vu, setVu] = useState(0), tm = store.d.cfg.tm, base = useMemo(() => pub(essai(0, tm)), [tm]), key = [...ESSAIS[0].k].map(Number), A = equipe(tm, 0), B = equipe(tm, 1), bons = [0, 3, 7];
  /* les trois mots se découvrent un par un, comme si l'équipe les touchait */
  useEffect(() => { setVu(i > 3 ? 3 : 0); if (i !== 3) return; const T = [900, 2100, 3300].map((ms, k) => setTimeout(() => { setVu(k + 1); sound.found(k + 1); }, ms)); return () => T.forEach(clearTimeout); }, [i]);
  const open = base.words.map((_, c) => bons.slice(0, vu).includes(c) || i === 4 && c === 6), P: Pub = { ...base, open, seen: open.map((o, c) => o ? key[c] : -1) }, neuf = i === 3 && vu ? [bons[vu - 1]] : i === 4 ? [6] : undefined;
  const L: [string, any][] = [
    ['Des mots sur la table', <>Deux équipes, les {A} et les {B}. En vrai, il y a 25 mots. Chaque équipe doit retrouver les siens, mais personne ne sait lesquels…</>],
    ['Sauf les deux chefs', <>Chaque équipe a un chef. Lui seul voit cette grille secrète, avec la couleur de chaque mot.<Legende tm={tm} t={0} n={2} /></>],
    ['Le chef donne un indice', <>Un seul mot, et un nombre. « Plage, 3 » veut dire : trois de nos mots vont avec « plage ». Il n’a pas le droit d’en dire plus.</>],
    ['Son équipe devine', <>Elle touche les mots un par un : Sable, Vague, Parasol. Tant que c’est juste, elle peut continuer.</>],
    ['Une erreur, et c’est aux autres', <ul className="trouve"><li><span className="ico" style={teint(tm, 1)}><Tete a={tm[1][0]} s={34} /></span><span>Un mot des autres : ça les aide, et ton tour s’arrête.</span></li><li><span className="ico" style={{ background: '#d9cfc2' }}><i style={{ display: 'block', width: 34, height: 34 }} /></span><span>Un mot neutre : ton tour s’arrête.</span></li><li><span className="ico" style={{ background: '#86b83a' }}><Dessin d={MOUFFETTE} s={34} /></span><span><b>La mouffette, le mot piège : ton équipe perd tout de suite.</b></span></li></ul>],
    ['Pour gagner', <>La première équipe qui a retrouvé tous ses mots gagne. Il faut au moins quatre personnes : un chef et un devineur par équipe.</>]];
  const fin = i === L.length - 1, next = () => { if (fin) { store.up({ demo: true }); done(); } else setI(i + 1); }, passer = () => { store.up({ demo: true }); done(); };
  return <main className="page demo"><header>{i > 0 ? <button className="ib" aria-label="Retour" onClick={tap(() => setI(i - 1))}><Icon n="back" /></button> : <span className="ib" />}<h1>Comment on joue</h1><button className="passer" onClick={tap(passer)}>Passer</button></header>
    <div className="essaid" style={teint(tm, 0)}><div className="depart"><Volets t={i < 2 ? 'Indice' : 'Plage'} min={8} mute={i !== 2} /><Volets t={i < 2 ? '?' : '3'} k="num" mute /></div><Grille P={P} reg={i === 1 || i === 2 ? key : null} plan={i === 2 ? bons : undefined} neuf={neuf} off /></div>
    <div className="txt" aria-live="polite"><h2>{L[i][0]}</h2>{i === 4 ? L[i][1] : <div>{L[i][1]}</div>}</div><div className="points" aria-hidden="true">{L.map((_, k) => <i key={k} className={k === i ? 'on' : ''} />)}</div>
    <footer>{fin && train && <Btn on={() => { store.up({ demo: true }); train(); }}>M’entraîner seul</Btn>}<Btn k="p big" on={next}>{fin ? 'J’ai compris' : 'Suivant'}</Btn></footer></main>;
}
