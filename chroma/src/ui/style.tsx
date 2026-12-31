/* CHROMA — changer les cartes, les dos, les tables ; l'aperçu est la vraie scène */
import { useEffect, useRef, useState } from 'react'; import type * as React from 'react'; import { BACK, BACKS, FAMILIES, slotOf } from '../scene/cards.ts'; import { cardOf } from '../engine/rules.ts'; import type { Stage } from '../scene/stage.ts'; import { TABLES } from '../scene/tables.ts'; import { store } from '../store.ts'; import { CardImg, PAIR, SetImg, TableImg } from './images.tsx'; import { Icon, tap, useStore } from './kit.tsx';
type T = 'univers' | 'cartes' | 'dos' | 'tables' | 'fin'; const VIC = [['pluie', 'Pluie d’écailles', 'Quatre couleurs tombent sur toute la table.'], ['vagues', 'Mues', 'La table change de peau, encore et encore.'], ['salves', 'Salves', 'Des éclats partent de partout.']];
/* un chiffre, un pouvoir, un Caméléon qui a choisi, un dos */
const A = [[cardOf(0, 3), cardOf(1, 10), -12, -1], [cardOf(3, 5), cardOf(0, 11), -10, -1], [cardOf(2, 7), cardOf(3, 12), -13, -1], [cardOf(1, 4), cardOf(2, 10), -11, -1]];
export function StylePage({ stage, back }: { stage: Stage; back: () => void }) {
  const d = useStore(), [t, setT] = useState<T>('univers'), hole = useRef<HTMLDivElement>(null), i = useRef(0), l = d.look, show = () => { const r = hole.current!.getBoundingClientRect(); stage.present(A[i.current % 4], { x: r.x + 16, y: r.y + 4, w: r.width - 32, h: r.height - 20 }); };
  useEffect(() => { stage.clear(); show(); const o = new ResizeObserver(show); o.observe(hole.current!); return () => { o.disconnect(); stage.clear(); }; }, []);
  const set = (o: Partial<typeof l>) => { store.up({ look: { ...l, ...o } }); i.current++; if (o.family || o.back) show(); setTimeout(() => stage.tint(i.current & 3, [stage.w / 2, stage.h * .2]), 60); };
  const G = ({ items, cur, on, img, w = '' }: { items: { id: string; n: string }[]; cur: string; on: (id: string) => void; img: (id: string) => React.ReactNode; w?: string }) => <div className={'thumbs ' + w}>{items.map(x => <button key={x.id} aria-pressed={x.id === cur} onClick={tap(() => on(x.id))}>{img(x.id)}<span>{x.n}</span></button>)}</div>;
  const p = PAIR[l.family], uni = p && p[0] === l.back && p[1] === l.table ? l.family : '';
  return <main className="stylep"><header><button className="ib" aria-label="Retour" onClick={tap(back)}><Icon n="back" /></button><h1>Style</h1></header><div className="hole" ref={hole} /><section><div className="tabs" role="tablist">{([['univers', 'Univers'], ['cartes', 'Cartes'], ['dos', 'Dos'], ['tables', 'Tables'], ['fin', 'Victoire']] as [T, string][]).map(([k, n]) => <button key={k} role="tab" aria-selected={k === t} onClick={tap(() => setT(k))}>{n}</button>)}</div><div className="scroll" key={t}>
    {t === 'univers' && <G w="w" items={FAMILIES} cur={uni} on={id => set({ family: id, back: PAIR[id][0], table: PAIR[id][1] })} img={id => <SetImg fam={id} />} />}
    {t === 'cartes' && <G items={FAMILIES} cur={l.family} on={id => set({ family: id })} img={id => <CardImg fam={id} id={slotOf(4, 17)} />} />}
    {t === 'dos' && <G items={BACKS} cur={l.back} on={id => set({ back: id })} img={id => <CardImg fam="" bk={id} id={BACK} />} />}
    {t === 'tables' && <G w="w" items={TABLES} cur={l.table} on={id => set({ table: id })} img={id => <TableImg id={id} />} />}
    {t === 'fin' && <ul className="modes">{VIC.map(([k, n, x]) => <li key={k}><button aria-pressed={d.victory === k} onClick={tap(() => { store.up({ victory: k }); stage.party(k); })}><b>{n}</b><small>{x}</small></button></li>)}</ul>}
  </div></section></main>;
}
