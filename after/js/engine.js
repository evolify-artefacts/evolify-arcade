/* AFTER. — moteur de jeu : tirage pondéré, équité, limites individuelles, événements. Aucun accès au DOM. */
(function () {
  'use strict';
  const C = window.AFTER_CONTENT, { AXES, MODES } = C;

  /* ——— aléatoire à graine (mulberry32), état gardé dans la partie ——— */
  function rnd(s) { s.rng = (s.rng + 0x6D2B79F5) >>> 0; let t = s.rng; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }
  const ri = (s, n) => Math.floor(rnd(s) * n);
  const pick = (s, a) => a[ri(s, a.length)];
  function shuffle(s, a) { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = ri(s, i + 1);[a[i], a[j]] = [a[j], a[i]]; } return a; }
  function wpick(s, a, w) { let t = 0; const ws = a.map(x => { const v = Math.max(0, w(x)); t += v; return v; }); if (!t) return a.length ? pick(s, a) : null; let r = rnd(s) * t; for (let i = 0; i < a.length; i++) { r -= ws[i]; if (r < 0) return a[i]; } return a[a.length - 1]; }
  function hashSeed(str) { let h = 2166136261; for (const c of String(str)) { h ^= c.codePointAt(0); h = Math.imul(h, 16777619); } return h >>> 0; }
  function trueSeed() { try { const a = new Uint32Array(1); crypto.getRandomValues(a); return a[0]; } catch (e) { return (Date.now() ^ Math.random() * 1e9) >>> 0; } }

  /* avec qui on joue : le mélange de jeux, l'intensité, et la place des questions intimes (hot, 0 à 5) */
  const PRESETS = {
    work: { ax: [5, 0, 3, 3, 3, 2, 4], hot: 0, modes: ['point', 'wyr', 'never', 'fill', 'bazar', 'tod', 'clash', 'coin', 'story', 'impostor'] },
    meet: { ax: [5, 2, 4, 4, 4, 3, 4], hot: 1, modes: ['point', 'wyr', 'never', 'tod', 'fill', 'bazar', 'story', 'impostor'] },
    friends: { ax: [5, 4, 5, 5, 5, 4, 5], hot: 3, modes: ['point', 'tod', 'never', 'wyr', 'coin', 'clash', 'fill', 'bazar', 'story', 'impostor'] },
    party: { ax: [5, 5, 5, 5, 4, 5, 5], hot: 4, modes: ['point', 'bazar', 'tod', 'never', 'clash', 'coin', 'fill', 'wyr', 'dark'] },
    close: { ax: [5, 5, 5, 5, 5, 4, 4], hot: 5, modes: ['dark', 'tod', 'never', 'wyr', 'story', 'point', 'coin', 'fill'] }
  };
  const HOT_AX = [0, 2, 4, 5, 5, 5], HOT_SHARE = [0, 0, .12, .27, .42, .62];
  const axObj = a => { const o = {}; AXES.forEach((k, i) => o[k] = a[i]); return o; };

  function create(o) {
    const seed = o.seed ? hashSeed(o.seed) : trueSeed();
    return {
      v: 1, id: 's' + seed.toString(36) + Date.now().toString(36), seed: o.seed || seed.toString(36), seeded: !!o.seed, rng: seed,
      players: o.players.map(p => ({ ...p })), names: Object.fromEntries(o.players.map(p => [p.id, p.name])), group: o.group || '',
      modes: o.modes.slice(), ax: { ...o.ax }, excl: (o.excl || []).slice(), drink: o.drink || 'free', compete: !!o.compete, auto: !!o.auto, minutes: o.minutes || 0, len: o.len || 0, tone: o.tone || '', hot: o.hot == null ? null : o.hot, only: !!o.only, gk: o.gk || '',
      order: o.order || 'random', events: o.events !== false, fiveSec: o.fiveSec || 5,
      phase: 0, phaseManual: false, dir: 1, started: o.now || Date.now(), counts: {}, pts: {}, votes: {}, wins: {}, seen: {}, hist: [], idx: -1, n: 0, lastEv: 0, recentVars: [], rule: null, missions: [], likes: {}, k: 0,
      mem: memoire()
    };
  }

  /* ——— mémoire de la partie : seulement ce que la table a vu ou entendu. Rien n'en reste quand la partie se termine ———
     rep : les réputations données · vise : combien de fois chacun a été la cible · vus : votes nominatifs montrés · faits : ce dont une carte peut reparler
     dit : les réponses des cartes de souvenirs.js (CONTRE) · tod : vérités et actions choisies · dits : les rappels déjà joués */
  function memoire() { return { rep: {}, vise: {}, vus: {}, faits: [], dit: {}, tod: {}, dits: {} }; }
  const memo0 = s => { const m = s.mem || (s.mem = {}), v = memoire(); for (const k in v) if (!m[k]) m[k] = v[k]; return m; };
  const CONTRE = window.AFTER_ECHO.CONTRE.trim().split('\n').map(l => { const f = l.split('|'); return { a: [f[0], f[1]], b: [f[2], f[3]], k: [f[4], f[5]] }; });
  const enContre = new Set(CONTRE.flatMap(x => [x.a[0], x.b[0]]));
  const fait = (s, t, key, map, x, o) => { const M = memo0(s); if (M.faits.some(f => f.key === key)) return; M.faits.push({ t, key, map, x: x || {}, at: s.n, ...(o || {}) }); if (M.faits.length > 60) M.faits.shift(); };

  /* la manche vient de finir : o = { deck, n (décompte), votes (nominatifs, seulement s'ils ont été montrés), ecrits: [{x, by}], passe, coin: {named, pile, ok}, pris } */
  function note(s, i, o) {
    const M = memo0(s), c = i.card && C.BY_ID.get(i.card), rows = Object.entries(o.n || {}).sort((a, b) => b[1] - a[1]), un = rows.length && (!rows[1] || rows[1][1] < rows[0][1]) ? rows[0][0] : null, nom = id => !!s.names[id], q = c && !c.echo && { card: i.card, map: { ...i.map }, vars: { ...i.vars } }, sexe = c ? c.ax.s : 0;
    if (o.deck === 'point' || o.deck === 'who') {
      if (un && nom(un) && rows[0][1] > 1) { M.vise[un] = (M.vise[un] || 0) + 1; if (c && c.trait) { const R = M.rep[un] || (M.rep[un] = {}); R[c.trait] = (R[c.trait] || 0) + 1; } }
      if (o.votes) for (const [by, to] of Object.entries(o.votes)) if (nom(by) && nom(to) && by !== to) { const k = by + '>' + to; M.vus[k] = (M.vus[k] || 0) + 1; if (M.vus[k] === 2) fait(s, 'vote', 'vote:' + k, { A: to, B: by }); }
    }
    if (o.votes && c && enContre.has(c.id)) for (const [by, v] of Object.entries(o.votes)) if (nom(by)) (M.dit[by] || (M.dit[by] = {}))[c.id] = v;
    if (o.votes && q && ['yesno', 'hot', 'flag'].includes(o.deck)) { const V = Object.entries(o.votes).filter(x => x[1] != null), L = V.filter(x => o.n[x[1]] === 1); if (V.length > 3 && L.length === 1) fait(s, 'seul', 'seul:' + i.card, { A: L[0][0] }, { Q: q }, { s: sexe }); }
    if (i.mode === 'clash' && un && nom(un)) { const l = (i.active || []).find(x => x !== un); if (l) fait(s, 'revanche', 'rev:' + s.k, { A: l, B: un }); }
    if (o.ecrits && c && (o.deck === 'fill' || o.deck === 'judge')) { /* jamais les confessions (anon) ni « qui a écrit ça » (guess) */
      const best = un != null ? o.ecrits[+un] : null, sur = i.map && i.map.A;
      if (best && nom(best.by) && best.x.length > 2) {
        fait(s, 'mot', 'mot:' + i.k, { A: best.by }, { MOT: best.x }, { s: sexe });
        if (sur && sur !== best.by) fait(s, 'motsur', 'motsur:' + i.k, { A: sur, B: best.by }, { MOT: best.x }, { s: sexe });
        if (c.trait === 'surnom' && sur) { M.sn = { ...(M.sn || {}), [sur]: best.x }; fait(s, 'surnom', 'sn:' + sur, { A: sur }, { SN: best.x }, { s: sexe }); }
      }
    }
    if (o.coin && o.coin.named && q) { if (!o.coin.montre) fait(s, 'piece', 'piece:' + i.k, { A: i.active[0], B: o.coin.named }); else if (!c.queue) fait(s, 'pieceR', 'piece:' + i.k, { A: i.active[0], B: o.coin.named }, { Q: q }, { s: sexe }); }
    if (i.mode === 'tod' && i.choice && !o.passe) { const a = i.active[0], T = M.tod[a] || (M.tod[a] = { truth: 0, action: 0 }); if (!i.echo) T[i.choice]++; if (i.choice === 'truth' && q && !c.queue && !c.custom) fait(s, 'question', 'q:' + i.card, { A: a }, { Q: q }, { s: sexe }); }
    if (i.mode === 'impostor' && o.pris != null) fait(s, o.pris ? 'demasque' : 'bluff', 'imp:' + i.k, { A: i.imp });
    if (i.sur == null && o.deck === 'yesno' && c && c.id === 'tr01') { const d = (o.n['1'] || 0) - (o.n['0'] || 0); s.offre = Math.max(-2, Math.min(2, (s.offre || 0) - Math.sign(d))); } /* l'offre suivante tient compte de la gourmandise du groupe */
  }
  /* tout ce dont on peut reparler maintenant, faits vécus et bilans */
  function souvenirs(s, ctx) {
    const M = memo0(s), S = s.st || { p: {}, duo: {}, pt: 0 }, P = present(s), T = window.AFTER_ECHO.TRAITS, out = M.faits.filter(f => s.n - f.at >= 3).slice(), add = (t, key, map, x, w) => out.push({ t, key, map, x: x || {}, w: w || 1.5 });
    const cap = a => a.map(x => x[0].toUpperCase() + x.slice(1));
    P.forEach(p => {
      /* une réputation se construit aussi d'une soirée à l'autre, mais on n'en reparle que si elle s'est confirmée ce soir */
      const R = M.rep[p.id] || {}, avant = (!s.seeded && ctx.amis && (ctx.amis[p.id] || {}).rep) || {}; Object.keys(R).forEach(k => { const nb = R[k] + (avant[k] || 0); if (nb >= 2 && T[k]) add('rep', 'rep:' + p.id + ':' + k, { A: p.id }, { NB: nb, TR: T[k], TRM: cap(T[k]) }, 4); });
      if ((M.vise[p.id] || 0) >= 3 && M.vise[p.id] === Math.max(...Object.values(M.vise))) add('vise', 'vise:' + p.id, { A: p.id }, { NB: M.vise[p.id] }, 2);
      if ((s.wins[p.id] || 0) >= 2) add('champion', 'champ:' + p.id, { A: p.id }, { NB: s.wins[p.id] }, 2);
      if ((S.pt || 0) >= 5 && P.length > 3 && !((S.p[p.id] || {}).f)) add('oublie', 'oublie:' + p.id, { A: p.id }, {}, 2.5);
      const t = M.tod[p.id]; if (t && t.truth >= 3 && !t.action) add('verite', 'tod:' + p.id, { A: p.id }); if (t && t.action >= 3 && !t.truth) add('toujoursaction', 'tod:' + p.id, { A: p.id });
      const d = M.dit[p.id]; if (d) CONTRE.forEach(x => { if (d[x.a[0]] === x.a[1] && d[x.b[0]] === x.b[1]) add('contre', 'contre:' + p.id + x.a[0] + x.b[0], { A: p.id }, { K: x.k }, 6); });
      const h = !s.seeded && ctx.amis && ctx.amis[p.id]; if (h && s.n >= 6) { if (h.ti) add('hier', 'hier:' + p.id, { A: p.id }, { TI: h.ti }, .35); if (h.sn && !(M.sn || {})[p.id]) add('hiersn', 'hiersn:' + p.id, { A: p.id }, { SN: h.sn }, .6); }
      P.forEach(q => { if (q.id <= p.id) return; const a = M.vus[p.id + '>' + q.id] || 0, b = M.vus[q.id + '>' + p.id] || 0; if (a && b && a + b >= 3) add('rival', 'rival:' + p.id + q.id, { A: p.id, B: q.id }, {}, 3); const D = S.duo[duoKey(p.id, q.id)]; if (D && D[1] >= 5) { if (D[0] / D[1] >= .8) add('jumeaux', 'duo:' + p.id + q.id, { A: p.id, B: q.id }, {}, 2); else if (D[0] / D[1] <= .25) add('opposes', 'duo:' + p.id + q.id, { A: p.id, B: q.id }, {}, 2); } });
    });
    const la = new Set(P.map(p => p.id)), ok = id => la.has(id);
    return out.filter(f => !M.dits[f.key] && !(/^hier/.test(f.t) && (M.dits['*hier'] || M.dits['*hiersn'])) && Object.values(f.map).every(ok));
  }
  /* un rappel : une carte écrite pour ce souvenir-là, dans un des jeux de la partie, avec les limites de chacun */
  function buildEcho(s, ctx) {
    const F = souvenirs(s, ctx); if (!F.length) return null;
    const M = memo0(s), P = present(s), max = plafond(s, P), jeux = modesOn(s), prec = (s.hist[s.hist.length - 1] || {}).mode;
    const E0 = ctx.cards.filter(c => c.echo && !s.seen[c.id] && jeux.includes(c.mode) && groupOk(s, c, ctx) && castable(s, c));
    for (let n = 0; n < 8 && F.length; n++) {
      const f = wpick(s, F, x => (x.w || 1.5) / (1 + 3 * (M.dits['*' + x.t] || 0))); F.splice(F.indexOf(f), 1); if ((f.s || 0) > max || (s.tone === 'work' && !(f.x.MOT ? C.isClean(f.x.MOT) : true))) continue;
      const L = E0.filter(c => c.echo === f.t); if (!L.length) continue;
      const c = wpick(s, L, x => (x.mode === prec ? 2 : 1) / (1 + 2 * (s.seeded ? 0 : (ctx.history && ctx.history[x.id]) || 0))), r = castEcho(s, c, f); if (!r) continue;
      M.dits[f.key] = 1; M.dits['*' + f.t] = (M.dits['*' + f.t] || 0) + 1; mark(s, c.id); if (f.t === 'rep' || f.t === 'vise') M.vise[f.map.A] = 0; /* on ne s'acharne pas */
      return r;
    }
    return null;
  }
  function castEcho(s, c, f) {
    const P = present(s), by = id => P.find(p => p.id === id), map = { ...f.map };
    /* imiter quelqu'un : la personne qui a répondu est {B}, une autre joue */
    if (f.t === 'question' && c.deck === 'action') { map.B = f.map.A; delete map.A; }
    const solo = c.cast === 'solo' || c.deck === 'bottle', need = new Set(c.letters); if (solo || c.cast === 'pair') need.add('A'); if (c.cast === 'pair' && c.deck !== 'bottle') need.add('B');
    for (const l of [...need].sort()) if (!map[l]) { const L = P.filter(p => !Object.values(map).includes(p.id) && allows(p, c, l === 'A')); if (!L.length) return null; map[l] = fairest(s, L).id; }
    if (Object.values(map).some(id => !allows(by(id), c, false))) return null;
    const active = solo ? [map.A] : c.cast === 'pair' ? [map.A, map.B] : []; if (active.some(id => !allows(by(id), c, true))) return null;
    charge(s, active);
    const r = { mode: c.mode, deck: c.deck, card: c.id, active, map, vars: {}, x: f.x, echo: f.t, heat: heat(c), named: Object.values(map).filter(id => !active.includes(id)) };
    return c.mode === 'tod' ? { ...r, choice: c.deck === 'truth' ? 'truth' : 'action', alt: {} } : r;
  }
  /* « dans la tête de » : la table devine la réponse d'une personne, qui la donne ensuite */
  function deviner(s, c, k) {
    if (!['price', 'yesno', 'wyr'].includes(c.deck) || c.queue || c.id === 'tr01' || enContre.has(c.id)) return; const P = present(s); if (P.length < 3 || s.hist.slice(-6).some(h => h.sur) || rnd(s) >= .28) return;
    const L = P.filter(p => !Object.values(k.map).includes(p.id)); if (L.length) { const p = fairest(s, L); charge(s, [p.id]); k.sur = p.id; }
  }

  /* ——— limites ——— */
  function allows(p, c, active) {
    if ((p.excl || []).some(t => c.themes.includes(t))) return false;
    if (c.ax.s >= 1 && p.intimate === false) return false;
    if (c.ax.s >= 3 && !p.dark) return false;
    if (c.flirt && !p.flirt) return false;
    if (active && c.ax.a >= 3 && p.physical === false) return false;
    return true;
  }
  const everyone = c => c.constraints.everyoneMustAllow;
  function groupOk(s, c, ctx) {
    if (s.tone === 'work') { if (!c.work && !c.clean) return false; } else if (c.work) return false;
    if (c.flirt && s.hot != null && s.hot < 3) return false;
    if (AXES.some(a => c.ax[a] > s.ax[a])) return false;
    if (c.themes.some(t => s.excl.includes(t))) return false;
    if (ctx.hidden && ctx.hidden.has(c.id)) return false;
    return true;
  }
  const present = s => s.players.filter(p => !p.off);
  /* cartes entre filles et mecs : il faut du monde des deux côtés ; « ne veut pas dire » n’est jamais visé */
  const GEN = { F: 'f', M: 'm' };
  function genderOk(s, c, taken) {
    if (!c.need) return true; const P = present(s);
    if (['f', 'm'].some(g => P.filter(p => p.gender === g).length < c.need[g])) return false;
    return c.letters.every(l => !GEN[l] || P.some(p => p.gender === GEN[l] && !(taken || []).includes(p.id) && allows(p, c, false)));
  }
  function castable(s, c) {
    const P = present(s); if (P.length < c.minPlayers || !genderOk(s, c)) return false;
    if (everyone(c) && !P.every(p => allows(p, c, false))) return false;
    const act = P.filter(p => allows(p, c, true)).length, any = P.filter(p => allows(p, c, false)).length;
    return act >= c.activeN && any >= c.activeN + c.extra;
  }
  function modesOn(s) {
    const n = present(s).length; let m = s.modes.slice();
    if (m.includes('chaos')) { const d = s.tone !== 'work' && (m.includes('dark') || (s.ax.s >= 3 && s.players.some(p => p.dark))); m = Object.keys(MODES).filter(k => k !== 'chaos' && (k !== 'dark' || d)); }
    return m.filter(k => MODES[k] && MODES[k].min <= n);
  }
  /* pendant un même tirage, chaque paquet n'est calculé qu'une fois ; « mark » le remet à zéro */
  let memo = null; const parJeu = new WeakMap();
  /* les cartes d'un jeu, triées une seule fois */
  function ofMode(ctx, mode) { let o = parJeu.get(ctx.cards); if (!o) parJeu.set(ctx.cards, o = {}); return o[mode] || (o[mode] = ctx.cards.filter(c => c.mode === mode && !c.echo)); }
  /* reste-t-il une carte ? on s'arrête à la première trouvée */
  const any = (s, ctx, mode, seenToo) => ofMode(ctx, mode).some(c => (seenToo || !s.seen[c.id]) && groupOk(s, c, ctx) && castable(s, c));
  function pool(s, ctx, mode, seenToo) {
    const m = MODES[mode], k = mode + (seenToo ? '+' : ''), M = memo && memo.s === s ? memo.m : null;
    if (M && M[k]) return M[k];
    const r = ofMode(ctx, mode).filter(c => (seenToo || !s.seen[c.id]) && groupOk(s, c, ctx) && castable(s, c));
    if (M) M[k] = r; return r;
  }
  /* jusqu'où peuvent aller les textes qui ne sont pas des cartes (mots, gages, surprises) : l'ambiance, puis la limite de la personne la plus réservée */
  const plafond = (s, P) => s.tone === 'work' ? 0 : Math.min(s.ax.s, P.some(p => p.intimate === false) ? 0 : P.some(p => !p.dark) ? 2 : 5);
  function wordPool(s, seenToo) { const max = plafond(s, present(s)); return window.AFTER_WORDS.filter(w => (seenToo || !s.seen[w.id]) && (w.s || 0) <= max); }

  /* ——— phases ——— */
  const PH = [
    { cap: { s: 1, p: 2, g: 3, d: 2 }, w: { point: 1.8, bazar: 1.5, never: 1.4, wyr: 1.6, coin: .4, clash: .7, dark: .1, story: .8, impostor: .5 } },
    { cap: { s: 2, p: 3, d: 3 }, w: { point: 1.5, bazar: 1.5, clash: 1.4, fill: 1.4, wyr: 1.3, story: 1.3, dark: .8 } },
    { cap: {}, w: { coin: 1.7, fill: 1.6, bazar: 1.4, clash: 1.6, tod: 1.4, impostor: 1.6, wyr: 1.2, dark: .8 } },
    { cap: {}, w: { dark: 1.8, fill: 1.5, coin: 1.4, tod: 1.3, never: 1.2, story: 1.2, bazar: .8 } },
    { cap: {}, w: { story: 1.9, dark: 1.3, tod: 1.2, impostor: .3, bazar: .5 } }
  ];
  function autoPhase(s, now) {
    if (!s.auto || s.phaseManual) return s.phase;
    const f = s.minutes ? ((now || Date.now()) - s.started) / 60000 / s.minutes : s.n / (s.len || 40);
    return f < .15 ? 0 : f < .42 ? 1 : f < .68 ? 2 : f < .9 ? 3 : 4;
  }

  /* ——— tirage d’une carte ——— */
  const heat = c => Math.max(c.ax.s, c.ax.p, c.ax.g, c.ax.d);
  /* déjà vue ? une carte dynamique est neuve tant que sa situation l'est ; les cartes perso reviennent toujours */
  const vieille = (ctx, c) => { const h = ctx.history || {}; return c.custom ? 0 : c.main ? (C.VARS[c.main].every((x, i) => h['~' + c.main + i]) ? 1 : 0) : h[c.id] || 0; };
  const quand = (ctx, c) => (ctx.vu && ctx.vu[c.id]) || 0;
  /* les goûts du groupe : coeur, « ne plus montrer » et « passer », par paquet, par sujet et pour les questions intimes */
  const gout = (ctx, c) => { const g = ctx.gout; if (!g) return 1; let x = g['d:' + c.deck] || 0; c.themes.forEach(t => x += (g['t:' + t] || 0) / 2); return Math.max(.45, Math.min(2.2, Math.pow(1.07, x))); };
  function frais(s, ctx, cards) {
    if (s.seeded || !ctx.history) return cards; const neuves = cards.filter(c => !vieille(ctx, c));
    /* de temps en temps, une ancienne carte aimée revient, au moins six parties plus tard */
    if (ctx.favs && ctx.np >= 6) { const B = cards.filter(c => ctx.favs.has(c.id) && quand(ctx, c) && ctx.np - quand(ctx, c) >= 6); if (B.length && rnd(s) < .1) return B; }
    if (neuves.length) return neuves;
    /* tout a été vu : on reprend ce qui dort depuis le plus longtemps */
    const t = cards.map(c => quand(ctx, c)).sort((a, b) => a - b)[Math.min(cards.length - 1, 5)]; return cards.filter(c => quand(ctx, c) <= t);
  }
  function chooseCard(s, ctx, cards) {
    if (!cards.length) return null;
    /* la part de questions intimes suit l'ambiance choisie, et monte un peu avec la soirée */
    if (s.hot != null) { const H = cards.filter(c => c.ax.s >= 3), R = cards.filter(c => c.ax.s < 3); if (H.length && R.length) { const g = !s.seeded && ctx.gout ? 1 + Math.max(-8, Math.min(8, ctx.gout.hot || 0)) * .05 : 1; cards = rnd(s) < Math.min(.9, HOT_SHARE[s.hot] * g * (s.auto ? [.6, .9, 1.05, 1.2, 1.2][s.phase] : 1)) ? H : R; const o = cards === H ? R : H, neuve = c => !vieille(ctx, c); if (!s.seeded && ctx.history && !cards.some(neuve) && o.some(neuve) && rnd(s) < .92) cards = o; /* plutôt une carte jamais vue qu'une question intime déjà connue */ } }
    if (s.auto) { const cap = PH[s.phase].cap; const soft = cards.filter(c => Object.keys(cap).every(a => (a === 's' && s.hot != null) || c.ax[a] <= cap[a] + (s.ax.s >= 4 ? 2 : 0))); if (soft.length >= Math.min(6, cards.length) && (s.seeded || !ctx.history || soft.some(c => !vieille(ctx, c)) || !cards.some(c => !vieille(ctx, c)))) cards = soft; }
    cards = frais(s, ctx, cards);
    const idees = (n, m) => new Set(s.hist.slice(-n, m ? -m : undefined).flatMap(h => { const c = h.card && ctx.byId(h.card); return c ? c.motifs : []; })), pres = idees(4), loin = idees(12, 4);
    const M = s.mem && s.mem.dit, attendues = new Set(); if (M) CONTRE.forEach(x => { for (const p in M) { if (M[p][x.a[0]] === x.a[1]) attendues.add(x.b[0]); if (M[p][x.b[0]] === x.b[1]) attendues.add(x.a[0]); } });
    const last = s.hist.slice(-2).map(h => h.heat || 0), hot = last.length && last[last.length - 1] >= 4;
    return wpick(s, cards, c => {
      let w = c.weight * (c.proc ? .7 : 1) * (c.custom ? 8 : 1), fit = 0, tot = 0;
      AXES.forEach(a => { fit += c.ax[a] * s.ax[a]; tot += c.ax[a] * 5; }); w *= .5 + fit / (tot || 1);
      if (!s.seeded && ctx.history && c.custom) w *= 1 / (1 + 2.5 * (ctx.history[c.id] || 0));
      if (!s.seeded) w *= gout(ctx, c);
      if (c.motifs.some(m => pres.has(m))) w *= .12; else if (c.motifs.some(m => loin.has(m))) w *= .5;
      if (attendues.has(c.id)) w *= 8; /* la carte qui peut faire ressortir une contradiction */
      const l = s.likes; if (l['m:' + c.mode]) w *= Math.max(.4, Math.min(2, 1 + .15 * l['m:' + c.mode]));
      if (ctx.favs && ctx.favs.has(c.id)) w *= .8;
      if (hot && s.ax.s < 4) w *= heat(c) >= 4 ? .3 : 1.2; /* on souffle après une carte forte, seulement dans les ambiances calmes */
      if (c.need) w *= 1.6; if (c.work) w *= 4;
      return w;
    });
  }
  /* une carte dynamique : la situation la moins vue, puis des valeurs qui vont ensemble, dans les limites du groupe, à poids égal quand il faut choisir */
  function drawVars(s, c, ctx) {
    if (!c.main) { const v = {}; c.vars.forEach(n => { const L = C.VARS[n].length; let i = ri(s, L), t = 0; while (s.recentVars.includes(n + i) && t++ < 8) i = ri(s, L); v[n] = i; retiens(s, n + i); }); return v; }
    const max = plafond(s, present(s)), h = (!s.seeded && ctx && ctx.history) || {}, base = n => n.replace(/(PLUS|MOINS)B$/, '$1'), v = {};
    const tire = (n, ok) => { const b = base(n), L = C.VARS[n].map((x, i) => i).filter(i => (C.VARS[n][i].s || 0) <= max && (s.tone !== 'work' || C.isClean(C.VARS[n][i][0])) && ok(C.VARS[n][i], i)), N = L.filter(i => !s.recentVars.includes(b + i)), K = N.length ? N : L, m = Math.min(...K.map(i => h['~' + b + i] || 0)); return K.length ? pick(s, K.filter(i => (h['~' + b + i] || 0) === m)) : null; };
    const val = n => C.VARS[n][v[n]], poids = n => val(n).poids;
    v[c.main] = tire(c.main, () => true); if (v[c.main] == null) return null;
    if (c.vars.includes('PLUSB')) {
      v.MOINS = tire('MOINS', x => C.accord(x, val('PLUS'))); const solde = poids('PLUS') - poids('MOINS');
      v.PLUSB = tire('PLUSB', (x, i) => i !== v.PLUS); v.MOINSB = tire('MOINSB', (x, i) => i !== v.MOINS && C.accord(x, val('PLUSB')) && Math.abs(poids('PLUSB') - x.poids - solde) <= 1);
      if (v.MOINSB == null) v.MOINSB = tire('MOINSB', (x, i) => i !== v.MOINS && C.accord(x, val('PLUSB')));
    }
    if (c.vars.includes('SOMME')) v.SOMME = Math.max(0, Math.min(C.VARS.SOMME.length - 1, 1 + 2 * poids('CONTRE') + (s.offre || 0) + ri(s, 3) - 1));
    for (const n of c.vars) if (v[n] == null) { v[n] = tire(n, x => c.vars.every(o => v[o] == null || C.accord(x, val(o)))); if (v[n] == null) return null; }
    c.vars.forEach(n => n !== 'SOMME' && retiens(s, base(n) + v[n])); return v;
  }
  function retiens(s, k) { s.recentVars.push(k); if (s.recentVars.length > 60) s.recentVars = s.recentVars.slice(-60); }
  /* ce qu'il faut retenir d'une manche pour ne pas la resservir : les cartes et les situations des cartes dynamiques */
  function vues(i, ctx) { if (!i) return []; const L = [i.card && i, ...(i.multi || [])].filter(Boolean); return [...L.map(k => k.card), ...L.flatMap(k => { const c = ctx.byId(k.card); return c && c.main ? Object.keys(k.vars).filter(n => n !== 'SOMME').map(n => '~' + n.replace(/(PLUS|MOINS)B$/, '$1') + k.vars[n]) : []; }), i.pair].filter(Boolean); }
  /* équité : toujours parmi les moins sollicités ; à égalité, hasard ou tour de table */
  function fairest(s, list) {
    if (list.length > 1 && s.lastP != null && list.length > 1) { const o = list.filter(p => p.id !== s.lastP); if (o.length) list = o; }
    const m = Math.min(...list.map(p => s.counts[p.id] || 0)); let L = list.filter(p => (s.counts[p.id] || 0) === m);
    if (s.order === 'table') { const N = s.players.length, at = Math.max(0, s.players.findIndex(p => p.id === s.lastP)); for (let i = 1; i <= N; i++) { const p = s.players[(at + s.dir * i + N * 2) % N]; if (L.includes(p)) return p; } }
    return pick(s, L);
  }
  function castCard(s, c, fixed, ctx) {
    const P = present(s), used = [], active = [];
    const map = {}, letters = c.letters.slice();
    for (const l of ['F', 'M']) if (letters.includes(l)) { const L = P.filter(x => x.gender === GEN[l] && !used.includes(x.id) && !(fixed || []).includes(x.id) && allows(x, c, false)); if (!L.length) return null; const p = pick(s, L); used.push(p.id); map[l] = p.id; letters.splice(letters.indexOf(l), 1); }
    for (let i = 0; i < c.activeN; i++) {
      let p = fixed && fixed[i] ? P.find(x => x.id === fixed[i]) : null;
      if (p && !allows(p, c, true)) return null;
      if (!p) { const L = P.filter(x => !used.includes(x.id) && !(fixed || []).includes(x.id) && allows(x, c, true)); if (!L.length) return null; p = fairest(s, L); }
      used.push(p.id); active.push(p.id);
    }
    const solo = c.cast === 'solo' || c.activeN === 0;
    if (!solo) { ['A', 'B'].slice(0, c.activeN).forEach((l, i) => { map[l] = active[i]; const k = letters.indexOf(l); if (k >= 0) letters.splice(k, 1); }); }
    for (const l of letters) { const L = P.filter(x => !used.includes(x.id) && allows(x, c, false)); if (!L.length) return null; const p = c.activeN ? moinsCite(s, L) : fairest(s, L); used.push(p.id); map[l] = p.id; }
    const vars = drawVars(s, c, ctx); if (!vars) return null;
    return { card: c.id, active, map, vars, named: c.letters.map(l => map[l]).filter(x => x && !active.includes(x)) };
  }
  /* être cité dans une carte tourne aussi */
  function moinsCite(s, L) { const K = s.cites || {}, m = Math.min(...L.map(p => K[p.id] || 0)); return pick(s, L.filter(p => (K[p.id] || 0) <= m + (rnd(s) < .3 ? 1 : 0))); }
  function charge(s, ids, w) { ids.forEach(id => { s.counts[id] = (s.counts[id] || 0) + (w || 1); }); if (ids.length) s.lastP = ids[ids.length - 1]; }
  const mark = (s, id) => { if (memo) memo.m = {}; s.seen[id] = 1; };

  function buildMode(s, ctx, mode, seenToo) {
    const inst = { mode };
    if (mode === 'impostor') {
      const w = wpick(s, wordPool(s, seenToo), x => 1 / (1 + (s.seeded ? 0 : (ctx.history && ctx.history[x.id]) || 0))); if (!w) return null;
      mark(s, w.id); const P = present(s); inst.pair = w.id; inst.flip = ri(s, 2); inst.imp = pick(s, P).id; inst.order = shuffle(s, P.map(p => p.id));
      inst.active = []; inst.map = {}; inst.vars = {}; inst.heat = 1; return inst;
    }
    if (mode === 'tod') {
      /* la bouteille désigne une personne ; elle choisira action ou vérité. Les actions peuvent viser quelqu'un d'autre ({B}) */
      const T = pool(s, ctx, 'tod', seenToo), t = chooseCard(s, ctx, T.filter(c => c.deck === 'truth')), a0 = T.filter(c => c.deck !== 'truth');
      const first = t || chooseCard(s, ctx, a0); if (!first) return null;
      const k1 = castCard(s, first, null, ctx); if (!k1) return null; const who = k1.active[0], alt = {}; alt[first === t ? 'truth' : 'action'] = k1;
      if (first === t) { const pl = s.players.find(p => p.id === who), a = chooseCard(s, ctx, a0.filter(c => allows(pl, c, true) && genderOk(s, c, [who]))); if (a) { const k2 = castCard(s, a, [who], ctx); if (k2) alt.action = k2; } }
      charge(s, [who]); return { ...inst, active: [who], map: {}, vars: {}, card: null, alt, circle: present(s).map(p => p.id), jit: rnd(s) * .5 - .25, heat: heat(first) };
    }
    const c = chooseCard(s, ctx, pool(s, ctx, mode, seenToo)); if (!c) return null;
    const k = castCard(s, c, null, ctx); if (!k) return null; mark(s, c.id); deviner(s, c, k); charge(s, k.active);
    if (!k.active.length) charge(s, k.named, .5);
    const out = { ...inst, ...k, deck: c.deck, heat: heat(c) };
    return out;
  }
  function availableModes(s, ctx, seenToo) { return modesOn(s).filter(m => m === 'impostor' ? wordPool(s, seenToo).length : any(s, ctx, m, seenToo)); }
  const famOf = m => MODES[m].fam;
  /* un mélange de jeux : on reste deux fois sur trois sur le même, quatre cartes de suite au plus, pour avoir le temps de s'installer.
     Les jeux longs (l'imposteur, écrit en secret) passent la main plus vite. */
  const RESTE = { impostor: 0, fill: .3 };
  function chooseMode(s, ctx, avail, ban) {
    if (avail.length < 2) return avail[0];
    const h = s.hist.slice(-7).map(x => x.mode).filter(m => MODES[m]).slice(-4), last = h[h.length - 1], chaos = s.modes.includes('chaos');
    if (!chaos && !ban && avail.includes(last) && !(h.length === 4 && h.every(m => m === last)) && rnd(s) < (last in RESTE ? RESTE[last] : .66)) return last;
    return wpick(s, avail.filter(m => m !== last), m => {
      let w = (m === 'dark' && s.hot != null ? [0, 0, .3, .5, 1.2, 2.4][s.hot] : MODES[m].w) * (s.auto ? (PH[s.phase].w[m] || 1) : 1) * (h.includes(m) ? .4 : 1);
      if (chaos && !s.hist.some(x => x.mode === m)) w *= 3; /* tous les jeux doivent passer */
      const l = s.likes['m:' + m] || 0; if (l) w *= Math.max(.4, Math.min(2, 1 + .15 * l)); return w;
    });
  }

  /* ——— événements ——— */
  const EV = ['wild', 'side', 'secret', 'compliment', 'hotseat', 'team', 'rule'];
  /* un nombre en fin de ligne : l'intensité osée du texte */
  const evi = (s, list) => { const max = plafond(s, present(s)), ok = list.map((x, i) => i).filter(i => (s.tone !== 'work' || C.isClean(list[i][0])) && (+list[i][list[i].length - 1] || 0) <= max); return ok.length ? ok[ri(s, ok.length)] : ri(s, list.length); };
  function buildEvent(s, ctx, avail, forced) {
    const P = present(s), E = window.AFTER_EVENTS, n = P.length, ax = s.ax;
    const drawFrom = (deck, fixed, k) => { const cs = ctx.cards.filter(c => c.deck === deck && !c.echo && groupOk(s, c, ctx) && castable(s, c) && !s.seen[c.id] && (!fixed || allows(P.find(p => p.id === fixed), c, true))); const out = []; for (let i = 0; i < k && cs.length; i++) { const c = chooseCard(s, ctx, cs); cs.splice(cs.indexOf(c), 1); const z = castCard(s, c, fixed ? [fixed] : null, ctx); if (z) out.push(z); } return out; };
    const can = {
      wild: () => avail.length > 2, side: () => ax.a >= 2, secret: () => ax.a >= 1 && ax.h >= 2 && n > 2, compliment: () => n > 2 && ax.d >= 1, hotseat: () => avail.includes('tod') || avail.includes('story'),
      team: () => n >= 4 && ax.c >= 2 && ax.a >= 2, rule: () => !s.rule && ax.h >= 2
    };
    const opts = forced ? [forced] : shuffle(s, EV.filter(e => can[e]() && e !== s.lastEvType));
    for (const ev of opts) {
      let r = null; const base = { ev, mode: 'event', active: [], map: {}, vars: {}, heat: 1 };
      if (ev === 'wild') { const p = fairest(s, P); charge(s, [p.id], .5); r = { ...base, active: [p.id], options: shuffle(s, avail).slice(0, 6) }; }
      else if (ev === 'side') { if (P.every(p => p.physical !== false)) r = { ...base, i: evi(s, E.side) }; } /* un défi pour toute la table */
      else if (ev === 'secret') { const L = P.filter(p => p.physical !== false); if (L.length) { const p = fairest(s, L), i = evi(s, E.secret); charge(s, [p.id]); r = { ...base, active: [p.id], i }; s.missions.push({ p: p.id, i, done: false }); } }
      else if (ev === 'compliment') { const i = evi(s, E.compliment), a = fairest(s, P), b = pick(s, P.filter(p => p !== a)); charge(s, [a.id]); r = { ...base, active: i === 3 ? [a.id, b.id] : [a.id], map: { A: a.id, B: b.id }, i }; }
      else if (ev === 'hotseat') { const p = fairest(s, P), q = drawFrom('truth', p.id, 3); if (q.length === 3) { q.forEach(x => mark(s, x.card)); charge(s, [p.id], 1.5); r = { ...base, active: [p.id], multi: q }; } }
      else if (ev === 'team') { const o = shuffle(s, P.map(p => p.id)), h = Math.ceil(o.length / 2), i = evi(s, E.team); r = { ...base, teams: [o.slice(0, h), o.slice(h)], i, vars: { OBJECT: ri(s, C.VARS.OBJECT.length), LOCATION: ri(s, C.VARS.LOCATION.length) } }; }
      else if (ev === 'rule') { const i = evi(s, E.rule); s.rule = { i, until: s.n + 7 }; r = { ...base, i }; }
      if (r) return r;
    }
    return null;
  }

  /* ——— avancer / reculer ——— */
  /* de temps en temps, le vote montre qui a choisi quoi : tiré ici pour être le même sur tous les téléphones, et annoncé avant de voter */
  const NAMED = ['point', 'wyr', 'never', 'clash', 'impostor'];
  const attendu = (s, id) => { const M = memo0(s).dit; return CONTRE.some(x => (x.a[0] === id && Object.values(M).some(d => d[x.b[0]] === x.b[1])) || (x.b[0] === id && Object.values(M).some(d => d[x.a[0]] === x.a[1]))); };
  function push(s, inst) {
    if (inst.active) (inst.named || []).forEach(id => { const K = s.cites || (s.cites = {}); K[id] = (K[id] || 0) + 1; });
    if (inst.sur) inst.show = 1; else if (enContre.has(inst.card)) { if (rnd(s) < .75 || attendu(s, inst.card)) inst.show = 1; }
    else if (NAMED.includes(inst.mode)) { const l = s.hist.filter(x => NAMED.includes(x.mode)).slice(-3); if ((l.length === 3 && !l.some(x => x.show)) || (!(l.length && l[l.length - 1].show && l.length > 1 && l[l.length - 2].show) && rnd(s) < .35)) inst.show = 1; }
    inst.k = ++s.k; s.n++; s.hist.push(inst); s.idx = s.hist.length - 1;
    if (s.rule && s.n >= s.rule.until) s.rule = null; return { ok: true };
  }
  function next(s, ctx, now) { memo = { s, m: {} }; try { return draw(s, ctx, now); } finally { memo = null; } }
  function draw(s, ctx, now) {
    if (s.idx < s.hist.length - 1) { s.idx++; return { ok: true }; }
    s.phase = autoPhase(s, now);
    let avail = availableModes(s, ctx, false); const only = s.only || (s.modes.length === 1 && s.modes[0] !== 'chaos');
    /* un seul jeu choisi : on reste sur ce jeu, quitte à remélanger ses cartes */
    if (!avail.length && only && availableModes(s, ctx, true).length) { s.hist.forEach(h => { delete s.seen[h.card]; if (h.pair) delete s.seen[h.pair]; }); s.seen = {}; memo.m = {}; avail = availableModes(s, ctx, false); }
    if (!avail.length) return { exhausted: availableModes(s, ctx, true).length ? 'seen' : 'none' };
    const chaos = s.modes.includes('chaos');
    if (s.events && !only && avail.length > 1 && s.n >= 5 && s.n - s.lastEv >= (chaos ? 4 : 7) && rnd(s) < (chaos ? .4 : .28)) {
      const e = buildEvent(s, ctx, avail); if (e) { s.lastEv = s.n; s.lastEvType = e.ev; return push(s, e); }
    }
    /* un rappel de temps en temps : jamais au début, jamais deux de suite, et le hasard d'une partie à graine n'y touche pas */
    if (!s.seeded && s.n >= 5 && s.n - (s.lastEcho || 0) >= 4 && rnd(s) < .36) { const e = buildEcho(s, ctx); if (e) { s.lastEcho = s.n; return push(s, e); } }
    let left = avail.slice();
    while (left.length) { const m = chooseMode(s, ctx, left, left.length < avail.length), r = buildMode(s, ctx, m); if (r) return push(s, r); left = left.filter(x => x !== m); }
    return { exhausted: 'seen' };
  }
  const prev = s => { if (s.idx > 0) { s.idx--; return true; } return false; };
  function playMode(s, ctx, mode) { const r = buildMode(s, ctx, mode) || buildMode(s, ctx, mode, true); if (r) { s.idx = s.hist.length - 1; push(s, r); return true; } return false; }
  function chooseSide(s, side) { const i = s.hist[s.idx]; if (!i || !i.alt) return; if (side === 'random') side = pick(s, Object.keys(i.alt)); const k = i.alt[side]; if (!k) return; i.choice = side; i.card = k.card; i.map = k.map; i.vars = k.vars; i.named = k.named; mark(s, k.card); }
  function playFavs(s, ctx) { const cs = ctx.cards.filter(c => ctx.favs.has(c.id) && !c.echo && groupOk(s, c, ctx) && castable(s, c)); cs.forEach(c => delete s.seen[c.id]); return cs.length; }
  const resetDeck = s => { s.seen = {}; };

  /* ——— joueurs en cours de partie ——— */
  function addPlayer(s, p) { const v = s.players.map(x => s.counts[x.id] || 0); s.players.push({ ...p }); s.names[p.id] = p.name; s.counts[p.id] = v.length ? Math.min(...v) : 0; }
  const involved = i => i ? [...(i.active || []), ...Object.values(i.map || {}), ...(i.circle || []), ...(i.mode === 'impostor' ? i.order : []), ...(i.sur ? [i.sur] : []), ...(i.roles ? Object.values(i.roles) : []), ...(i.teams ? i.teams.flat() : []), ...(i.multi || []).flatMap(m => Object.values(m.map)), ...Object.values(i.alt || {}).flatMap(k => Object.values(k.map)), ...((i.order || []).filter(x => typeof x === 'string'))] : [];
  function redraw(s, ctx) { const i = s.hist[s.idx]; if (!i) return; s.hist.splice(s.idx, 1); s.idx = s.hist.length - 1; s.n--; return next(s, ctx); }
  function removePlayer(s, ctx, id) {
    if (s.players.length <= 2) return false;
    const cur = s.hist[s.idx]; s.players = s.players.filter(p => p.id !== id); s.missions = s.missions.filter(m => m.p !== id);
    if (cur && involved(cur).includes(id)) redraw(s, ctx); return true;
  }
  /* une limite modifiée en cours de partie retire aussitôt la carte affichée si elle ne passe plus */
  function recheck(s, ctx) {
    const i = s.hist[s.idx]; if (!i) return false;
    const bad = [i.card, ...(i.multi || []).map(m => m.card), ...Object.values(i.alt || {}).map(k => k.card)].filter(Boolean).some(id => { const c = ctx.byId(id); return !c || !groupOk(s, c, ctx) || !castable(s, c) || (i.active || []).some(p => { const pl = s.players.find(x => x.id === p); return pl && !allows(pl, c, true); }) || Object.values(i.map || {}).some(p => { const pl = s.players.find(x => x.id === p); return pl && !allows(pl, c, false); }); });
    if (bad) redraw(s, ctx); return bad;
  }
  /* ——— mémoire des votes : totaux connus de tous, et choix nominatifs seulement quand les noms ont été affichés ——— */
  const duoKey = (a, b) => a < b ? a + '|' + b : b + '|' + a;
  function record(s, i, o) {
    const S = s.st || (s.st = { p: {}, duo: {}, big: null, split: null }), n = o.n, tot = Object.values(n).reduce((a, x) => a + x, 0); if (!tot) return;
    const me = id => S.p[id] || (S.p[id] = { f: 0, alone: 0, done: 0, never: 0 }), snap = () => ({ card: i.card, map: { ...i.map }, vars: { ...i.vars } }), rows = Object.entries(n).sort((a, b) => b[1] - a[1]);
    const garde = !i.echo; /* un rappel ne se raconte pas hors contexte */
    if (o.deck === 'point' || o.deck === 'who') {
      S.pt = (S.pt || 0) + 1; rows.forEach(([id, x]) => { if (s.names[id]) me(id).f += x; });
      if (garde && tot >= 3 && rows[0][1] > 1 && (!rows[1] || rows[1][1] < rows[0][1]) && s.names[rows[0][0]]) { const v = rows[0][1] / tot + rows[0][1] / 100; if (!S.big || v >= S.big.v) S.big = { v, a: rows[0][0], n: rows[0][1], t: tot, ...snap() }; }
      return;
    }
    if (!['wyr', 'yesno', 'flag', 'hot', 'price', 'never'].includes(o.deck)) return;
    if (garde && tot >= 4 && rows.length > 1) { const a = rows[0][1], b = rows[1][1], v = b / tot + tot / 1000; if (b / tot >= .4 && (!S.split || v >= S.split.v)) S.split = { v, n: a, t: b, ...snap() }; }
    if (!o.votes) return; const V = Object.entries(o.votes).filter(x => x[1] != null && s.names[x[0]]); if (V.length < 2) return;
    V.forEach(([id, x]) => { if (V.length > 2 && n[x] === 1) me(id).alone++; if (o.deck === 'never') { if (x === '1') me(id).done++; else me(id).never++; } });
    for (let a = 0; a < V.length; a++) for (let b = a + 1; b < V.length; b++) { const k = duoKey(V[a][0], V[b][0]), d = S.duo[k] || (S.duo[k] = [0, 0]); d[1]++; if (V[a][1] === V[b][1]) d[0]++; }
  }
  /* titres mérités d'abord, le reste au hasard ; « why » garde la preuve */
  function awards(s) {
    const S = s.st || { p: {}, duo: {} }, P = s.players, aw = {}, why = {}, best = (f, min) => { const e = P.filter(p => !aw[p.id]).map(p => [p.id, f(S.p[p.id] || { f: 0, alone: 0, done: 0, never: 0 }, p.id)]).sort((a, b) => b[1] - a[1])[0]; return e && e[1] >= min ? e : null; };
    const give = (k, e) => { if (e) { aw[e[0]] = k; why[e[0]] = { k, n: e[1] }; } };
    if (s.bluff && P.some(p => p.id === s.bluff)) give('bluff', [s.bluff, 1]);
    give('main', best(x => x.f, 3)); give('mvp', best((x, id) => s.pts[id] || 0, 1)); give('case', best(x => x.done, 2)); give('law', best(x => x.alone, 1)); give('champ', best((x, id) => s.wins[id] || 0, 1)); give('saint', best(x => x.done ? 0 : x.never, 3)); if (S.pt >= 4 && P.length > 2) give('ghost', best(x => x.f ? 0 : S.pt, 1));
    const rest = shuffle(s, ['story', 'plot', 'chaos', 'meme', 'philo', 'unex', 'armor', 'lore']); P.forEach((p, i) => { if (!aw[p.id]) aw[p.id] = rest[i % rest.length]; });
    const duo = Object.entries(S.duo).map(([k, v]) => [...k.split('|'), ...v]).filter(d => d[3] >= 3 && d.slice(0, 2).every(id => P.some(p => p.id === id))), facts = [];
    if (S.big && P.some(p => p.id === S.big.a)) facts.push({ k: 'big', ...S.big });
    const hi = duo.slice().sort((a, b) => b[2] / b[3] - a[2] / a[3] || b[3] - a[3])[0], lo = duo.filter(d => d !== hi).sort((a, b) => a[2] / a[3] - b[2] / b[3] || b[3] - a[3])[0];
    if (hi && hi[2] / hi[3] >= .6) facts.push({ k: 'twins', a: hi[0], b: hi[1], n: hi[2], t: hi[3] });
    if (lo && lo[2] / lo[3] <= .4) facts.push({ k: 'opp', a: lo[0], b: lo[1], n: lo[2], t: lo[3] });
    if (S.split) facts.push({ k: 'split', ...S.split });
    return { aw, why, facts };
  }
  const award = (s, id, n) => { s.pts[id] = (s.pts[id] || 0) + (n || 1); };
  function eligibleCount(s, ctx) { return ctx.cards.filter(c => !c.echo && modesOn(s).some(m => MODES[m].decks.includes(c.deck)) && groupOk(s, c, ctx) && castable(s, c)).length; }

  const api = { PRESETS, HOT_AX, plafond, EV, famOf, axObj, create, next, prev, playMode, chooseSide, playFavs, resetDeck, addPlayer, removePlayer, recheck, redraw, allows, groupOk, castable, modesOn, availableModes, pool, buildEvent, push, award, record, awards, eligibleCount, involved, note, souvenirs, buildEcho, vues, memoire, autoPhase, rnd, shuffle, hashSeed };
  window.AFTER_ENGINE = api; if (typeof module !== 'undefined') module.exports = api;
})();
