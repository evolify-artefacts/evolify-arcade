/* BAC — les profils et leur timbre, gardés sur cet appareil */
import { useState } from 'react'; import { avName, BETES, CHAPEAUX, code, ENCRES, FONDS, parts, rndAv } from '../content/avatars.ts';
import { nameOf, store, type Prof } from '../store.ts'; import { Btn, Icon, Seg, Sheet, tap, Timbre, useStore } from './kit.tsx';
export const newProf = () => { const d = store.d, p: Prof = { id: store.uid(), name: '', av: rndAv(d.profiles.map(x => x.av)) }; store.up({ profiles: [...d.profiles, p] }); return p; };
function Atelier({ p }: { p: Prof }) {
  const [t, setT] = useState<'b' | 'h' | 'c' | 'f'>('b'), a = parts(p.av), L = { b: BETES.map(x => x.n), h: CHAPEAUX.map(x => x.n), c: ENCRES.map((_, i) => `Encre ${i + 1}`), f: FONDS }[t];
  return <><div className="miroir"><Timbre av={p.av} s={150} k="bouge" /><button className="ib de" aria-label="Portrait au hasard" onClick={tap(() => store.setProf(p.id, { av: rndAv([p.av]) }))}><Icon n="dice" /></button></div>
    <Seg l="Partie du portrait" o={[['b', 'Animal'], ['h', 'Chapeau'], ['c', 'Encre'], ['f', 'Fond']]} v={t} on={setT} />
    <div className="garde">{L.map((n, i) => <button key={n} aria-label={n} aria-pressed={a[t] === i} onClick={tap(() => store.setProf(p.id, { av: code({ ...a, [t]: i }) }))}><Timbre av={code({ ...a, [t]: i })} s={62} /></button>)}</div></>;
}
/** choix d'une personne, création et retouche ; tout reste sur l'appareil */
export function PlayerSheet({ cur, title, taken, pick, close, edit: e0 }: { cur: string; title: string; taken: string[]; pick: (id: string) => void; close: () => void; edit?: boolean }) {
  const d = useStore(), [edit, setEdit] = useState<string | null>(e0 ? cur : null), [direct] = useState(!!e0);
  if (edit) { const p = store.prof(edit), end = () => { if (direct) close(); else setEdit(null); }; return <Sheet title="Ton portrait" close={end} foot={<Btn k="p" on={end}>Terminé</Btn>}>
    <label className="field"><span>Prénom</span><input id="prenom" maxLength={12} value={p.name} placeholder={avName(p.av)} autoComplete="off" onChange={e => store.setProf(p.id, { name: e.target.value })} /></label><Atelier p={p} />
    {d.profiles.length > 1 && p.id !== d.me && <Btn i="trash" on={() => { store.up({ profiles: d.profiles.filter(x => x.id !== p.id), table: d.table.filter(x => x !== p.id) }); if (direct) close(); else setEdit(null); }}>Supprimer ce profil</Btn>}</Sheet>; }
  return <Sheet title={title} close={close} foot={<Btn i="plus" on={() => { const p = newProf(); pick(p.id); setEdit(p.id); }}>Nouvelle personne</Btn>}>
    <ul className="plist">{d.profiles.map(p => <li key={p.id} className={p.id === cur ? 'on' : ''}><button disabled={p.id !== cur && taken.includes(p.id)} onClick={tap(() => { pick(p.id); close(); })}><Timbre av={p.av} s={46} /><b>{nameOf(p)}</b>{p.id === cur ? <Icon n="check" /> : taken.includes(p.id) && <small>déjà là</small>}</button><button className="ed" onClick={tap(() => setEdit(p.id))}>Modifier</button></li>)}</ul></Sheet>;
}
