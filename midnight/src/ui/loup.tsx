/* MIDNIGHT — les écrans propres au Loup-Garou : les gestes de la nuit, et le maître du jeu quand le téléphone est au centre */
import { useEffect, useRef, useState, type ReactNode } from 'react'; import { calm, living, NOBODY, type Pub, type Role, type Secret, type State } from '../engine/rules.ts'; import { called, couple, dorment, meute, potion, quiJoue } from '../engine/loup.ts'; import { LG } from '../content/worlds.ts'; import { haptic, sound, voice } from '../audio/sound.ts'; import { store } from '../store.ts'; import { Fenetres } from './decor.tsx'; import { Btn, Icon, list, plural, tap } from './kit.tsx'; import { infos, Lune, Tenir } from './volets.tsx'; import { Figure } from './figure.tsx'; import { type C, Dock } from './game.tsx';
const choisi = () => { sound.pick(); haptic.tap(10); };
/** les deux cartes du milieu */
const Cartes = ({ c, ce, on }: { c: C; ce: Role[]; on: (q: number) => void }) => <><ul className="cartes">{ce.map((r, i) => <li key={i}><button onClick={tap(() => on(i))}><span className="niche"><Figure r={r} u={c.f} /></span><b>Prendre {c.w.r[r]!.a.replace('un simple ', 'le ').replace(/^un /, 'le ')}</b></button></li>)}</ul>{!ce.every(r => r === 's') ? <Btn on={() => on(NOBODY)}>Garder ma carte</Btn> : <small>Deux Loups-garous : il faut en prendre un.</small>}</>;
/** Cupidon et la Sorcière choisissent sur les fenêtres ; ce crochet garde leur choix */
function useMain(c: C, p: number, s: Secret) {
  const [a, setA] = useState<number[]>([]), [heal, setHeal] = useState(false), { P, N } = c, cup = s.j === 'a', pr = s.pr ?? -1, po = s.po || 0, b = P.cfg.b!, peut = pr >= 0 && !!(po & 1) && (pr !== p || b.soi), tue = !!(po & 2) && (b.deux || !heal);
  const can = (i: number) => P.alive[i] && (cup || (tue && i !== p && i !== s.lo && !(heal && i === pr))), touch = (i: number) => { if (!can(i)) return; choisi(); setA(a.includes(i) ? a.filter(x => x !== i) : cup ? [...a.slice(-1), i] : [i]); }, k = a[0] ?? -1;
  const dock = (go: (q: number) => void): ReactNode => cup ? <><p>{c.w.ask.a} Tu peux te choisir.</p><Btn k="p big" off={a.length < 2} on={() => { sound.ok(); go(couple(a[0], a[1])); }}>{a.length < 2 ? a.length ? 'Touche une deuxième fenêtre' : 'Touche deux fenêtres' : `Unir ${list(a.map(N))}`}</Btn></>
    : <><p>{pr >= 0 ? pr === p ? 'Cette nuit, la victime des loups, c’est toi.' : <>Victime des loups : <b>{N(pr)}</b>.</> : 'Les loups n’ont tué personne cette nuit.'}</p>{peut && <Btn k={heal ? 'r' : ''} i={heal ? 'check' : undefined} on={() => { setHeal(!heal); if (!heal && (!b.deux || k === pr)) setA([]); }}>{pr === p ? 'Me guérir' : `Guérir ${N(pr)}`}</Btn>}{po > 0 && <small>{po === 3 ? 'Il te reste tes deux potions.' : po === 1 ? 'Il te reste la potion de guérison.' : 'Il te reste le poison.'}{tue ? ' Pour empoisonner, touche une fenêtre.' : ''}</small>}
      <Btn k="p big" on={() => { sound.ok(); go(potion(heal, k)); }}>{k >= 0 ? heal ? `Guérir, et empoisonner ${N(k)}` : `Empoisonner ${N(k)}` : heal ? 'Donner la potion' : 'Ne rien faire'}</Btn></>;
  return { can, touch, dock, sel: a };
}
/* ——— chacun son téléphone, ou le téléphone de main en main ——— */
export function NuitL({ c, p, s, say, wait, next }: { c: C; p: number; s: Secret; say: string; wait: number[]; next?: () => void }) {
  const { P, t, w, N } = c, M = useMain(c, p, s), j = s.j, fini = s.q !== -1, left = wait.filter(i => i !== p).length, L = infos(s, P, c.u), go = (q: number) => { t.do({ k: 'pick', p, q }); sound.ok(); };
  const dodo = P.st === 0 ? [P.comp.includes('o') ? 'le Voleur' : '', P.comp.includes('a') ? 'Cupidon' : ''].filter(Boolean).join(', puis ') + (P.comp.includes('o') && P.comp.includes('a') ? ' agissent' : ' agit') : 'la Sorcière prépare ses potions';
  return <><Fenetres sel={fini ? -1 : M.sel[0] ?? -1} on={fini || (j !== 'a' && j !== 'p') ? undefined : M.touch} g={c.g(i => ({ n: i === p ? 'Toi' : N(i), k: !fini && M.sel.includes(i) ? 'sel' : '', mute: !fini && (j === 'a' || j === 'p') && !M.can(i), tag: !next && P.done[i] ? <Icon n="check" s={15} /> : undefined }))} />
    <Dock h={say}>{!fini && !t.sent ? j === 'z' ? <><p>Pendant que {dodo}, tu dors.</p><Btn k="p big" on={() => go(p)}>Garder les yeux fermés</Btn></>
      : j === 'e' ? <><p>{w.ask.e}</p><small>Tu entreverrais deux personnes, dont un loup.{P.cfg.b!.risque ? ` Les loups te surprennent ${P.cfg.b!.risque} fois sur cent.` : ''}</small><Btn on={() => go(NOBODY)}>Entrouvrir les volets</Btn><Btn k="p big" on={() => go(p)}>Garder les yeux fermés</Btn></>
        : j === 'o' ? <><p>{w.ask.o}</p><Cartes c={c} ce={s.ce || []} on={go} /></> : M.dock(go)
      : <><Tenir>{<div className="petit"><b>{w.r[s.r]!.n}</b>{L.slice(0, 3).map((x, i) => <span key={i}>{x}</span>)}{!L.length && <span>Rien de nouveau cette nuit.</span>}</div>}</Tenir>{next ? <Btn k="p big" on={next}>{left ? 'Passer le téléphone' : 'Poser le téléphone au milieu'}</Btn> : <p>{left ? `C’est fait. On attend encore ${plural(left, 'personne')}.` : 'La nuit continue…'}</p>}{t.mode === 'host' && left > 0 && <button className="lien" onClick={tap(() => t.step())}>Continuer sans attendre</button>}</>}</Dock></>;
}
/* ——— un seul téléphone au centre : comme avec un maître du jeu. La voix appelle, la personne ouvre les yeux, touche l'écran, se rendort ——— */
const pause = (s: number) => new Promise<void>(r => setTimeout(r, s * 1000));
export function Centre({ c, say }: { c: C; say: string }) {
  const { P, t } = c, [pas, setPas] = useState(-1), [role, setRole] = useState<Role | ''>(''), [vu, setVu] = useState<Role | null>(null), [nb, setNb] = useState(0), ouvre = useRef<(() => void) | null>(null), go = (r: Role | '') => { setRole(r); if (!r) { ouvre.current?.(); ouvre.current = null; } };
  useEffect(() => { t.busy = true; return () => { t.busy = false; voice.stop(); }; }, []);
  /* la nuit entière, dans l'ordre de la règle */
  useEffect(() => { if (pas < 0) return; let live = true; void (async () => {
    const X = t.S!, dire = async (x: string) => { if (live) await voice.tell(x); }, L: Role[] = X.st === 0 ? ['o', 'a'] : X.st === 2 ? ['w'] : ['l', 'g', 's'];
    if (P.st === 0 || (P.st === 1 && !(P.night === 1 && (P.comp.includes('o') || P.comp.includes('a'))))) { await dire(LG.dodo); await pause(2.5); } else await pause(.8);
    for (const r of L) { if (!live || !t.S) return; if (r !== 's' && !called(t.S, r)) continue; setVu(null); setNb(n => n + 1); await dire(LG.debout[r]); if (!live) return; const p = quiJoue(t.S, r); if (p < 0) await pause(5 + Math.random() * 4); else { const f = new Promise<void>(ok => { ouvre.current = ok; }); go(r); await f; } if (!live) return; setVu(null); await dire(LG.couche[r]); await pause(2.4); }
    if (!live) return; const re = X.st === 0; if (re) await dire(LG.relis); t.fais((s: State) => { dorment(s, 'z', 'w', 'e', 'p', 'o', 'a', 'l', 'g', 'b'); }); t.busy = false; t.step();
  })(); return () => { live = false; }; }, [pas]);
  /* au retour d'une étape de la nuit, la voix reprend seule */
  useEffect(() => { if (P.st === 2) setPas(0); }, []);
  if (pas < 0) return <><Fenetres g={c.g()} /><Dock h={say}><p>Posez le téléphone au milieu, écran vers le haut. {voice.has && store.d.voice ? 'La voix appelle chaque rôle.' : 'Sans voix sur cet appareil, choisissez « De main en main » dans les réglages de la partie.'}</p><Btn k="p big" on={() => setPas(0)}>Tout le monde ferme les yeux</Btn></Dock></>;
  const p = role ? quiJoue(t.S!, role) : -1; return role && p >= 0 ? <Geste key={role + nb} c={c} p={p} r={role} vu={vu} setVu={setVu} fin={() => go('')} /> : <><Fenetres g={c.g()} names={false} /><Dock h="Chut…"><p>Le village dort. Garde les yeux fermés.</p></Dock></>;
}
function Geste({ c, p, r, vu, setVu, fin }: { c: C; p: number; r: Role; vu: Role | null; setVu: (r: Role) => void; fin: () => void }) {
  const { P, t, w, N } = c, s = t.peek(p)!, M = useMain(c, p, s), [q, setQ] = useState(-1), S = t.S!, main = r === 'a' || r === 'w', quiet = r === 's' && calm(P), can = (i: number) => P.alive[i] && (r === 'l' ? i !== p : r === 'g' ? s.no !== i : r !== 's' || S.roles[i] !== 's'), fait = (x: number) => { t.do({ k: 'pick', p, q: x }); };
  const nom = r === 's' ? 'Loups-garous' : w.r[r]!.n; if (vu) return <><div className={'revele ' + (vu === 's' ? 's' : 'v')}><Lune r={vu} u={c.f} /><p>{N(q)}, c’est <b>{w.r[vu]!.a}</b></p></div><Dock sol h={nom}><Btn k="p big" on={fin}>J’ai vu, je referme les yeux</Btn></Dock></>;
  if (r === 'o') return <><Fenetres g={c.g()} /><Dock h={nom}><p>{w.ask.o}</p><Cartes c={c} ce={s.ce || []} on={x => { sound.ok(); fait(x); fin(); }} /></Dock></>;
  if (main) return <><Fenetres sel={M.sel[0] ?? -1} on={M.touch} g={c.g(i => ({ k: M.sel.includes(i) ? 'sel' : '', mute: !M.can(i) }))} /><Dock h={nom}>{M.dock(x => { fait(x); fin(); })}</Dock></>;
  return <><Fenetres sel={q} on={quiet ? undefined : i => { if (can(i)) { choisi(); setQ(q === i ? -1 : i); } }} g={c.g(i => ({ mute: !quiet && !can(i) }))} /><Dock h={nom}><p>{quiet ? w.calm : r === 's' ? 'Montrez-vous une victime, puis touchez sa fenêtre.' : w.ask[s.j]}</p>
    {quiet ? <Btn k="p big" on={fin}>On s’est reconnus</Btn> : <Btn k="p big" off={q < 0} on={() => { sound.ok(); if (r === 's') { t.fais(x => meute(x, q)); fin(); } else { fait(q); if (r === 'l') { const l = t.peek(p)?.log?.at(-1); if (l) setVu(l[3] || (l[2] ? 's' : 'v')); else fin(); } else fin(); } }}>{q < 0 ? 'Touchez une fenêtre' : r === 's' ? `Dévorer ${N(q)}` : r === 'l' ? `Voir la carte de ${N(q)}` : `Protéger ${N(q)}`}</Btn>}{r === 's' && !quiet && <button className="lien" onClick={tap(() => { t.fais(x => meute(x, -1)); fin(); })}>Pas d’accord : personne</button>}</Dock></>;
}
/** ce que tout le monde sait sur la table */
export const etatPublic = (P: Pub, N: (i: number) => string) => P.cfg.b ? [P.cap >= 0 && P.alive[P.cap] ? `${N(P.cap)} porte l’écharpe de Capitaine.` : '', P.nopow ? LG.nopow : ''].filter(Boolean) : []; void living;
