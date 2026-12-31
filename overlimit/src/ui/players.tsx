/* OVERLIMIT — les profils, gardés sur cet appareil */
import { useState } from 'react'; import { AVATARS } from '../content/avatars.ts'; import { nameOf, store, type Prof } from '../store.ts'; import { Ava, Btn, Icon, Sheet, tap, useStore } from './kit.tsx';
export const newProf = () => { const d = store.d, free = AVATARS.find(a => !d.profiles.some(p => p.av === a.id)) || AVATARS[0], p: Prof = { id: store.uid(), name: '', av: free.id }; store.up({ profiles: [...d.profiles, p] }); return p; };
/** choix d'un joueur, création et retouche du profil ; tout reste sur l'appareil */
export function PlayerSheet({ cur, title, taken, pick, close, edit: e0 }: { cur: string; title: string; taken: string[]; pick: (id: string) => void; close: () => void; edit?: boolean }) {
  const d = useStore(), [edit, setEdit] = useState<string | null>(e0 ? cur : null), [direct] = useState(!!e0);
  if (edit) { const p = store.prof(edit), end = () => { if (!p.name.trim()) store.setProf(p.id, { name: AVATARS.find(a => a.id === p.av)?.n || 'Joueur' }); if (direct) close(); else setEdit(null); }; return <Sheet title="Profil" close={end} foot={<Btn k="p" on={end}>Terminé</Btn>}>
    <label className="field"><span>Prénom</span><input id="prenom" maxLength={14} value={p.name} autoComplete="off" onChange={e => store.setProf(p.id, { name: e.target.value })} /></label>
    <div className="avs">{AVATARS.map(a => <button key={a.id} aria-label={a.n} aria-pressed={a.id === p.av} onClick={tap(() => store.setProf(p.id, { av: a.id }))}><Ava id={a.id} s={72} /></button>)}</div>
    {d.profiles.length > 1 && p.id !== d.me && <Btn i="trash" on={() => { store.up({ profiles: d.profiles.filter(x => x.id !== p.id) }); setEdit(null); }}>Supprimer ce profil</Btn>}</Sheet>; }
  return <Sheet title={title} close={close} foot={<Btn i="plus" on={() => { const p = newProf(); pick(p.id); setEdit(p.id); }}>Nouveau joueur</Btn>}>
    <ul className="plist">{d.profiles.map(p => <li key={p.id} className={p.id === cur ? 'on' : ''}><button disabled={p.id !== cur && taken.includes(p.id)} onClick={tap(() => { pick(p.id); close(); })}><Ava id={p.av} s={48} /><b>{nameOf(p)}</b>{p.id === cur ? <Icon n="check" /> : taken.includes(p.id) && <small>déjà assis</small>}</button><button className="ed" onClick={tap(() => setEdit(p.id))}>Modifier</button></li>)}</ul></Sheet>;
}
