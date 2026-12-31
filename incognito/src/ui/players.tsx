/* INCOGNITO — les profils et leur déguisement, gardés sur cet appareil */
import { useState } from 'react'; import { avName, code, COATS, COIFFES, OBJETS, parts, rndAv, SKINS } from '../content/avatars.ts'; import { nameOf, store, type Prof } from '../store.ts'; import { Btn, Icon, Perso, Sheet, tap, Tete, useStore } from './kit.tsx';
export const newProf = () => { const d = store.d, p: Prof = { id: store.uid(), name: '', av: rndAv(d.profiles.map(x => x.av)) }; store.up({ profiles: [...d.profiles, p] }); return p; };
function Vestiaire({ p }: { p: Prof }) {
  const [t, setT] = useState<'o' | 'h' | 'c' | 's'>('o'), a = parts(p.av), set = (o: Partial<typeof a>) => store.setProf(p.id, { av: code({ ...a, ...o }) });
  return <><div className="miroir"><i className="spot" /><Perso av={p.av} s={190} /><button className="ib de" aria-label="Déguisement au hasard" onClick={tap(() => store.setProf(p.id, { av: rndAv([p.av]) }))}><Icon n="dice" /></button></div>
    <div className="onglets" role="tablist">{([['o', 'Objet'], ['h', 'Coiffe'], ['c', 'Manteau'], ['s', 'Teint']] as const).map(([k, n]) => <button key={k} role="tab" aria-selected={t === k} onClick={tap(() => setT(k))}>{n}</button>)}</div>
    {t === 'o' ? <div className="garde">{OBJETS.map((o, i) => <button key={o.id} aria-label={o.n} aria-pressed={a.o === i} onClick={tap(() => set({ o: i }))}><svg viewBox="-46 -34 92 78" dangerouslySetInnerHTML={{ __html: o.s }} /></button>)}</div> : t === 'h' ? <div className="garde">{COIFFES.map((h, i) => <button key={h.id} aria-label={h.n} aria-pressed={a.h === i} onClick={tap(() => set({ h: i }))}><svg viewBox="0 -10 120 80" dangerouslySetInnerHTML={{ __html: (h.b?.('#4a2c14') || '') + h.s('#4a2c14') }} /></button>)}</div>
      : <div className="garde nu">{(t === 'c' ? COATS : SKINS).map((c, i) => <button key={c} aria-label={`${t === 'c' ? 'Manteau' : 'Teint'} ${i + 1}`} aria-pressed={(t === 'c' ? a.c : a.s) === i} style={{ background: c }} onClick={tap(() => set(t === 'c' ? { c: i } : { s: i }))} />)}</div>}</>;
}
/** choix d'une personne, création et retouche ; tout reste sur l'appareil */
export function PlayerSheet({ cur, title, taken, pick, close, edit: e0 }: { cur: string; title: string; taken: string[]; pick: (id: string) => void; close: () => void; edit?: boolean }) {
  const d = useStore(), [edit, setEdit] = useState<string | null>(e0 ? cur : null), [direct] = useState(!!e0);
  if (edit) { const p = store.prof(edit), end = () => { if (direct) close(); else setEdit(null); }; return <Sheet title="Ton déguisement" close={end} foot={<Btn k="p" on={end}>Terminé</Btn>}>
    <label className="field"><span>Prénom</span><input id="prenom" maxLength={12} value={p.name} placeholder={avName(p.av)} autoComplete="off" onChange={e => store.setProf(p.id, { name: e.target.value })} /></label><Vestiaire p={p} />
    {d.profiles.length > 1 && p.id !== d.me && <Btn i="trash" on={() => { store.up({ profiles: d.profiles.filter(x => x.id !== p.id), table: d.table.filter(x => x !== p.id) }); if (direct) close(); else setEdit(null); }}>Supprimer ce profil</Btn>}</Sheet>; }
  return <Sheet title={title} close={close} foot={<Btn i="plus" on={() => { const p = newProf(); pick(p.id); setEdit(p.id); }}>Nouvelle personne</Btn>}>
    <ul className="plist">{d.profiles.map(p => <li key={p.id} className={p.id === cur ? 'on' : ''}><button disabled={p.id !== cur && taken.includes(p.id)} onClick={tap(() => { pick(p.id); close(); })}><Tete av={p.av} s={52} /><b>{nameOf(p)}</b>{p.id === cur ? <Icon n="check" /> : taken.includes(p.id) && <small>déjà là</small>}</button><button className="ed" onClick={tap(() => setEdit(p.id))}>Modifier</button></li>)}</ul></Sheet>;
}
