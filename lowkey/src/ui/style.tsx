/* LOWKEY — changer les cartes, les dos, les tables ; l'aperçu est la vraie scène */
import { useEffect, useRef, useState } from 'react'; import { BACKS, FAMILIES } from '../scene/cards.ts'; import type { Stage } from '../scene/stage.ts'; import { PALS } from '../scene/paint.ts'; import { TABLES } from '../scene/tables.ts'; import { store } from '../store.ts'; import { CardImg, SetImg, TableImg } from './images.tsx'; import { Icon, tap, useStore } from './kit.tsx';
type T = 'univers' | 'cartes' | 'dos' | 'tables' | 'fin'; const VIC = [['cascade', 'Cascade', 'Les cartes rebondissent jusqu’en bas de l’écran.'], ['bouquet', 'Bouquet', 'Des éclats de couleur dans tout l’écran.'], ['pluie', 'Confettis', 'Une pluie de papiers, du haut vers le bas.']];
const A = [-3, 7, 12, null], B = [0, 4, 9, null];
export function StylePage({ stage, back }: { stage: Stage; back: () => void }) {
  const d = useStore(), [t, setT] = useState<T>('univers'), hole = useRef<HTMLDivElement>(null), demo = useRef<ReturnType<Stage['show']> | null>(null), alt = useRef(false), l = d.look;
  useEffect(() => { const el = hole.current!, box = () => { const r = el.getBoundingClientRect(); return { x: r.x, y: r.y, w: r.width, h: r.height }; }; demo.current = stage.show(box(), A, 'rang'); const o = new ResizeObserver(() => demo.current?.move(box())); o.observe(hole.current!); return () => { o.disconnect(); stage.calm(); }; }, []);
  const set = (o: Partial<typeof l>) => { store.up({ look: { ...l, ...o } }); if (o.family || o.back || o.colors) { alt.current = !alt.current; void demo.current?.flip(alt.current ? B : A); } };
  const G = ({ items, cur, on, img, w = '' }: { items: { id: string; n: string }[]; cur: string; on: (id: string) => void; img: (id: string) => React.ReactNode; w?: string }) => <div className={'thumbs ' + w}>{items.map(x => <button key={x.id} aria-pressed={x.id === cur} onClick={tap(() => on(x.id))}>{img(x.id)}<span>{x.n}</span></button>)}</div>;
  const f = FAMILIES.find(x => x.id === l.family)!, uni = f.back === l.back && f.table === l.table ? f.id : '';
  return <main className="stylep"><header><button className="ib solid" aria-label="Retour" onClick={tap(back)}><Icon n="back" /></button><h1>Style</h1></header><div className="hole" ref={hole} /><section><div className="tabs" role="tablist">{([['univers', 'Univers'], ['cartes', 'Cartes'], ['dos', 'Dos'], ['tables', 'Tables'], ['fin', 'Victoire']] as [T, string][]).map(([k, n]) => <button key={k} role="tab" aria-selected={k === t} onClick={tap(() => setT(k))}>{n}</button>)}</div><div className="scroll" key={t}>
    {t === 'univers' && <G w="w" items={FAMILIES} cur={uni} on={id => { const x = FAMILIES.find(y => y.id === id)!; set({ family: id, back: x.back, table: x.table }); }} img={id => <SetImg fam={id} />} />}
    {t === 'cartes' && <div className="pals" role="group" aria-label="Couleurs des cartes">{PALS.map(p => <button key={p.id} aria-pressed={p.id === (l.colors || PALS[0].id)} onClick={tap(() => set({ colors: p.id }))}><i>{[0, 3, 6, 9, 12, 15].map(i => <u key={i} style={{ background: p.c[i] }} />)}</i>{p.n}</button>)}</div>}
    {t === 'cartes' && <G items={FAMILIES} cur={l.family} on={id => set({ family: id })} img={id => <CardImg fam={id} v={7} />} />}
    {t === 'dos' && <G items={BACKS} cur={l.back} on={id => set({ back: id })} img={id => <CardImg fam="" bk={id} v={null} />} />}
    {t === 'tables' && <G w="w" items={TABLES} cur={l.table} on={id => set({ table: id })} img={id => <TableImg id={id} />} />}
    {t === 'fin' && <ul className="modes">{VIC.map(([k, n, x]) => <li key={k}><button aria-pressed={d.victory === k} onClick={tap(() => { store.up({ victory: k }); stage.calm(); stage.celebrate(k); })}><b>{n}</b><small>{x}</small></button></li>)}</ul>}
  </div></section></main>;
}
