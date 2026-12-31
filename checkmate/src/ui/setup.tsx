import { useState } from 'react'; import { CAD, store } from '../store.ts'; import { Ava, Btn, Page, Seg, Slider, tap, useStore } from './kit.tsx'; import { PlayerSheet } from './players.tsx'; import { GamePick, Tune } from './regles.tsx';
export function Cadence() { const d = useStore(), c = d.custom, up = (o: Partial<typeof c>) => store.up({ custom: { ...c, ...o } });
  return <><div className="cads">{CAD.map(x => <button key={x.id} aria-pressed={d.cad === x.id} onClick={tap(() => store.up({ cad: x.id }))}><b>{x.n}</b>{x.g && <small>{x.g}</small>}</button>)}</div>
    {d.cad === 'perso' && <div className="box"><Slider id="tb" l="Temps des blancs" v={c.w} min={1} max={90} u=" min" on={v => up({ w: v })} /><Slider id="tn" l="Temps des noirs" v={c.b} min={1} max={90} u=" min" on={v => up({ b: v })} /><Slider id="ti" l="Ajout à chaque coup" v={c.inc} min={0} max={60} u=" s" on={v => up({ inc: v })} /></div>}</>; }
export function Setup({ back, start }: { back: () => void; start: () => void }) {
  const d = useStore(), [slot, setSlot] = useState<'me' | 'vs' | null>(null), A = store.prof(d.me), B = store.prof(d.vs), sc = d.hist.reduce((s, h) => { const p = [h.w.id, h.b.id]; if (!p.includes(A.id) || !p.includes(B.id)) return s; s[h.win === 0 ? 1 : (h.win === 1 ? h.w.id : h.b.id) === A.id ? 0 : 2]++; return s; }, [0, 0, 0]);
  return <Page title="Un téléphone" back={back} foot={<Btn k="p big" on={start}>Commencer</Btn>}>
    <div className="versus"><button onClick={tap(() => setSlot('me'))}><Ava id={A.av} s={92} /><b>{A.name || 'Joueur'}</b></button><div>{sc[0] + sc[1] + sc[2] > 0 ? <><strong>{sc[0]} – {sc[2]}</strong>{sc[1] > 0 && <small>{sc[1]} nulle{sc[1] > 1 ? 's' : ''}</small>}</> : <strong>vs</strong>}</div><button onClick={tap(() => setSlot('vs'))}><Ava id={B.av} s={92} /><b>{B.name || 'Joueur'}</b></button></div>
    <GamePick />
    <h2>Les blancs</h2><Seg l="Qui joue les blancs" o={[['moi', A.name || 'Joueur'], ['alea', 'Au sort'], ['autre', B.name || 'Joueur']]} v={d.white} on={v => store.up({ white: v })} />
    <h2>Horloge</h2><Cadence />
    <h2>Le plateau</h2><Seg l="Orientation" o={[['tour', 'Il tourne'], ['fixe', 'Il est fixe'], ['face', 'Face à face']]} v={d.orient} on={v => store.up({ orient: v })} />
    <p className="note">{d.orient === 'fixe' ? 'Les blancs restent en bas pendant toute la partie.' : d.orient === 'face' ? 'Le téléphone est posé entre vous : le nom et l’horloge d’en face sont à l’envers pour toi.' : 'Le plateau tourne vers le joueur dont c’est le tour.'}</p>
    <Tune me={A.name || 'Joueur'} vs={B.name || 'Joueur'} />
    {slot && <PlayerSheet slot={slot} close={() => setSlot(null)} />}</Page>;
}

