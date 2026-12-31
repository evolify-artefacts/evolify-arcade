/* APLOMB — l'ordi. Tout se calcule sur le téléphone : aucun serveur, aucune API, aucun coût.
   · Grilles « à chute simple » : recherche alpha-bêta rapide avec table de transposition.
   · Règles spéciales (gravité, pouvoirs, marée…) : recherche générale sur le moteur de règles.
   Le même niveau joue donc correctement tous les modes. */
(function (G) {
  'use strict';
  const E = G.engine, WIN = 1e6;
  const LEVELS = {
    facile: { name: 'Facile', nick: 'Pépin', depth: 2, gdepth: 1, ms: 120, noise: 26, miss: .30, forget: .45 },
    moyen: { name: 'Moyen', nick: 'Nino', depth: 4, gdepth: 2, ms: 250, noise: 8, miss: .06, forget: .22 },
    difficile: { name: 'Difficile', nick: 'Véga', depth: 8, gdepth: 4, ms: 550, noise: 2, miss: 0, forget: .08 },
    expert: { name: 'Expert', nick: 'Maestro', depth: 42, gdepth: 9, ms: 1500, noise: 0, miss: 0, forget: 0 },
  };
  const simple = r => r.grav === 'none' && !r.erosion && !r.pairs && !r.relicHand && !r.tilt && !r.tandem && !r.pop && !r.tide;

  /* ——— recherche rapide ——— */
  function fast(s, L, t1) {
    const r = s.rules, n = s.cells.length, me = s.turn, W = [], need = [], of = Array.from({ length: n }, () => []);
    for (const w of E.windows(s.R, s.C, s.N, r.square)) { let rel = 0, ok = true; for (const i of w) { if (s.cells[i] === 9) ok = false; if (s.cells[i] === 3) rel++; } if (!ok || rel > 1) continue; const k = W.length, free = w.filter(i => s.cells[i] !== 3); W.push(free); need.push(free.length); for (const i of free) of[i].push(k); }
    const nw = W.length, ca = new Int8Array(nw), cb = new Int8Array(nw), lanes = []; let sc = 0, pts = 0, h1 = 0, h2 = 0, nodes = 0, stop = false;
    const val = (k, c) => { const m = need[k] - c; return c === 0 ? 0 : m <= 0 ? 0 : m === 1 ? 34 : m === 2 ? 8 : 1; };
    for (let l = 0; l < s.C; l++) { const path = [], L0 = E.lanes(s.R, s.C, 'D')[l]; let i = 0; while (i < L0.length && s.cells[L0[i]] === 9) i++; for (; i < L0.length && s.cells[L0[i]] === 0; i++) path.unshift(L0[i]); lanes.push(path); }
    const h = new Int8Array(s.C), order = lanes.map((_, i) => i).filter(i => lanes[i].length).sort((a, b) => Math.abs(a - (s.C - 1) / 2) - Math.abs(b - (s.C - 1) / 2)), rnd = E.rng(77), z = Array.from({ length: n * 2 }, () => [(rnd() * 4294967296) | 0, (rnd() * 4294967296) | 0]);
    const put = (i, mine) => { let won = false; const q = of[i]; for (let j = 0; j < q.length; j++) { const k = q[j], a = ca[k], b = cb[k]; if (mine) { if (!b) { sc += val(k, a + 1) - val(k, a); if (a + 1 === need[k]) { won = true; pts++; } } else if (!a) sc += val(k, b); ca[k]++; } else { if (!a) { sc -= val(k, b + 1) - val(k, b); if (b + 1 === need[k]) { won = true; pts--; } } else if (!b) sc -= val(k, a); cb[k]++; } } const y = z[i * 2 + (mine ? 0 : 1)]; h1 ^= y[0]; h2 ^= y[1]; return won; };
    const cut = (i, mine) => { const q = of[i]; for (let j = 0; j < q.length; j++) { const k = q[j]; if (mine) { const a = --ca[k], b = cb[k]; if (!b) { sc -= val(k, a + 1) - val(k, a); if (a + 1 === need[k]) pts--; } else if (!a) sc -= val(k, b); } else { const b = --cb[k], a = ca[k]; if (!a) { sc += val(k, b + 1) - val(k, b); if (b + 1 === need[k]) pts++; } else if (!b) sc += val(k, a); } } const y = z[i * 2 + (mine ? 0 : 1)]; h1 ^= y[0]; h2 ^= y[1]; };
    for (let i = 0; i < n; i++) if (s.cells[i] === me) put(i, true); else if (s.cells[i] === 3 - me) put(i, false);
    let left = lanes.reduce((a, p) => a + p.length, 0); const SZ = 1 << 19, K1 = new Int32Array(SZ), K2 = new Int32Array(SZ), TV = new Int32Array(SZ), TD = new Int8Array(SZ), TF = new Int8Array(SZ), TM = new Int8Array(SZ), mis = r.misere, P = r.points;
    /* parité des menaces : le premier joueur vise les rangs impairs, le second les rangs pairs */
    const first = s.starter === me; const parity = () => { if (P || mis) return 0; let v = 0; for (let k = 0; k < nw; k++) { const a = ca[k], b = cb[k], m = need[k] - 1; if ((a === m && !b) || (b === m && !a)) { const w = W[k]; let e = -1; for (let j = 0; j < w.length; j++) { const c = w[j] % s.C, p = lanes[c], q = p.indexOf(w[j]); if (q >= h[c]) { e = w[j]; break; } } if (e < 0) continue; const odd = (s.R - Math.floor(e / s.C)) % 2 === 1; if (a === m) v += odd === first ? 26 : 4; else v -= odd !== first ? 26 : 4; } } return v; };
    const leaf = mine => { const v = (P ? pts * 90 * (mis ? -1 : 1) : 0) + sc * (mis ? -1 : 1) + parity(); return mine ? v : -v; };
    function nega(d, a, b, mine, ply) {
      if ((++nodes & 2047) === 0 && now() > t1) stop = true; if (stop) return 0; if (!left) { if (!P) return 0; const v = pts * (mis ? -1 : 1) * 1000; return mine ? v : -v; }
      if (d <= 0) return leaf(mine); const x = (h1 ^ (mine ? 0 : 0x5bd1e995)) >>> 0, slot = x & (SZ - 1); let pv = -1; if (K1[slot] === h1 && K2[slot] === (h2 ^ (mine ? 0 : 1))) { pv = TM[slot]; if (TD[slot] >= d) { const v = TV[slot], f = TF[slot]; if (f === 0) return v; if (f === 1 && v >= b) return v; if (f === 2 && v <= a) return v; } }
      if (!P && !mis) for (let j = 0; j < order.length; j++) { const l = order[j]; if (h[l] < lanes[l].length) { const i = lanes[l][h[l]], q = of[i]; for (let u = 0; u < q.length; u++) { const k = q[u]; if (mine ? ca[k] === need[k] - 1 && !cb[k] : cb[k] === need[k] - 1 && !ca[k]) return WIN - ply; } } }
      let best = -Infinity, bm = -1; const a0 = a; for (let j = -1; j < order.length; j++) { const l = j < 0 ? pv : order[j]; if (l < 0 || (j >= 0 && l === pv) || h[l] >= lanes[l].length) continue; const i = lanes[l][h[l]], won = put(i, mine); h[l]++; left--; const v = won && !P ? (mis ? -(WIN - ply) : WIN - ply) : -nega(d - 1, -b, -a, !mine, ply + 1); h[l]--; left++; cut(i, mine); if (stop) return 0; if (v > best) { best = v; bm = l; } if (v > a) a = v; if (a >= b) break; }
      K1[slot] = h1; K2[slot] = h2 ^ (mine ? 0 : 1); TV[slot] = best; TD[slot] = Math.min(120, d); TF[slot] = best <= a0 ? 2 : best >= b ? 1 : 0; TM[slot] = bm; return best;
    }
    const moves = E.laneInfo(s).filter(o => !o.why).map(o => o.lane).sort((a, b) => order.indexOf(a) - order.indexOf(b)); let res = moves.map(l => ({ mv: 'd' + l, v: 0 })), depth = 0;
    for (let d = 1; d <= Math.min(L.depth, left); d++) { const cur = []; let a = -Infinity; for (const m of res) { const l = +m.mv.slice(1), i = lanes[l][h[l]], won = put(i, true); h[l]++; left--; const wide = L.noise > 0, v = won && !P ? (mis ? -WIN + 1 : WIN) : -nega(d - 1, -Infinity, wide ? Infinity : -a + (a > -Infinity ? 1 : 0), false, 1); h[l]--; left++; cut(i, true); if (stop) break; cur.push({ mv: m.mv, v }); if (v > a) a = v; } if (stop) break; res = cur.sort((x, y) => y.v - x.v); depth = d; if (Math.abs(res[0].v) > WIN - 200 || now() > t1) break; }
    return { res, depth, nodes };
  }

  /* ——— recherche générale ——— */
  function heur(s, me) {
    const r = s.rules, c = s.cells, W = E.windows(s.R, s.C, s.N, r.square); let v = 0, p1 = 0, p2 = 0; for (let k = 0; k < W.length; k++) { const w = W[k]; let a = 0, b = 0, x = 0; for (let j = 0; j < w.length; j++) { const q = c[w[j]]; if (q === 1) a++; else if (q === 2) b++; else if (q === 3) x++; else if (q === 9) x = 9; } if (x > 1 || (a && b) || !(a + b)) continue; const m = w.length - x - (a || b), u = m === 0 ? 0 : m === 1 ? 34 : m === 2 ? 8 : 1; if (m === 0) a ? p1++ : p2++; v += a ? u : -u; }
    let e = v * (r.misere ? -1 : 1) + (r.points ? (p1 - p2) * 90 * (r.misere ? -1 : 1) : 0); if (s.pow[1]) e += 14; if (s.pow[2]) e -= 14; e += (s.hand[1] - s.hand[2]) * 10; return me === 1 ? e : -e;
  }
  function general(s, L, t1) {
    const me = s.turn; let nodes = 0, stop = false; const mid = (E.nLanes(s) - 1) / 2, rank = m => (m[0] === 'd' ? 0 : m[0] === 'b' ? 1.5 : 3) + Math.abs((parseInt(m.slice(1), 10) || 0) - mid) * .3;
    const list = st => E.legal(st).filter(m => m !== 'o').sort((a, b) => rank(a) - rank(b));
    function go(st, d, a, b) { if (st.result) { const w = st.result.winner; return w === 0 ? 0 : (w === me ? 1 : -1) * (WIN - st.ply); } if (d <= 0) return heur(st, me); if ((++nodes & 31) === 0 && now() > t1) stop = true; if (stop) return 0; const mine = st.turn === me; let best = mine ? -Infinity : Infinity; for (const m of list(st)) { const v = go(E.play(st, m).s, d - 1, a, b); if (stop) return 0; if (mine) { if (v > best) best = v; if (v > a) a = v; } else { if (v < best) best = v; if (v < b) b = v; } if (a >= b) break; } return best; }
    let res = list(s).map(mv => ({ mv, v: 0 })), depth = 0; for (let d = 1; d <= L.gdepth * (s.rules.tandem ? 1.5 : 1); d++) { const cur = []; let a = -Infinity; for (const m of res) { const v = go(E.play(s, m.mv).s, d - 1, L.noise > 0 ? -Infinity : a - 1, Infinity); if (stop) break; cur.push({ mv: m.mv, v }); if (v > a) a = v; } if (stop) break; res = cur.sort((x, y) => y.v - x.v); depth = d; if (res[0].v > WIN - 400 || now() > t1) break; }
    return { res, depth, nodes };
  }
  const now = () => (typeof performance !== 'undefined' ? performance.now() : Date.now());

  function choose(s, level, rand, ms) {
    rand = rand || Math.random; const L = LEVELS[level] || LEVELS.moyen, t1 = now() + (ms || L.ms); let q = s;
    /* Mémoire : l'ordi oublie lui aussi, selon son niveau */
    if (s.rules.memory && L.forget) { q = E.clone(s); for (let i = 0; i < q.cells.length; i++) if (q.ids[i] && E.hidden(s, q.ids[i]) && q.cells[i] < 3 && rand() < L.forget) q.cells[i] = rand() < .5 ? 1 : 2; }
    if (E.canSwap(s)) { const c = s.cells.findIndex(v => v) % s.C, mid = Math.abs(c - (s.C - 1) / 2) <= 1; if (mid && rand() < (level === 'facile' ? .3 : .95)) return { mv: 'x', depth: 0, nodes: 0 }; }
    const o = simple(s.rules) ? fast(q, L, t1) : general(q, L, t1); let R = o.res.filter(m => E.play(s, m.mv)); if (!R.length) R = E.legal(s).map(mv => ({ mv, v: 0 }));
    if (L.miss && rand() < L.miss) R = R.map(m => ({ mv: m.mv, v: Math.max(-60, Math.min(60, m.v)) * .2 }));
    let best = null, bv = -Infinity; for (const m of R) { const v = m.v + (L.noise ? (rand() + rand() - 1) * L.noise : rand() * .4); if (v > bv) { bv = v; best = m; } } return { mv: best.mv, depth: o.depth, nodes: o.nodes, v: best.v };
  }
  G.ai = { LEVELS, choose, simple };

  /* ——— côté page : dans un Worker si possible, sinon ici même avec un temps plus court ——— */
  if (typeof document !== 'undefined') {
    const src = document.currentScript && document.currentScript.src; let w = null, ok = null, id = 0; const wait = {};
    const start = () => ok || (ok = new Promise(r => { const no = () => { if (w) { try { w.terminate(); } catch (e) { } w = null; } r(false); }, t = setTimeout(no, 2500); try { w = new Worker(src.replace(/ai\.js(\?.*)?$/, 'ai-worker.js')); w.onerror = e => { clearTimeout(t); for (const k in wait) wait[k](null); no(); }; w.onmessage = e => { if (e.data === 'ok') { clearTimeout(t); r(true); } else if (wait[e.data.id]) { wait[e.data.id](e.data.r); delete wait[e.data.id]; } }; } catch (e) { clearTimeout(t); no(); } }));
    G.ai.think = async (t, level) => { const job = { rules: t.rules, starter: t.starter, seed: t.seed, log: t.log, level }; if (await start()) { const r = await new Promise(res => { const k = ++id; wait[k] = res; w.postMessage({ id: k, job }); setTimeout(() => res(null), 6000); }); if (r) return r; } return choose(t.st, level, Math.random, Math.min(450, (LEVELS[level] || {}).ms || 300)); };
    G.ai.warm = start;
  }
})(globalThis.APLOMB = globalThis.APLOMB || {});
