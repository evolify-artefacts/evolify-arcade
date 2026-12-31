/* APLOMB — moteur de règles.
   Pur et déterministe : (règles, graine, liste de coups) -> même état partout.
   C'est ce qui rend le jeu à distance, l'annulation et la relecture fiables. */
(function (G) {
  'use strict';
  const EMPTY = 0, RELIC = 3, BLOCK = 9;
  const DIRS = ['D', 'R', 'U', 'L'];           // sens de la chute : bas, droite, haut, gauche
  const other = p => 3 - p;

  function rng(seed) {                          // mulberry32
    let a = seed >>> 0;
    return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  }

  /* ——— géométrie ——— */
  const laneCache = {}, winCache = {};
  function lanes(R, C, dir) {                   // chaque file va de l'entrée vers le fond
    const k = R + ',' + C + dir; if (laneCache[k]) return laneCache[k];
    const out = [];
    if (dir === 'D' || dir === 'U') for (let c = 0; c < C; c++) { const l = []; for (let r = 0; r < R; r++) l.push((dir === 'D' ? r : R - 1 - r) * C + c); out.push(l); }
    else for (let r = 0; r < R; r++) { const l = []; for (let c = 0; c < C; c++) l.push(r * C + (dir === 'R' ? c : C - 1 - c)); out.push(l); }
    return (laneCache[k] = out);
  }
  function windows(R, C, N, sq) {
    const k = R + ',' + C + ',' + N + (sq ? 'q' : ''); if (winCache[k]) return winCache[k];
    const out = [];
    for (let r = 0; r < R; r++) for (let c = 0; c < C; c++) for (const [dr, dc] of [[0, 1], [1, 0], [1, 1], [1, -1]]) {
      const er = r + dr * (N - 1), ec = c + dc * (N - 1);
      if (er >= R || ec >= C || ec < 0) continue;
      const w = []; for (let i = 0; i < N; i++) w.push((r + dr * i) * C + c + dc * i); out.push(w);
    }
    if (sq) for (let r = 0; r < R - 1; r++) for (let c = 0; c < C - 1; c++) out.push([r * C + c, r * C + c + 1, (r + 1) * C + c, (r + 1) * C + c + 1]);
    return (winCache[k] = out);
  }

  /* ——— architectures : h = hauteur depuis le sol, d = distance à l'axe ——— */
  const LAYOUTS = {
    vallee: { name: 'Vallée', f: (h, d, m) => h < Math.floor(d) - (m > 3.6 ? 1 : 0) },
    colline: { name: 'Colline', f: (h, d, m) => h < Math.floor(m - d) - 1 && h < 3 },
    piliers: { name: 'Piliers', f: (h, d, m) => Math.floor(d) === Math.max(1, Math.round(m) - 2) && h < 2 },
    ilots: { name: 'Îlots', f: (h, d, m, R) => Math.floor(d) === Math.max(1, Math.round(m) - 2) && h === Math.floor(R / 2) - 1 },
    sablier: { name: 'Sablier', f: (h, d, m, R) => (h < Math.floor(d) - 1 || R - 1 - h < Math.floor(d) - 1) },
    tour: { name: 'Tour', f: (h, d, m, R) => d < 1 && h < R - 3 },
    escalier: { name: 'Escalier', f: (h, d, m, R, c, C) => h < Math.floor(c * (R - 3) / C) },
    hasard: { name: 'Surprise', f: () => false },
    arche: { name: 'Arche', f: (h, d, m, R) => h === R - 4 && d < 1.6 },
  };
  function layoutBlocks(id, R, C) {
    const L = LAYOUTS[id]; if (!L) return []; const m = (C - 1) / 2, out = [];
    for (let r = 0; r < R; r++) for (let c = 0; c < C; c++) if (L.f(R - 1 - r, Math.abs(c - m), m, R, c, C)) out.push(r * C + c);
    return out;
  }

  const DEFAULTS = { R: 6, C: 7, N: 4, misere: false, grav: 'none', every: 7, erosion: 0, memory: 0, relicPre: 0, relicHand: 0, powers: [], pairs: 0, layout: '', blocks: [], clock: 0, inc: 0, pie: false, tilt: 0, tandem: false, pop: false, points: false, square: false, tide: 0, peek: 0 };

  /* Rend n'importe quelle combinaison de règles jouable. Renvoie aussi ce qui a été ajusté. */
  function normalize(input) {
    const r = Object.assign({}, DEFAULTS, input || {}), notes = [], cl = (v, a, b, d) => { v = Math.round(+v); return Number.isFinite(v) ? Math.min(b, Math.max(a, v)) : d; };
    r.R = cl(r.R, 4, 10, 6); r.C = cl(r.C, 4, 10, 7); r.N = cl(r.N, 3, 6, 4);
    if (r.N > Math.max(r.R, r.C)) { r.N = Math.max(r.R, r.C); notes.push('N'); }
    r.every = cl(r.every, 3, 15, 7); r.erosion = r.erosion ? cl(r.erosion, r.N, 30, 8) : 0; r.memory = r.memory ? cl(r.memory, 1, 12, 4) : 0;
    r.relicPre = cl(r.relicPre, 0, 4, 0) & ~1; r.relicHand = cl(r.relicHand, 0, 3, 0); r.pairs = cl(r.pairs, 0, 3, 0);
    r.powers = (Array.isArray(r.powers) ? r.powers : []).filter(p => POWERS[p]); if (!r.powers.length) r.pairs = 0; if (!r.pairs) r.powers = [];
    r.clock = r.clock ? cl(r.clock, 15, 900, 90) : 0; r.inc = cl(r.inc, 0, 15, 0); r.tilt = r.tilt ? cl(r.tilt, 2, 6, 3) : 0;
    r.tide = r.tide ? cl(r.tide, 4, 16, 8) : 0; r.peek = r.memory ? cl(r.peek, 0, 3, 0) : 0; for (const k of ['misere', 'pie', 'tandem', 'pop', 'points', 'square']) r[k] = !!r[k];
    if (!['none', 'flip', 'spin'].includes(r.grav)) r.grav = 'none';
    if (r.grav !== 'none' && r.tilt) { r.tilt = 0; notes.push('tilt'); }        // la balance suppose un « bas » fixe
    if (r.tandem && r.pie) { r.pie = false; notes.push('pie'); }                // Tandem compense déjà le premier coup
    r.blocks = [...new Set((r.layout && LAYOUTS[r.layout]) ? layoutBlocks(r.layout, r.R, r.C) : (Array.isArray(r.blocks) ? r.blocks : []))].map(Number).filter(i => i >= 0 && i < r.R * r.C && Number.isInteger(i));
    if (r.blocks.length > r.R * r.C * .4) { r.blocks = r.blocks.slice(0, Math.floor(r.R * r.C * .4)); notes.push('blocks'); }
    if (r.erosion) { const max = Math.floor((r.R * r.C - r.blocks.length - r.relicPre) / 2) - 1; if (r.erosion > max) { r.erosion = Math.max(r.N, max); notes.push('erosion'); } }
    r.notes = notes; return r;
  }

  /* ——— pouvoirs conservés après simulation (voir docs/EQUILIBRAGE.md) ———
     Contraintes communes : un seul en réserve, un tour de recharge, remplace le tour,
     et ne peut JAMAIS créer un alignement (ni pour soi, ni pour l'autre). */
  const POWERS = {
    dissoudre: { name: 'Dissoudre', letter: 'k', pick: 1 },
    glisser: { name: 'Glisser', letter: 'm', pick: 2 },
    verrou: { name: 'Verrou', letter: 'l', pick: 1 },
    echange: { name: 'Échange', letter: 's', pick: 2, rejected: true },
  };

  function create(rules, starter, seed) {
    let r = rules.notes ? rules : normalize(rules); const n = r.R * r.C, rand = rng(seed || 1); if (r.layout === 'hasard') r = Object.assign({}, r, { blocks: surprise(r, rand) });
    const s = { rules: r, R: r.R, C: r.C, N: r.N, cells: new Array(n).fill(EMPTY), ids: new Array(n).fill(0), tok: {}, nid: 1, dir: 'D', turn: starter || 1, starter: starter || 1, ply: 0, left: 1, lastLane: -1, queue: { 1: [], 2: [] }, hand: { 1: r.relicHand, 2: r.relicHand }, eyes: { 1: r.peek, 2: r.peek }, lit: -1, pow: { 1: null, 2: null }, bonus: {}, locks: [], swapped: false, clock: r.clock ? { 1: r.clock * 1000, 2: r.clock * 1000 } : null, last: null, result: null };
    for (const b of r.blocks) s.cells[b] = BLOCK;
    const half = Math.floor(r.C / 2), pick = a => a.splice(Math.floor(rand() * a.length), 1)[0];
    if (r.relicPre) {
      const cols = []; for (let c = 0; c < half; c++) if (landing(s, c) >= 0 && landing(s, r.C - 1 - c) >= 0) cols.push(c);
      for (let k = 0; k < r.relicPre / 2 && cols.length; k++) { const c = pick(cols); for (const x of [c, r.C - 1 - c]) put(s, landing(s, x), RELIC); }
    }
    if (r.pairs) {                              // paires en miroir, jamais accessibles au premier coup
      const spots = []; for (let c = 0; c < half; c++) for (let row = 1; row < r.R; row++) {
        const a = row * r.C + c, b = row * r.C + r.C - 1 - c, fa = landing(s, c), fb = landing(s, r.C - 1 - c);
        if (s.cells[a] || s.cells[b] || fa < 0 || fb < 0) continue;
        const ha = (fa - a) / r.C, hb = (fb - b) / r.C; if (ha >= 1 && ha <= 3 && ha === hb) spots.push([a, b, c]);
      }
      const bag = [], used = {};
      for (let k = 0; k < r.pairs && spots.length; k++) {
        if (!bag.length) bag.push(...r.powers); const free = spots.filter(x => !used[x[2]]), sp = (free.length ? free : spots); const [a, b, c] = sp[Math.floor(rand() * sp.length)];
        spots.splice(spots.findIndex(x => x[0] === a), 1); used[c] = 1; const p = pick(bag); s.bonus[a] = p; s.bonus[b] = p;
      }
    }
    if (!laneInfo(s).some(l => l.at >= 0)) return create(Object.assign({}, r, { layout: '', blocks: [], relicPre: 0 }), starter, seed);   // plan injouable : grille nue
    return s;
  }
  /* plan Surprise : quelques blocs en miroir, tirés de la graine, jamais dans la rangée d'entrée */
  function surprise(r, rand) { const half = Math.ceil(r.C / 2), out = new Set(), k = 1 + Math.floor(rand() * 2); for (let i = 0; i < k * 4 && out.size < k * 2; i++) { const c = Math.floor(rand() * half), row = 1 + Math.floor(rand() * (r.R - 1)); out.add(row * r.C + c); out.add(row * r.C + r.C - 1 - c); } return [...out]; }
  function clone(s) {
    const t = Object.assign({}, s); t.cells = s.cells.slice(); t.ids = s.ids.slice(); t.tok = Object.assign({}, s.tok); t.queue = { 1: s.queue[1].slice(), 2: s.queue[2].slice() };
    t.hand = { 1: s.hand[1], 2: s.hand[2] }; t.eyes = { 1: s.eyes[1], 2: s.eyes[2] }; t.pow = { 1: s.pow[1], 2: s.pow[2] }; t.bonus = Object.assign({}, s.bonus); t.locks = s.locks.slice(); if (s.clock) t.clock = { 1: s.clock[1], 2: s.clock[2] }; return t;
  }
  function put(s, i, owner) { const id = s.nid++; s.cells[i] = owner; s.ids[i] = id; s.tok[id] = { o: owner, born: s.ply }; return id; }

  /* case d'arrivée d'une file, -1 si pleine ; un toit de blocs à l'entrée se traverse */
  function landing(s, lane) {
    const L = lanes(s.R, s.C, s.dir)[lane]; if (!L) return -1; let i = 0, spot = -1;
    while (i < L.length && s.cells[L[i]] === BLOCK) i++;
    for (; i < L.length && s.cells[L[i]] === EMPTY; i++) spot = L[i];
    return spot;
  }
  function surface(s, lane) {                   // premier jeton visible depuis l'entrée, -1 sinon
    const L = lanes(s.R, s.C, s.dir)[lane]; let i = 0; while (i < L.length && s.cells[L[i]] === BLOCK) i++;
    while (i < L.length && s.cells[L[i]] === EMPTY) i++; return i < L.length && s.cells[L[i]] !== BLOCK ? L[i] : -1;
  }
  const laneOf = (s, i) => (s.dir === 'D' || s.dir === 'U') ? i % s.C : Math.floor(i / s.C);
  const nLanes = s => (s.dir === 'D' || s.dir === 'U') ? s.C : s.R;
  function tilt(s) { let t = 0; const m = (s.C - 1) / 2; for (let i = 0; i < s.cells.length; i++) { const v = s.cells[i]; if (v && v !== BLOCK) t += Math.sign(i % s.C - m); } return t; }

  /* files jouables pour le joueur au trait, avec la raison du refus */
  function laneInfo(s) {
    const n = nLanes(s), out = [], m = (n - 1) / 2, t = s.rules.tilt ? tilt(s) : 0, heavy = s.rules.tilt && Math.abs(t) >= s.rules.tilt ? Math.sign(t) : 0;
    for (let l = 0; l < n; l++) {
      const at = landing(s, l); let why = '';
      if (at < 0) why = 'full'; else if (s.locks.some(k => k.lane === l && k.until > s.ply)) why = 'lock';
      else if (heavy && Math.sign(l - m) === heavy) why = 'tilt'; else if (s.rules.tandem && s.left === 1 && s.lastLane === l && s.ply > 1) why = 'same';
      out.push({ lane: l, at, why });
    }
    if (!out.some(o => !o.why)) for (const o of out) if (o.at >= 0) o.why = '';   // jamais bloqué par une contrainte
    return out;
  }

  /* alignements : fenêtres de N cases du joueur, avec une relique au plus */
  function linesOf(s, p) {
    const out = [], c = s.cells;
    for (const w of windows(s.R, s.C, s.N, s.rules.square)) { let rel = 0, ok = true; for (const i of w) { const v = c[i]; if (v === p) continue; if (v === RELIC && ++rel < 2) continue; ok = false; break; } if (ok) out.push(w); }
    return out;
  }
  const union = ws => [...new Set([].concat(...ws))];

  function judge(s, mover, phase) {
    if (s.rules.points) return null;            // aux points, on ne compte qu'à la fin
    const a = linesOf(s, 1), b = linesOf(s, 2); if (!a.length && !b.length) return null;
    const mis = s.rules.misere, L = { 1: union(a), 2: union(b) }; let win;
    if (a.length && b.length) {
      if (phase === 'move') win = mis ? other(mover) : mover;
      else if (L[1].length === L[2].length) win = 0; else { const big = L[1].length > L[2].length ? 1 : 2; win = mis ? other(big) : big; }
    } else { const who = a.length ? 1 : 2; win = mis ? other(who) : who; }
    const show = win === 0 ? L[1].concat(L[2]) : L[mis ? other(win) : win];
    return { winner: win, why: win === 0 ? 'both' : mis ? 'misere' : 'line', cells: show.length ? show : L[1].concat(L[2]) };
  }

  const points = s => ({ 1: linesOf(s, 1).length, 2: linesOf(s, 2).length });
  function tally(s, why) { const a = linesOf(s, 1), b = linesOf(s, 2); let w = a.length === b.length ? 0 : a.length > b.length ? 1 : 2; const show = w === 0 ? a.concat(b) : w === 1 ? a : b; if (w && s.rules.misere) w = other(w); return { winner: w, why: 'points', pts: { 1: a.length, 2: b.length }, cells: union(show) }; }

  function settle(s) {                          // tout retombe ; renvoie les déplacements
    const mv = [];
    for (const L of lanes(s.R, s.C, s.dir)) {
      let w = L.length - 1;
      for (let i = L.length - 1; i >= 0; i--) {
        const v = s.cells[L[i]]; if (v === BLOCK) { w = i - 1; continue; } if (v === EMPTY) continue;
        if (w !== i) { s.cells[L[w]] = v; s.ids[L[w]] = s.ids[L[i]]; s.cells[L[i]] = EMPTY; mv.push({ id: s.ids[L[i]], from: L[i], to: L[w] }); s.ids[L[i]] = 0; } w--;
      }
    }
    return mv;
  }

  /* ——— cibles d'un pouvoir ——— */
  function powerMoves(s, kind) {
    const me = s.turn, op = other(me), out = [], n = nLanes(s);
    const n1 = linesOf(s, 1).length, n2 = linesOf(s, 2).length, safe = mv => { const t = clone(s); applyPower(t, kind, mv, null); return linesOf(t, 1).length <= n1 && linesOf(t, 2).length <= n2; };
    if (kind === 'dissoudre') for (let l = 0; l < n; l++) { const i = surface(s, l); if (i >= 0 && s.cells[i] === op && s.tok[s.ids[i]].born < s.ply - (s.rules.tandem ? 2 : 1) && safe([i])) out.push([i]); }
    // un verrou ne sert jamais d'échappatoire : interdit là où l'un des deux pourrait aligner tout de suite
    const hot = l => { const i = landing(s, l); return [me, op].some(p => { const t = clone(s); t.cells[i] = p; return linesOf(t, p).length > (p === 1 ? n1 : n2); }); };
    if (kind === 'verrou') for (let l = 0; l < n; l++) if (landing(s, l) >= 0 && !hot(l) && !s.locks.some(k => k.lane === l && k.until > s.ply)) out.push([l]);
    if (kind === 'glisser') for (let l = 0; l < n; l++) { const i = surface(s, l); if (i < 0 || s.cells[i] !== me) continue; for (const d of [l - 1, l + 1]) if (d >= 0 && d < n && landing(s, d) >= 0 && !s.locks.some(k => k.lane === d && k.until > s.ply) && safe([i, d])) out.push([i, d]); }
    if (kind === 'echange') for (let i = 0; i < s.cells.length; i++) if (s.cells[i] === me) for (const j of [i % s.C ? i - 1 : -1, i % s.C < s.C - 1 ? i + 1 : -1]) if (j >= 0 && s.cells[j] === op && safe([i, j])) out.push([i, j]);
    return out;
  }
  function applyPower(s, kind, a, ev) {
    if (kind === 'dissoudre') { const id = s.ids[a[0]], o = s.cells[a[0]]; s.cells[a[0]] = EMPTY; s.ids[a[0]] = 0; if (o < 3) s.queue[o] = s.queue[o].filter(x => x !== id); ev && ev.push({ t: 'remove', id, at: a[0], o, how: 'dissoudre' }); }
    if (kind === 'verrou') { s.locks = s.locks.filter(k => k.until > s.ply).concat({ lane: a[0], until: s.ply + (s.rules.tandem ? 4 : 2) }); ev && ev.push({ t: 'lock', lane: a[0] }); }
    if (kind === 'glisser') { const id = s.ids[a[0]], o = s.cells[a[0]]; s.cells[a[0]] = EMPTY; s.ids[a[0]] = 0; const to = landing(s, a[1]); s.cells[to] = o; s.ids[to] = id; ev && ev.push({ t: 'hop', id, from: a[0], to }); }
    if (kind === 'echange') { const [i, j] = a, c = s.cells[i], d = s.ids[i]; s.cells[i] = s.cells[j]; s.ids[i] = s.ids[j]; s.cells[j] = c; s.ids[j] = d; ev && ev.push({ t: 'swap', a: i, b: j }); }
  }
  const usable = (s, p) => s.pow[p] && s.pow[p].w <= 0;

  /* ——— coups ———
     dL jeton dans la file L · rL relique · x échange des couleurs (règle du gâteau)
     k,m,l,s pouvoirs · t dépassement de temps · qP abandon du joueur P. Suffixe @ms : temps restant. */
  function parse(m) { const x = /^([a-z])([\d.]*)(?:@(\d+))?$/.exec(String(m)); return x ? { t: x[1], a: x[2] ? x[2].split('.').map(Number) : [], ms: x[3] == null ? null : +x[3] } : null; }
  function legal(s) {
    if (s.result) return []; const out = [];
    for (const l of laneInfo(s)) if (!l.why) { out.push('d' + l.lane); if (s.hand[s.turn] > 0) out.push('r' + l.lane); }
    for (const l of popLanes(s)) out.push('b' + l);
    if (canSwap(s)) out.push('x');
    if (usable(s, s.turn) && !midTandem(s)) { const k = s.pow[s.turn].k; for (const a of powerMoves(s, k)) out.push(POWERS[k].letter + a.join('.')); }
    return out;
  }
  /* Tiroir : ses propres jetons du fond peuvent sortir */
  const floorOf = (s, l) => { const L = lanes(s.R, s.C, s.dir)[l]; return L[L.length - 1]; };
  const popLanes = s => { const o = []; if (s.rules.pop && !s.result) for (let l = 0; l < nLanes(s); l++) if (s.cells[floorOf(s, l)] === s.turn && !s.locks.some(k => k.lane === l && k.until > s.ply)) o.push(l); return o; };
  const canSwap = s => !!s.rules.pie && s.ply === 1 && !s.swapped && !s.result && s.cells.includes(other(s.turn));
  const midTandem = s => s.rules.tandem && s.left === 1 && s.ply > 1;

  function play(s0, move) {
    const m = parse(move); if (!m || s0.result) return null;
    const s = clone(s0), ev = [], me = s.turn, op = other(me);
    if (m.t === 'q') { if (m.a[0] !== 1 && m.a[0] !== 2) return null; s.result = { winner: other(m.a[0]), why: 'resign', cells: [] }; s.last = move; return { s, ev: [{ t: 'end' }] }; }
    if (m.t === 't') { if (!s.clock) return null; s.clock[me] = 0; s.result = { winner: op, why: 'time', cells: [] }; s.last = move; return { s, ev: [{ t: 'end' }] }; }
    if (m.t === 'o') { if (!(s.eyes[me] > 0) || s.lit === s.ply) return null; s.eyes[me]--; s.lit = s.ply; s.last = move; return { s, ev: [{ t: 'peek', p: me }] }; }
    if (s.clock && m.ms != null) { const max = s0.clock[me]; s.clock[me] = Math.max(0, Math.min(max, m.ms)) + s.rules.inc * 1000; }
    if (m.t === 'x') {
      if (!canSwap(s)) return null; const i = s.cells.findIndex(v => v === op); s.cells[i] = me; const id = s.ids[i]; s.tok[id] = { o: me, born: s.tok[id].born }; s.queue[op] = []; s.queue[me] = [id];
      s.swapped = true; s.turn = op; s.last = move; return { s, ev: [{ t: 'recolor', at: i, id, o: me }] };
    }
    let phase = 'move';
    if (m.t === 'b') {
      if (!popLanes(s).includes(m.a[0])) return null; const at = floorOf(s, m.a[0]), id = s.ids[at]; s.cells[at] = EMPTY; s.ids[at] = 0; s.queue[me] = s.queue[me].filter(x => x !== id); s.ply++; ev.push({ t: 'pop', id, at, lane: m.a[0], dir: s.dir });
      const mv = settle(s); if (mv.length) ev.push({ t: 'fall', mv, dir: s.dir }); charge(s, me); s.lastLane = m.a[0]; s.left--; phase = 'shift';
    } else if (m.t === 'd' || m.t === 'r') {
      const info = laneInfo(s)[m.a[0]]; if (!info || info.why || info.at < 0) return null; if (m.t === 'r' && !(s.hand[me] > 0)) return null;
      const owner = m.t === 'r' ? RELIC : me; if (m.t === 'r') s.hand[me]--;
      s.ply++; const id = put(s, info.at, owner); if (owner !== RELIC) s.queue[me].push(id);
      ev.push({ t: 'drop', id, o: owner, lane: m.a[0], to: info.at, dir: s.dir }); s.lastLane = m.a[0];
      charge(s, me);
      if (s.bonus[info.at]) { const k = s.bonus[info.at]; delete s.bonus[info.at]; if (!s.pow[me]) { s.pow[me] = { k, w: 1 }; ev.push({ t: 'gain', p: me, k, at: info.at }); } else ev.push({ t: 'waste', at: info.at }); }
      s.left--;
    } else {
      const k = Object.keys(POWERS).find(x => POWERS[x].letter === m.t);
      if (!k || !usable(s, me) || s.pow[me].k !== k || midTandem(s) || !powerMoves(s, k).some(a => a.join() === m.a.join())) return null;
      s.pow[me] = null; s.ply++; applyPower(s, k, m.a, ev); s.left = 0; ev.push({ t: 'power', k, p: me });
    }
    s.last = move;
    let res = judge(s, me, phase);
    if (!res && s.rules.erosion && s.queue[me].length > s.rules.erosion) {
      const id = s.queue[me].shift(), at = s.ids.indexOf(id); s.cells[at] = EMPTY; s.ids[at] = 0; ev.push({ t: 'remove', id, at, o: me, how: 'erosion' });
      const mv = settle(s); if (mv.length) ev.push({ t: 'fall', mv, dir: s.dir }); res = judge(s, me, 'shift');
    }
    if (!res && s.rules.grav !== 'none' && s.ply % s.rules.every === 0) {
      s.dir = nextDir(s); s.locks = []; s.lastLane = -1; ev.push({ t: 'gravity', dir: s.dir }); const mv = settle(s); if (mv.length) ev.push({ t: 'fall', mv, dir: s.dir }); res = judge(s, me, 'shift');
    }
    if (!res && s.rules.tide && s.ply % s.rules.tide === 0) {
      const ids = []; for (let l = 0; l < nLanes(s); l++) { const i = floorOf(s, l), v = s.cells[i]; if (v === EMPTY || v === BLOCK) continue; ids.push({ id: s.ids[i], at: i }); if (v < 3) s.queue[v] = s.queue[v].filter(x => x !== s.ids[i]); s.cells[i] = EMPTY; s.ids[i] = 0; }
      if (ids.length) { ev.push({ t: 'tide', ids, dir: s.dir }); const mv = settle(s); if (mv.length) ev.push({ t: 'fall', mv, dir: s.dir }); res = judge(s, me, 'shift'); }
    }
    s.locks = s.locks.filter(k => k.until > s.ply);
    if (s.left <= 0) { s.turn = op; s.left = s.rules.tandem ? 2 : 1; if (!s.rules.tandem) s.lastLane = -1; }
    if (!res && !laneInfo(s).some(l => l.at >= 0) && !popLanes(s).length) res = s.rules.points ? tally(s) : { winner: 0, why: 'full', cells: [] };
    if (!res && s.ply >= 160) res = s.rules.points ? tally(s) : { winner: 0, why: 'long', cells: [] };
    if (res) { s.result = res; ev.push({ t: 'end' }); }
    return { s, ev };
  }
  function charge(s, p) { if (s.pow[p] && s.pow[p].w > 0) s.pow[p] = { k: s.pow[p].k, w: s.pow[p].w - 1 }; }
  const nextDir = s => s.rules.grav === 'flip' ? (s.dir === 'D' ? 'U' : 'D') : DIRS[(DIRS.indexOf(s.dir) + 1) % 4];
  const untilShift = s => s.rules.grav === 'none' ? 0 : s.rules.every - s.ply % s.rules.every;
  const untilTide = s => s.rules.tide ? s.rules.tide - s.ply % s.rules.tide : 0;
  const hidden = (s, id) => !!s.rules.memory && !s.result && s.lit !== s.ply && s.tok[id] && s.tok[id].o < 3 && s.ply - s.tok[id].born >= s.rules.memory;
  function replay(rules, starter, seed, log) { let s = create(rules, starter, seed); for (const m of log) { const x = play(s, m); if (!x) return null; s = x.s; } return s; }

  G.engine = { EMPTY, RELIC, BLOCK, DEFAULTS, LAYOUTS, POWERS, DIRS, normalize, create, play, legal, laneInfo, landing, surface, laneOf, lanes, nLanes, powerMoves, usable, canSwap, midTandem, linesOf, tilt, nextDir, untilShift, untilTide, points, popLanes, floorOf, clone, windows, hidden, replay, parse, other, rng, layoutBlocks, settle };
})(globalThis.APLOMB = globalThis.APLOMB || {});
