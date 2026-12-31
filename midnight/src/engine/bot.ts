/* MIDNIGHT — des joueurs simples, pour la partie d'essai et pour régler l'équilibre. Ils ne lisent que ce qu'un vrai joueur verrait :
   la vue publique, leur propre secret, ce qui s'est dit et les votes passés. Aucun service, aucune IA distante. */
import { type Act, campOf, estLoup, living, NOBODY, type Pub, type Secret } from './rules.ts'; import { couple, potion } from './loup.ts';
/** parole publique : p dit avoir éclairé q et vu v (1 infiltré, 0 non), ou soupçonne q (v absent) */
export interface Say { p: number; q: number; v?: 0 | 1; night: number; /** Nuit blanche : « parmi ces personnes, n infiltrés » */ c?: { q: number[]; n: number } }
export interface Memory { says: Say[]; outs: { p: number; votes: number[] | null }[]; salt: number }
type Rnd = () => number;
const noise = (a: number, b: number, c: number) => { const x = Math.sin(a * 127.1 + b * 311.7 + c * 74.7) * 43758.5453; return x - Math.floor(x); };
const bestOf = (l: number[], f: (q: number) => number) => l.reduce((m, q) => f(q) > f(m) ? q : m, l[0]);
/** soupçon de p envers chacun, de 0 à 1 environ */
export function suspicion(P: Pub, s: Secret, p: number, M: Memory): number[] {
  const n = P.ps.length, S = P.ps.map((_, q) => .3 + .22 * noise(p + 1, q + 1, M.salt + P.night)), known = P.known;
  for (const o of M.outs) { const r = o.p >= 0 ? known[o.p] : null; if (!r || !o.votes) continue; o.votes.forEach((v, q) => { if (campOf(r) === 's') S[q] += v === o.p ? -.16 : .06; else if (r !== 'p' && v === o.p) S[q] += .05; }); }
  const seers = [...new Set(M.says.filter(x => x.v !== undefined).map(x => x.p))];
  for (const x of M.says) { if (x.v === undefined) continue; const r = known[x.p], rival = seers.some(y => y !== x.p && known[y] !== 's' && known[y] !== 'f'); const trust = r === 'l' ? 1 : r ? (campOf(r) === 's' ? 0 : .2) : s.r === 'l' ? 0 : rival ? .42 : .72; S[x.q] += (x.v ? .75 : -.35) * trust; if (s.r === 'l' && x.p !== p) S[x.p] += 1; if (known[x.q] && x.v !== undefined) { const real = campOf(known[x.q]!) === 's' ? 1 : 0; S[x.p] += real === x.v ? -.3 : .8; } }
  if (P.cfg.one) { /* on garde les hypothèses les plus compatibles avec les indices annoncés */
    const inf = P.comp.filter(r => campOf(r) === 's').length || 1, W: number[] = P.ps.map(() => 0); let tot = 0; const go = (i: number, set: number[]) => { if (set.length === inf) { if (set.includes(p) || (s.c && s.c.q.filter(q => set.includes(q)).length !== s.c.n)) return; let bad = 0; for (const x of M.says) if (x.c && !set.includes(x.p) && x.p !== p && x.c.q.filter(q => set.includes(q)).length !== x.c.n) bad++; const w = .22 ** bad; tot += w; set.forEach(q => W[q] += w); return; } for (let j = i; j < n; j++) go(j + 1, [...set, j]); }; go(0, []); if (tot) W.forEach((w, q) => S[q] = S[q] * .3 + w / tot);
  }
  for (const [, q, r] of s.log || []) if (r >= 0) S[q] = r ? 2 : -1; for (const [, a, b] of s.sp || []) { S[a] += .4; S[b] += .4; } for (const [, q, o] of s.fl || []) S[q] += s.r === 'r' ? o ? .35 : -1.2 : o ? .3 : -.25; P.known.forEach((r, q) => { if (r && P.alive[q]) S[q] = estLoup(r) ? 2 : -1; }); if (s.r === 'X') S.forEach((_, q) => { if ((q * 2 < n) !== (p * 2 < n)) S[q] += .5; }); if (s.r !== 'X') s.fr?.forEach(q => S[q] = -1);
  if (s.lo !== undefined) S[s.lo] = -1.5; if (s.al) s.al.forEach(q => S[q] = -1); S[p] = -2; return S;
}
export function decide(P: Pub, s: Secret, p: number, M: Memory, r: Rnd = Math.random): Act | null {
  const L = living(P), O = L.filter(q => q !== p), any = (l: number[]) => l[Math.floor(r() * l.length)], S = suspicion(P, s, p, M), bad = campOf(s.r) === 's' || s.r === 'B', foe = O.filter(q => !s.al?.includes(q)), seers = [...new Set(M.says.filter(x => x.v !== undefined && P.alive[x.p]).map(x => x.p))].filter(q => q !== p && !s.al?.includes(q));
  switch (P.ph) {
    case 'deal': return P.seen[p] ? null : { k: 'seen', p };
    case 'night': {
      if (!P.alive[p] || (P.cfg.b ? s.q !== -1 : s.q >= 0) && s.j !== 'b') return null; let q: number;
      if (s.j === 'z') return { k: 'pick', p, q: p }; if (s.j === 'w' && P.cfg.b) return { k: 'pick', p, q: any(O) }; if (s.j === 'e') return { k: 'pick', p, q: r() < .45 ? NOBODY : p };
      if (s.j === 'o') { const c = s.ce || [], k = c.findIndex(x => x !== 'v' && x !== 's'); return { k: 'pick', p, q: k >= 0 ? k : c.length && c.every(x => x === 's') ? 0 : NOBODY }; }
      if (s.j === 'a') { const a = any(L); return { k: 'pick', p, q: couple(a, any(L.filter(x => x !== a))) }; }
      if (s.j === 'p') { const v = s.pr ?? -1, heal = !!((s.po || 0) & 1) && v >= 0 && (v !== p || P.cfg.b!.soi) && (v === p || r() < .6), t = foe.filter(x => x !== s.lo), k = t.length ? bestOf(t, x => S[x]) : -1, kill = !!((s.po || 0) & 2) && k >= 0 && S[k] > 1 && (!heal || P.cfg.b!.deux); return { k: 'pick', p, q: potion(heal, kill ? k : -1) }; }
      if (s.j === 'h' || s.j === 'N') return { k: 'pick', p, q: any(O) }; if (s.j === 'd') return { k: 'pick', p, q: +(r() < .5) }; if (s.j === 'I') return { k: 'pick', p, q: +(r() < .6) }; if (s.j === 'k') return { k: 'pick', p, q: r() < .25 ? p : bestOf(O, x => S[x]) };
      if (s.j === 'G') { const l = foe.filter(x => x !== s.pr && x !== s.lo); return { k: 'pick', p, q: l.length ? any(l) : NOBODY }; } if (s.j === 'H') return { k: 'pick', p, q: seers.length ? any(seers) : foe.length ? any(foe) : NOBODY };
      if (s.j === 'B') { const l = (s.al || []).filter(x => P.alive[x] && x !== s.lo); return { k: 'pick', p, q: l.length && r() < .6 ? any(l) : NOBODY }; } if (s.j === 'j') { const l = O.filter(x => !s.ch?.includes(x)), a = any(l), b = l.length > 1 ? any(l.filter(x => x !== a)) : a; return { k: 'pick', p, q: couple(a, b) }; }
      if (s.j === 'b') { const v = (s.ap || []).filter(x => x >= 0); if (s.q >= 0) { if (!v.length || v.includes(s.q)) return null; q = v[0]; if ((s.al || []).some((a, i) => a < p && s.ap![i] >= 0)) q = s.ap![(s.al || []).findIndex((a, i) => a < p && s.ap![i] >= 0)]; else if (P.cfg.b && r() < .4) q = v[0]; else return null; } else q = v.length ? v[0] : seers.length && r() < .75 ? any(seers) : any(foe); if (q === s.lo) { const l = foe.filter(x => x !== s.lo); q = l.length ? any(l) : p; } if (q === s.q) return null; }
      else if (s.j === 'f') q = seers.length ? any(seers) : any(foe); else if (s.j === 'l') { const seen = new Set((s.log || []).filter(x => x[2] >= 0).map(x => x[1])), l = O.filter(x => !seen.has(x)); q = l.length ? bestOf(l, x => S[x]) : any(O); }
      else if (s.j === 'g') { const l = L.filter(x => x !== s.no), k = seers.filter(x => l.includes(x)); q = k.length ? any(k) : r() < .3 && l.includes(p) ? p : any(l); } else q = bestOf(O, x => S[x]); return s.q === q ? null : { k: 'pick', p, q };
    }
    case 'bell': if (P.cfg.b && P.bell?.p === p && P.bell.q === -1) { const C = P.bell.k === 't' ? P.cand || [] : O; return C.length ? { k: 'bell', p, q: bestOf(C, P.bell.k === 'm' ? x => -S[x] : x => S[x]) } : null; } return P.bell?.p === p && P.bell.q === -1 ? { k: 'bell', p, q: bestOf(O, x => S[x]) } : null;
    case 'day': if (P.alive[p] && !P.rdy[p] && !P.nopow && s.us === 0 && P.night > 1 && ((s.r === 'u' && r() < .3) || (s.r === 'x' && r() < .15))) return { k: 'use', p }; return P.alive[p] && !P.rdy[p] ? { k: 'ready', p } : null;
    case 'vote': {
      if (!P.alive[p] || P.voted[p]) return null; if (P.el) return { k: 'vote', p, q: bestOf(P.cand || L, x => x === p ? -.4 : -S[x]) }; const C = (P.cand || L).filter(q => q !== p && q !== s.lo); if (!C.length) return { k: 'vote', p, q: P.cand && !P.cfg.b ? P.cand[0] : NOBODY };
      if (s.r === 'p') return { k: 'vote', p, q: any(C) }; /* un infiltré suit la foule, sauf contre les siens tant que c'est tenable */
      if (bad) { const heat = (q: number) => M.says.filter(x => x.q === q && x.night === P.night && (x.v === undefined || x.v)).length + r() * .6 - (s.al?.includes(q) ? 3 : 0) + (seers.includes(q) ? 1.4 : 0); return { k: 'vote', p, q: bestOf(C, heat) }; }
      const heat = (q: number) => S[q] + .1 * M.says.filter(x => x.q === q && x.night === P.night && x.v === undefined && S[x.p] < .5).length; return { k: 'vote', p, q: bestOf(C, heat) };
    }
  } return null;
}
/** ce que dit p pendant le débat */
export function speak(P: Pub, s: Secret, p: number, M: Memory, r: Rnd = Math.random): Say | null {
  if (!P.alive[p]) return null; const L = living(P), O = L.filter(q => q !== p), any = (l: number[]) => l[Math.floor(r() * l.length)], S = suspicion(P, s, p, M), night = P.night, me = M.says.some(x => x.p === p && x.v !== undefined), acc = M.says.some(x => x.q === p && x.v === 1);
  if (P.cfg.one) { if (s.c) return { p, q: s.c.q[0], night, c: s.c }; if (s.r === 'p') return { p, q: any(O), night }; const k = P.ps.length < 7 ? 2 : 3, q = [...O].sort(() => r() - .5).slice(0, k).sort((a, b) => a - b); return { p, q: q[0], night, c: { q, n: q.some(x => s.al?.includes(x)) ? 0 : 1 } }; }
  if (s.r === 'l') { const l = (s.log || []).filter(x => x[2] >= 0), bad = l.filter(x => x[2] === 1 && P.alive[x[1]]); if (bad.length) return { p, q: bad[0][1], v: 1, night }; const f = l[l.length - 1]; if (f && P.alive[f[1]] && (me || acc || night > 2)) return { p, q: f[1], v: 0, night }; }
  if (campOf(s.r) === 's' || s.r === 'B') { const foe = O.filter(q => !s.al?.includes(q)); if (me) return { p, q: any(foe), v: r() < .6 ? 1 : 0, night }; if (acc && r() < .55) return { p, q: M.says.find(x => x.q === p && x.v === 1)!.p, v: 1, night }; return { p, q: any(foe), night }; }
  return { p, q: s.r === 'p' ? p : bestOf(O, q => S[q]), night };
}
