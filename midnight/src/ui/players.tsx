/* MIDNIGHT — les profils et leur silhouette, gardés sur cet appareil */
import { useState } from 'react'; import { avName, code, COIFFES, COLS, LAMPES, LAMPES_N, OBJETS, parts, type Part, PROFILS, rndAv, svgAv } from '../content/shadows.ts'; import { nameOf, store, type Prof } from '../store.ts'; import { Btn, Icon, Sheet, tap, useStore, Vitre } from './kit.tsx';
export const newProf = () => { const d = store.d, p: Prof = { id: store.uid(), name: '', av: rndAv(d.profiles.map(x => x.av)) }; store.up({ profiles: [...d.profiles, p] }); return p; };
const TABS: [string, Part[] | null][] = [['Profil', PROFILS], ['Coiffe', COIFFES], ['Col', COLS], ['Objet', OBJETS], ['Lampe', null]];
function Vestiaire({ p }: { p: Prof }) {
  const [t, setT] = useState(1), a = parts(p.av), u = store.d.uni, set = (i: number, v: number) => { const b = [...a]; b[i] = v; store.setProf(p.id, { av: code(b) }); }, L = TABS[t][1], alone = (i: number) => { const b = t === 0 ? [i, 0, 0, 0, a[4]] : t === 1 ? [a[0], i, 0, 0, a[4]] : t === 2 ? [a[0], a[1], i, 0, a[4]] : [a[0], a[1], a[2], i, a[4]]; return code(b); };
  return <><div className="miroir"><Vitre av={p.av} s={190} u={u} /><button className="ib de" aria-label="Silhouette au hasard" onClick={tap(() => store.setProf(p.id, { av: rndAv([p.av]) }))}><Icon n="dice" /></button></div>
    <div className="onglets" role="tablist">{TABS.map(([n], i) => <button key={n} role="tab" aria-selected={t === i} onClick={tap(() => setT(i))}>{n}</button>)}</div>
    {L ? <div className="garde">{L.map((o, i) => <button key={o.n} aria-label={o.n} aria-pressed={a[t] === i} onClick={tap(() => set(t, i))} style={{ background: LAMPES[a[4]], color: LAMPES[a[4]] }}><svg viewBox={t === 1 ? '-10 -22 120 120' : '-10 -14 120 126'} dangerouslySetInnerHTML={{ __html: svgAv(alone(i), '#17040f') }} /></button>)}</div>
      : <div className="garde nu">{LAMPES.map((c, i) => <button key={c} aria-label={LAMPES_N[i]} aria-pressed={a[4] === i} style={{ background: c }} onClick={tap(() => set(4, i))} />)}</div>}</>;
}
/** choix d'une personne, création et retouche ; tout reste sur l'appareil */
export function PlayerSheet({ cur, title, taken, pick, close, edit: e0 }: { cur: string; title: string; taken: string[]; pick: (id: string) => void; close: () => void; edit?: boolean }) {
  const d = useStore(), [edit, setEdit] = useState<string | null>(e0 ? cur : null), [direct] = useState(!!e0);
  if (edit) { const p = store.prof(edit), end = () => { if (direct) close(); else setEdit(null); }; return <Sheet title="Ta silhouette" close={end} foot={<Btn k="p" on={end}>Terminé</Btn>}>
    <label className="field"><span>Prénom</span><input id="prenom" maxLength={12} value={p.name} placeholder={avName(p.av)} autoComplete="off" onChange={e => store.setProf(p.id, { name: e.target.value })} /></label><Vestiaire p={p} />
    {d.profiles.length > 1 && p.id !== d.me && <Btn i="trash" on={() => { store.up({ profiles: d.profiles.filter(x => x.id !== p.id), table: d.table.filter(x => x !== p.id) }); if (direct) close(); else setEdit(null); }}>Supprimer ce profil</Btn>}</Sheet>; }
  return <Sheet title={title} close={close} foot={<Btn i="plus" on={() => { const p = newProf(); pick(p.id); setEdit(p.id); }}>Nouvelle personne</Btn>}>
    <ul className="plist">{d.profiles.map(p => <li key={p.id} className={p.id === cur ? 'on' : ''}><button disabled={p.id !== cur && taken.includes(p.id)} onClick={tap(() => { pick(p.id); close(); })}><Vitre av={p.av} s={46} u={d.uni} /><b>{nameOf(p)}</b>{p.id === cur ? <Icon n="check" /> : taken.includes(p.id) && <small>déjà là</small>}</button><button className="ed" onClick={tap(() => setEdit(p.id))}>Modifier</button></li>)}</ul></Sheet>;
}
