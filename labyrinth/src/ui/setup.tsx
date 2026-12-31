/* LABYRINTH — régler une partie : modes, règles à la carte, solo et téléphone partagé */
import { useEffect, useState } from 'react'; import { type Cfg, cfgText, custom, modeOf, MODES, nameOf, share, store } from '../store.ts'; import { Ava, Btn, Icon, Page, Seg, Switch, tap, useStore } from './kit.tsx'; import { newProf, PlayerSheet } from './players.tsx';
const setCfg = (o: Partial<Cfg>) => { const d = store.d, cfg = { ...d.cfg, ...o }; store.up({ cfg, perso: { ...d.perso, [d.mode]: cfg } }); };
const pickMode = (id: string) => store.up({ mode: id, cfg: { ...modeOf(id).cfg, ...store.d.perso[id] } });
/** le plan de chaque mode, dessiné au trait */
const PLAN: Record<string, string> = { classique: 'M6 14H24M30 6V24M12 30H30', cles: 'M15 20a6 6 0 1 1 0-.010M15 20H33V27M27 20V25', ponts: 'M6 18H34M20 27V9M16 13l4-4 4 4', rouages: 'M31 20a11 11 0 1 1-3.500-8M29 5v8h-8', eclair: 'M22 5L11 22H20L18 35L29 18H20z' };
/** un nombre qu'on règle au pas près */
const Step = ({ l, d, v, min, max, on }: { l: string; d?: string; v: number; min: number; max: number; on: (v: number) => void }) => <div className="pas"><span>{l}{d && <small>{d}</small>}</span><button aria-label={`Moins, ${l}`} disabled={v <= min} onClick={tap(() => on(v - 1))}><svg className="i" viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path d="M5 12h14" /></svg></button><output>{v}</output><button aria-label={`Plus, ${l}`} disabled={v >= max} onClick={tap(() => on(v + 1))}><Icon n="plus" s={22} /></button></div>;
export function Modes() {
  const d = useStore(), [more, setMore] = useState(false), c = d.cfg, own = custom(d.mode, c), extra = d.mode !== 'classique';
  const row = (m: typeof MODES[number]) => { const o = d.perso[m.id], ch = o && custom(m.id, o); return <li key={m.id}><button aria-pressed={d.mode === m.id} onClick={tap(() => pickMode(m.id))}><svg viewBox="0 0 40 40" width="40" height="40" aria-hidden="true"><path d={PLAN[m.id]} /></svg><span><b>{m.n}</b><small>{ch ? 'À ta façon : ' + cfgText(o) : m.d}</small></span></button></li>; };
  const panel = <>
    <button className="btn perso" aria-expanded={more} onClick={tap(() => setMore(!more))}><span>Personnaliser {modeOf(d.mode).n}</span><Icon n={more ? 'close' : 'next'} s={20} /></button>
    {more && <div className="fin">{own && <button className="lien" onClick={tap(() => { const p = { ...d.perso }; delete p[d.mode]; store.up({ cfg: { ...modeOf(d.mode).cfg }, perso: p }); })}>Remettre les règles d’origine</button>}
      <h3>Plateau</h3><Seg l="Plateau" o={([5, 7, 9, 11, 13] as const).map(n => [n, `${n} × ${n}`] as [typeof n, string])} v={c.n} on={v => setCfg({ n: v })} />
      <Step l="Barrières chacun" d={`À trois : ${share(c.w, 3)}. À quatre : ${share(c.w, 4)}.`} v={c.w} min={0} max={20} on={v => setCfg({ w: v })} />
      {extra && <><Step l="Clés chacun" v={c.k} min={0} max={9} on={v => setCfg({ k: v })} /><Step l="Passerelles chacun" v={c.b} min={0} max={5} on={v => setCfg({ b: v })} /><Switch l="Plaques tournantes" d="Quatre carrés du sol tournent avec une clé." v={c.r} on={v => setCfg({ r: v })} /></>}
      <h3>Qui commence</h3><Seg l="Qui commence" o={[['sort', 'Au hasard'], ['moi', 'Moi'], ['autre', 'L’autre']]} v={c.f} on={v => setCfg({ f: v })} />
      <h3>Sauter par-dessus</h3><Seg l="Sauter par-dessus" o={[[0, 'Tout droit ou de biais'], [1, 'Tout droit'], [2, 'Jamais']]} v={c.j} on={v => setCfg({ j: v })} />
      <h3>Barrières de plus pour équilibrer</h3><Seg l="Barrières de plus" o={[[-3, 'Moi +3'], [-1, 'Moi +1'], [0, 'Égal'], [1, 'Eux +1'], [3, 'Eux +3']]} v={c.av} on={v => setCfg({ av: v })} />
      <h3>Temps chacun</h3><Seg l="Temps" o={[[0, 'Libre'], [60, '1 min'], [120, '2 min'], [300, '5 min'], [600, '10 min']]} v={c.t} on={v => setCfg({ t: v, inc: v ? c.inc : 0 })} />
      {c.t > 0 && <><h3>Secondes gagnées à chaque coup</h3><Seg l="Secondes gagnées" o={[0, 2, 5, 10].map(n => [n, n ? '+' + n : 'Aucune'] as [number, string])} v={c.inc} on={v => setCfg({ inc: v })} /></>}
      <Switch l="Nulle si ça tourne en rond" d="La même position trois fois, et personne ne gagne." v={c.z} on={v => setCfg({ z: v })} /></div>}</>;
  return <><h2>Jeu de base</h2><ul className="modes">{row(MODES[0])}</ul>{!extra && panel}<h2>Modes en plus</h2><ul className="modes">{MODES.slice(1).map(row)}</ul>{extra && panel}</>;
}
export const Me = () => { const d = useStore(), [who, setWho] = useState(false), me = store.prof(d.me); return <><button className="who" onClick={tap(() => setWho(true))}><Ava p={me} s={64} /><span><b>{nameOf(me)}</b><small>Changer de coureur</small></span><Icon n="next" /></button>{who && <PlayerSheet cur={d.me} title="Qui es-tu ?" taken={[]} pick={id => store.up({ me: id })} close={() => setWho(false)} />}</>; };
const Bots = () => { const d = useStore(); return <><h2>Niveau des robots</h2><Seg l="Niveau des robots" o={[[0, 'Tranquille'], [1, 'Malin'], [2, 'Redoutable']]} v={d.skill} on={v => store.up({ skill: v })} /></>; };
export function Solo({ back, start }: { back: () => void; start: () => void }) {
  const d = useStore(); return <Page title="Solo" back={back} foot={<Btn k="p big" on={start}>Commencer</Btn>}><Me /><h2>Sur le plateau</h2><Seg l="Nombre de coureurs" o={[[2, 'Un robot'], [3, 'Deux'], [4, 'Trois']]} v={d.solo} on={v => store.up({ solo: v })} /><Bots /><Modes /></Page>;
}
export function Passe({ back, start }: { back: () => void; start: (ids: string[], bots: number) => void }) {
  /* on est toujours le premier autour de la table */ useEffect(() => { if (!store.d.table.some(i => store.d.profiles.some(p => p.id === i))) store.up({ table: [store.d.me] }); }, []);
  const d = useStore(), ids = d.table.filter(i => d.profiles.some(p => p.id === i)).slice(0, 4), [bots, setBots] = useState(0), [pick, setPick] = useState(-1), n = ids.length + bots, set = (l: string[]) => store.up({ table: l });
  return <Page title="Un seul téléphone" back={back} foot={<Btn k="p big" off={ids.length < 2} on={() => start(ids, bots)}>{ids.length < 2 ? 'Il faut deux joueurs' : 'Commencer'}</Btn>}>
    <ul className="gens">{ids.map((id, i) => { const p = store.prof(id); return <li key={id}><button onClick={tap(() => setPick(i))}><Ava p={p} s={76} /><b>{nameOf(p)}</b></button><button className="x" aria-label={`Retirer ${nameOf(p)}`} onClick={tap(() => set(ids.filter(x => x !== id)))}><Icon n="close" s={16} /></button></li>; })}{n < 4 && <li><button className="plus" onClick={tap(() => { const free = d.profiles.find(p => !ids.includes(p.id)); if (free) { set([...ids, free.id]); if (!free.name) setPick(ids.length); } else { const p = newProof(ids); setPick(p); } })}><i><Icon n="plus" s={28} /></i><b>Ajouter</b></button></li>}</ul>
    <Switch l="Plateau face à celui qui joue" d="Celui qui joue a toujours son départ en bas." v={d.follow} on={v => store.up({ follow: v, ...(v ? { face: false } : {}) })} />{n < 3 && <Switch l="Face à face" d="Le téléphone est posé entre vous : les textes d’en haut se lisent d’en face." v={d.face} on={v => store.up({ face: v, ...(v ? { follow: false } : {}) })} />}
    {ids.length < 4 && ids.length > 1 && <><h2>Robots en plus</h2><Seg l="Robots en plus" o={[0, 1, 2].filter(b => ids.length + b <= 4).map(b => [b, b ? String(b) : 'Aucun'] as [number, string])} v={bots} on={setBots} /></>}{bots > 0 && <Bots />}<Modes />
    {pick >= 0 && ids[pick] && <PlayerSheet cur={ids[pick]} title="Qui joue ici ?" taken={ids} pick={id => set(ids.map((x, i) => i === pick ? id : x))} close={() => setPick(-1)} edit={!store.prof(ids[pick]).name} />}</Page>;
}
const newProof = (ids: string[]) => { const p = newProf(); store.up({ table: [...ids, p.id] }); return ids.length; };
