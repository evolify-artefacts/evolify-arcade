/* BLUFF — l'état public en peu d'octets, et sa relecture méfiante chez l'invité. À huit, un message doit rester sous 4 Ko. */
import { type Cfg, CLASSIC, MAX, norm, type Phase, type Player, type Pub, type Res } from './rules.ts'; import { COLORS, okLook } from '../content/persos.ts';
const num = (x: unknown, d = 0) => Number.isFinite(x) ? x as number : d, int = (x: unknown, a: number, b: number, d: number) => Math.max(a, Math.min(b, Math.round(num(x, d)))), str = (x: unknown, n: number) => typeof x === 'string' ? x.slice(0, n) : '';
export const okPlayer = (p: any, id?: string): Player => ({ id: String(id ?? p?.id ?? '').slice(0, 24), name: String(p?.name || 'Quelqu’un').slice(0, 12), ...okLook(p), ...(p?.bot ? { bot: true } : {}) });
const plain = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim().toLowerCase();
/** deux téléphones peuvent arriver avec le même prénom ou le même gobelet : le dernier venu reçoit un numéro, et une autre couleur s'il le faut */
export const distinct = (p: Player, others: Player[]): Player => { const no = new Set(others.map(o => plain(o.name))), q = { ...p }; for (let i = 2; no.has(plain(q.name)); i++) q.name = p.name.trim().slice(0, 11 - String(i).length).trimEnd() + ' ' + i; const co = new Set(others.filter(o => o.ch === p.ch).map(o => o.co)); if (co.has(p.co)) q.co = COLORS.find(c => !co.has(c.id))?.id || p.co; return q; };
export const packPs = (ps: Player[]) => ps.map(p => [p.id, p.name, p.ch, p.co, p.ma, p.de, +!!p.bot]), openPs = (l: unknown): Player[] => (Array.isArray(l) ? l : []).slice(0, MAX).map((p: any) => okPlayer({ id: p?.[0], name: p?.[1], ch: p?.[2], co: p?.[3], ma: p?.[4], de: p?.[5], bot: p?.[6] }));
const KC = Object.keys(CLASSIC) as (keyof Cfg)[];
export const packCfg = (c: Cfg) => KC.map(k => +c[k]);
export const okCfg = (c: any): Cfg => Array.isArray(c) && c.length === KC.length ? norm(Object.fromEntries(KC.map((k, i) => [k, c[i]]))) : { ...CLASSIC };
const PH: Phase[] = ['jeu', 'juge', 'bilan', 'fin'], KS: Res['k'][] = ['dudo', 'calza', 'oral'];
export const packPub = (P: Pub) => ({ s: P.sid, n: P.n, c: packCfg(P.cfg), h: P.ph, r: P.rd, l: P.left, t: P.pts, u: P.turn, /* l'ordre du tour redonne qui a parlé : on n'envoie que le nombre et la valeur */ b: P.bids.map(b => [b.p, b.q, b.v]).join(' '), a: P.pal, d: P.paled.map(x => +x).join(''), e: P.res && [KS.indexOf(P.res.k), P.res.by, P.res.n, P.res.lose, P.res.gain, P.res.d, P.res.out], g: P.gone, o: P.open, x: P.hands && P.hands.map(h => h.join('')).join('.') });
export type Packed = ReturnType<typeof packPub>;
export function openPub(o: any, ps: Player[]): Pub | null {
  const n = ps.length; if (!o || n < 2 || !PH.includes(o.h) || !Number.isFinite(o.n)) return null; const seat = (x: unknown, lo = 0) => Number.isInteger(x) && (x as number) >= lo && (x as number) < n, L = (a: unknown, lo: number, hi: number) => Array.isArray(a) && a.length === n && a.every(x => Number.isInteger(x) && x >= lo && x <= hi), few = (a: unknown) => (Array.isArray(a) ? a.filter(x => seat(x)) : []) as number[];
  if (!L(o.l, 0, 6) || !L(o.t, -99, 999) || !seat(o.u) || !seat(o.o) || !seat(o.a, -1)) return null;
  const bids = str(o.b, 2000).split(' ').filter(Boolean).map(s => s.split(',').map(Number)); if (bids.some(b => b.length !== 3 || !seat(b[0]) || !Number.isInteger(b[1]) || b[1] < 1 || b[1] > 48 || !Number.isInteger(b[2]) || b[2] < 1 || b[2] > 6)) return null;
  const B = bids.map(([p, q, v]) => ({ p, q, v })); let R: Res | null = null; if (Array.isArray(o.e)) { const [k, by, c, lo, ga, d, out] = o.e; if (!KS[k] || !seat(by) || !seat(lo, -1) || !seat(ga, -1)) return null; R = { k: KS[k], by, bid: B[B.length - 1] || null, n: int(c, 0, 48, 0), lose: lo, gain: ga, d: int(d, 0, 48, 1), out: few(out) }; }
  if ((o.h === 'juge' || o.h === 'bilan') && !R) return null; const H = typeof o.x === 'string' ? o.x.split('.').map((s: string) => [...s].map(Number).filter(d => d >= 1 && d <= 6).slice(0, 6)) : null; if (H && H.length !== n) return null;
  return { sid: str(o.s, 12), n: o.n, cfg: okCfg(o.c), ps, rd: num(o.r, 1), ph: o.h, left: o.l, pts: o.t, turn: o.u, bids: B, pal: o.a, paled: ps.map((_, i) => str(o.d, n)[i] === '1'), res: R, gone: few(o.g), open: o.o, hands: H };
}
/** mes dés, chiffrés pour moi seul : k, la manche ; h, les valeurs */
export interface Mine { k: string; h: string } export const handKey = (P: { sid: string; rd: number }) => P.sid + '.' + P.rd;
export const okMine = (m: any): Mine | null => m && typeof m.k === 'string' && /^[1-6]{0,6}$/.test(m.h) ? { k: m.k.slice(0, 24), h: m.h } : null;
