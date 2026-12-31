/* CHECKMATE — les règles : un petit échiquier qu'on touche, puis les coups spéciaux qui se rejouent seuls. Les cases viennent du vrai moteur */
import { useEffect, useMemo, useState } from 'react'; import { type Move, type Position, pseudo, square } from '../engine/chess.ts'; import { MODES, type Mode } from '../engine/modes.ts'; import { Piece, SIL, tap } from './kit.tsx'; import { NAMES } from './words.ts';
interface Pc { id: number; p: number; s: number }
const L = ' PNBRQK', read = (f: string): Pc[] => { const o: Pc[] = []; let r = 7, c = 0, id = 0; for (const x of f) { if (x === '/') { r--; c = 0; } else if (x >= '1' && x <= '8') c += +x; else { const i = L.indexOf(x.toUpperCase()); o.push({ id: id++, p: x === x.toUpperCase() ? i : -i, s: r * 8 + c++ }); } } return o; };
const pos = (l: Pc[], turn: 1 | -1 = 1): Position => { const b = new Int8Array(64); for (const x of l) b[x.s] = x.p; return { b, turn, rooks: [-1, -1, -1, -1], ep: -1, half: 0, full: 1 }; };
function Ech({ l, sel = -1, to = [], red = -1, on, label }: { l: Pc[]; sel?: number; to?: Move[]; red?: number; on?: (m: Move) => void; label: string }) {
  const xy = (s: number) => [(s & 7) * 40, (7 - (s >> 3)) * 40];
  return <svg className="ech" viewBox="0 0 320 320" role="img" aria-label={label}>{Array.from({ length: 64 }, (_, s) => { const [x, y] = xy(s); return <rect key={s} x={x} y={y} width="40.5" height="40.5" fill={s === red ? '#e5383b' : s === sel ? '#ffb02e' : (s + (s >> 3)) % 2 ? '#f1cfa3' : '#c8673f'} />; })}
    {l.map(o => { const [x, y] = xy(o.s); return <g key={o.id} className="pc" style={{ transform: `translate(${x}px,${y}px)` }}><path d={SIL[Math.abs(o.p)]} transform="translate(2.500 1) scale(.875)" fillRule="evenodd" fill={o.p > 0 ? '#fffaf0' : '#1d1830'} stroke={o.p > 0 ? '#1d1830' : '#fff8ea'} strokeWidth="1.600" strokeLinejoin="round" /></g>; })}
    {to.map(m => { const [x, y] = xy(m.to); return <g key={m.to} className="go" onClick={tap(() => on?.(m))}><rect x={x} y={y} width="40" height="40" fill="transparent" />{m.capt ? <rect x={x + 3} y={y + 3} width="34" height="34" fill="none" stroke="#ffd24a" strokeWidth="5" /> : <circle cx={x + 20} cy={y + 20} r="8" fill="#1f7a55" stroke="#fff8ec" strokeWidth="3" />}</g>; })}</svg>;
}
const PIECES: [number, string, string][] = [
  [1, '8/8/8/8/8/2p1p3/3P4/8', 'Il avance d’une case, ou de deux depuis son départ. Il prend en diagonale.'], [2, '8/8/3p4/2ppp3/2pN4/2p1p3/8/8', 'Il saute en L : deux cases, puis une sur le côté. Rien ne l’arrête.'], [3, '8/6p1/1p6/8/3B4/8/8/8', 'Il glisse en diagonale, aussi loin qu’il veut. Il reste toujours sur sa couleur.'],
  [4, '8/3p4/8/8/3R2p1/8/8/8', 'Elle va tout droit, en ligne ou en colonne, aussi loin qu’elle veut.'], [5, '3p4/6p1/8/8/3Q4/8/1p6/8', 'Elle bouge comme la tour et le fou réunis. C’est la pièce la plus forte.'], [6, '8/8/8/4p3/3K4/8/8/8', 'Il avance d’une case, dans tous les sens, jamais sur une case attaquée.'],
];
function Moves() {
  const [i, setI] = useState(0), [p, f, t] = PIECES[i], [l, setL] = useState(() => read(f)), me = l.find(x => x.p === p) || l.find(x => x.p > 0)!; const pick = (k: number) => { setI(k); setL(read(PIECES[k][1])); };
  /* le roi ne propose jamais une case attaquée par le pion noir */
  const hot = p === 6 ? new Set(l.filter(x => x.p === -1).flatMap(x => [x.s - 9, x.s - 7].filter(s => s >= 0 && Math.abs((s & 7) - (x.s & 7)) === 1))) : null, to = pseudo(pos(l)).filter((m, k, a) => m.from === me.s && !hot?.has(m.to) && a.findIndex(z => z.from === m.from && z.to === m.to) === k);
  const go = (m: Move) => setL(l.filter(x => x.s !== m.to).map(x => x === me ? { ...x, s: m.to, p: p === 1 && m.to > 55 ? 5 : x.p } : x));
  return <section className="regle"><div className="odds" role="group" aria-label="Choisir une pièce">{PIECES.map(([k], j) => <button key={k} aria-pressed={i === j} aria-label={NAMES[k]} onClick={tap(() => pick(j))}><Piece p={k} s={34} /></button>)}</div><h2>{NAMES[p][0].toUpperCase() + NAMES[p].slice(1)}</h2><p>{t}</p><Ech l={l} sel={me.s} to={to} on={go} label={`Cases où va cette pièce : ${NAMES[p]}`} /><p className="note">Touche une case marquée pour déplacer la pièce.</p></section>;
}
/** suites jouées en boucle : départ, arrivée, pièce retirée, promotion */
type Step = [string, string, string?, number?][]; const SPEC: { n: string; d: string; f: string; m: Step[]; red?: string }[] = [
  { n: 'Le roque', d: 'Le roi va de deux cases vers sa tour, qui passe de l’autre côté. Aucun des deux n’a bougé avant, la voie est libre et le roi ne traverse pas d’échec.', f: 'r3k3/ppp5/8/8/8/8/5PPP/4K2R', m: [[['e1', 'g1'], ['h1', 'f1']], [['e8', 'c8'], ['a8', 'd8']]] },
  { n: 'La prise en passant', d: 'Un pion vient d’avancer de deux cases et se pose à côté du tien : tu peux le prendre tout de suite, comme s’il n’avait avancé que d’une.', f: '4k3/3p4/8/4P3/8/8/8/4K3', m: [[['d7', 'd5']], [['e5', 'd6', 'd5']]] },
  { n: 'La promotion', d: 'Un pion qui touche le bout du plateau devient une dame, une tour, un fou ou un cavalier.', f: '7k/8/2P5/8/8/8/8/4K3', m: [[['c6', 'c7']], [['c7', 'c8', undefined, 5]]] },
  { n: 'Échec et mat', d: 'Le roi est attaqué et rien ne peut le sauver : la partie est gagnée.', f: '6k1/5ppp/8/8/8/8/8/4R1K1', m: [[['e1', 'e8']]], red: 'g8' },
  { n: 'Le pat', d: 'Le roi n’est pas attaqué, mais son camp n’a plus aucun coup : partie nulle.', f: '7k/8/6K1/8/8/8/8/5Q2', m: [[['f1', 'f7']]] },
];
function Spec({ x }: { x: typeof SPEC[number] }) {
  const all = useMemo(() => { const o = [read(x.f)]; for (const st of x.m) { let l = o[o.length - 1]; for (const [a, b, del, pr] of st) l = l.filter(q => q.s !== square(b) && (!del || q.s !== square(del))).map(q => q.s === square(a) ? { ...q, s: square(b), p: pr || q.p } : q); o.push(l); } return o; }, [x]), [i, setI] = useState(0), n = all.length; useEffect(() => { const t = setTimeout(() => setI((i + 1) % n), i === n - 1 ? 2600 : 1300); return () => clearTimeout(t); }, [i, n]);
  return <figure><Ech l={all[i]} red={x.red && i === n - 1 ? square(x.red) : -1} label={x.n} /><figcaption><b>{x.n}</b>{x.d}</figcaption></figure>;
}
export function Rules({ mode }: { mode?: Mode }) {
  const m = MODES.find(x => x.id === mode); return <div className="regles">{m && <p><b>{m.n}.</b> {m.d}</p>}<p>Chacun joue un coup à son tour, les blancs d’abord. Le but : attaquer le roi adverse sans qu’il puisse s’échapper.</p><Moves /><h2>Les coups à connaître</h2><div className="trois">{SPEC.map(x => <Spec key={x.n} x={x} />)}</div>
    <h2>Partie nulle</h2><p>La partie est nulle en cas de pat, d’accord entre les joueurs, ou quand il ne reste plus assez de pièces pour mater. On peut aussi la réclamer après trois fois la même position, ou cinquante coups sans prise ni pion avancé.</p></div>;
}
