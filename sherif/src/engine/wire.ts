/* SHÉRIF — l'état public en peu d'octets, et sa relecture méfiante chez l'invité. À huit, un message doit rester sous 4 Ko.
   Un jeton caché ne voyage que comme un nombre. Ce que contient la main de quelqu'un part à part, chiffré pour lui seul (Mine). */
import { CLASSIC, type Cfg, handOf, type Lift, MAX, norm, type Phase, type Player, type Pub, type Res, type State, type V } from './rules.ts'; import { COATS, okLook } from '../content/persos.ts';
const str = (x: unknown, n: number) => typeof x === 'string' ? x.slice(0, n) : '';
export const okPlayer = (p: any, id?: string): Player => ({ id: String(id ?? p?.id ?? '').slice(0, 24), name: String(p?.name || 'Quelqu’un').slice(0, 12), ...okLook(p), ...(p?.bot ? { bot: true } : {}) });
const plain = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim().toLowerCase();
/** deux téléphones peuvent arriver avec le même prénom ou le même personnage : le dernier venu reçoit un numéro, et une autre couleur s'il le faut */
export const distinct = (p: Player, others: Player[]): Player => { const no = new Set(others.map(o => plain(o.name))), q = { ...p }; for (let i = 2; no.has(plain(q.name)); i++) q.name = p.name.trim().slice(0, 11 - String(i).length).trimEnd() + ' ' + i; const co = new Set(others.filter(o => o.an === p.an).map(o => o.co)); if (co.has(p.co)) q.co = COATS.find(c => !co.has(c.id))?.id || p.co; return q; };
export const packPs = (ps: Player[]) => ps.map(p => [p.id, p.name, p.an, p.co, p.ac, p.al, p.gu, +!!p.bot]), openPs = (l: unknown): Player[] => (Array.isArray(l) ? l : []).slice(0, MAX).map((p: any) => okPlayer({ id: p?.[0], name: p?.[1], an: p?.[2], co: p?.[3], ac: p?.[4], al: p?.[5], gu: p?.[6], bot: p?.[7] }));
const KC = Object.keys(CLASSIC) as (keyof Cfg)[];
export const packCfg = (c: Cfg) => KC.map(k => +c[k]);
export const okCfg = (c: any): Cfg => Array.isArray(c) && c.length === KC.length ? norm(Object.fromEntries(KC.map((k, i) => [k, c[i]]))) : { ...CLASSIC };
const PH: Phase[] = ['pose', 'tour', 'mise', 'leve', 'perte', 'nomme', 'bilan', 'fin'];
export const packPub = (P: Pub) => ({ s: P.sid, n: P.n, c: packCfg(P.cfg), h: PH.indexOf(P.ph), r: P.rd, u: P.turn, f: P.first, o: P.stars, a: P.c, t: P.s, b: P.bids.map(b => [b.p, b.q]), x: P.off.map(Number).join(''), y: [P.by, P.need, P.got], l: P.lifts.map(l => `${l.q}${l.v}`).join(''), e: P.res && [+P.res.ok, P.res.by, P.res.w, +P.res.lost, +P.res.out, +P.res.nul], k: P.lc.join(''), m: P.spied.map(Number).join(''), w: P.peek && [P.peek.p, P.peek.q], g: P.gone, z: P.cp, v: P.open && P.open.map(x => x.join('')) });
export type Packed = ReturnType<typeof packPub>;
export function openPub(o: any, ps: Player[]): Pub | null {
  const n = ps.length; if (!o || n < 2 || !PH[o.h] || !Number.isFinite(o.n)) return null; const I = Number.isInteger, seat = (x: unknown, lo = 0) => I(x) && (x as number) >= lo && (x as number) < n, L = (a: unknown, lo: number, hi: number) => Array.isArray(a) && a.length === n && a.every(x => I(x) && x >= lo && x <= hi), D = (s: unknown, hi: number) => { const t = str(s, n); return new RegExp(`^[0-${hi}]{${n}}$`).test(t) ? [...t].map(Number) : null; };
  if (!seat(o.u) || !seat(o.f) || !L(o.o, 0, 9) || !L(o.a, 0, 9) || !L(o.t, 0, 9) || !L(o.z, -1, 9) || !Array.isArray(o.b) || !Array.isArray(o.y) || !seat(o.y[0], -1) || !I(o.y[1]) || !I(o.y[2])) return null;
  const off = D(o.x, 1), lc = D(o.k, 2), sm = D(o.m, 1); if (!off || !lc || !sm || o.b.length > 80 || o.b.some((b: any) => !Array.isArray(b) || !seat(b[0]) || !I(b[1]) || b[1] < 1 || b[1] > 72)) return null;
  const ls = str(o.l, 160), lifts: Lift[] = []; if (!/^([0-7][1-4])*$/.test(ls)) return null; for (let i = 0; i < ls.length; i += 2) { if (!seat(+ls[i])) return null; lifts.push({ q: +ls[i], v: +ls[i + 1] as V }); }
  let R: Res | null = null; if (Array.isArray(o.e)) { if (!seat(o.e[1]) || !seat(o.e[2], -1)) return null; R = { ok: !!o.e[0], by: o.e[1], w: o.e[2], lost: !!o.e[3], out: !!o.e[4], nul: !!o.e[5] }; } if (PH[o.h] === 'bilan' && !R) return null;
  const V_ = Array.isArray(o.v) && o.v.length === n && o.v.every((x: unknown) => /^[1-4]{0,9}$/.test(String(x))) ? o.v.map((x: string) => [...x].map(Number) as V[]) : null;
  return { sid: str(o.s, 12), n: o.n, cfg: okCfg(o.c), ps, rd: Number(o.r) || 1, ph: PH[o.h], turn: o.u, first: o.f, stars: o.o, bids: o.b.map((b: any) => ({ p: b[0], q: b[1] })), off: off.map(Boolean), by: o.y[0], need: o.y[1], got: o.y[2], lifts, res: R, lc, spied: sm.map(Boolean), peek: Array.isArray(o.w) && seat(o.w[0]) && seat(o.w[1]) ? { p: o.w[0], q: o.w[1] } : null, gone: (Array.isArray(o.g) ? o.g : []).filter((x: unknown) => seat(x)), c: o.a, s: o.t, cp: o.z, open: V_ };
}
/** ce que je suis seul à savoir : k la manche, h ma main, s mes jetons posés (de bas en haut), l ce que je viens de perdre, e ce que la longue-vue m'a montré */
export interface Mine { k: string; h: string; s: string; l: number; e: [number, number, number] | null }
export const handKey = (P: { sid: string; rd: number }) => P.sid + '.' + P.rd;
export const part = (S: State, p: number): Mine | null => p >= 0 && p < S.ps.length ? { k: handKey(S), h: handOf(S, p).join(''), s: S.stack[p].join(''), l: S.lostv[p], e: S.seen[p] } : null;
export const okMine = (m: any): Mine | null => m && typeof m.k === 'string' && /^[1-4]{0,9}$/.test(m.h) && /^[1-4]{0,9}$/.test(m.s) ? { k: m.k.slice(0, 24), h: m.h, s: m.s, l: [1, 2, 3, 4].includes(m.l) ? m.l : 0, e: Array.isArray(m.e) && m.e.length === 3 && m.e.every(Number.isInteger) ? m.e : null } : null;
