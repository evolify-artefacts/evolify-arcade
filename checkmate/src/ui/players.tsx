import { useState } from 'react'; import { AVATARS } from '../content/avatars.ts'; import { store, type Prof } from '../store.ts'; import { Ava, Btn, Icon, Sheet, tap, useStore } from './kit.tsx';
/** choix d'un joueur, création et retouche du profil ; tout reste sur l'appareil */
export function PlayerSheet({ slot, close }: { slot: 'me' | 'vs'; close: () => void }) {
  const d = useStore(), [edit, setEdit] = useState<string | null>(null), cur = d[slot], other = slot === 'me' ? d.vs : d.me;
  const pick = (p: Prof) => { if (p.id === other) store.up(slot === 'me' ? { me: p.id, vs: cur } : { vs: p.id, me: cur }); else store.up({ [slot]: p.id }); close(); };
  if (edit) { const p = store.prof(edit); return <Sheet title="Profil" close={() => setEdit(null)} foot={<Btn k="p" on={() => { if (!p.name.trim()) store.setProf(p.id, { name: 'Joueur' }); setEdit(null); }}>Terminé</Btn>}>
    <label className="field"><span>Prénom</span><input id="prenom" maxLength={16} value={p.name} autoComplete="off" onChange={e => store.setProf(p.id, { name: e.target.value })} /></label>
    <div className="avs">{AVATARS.map(a => <button key={a.id} aria-label={a.n} aria-pressed={a.id === p.av} onClick={tap(() => store.setProf(p.id, { av: a.id }))}><Ava id={a.id} s={72} /></button>)}</div>
    {d.profiles.length > 2 && p.id !== d.me && p.id !== d.vs && <Btn i="trash" on={() => { store.up({ profiles: d.profiles.filter(x => x.id !== p.id) }); setEdit(null); }}>Supprimer ce profil</Btn>}</Sheet>; }
  return <Sheet title={slot === 'me' ? 'Qui joue ici ?' : 'Contre qui ?'} close={close} foot={<Btn i="plus" on={() => { const free = AVATARS.find(a => !d.profiles.some(p => p.av === a.id)) || AVATARS[0], p = { id: store.uid(), name: '', av: free.id }; store.up({ profiles: [...d.profiles, p], [slot]: p.id }); setEdit(p.id); }}>Nouveau joueur</Btn>}>
    <ul className="plist">{d.profiles.map(p => <li key={p.id} className={p.id === cur ? 'on' : ''}><button onClick={tap(() => pick(p))}><Ava id={p.av} s={48} /><b>{p.name || 'Joueur'}</b>{p.id === cur && <Icon n="check" />}</button><button className="ed" onClick={tap(() => setEdit(p.id))}>Modifier</button></li>)}</ul></Sheet>;
}
