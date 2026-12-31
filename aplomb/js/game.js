/* APLOMB — sauvegarde locale, profils, et Table (une rencontre : manches, score, horloges, annulation, synchro à distance). */
(function (G) {
  'use strict';
  const E = G.engine, KEY = 'aplomb.v1';
  const DEF = { me: 'p1', profiles: [{ id: 'p1', name: 'Joueur 1', av: 'garcon1', skin: 'cerise' }, { id: 'p2', name: 'Joueur 2', av: 'fille1', skin: 'ivoire' }], vs: 'p2', look: { board: 'noyer', tint: '#1d3f94', hole: 'rond', theme: 'atelier' }, set: { sound: true, vol: .7, pack: 'matiere', hap: true, calm: false, marks: 'auto', ghost: true, amb: false, win: 'confettis' }, vsk: 'duo', cpu: 'moyen', cfg: { mode: 'classique', rules: null, fmt: { k: 'one', n: 3 }, go: '' }, byMode: {}, favs: [], hist: [], resume: null };
  let D; const subs = new Set();
  function load() { try { D = Object.assign({}, DEF, JSON.parse(localStorage.getItem(KEY) || '{}')); } catch (e) { D = Object.assign({}, DEF); } D.look = Object.assign({}, DEF.look, D.look); D.set = Object.assign({}, DEF.set, D.set); if (!Array.isArray(D.profiles) || D.profiles.length < 2) D.profiles = DEF.profiles; D.profiles.forEach(p => { p.skin = G.skins.get(p.skin).id; p.av = G.avatars.id(p.av); }); if (!D.profiles.some(p => p.id === D.me)) D.me = D.profiles[0].id; if (!D.profiles.some(p => p.id === D.vs) || D.vs === D.me) D.vs = D.profiles.find(p => p.id !== D.me).id; if (!Array.isArray(D.hist)) D.hist = []; if (!Array.isArray(D.favs)) D.favs = []; return D; }
  let timer; const save = () => { clearTimeout(timer); timer = setTimeout(flush, 150); }, flush = () => { try { localStorage.setItem(KEY, JSON.stringify(D)); } catch (e) { } };
  const store = { load, flush, get d() { return D || load(); }, up(o) { Object.assign(D || load(), typeof o === 'function' ? o(D) : o); save(); subs.forEach(f => f()); }, sub(f) { subs.add(f); return () => subs.delete(f); }, prof(id) { return D.profiles.find(p => p.id === id) || D.profiles[0]; }, setProf(id, o) { store.up({ profiles: D.profiles.map(p => p.id === id ? Object.assign({}, p, o) : p) }); } };

  const diff = r => { const o = {}; for (const k in E.DEFAULTS) if (JSON.stringify(r[k]) !== JSON.stringify(E.DEFAULTS[k]) && !(k === 'blocks' && r.layout)) o[k] = r[k]; return o; };
  const rulesOf = cfg => E.normalize(cfg.rules || G.modes.get(cfg.mode).rules);
  /* deux jetons trop proches ? on ajoute des repères */
  const lum = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
  const alike = (a, b) => { if (a === b) return true; const x = lum(G.skins.get(a).col[0]), y = lum(G.skins.get(b).col[0]); return Math.hypot(x[0] - y[0], (x[1] - y[1]) * 1.2, x[2] - y[2]) < 72; };
  /* deux joueurs ne portent jamais le même jeton : le second reçoit le premier jeton de réserve bien distinct */
  const SPARE = ['ivoire', 'cobalt', 'citron', 'encre', 'menthe', 'cerise'], distinct = (skin, taken) => alike(skin, taken) ? SPARE.find(x => !alike(x, taken)) || 'ivoire' : skin;
  const seed = () => 1 + Math.floor(Math.random() * 2e9), uid = () => Math.random().toString(36).slice(2, 9);
  const now = () => performance.now();

  class Table {
    constructor(o) { this.remote = o.remote || null; this.side = o.side || 0; this.players = o.players; this.cfg = o.cfg; this.cpu = o.cpu || ''; this.q = 0; this.sid = o.sid || uid(); this.m = o.m || 1; this.subs = new Set(); this.queue = Promise.resolve(); this.view = null; this.ready = { me: '', other: '' }; this.reset(); this.iv = setInterval(() => this.tick(), 100); this.vis = () => { if (document.hidden) this.hid = now(); else if (this.hid) { if (!this.remote) this.turnAt += now() - this.hid; this.hid = 0; } }; document.addEventListener('visibilitychange', this.vis); }
    destroy() { clearInterval(this.iv); document.removeEventListener('visibilitychange', this.vis); this.dead = true; this.view = null; }
    on(f) { this.subs.add(f); return () => this.subs.delete(f); } emit() { this.v = (this.v || 0) + 1; this.subs.forEach(f => f()); }
    get key() { return [this.sid, this.m, this.rd, this.q].join('.'); }
    reset() { this.rules = rulesOf(this.cfg); this.fresh = true; this.rd = 1; this.score = { 1: 0, 2: 0, 0: 0 }; this.first = +this.cfg.go || (Math.random() < .5 ? 1 : 2); this.deal(); }
    deal() { this.seed = seed(); this.starter = this.rd % 2 ? this.first : 3 - this.first; this.log = []; this.st = E.create(this.rules, this.starter, this.seed); this.t0 = Date.now(); this.turnAt = now(); this.over = false; this.ready = { me: '', other: '' }; this.settled = null; this.show(!this.fresh); this.fresh = false; this.changed(); this.drive(); }
    /* recommencer la manche en cours ; keep permet d'annuler ce geste */
    redeal() { this.bak = this.st.result ? null : this.dump(); this.q++; this.busyAt = ''; this.deal(); }
    unredo() { if (!this.bak) return; const b = this.bak; this.bak = null; this.busyAt = ''; this.restore(b); this.changed(); this.drive(); }
    restore(o) { Object.assign(this, { rd: o.rd, score: o.score, first: o.first, seed: o.seed, starter: o.starter, log: o.log, sid: o.sid || this.sid, m: o.m || 1, q: o.q || 0 }); const s = E.replay(this.rules, o.starter, o.seed, o.log); if (!s) return false; this.st = s; this.over = !!s.result; this.turnAt = now(); this.show(); this.emit(); this.drive(); return true; }
    dump() { return { cfg: this.cfg, rd: this.rd, score: this.score, first: this.first, seed: this.seed, starter: this.starter, log: this.log, sid: this.sid, m: this.m, q: this.q, cpu: this.cpu }; }
    changed() { if (this.onSave) this.onSave(this); this.emit(); }

    attach(view) { this.view = view; this.show(); }
    show(drain) { const v = this.view; if (!v) return; const st = this.st, go = () => { if (this.view !== v || this.dead) return; v.setup(st, this.skins(), store.d.look, this.opts()); v.sync(st); v.aim(null, true, false); this.lanes(); this.settled = true; this.emit(); }; if (drain && v.tok.size) this.queue = v.drain().then(go); else { this.queue = Promise.resolve(); go(); } }
    /* l'ordi joue : il réfléchit, survole sa colonne, puis lâche */
    async drive() {
      if (!this.cpu || this.st.result || this.st.turn !== 2) return; const key = this.key + '/' + this.log.length, st = this.st; if (this.busyAt === key) return; this.busyAt = key; const ok = () => !this.dead && this.st === st && this.key + '/' + this.log.length === key; await this.queue; const t0 = now(); let r = null; try { r = await G.ai.think(this, this.cpu); } catch (e) { console.error(e); }
      if (!ok()) return; const mv = r && E.play(st, r.mv) ? r.mv : E.legal(st)[0], pause = (this.log.length < 2 ? 420 : 620) + Math.random() * 380 - (now() - t0); if (pause > 0) await new Promise(f => setTimeout(f, pause)); while (this.hid && ok()) await new Promise(f => setTimeout(f, 300)); if (!ok()) return;
      if (this.view && /^[dr]/.test(mv)) { const l = parseInt(mv.slice(1), 10), n = E.nLanes(st), a = Math.floor((n - 1) / 2); if (Math.random() < .3 && Math.abs(l - a) > 1) { this.view.aim(Math.max(0, Math.min(n - 1, l + (l > a ? -1 : 1))), true, false); await new Promise(f => setTimeout(f, 260)); if (!ok()) return; } this.view.relic = mv[0] === 'r'; this.view.aim(l, true, false); await new Promise(f => setTimeout(f, 240)); if (!ok()) return; } this.apply(st.clock ? mv + '@' + Math.max(0, Math.round(this.remain(2))) : mv);
    }
    async hint() { const st = this.st; if (st.result || !this.mine) return null; const r = await G.ai.think(this, 'expert'); return this.st === st && r ? r.mv : null; }
    skins() { return { 1: this.players[1].skin, 2: this.players[2].skin }; }
    opts() { const s = store.d.set, k = this.skins(); return { calm: s.calm || matchMedia('(prefers-reduced-motion: reduce)').matches, ghost: s.ghost, marks: s.marks === 'on' || alike(k[1], k[2]) }; }
    lanes() { if (this.view) { this.view.lanes = E.laneInfo(this.st); this.view.dirty = true; } }

    get mine() { return !this.st.result && (this.side === 0 || this.st.turn === this.side); }
    remain(p) { const c = this.st.clock; if (!c) return 0; return c[p] - (p === this.st.turn && !this.st.result && this.st.ply > 0 && !this.hid ? now() - this.turnAt : 0); }
    tick() { if (!this.st.clock || this.st.result) return; const p = this.st.turn, r = this.remain(p), s = Math.ceil(r / 1000); if (r > 0 && s <= 5 && s !== this.beep && (this.side === 0 || p === this.side)) { this.beep = s; G.sound.clock(); } if (r > 0) return; if (this.side === 0 || p === this.side) this.act('t'); else if (this.remote === 'host' && r < -4000) this.apply('t'); }

    /* coup demandé par la personne devant cet écran */
    act(mv) {
      if (this.st.result && mv[0] !== 'q') return false; if (this.side === -1) return false; if (mv[0] === 'q') { if (this.st.result) return false; } else if (!this.mine) return false;
      if (this.st.clock && this.st.ply >= 0 && !'tq'.includes(mv[0])) mv += '@' + Math.max(0, Math.round(this.remain(this.st.turn)));
      if (!E.play(this.st, mv)) return false; if (this.remote === 'guest') { this.pend = { k: this.key, i: this.log.length, mv }; this.net && this.net.set({ act: this.pend }); } return this.apply(mv);
    }
    apply(mv) {
      const x = E.play(this.st, mv); if (!x) return false; const res = x.s.result; this.st = x.s; this.log = this.log.concat(mv); this.turnAt = now() + 250;
      if (res && !this.over) { this.over = true; if (this.remote !== 'guest' && this.side !== -1) this.score = Object.assign({}, this.score, { [res.winner]: this.score[res.winner] + 1 }); this.record(res); }
      this.changed(); const st = this.st, v = this.view; this.settled = false;
      if (v) this.queue = this.queue.then(async () => { if (this.view !== v || this.dead) return; const ok = await v.apply(st, x.ev); if (ok && this.st === st) { this.lanes(); if (this.view) this.view.relic = false; if (res) { this.fanfare(res); /* on laisse voir l'alignement avant le panneau de résultat */ if (res.cells.length && !v.opt.calm) { await v.wait(1.15); if (this.st !== st || this.dead) return; } } this.settled = true; this.emit(); this.drive(); } }); else { this.settled = true; this.drive(); } return true;
    }
    fanfare(res) { if (res.winner === 0) G.sound.draw(); else if (this.side > 0 && res.winner !== this.side) G.sound.lose(); else { const big = this.done && this.cfg.fmt.k !== 'one'; big ? G.sound.champ() : G.sound.win(); G.ambient && G.ambient.party([...G.skins.get(this.players[res.winner].skin).col, '#ffffff', '#ffd45e'], big, store.d.set.win, this.players[res.winner].skin); } G.haptics.tap([14, 50, 22]); }
    record(res) { const id = this.key, h = store.d.hist; if (h.some(x => x.id === id)) return; store.up({ hist: [{ id, d: Date.now(), mode: this.cfg.mode, p: [this.players[1].id, this.players[2].id], n: [this.players[1].name, this.players[2].name], w: res.winner, why: res.why, ply: this.st.ply, s: Math.round((Date.now() - this.t0) / 1000), r: this.remote ? 1 : 0, c: this.cpu || undefined, me: this.side }, ...h].slice(0, 400) }); }
    undo() { if (this.remote || this.st.result || !this.log.length || this.rules.clock) return; let n = this.log.length; do n--; while (this.cpu && n > 0 && E.replay(this.rules, this.starter, this.seed, this.log.slice(0, n)).turn !== 1); if (this.cpu && !n && this.starter === 2) return; this.busyAt = ''; this.log = this.log.slice(0, n); this.st = E.replay(this.rules, this.starter, this.seed, this.log); this.show(); G.sound.tap(); this.changed(); }
    peek(k) { const s = E.replay(this.rules, this.starter, this.seed, this.log.slice(0, k)); if (s && this.view) { this.view.sync(s); this.view.lanes = []; } }

    /* format : manche décisive ? */
    get done() { if (!this.st.result) return false; const f = this.cfg.fmt, a = Math.max(this.score[1], this.score[2]), played = this.score[0] + this.score[1] + this.score[2]; return f.k === 'one' ? true : f.k === 'first' ? a >= f.n : a > f.n / 2 || played >= f.n; }
    get champion() { return this.cfg.fmt.k === 'one' ? this.st.result && this.st.result.winner : this.score[1] === this.score[2] ? 0 : this.score[1] > this.score[2] ? 1 : 2; }
    next() { this.q = 0; this.bak = null; if (this.done) { this.m++; this.rd = 1; this.score = { 1: 0, 2: 0, 0: 0 }; this.first = 3 - this.starter; } else this.rd++; this.deal(); }

    /* ——— à distance ——— */
    wire(extra) { return Object.assign({ sid: this.sid, mt: this.m, rd: this.rd, q: this.q, sd: this.seed, st: this.starter, sc: [this.score[1], this.score[2], this.score[0]], log: this.log.join(' '), cfg: { mode: this.cfg.mode, rules: diff(this.rules), fmt: this.cfg.fmt }, p: [this.players[1], this.players[2]] }, extra); }
    guestAct(a) { if (a.k !== this.key || this.st.result) return; if (a.mv === 'q2') return void this.apply('q2'); if (a.i !== this.log.length || this.st.turn !== 2 || !/^[drxkmltbo]/.test(a.mv)) return; this.apply(a.mv); }
    follow(S) {                                  // invité ou spectateur : se cale sur l'hôte
      const log = S.log ? String(S.log).split(' ') : [], cfg = { mode: G.modes.get(S.cfg.mode).id, rules: E.normalize(S.cfg.rules), fmt: { k: ['one', 'first', 'best'].includes(S.cfg.fmt.k) ? S.cfg.fmt.k : 'one', n: Math.max(1, Math.min(21, S.cfg.fmt.n | 0)) } }, key = [S.sid, S.mt, S.rd, S.q | 0].join('.'), P = S.p.map(G.net.okProf), sc = { 1: S.sc[0] | 0, 2: S.sc[1] | 0, 0: S.sc[2] | 0 };
      const same = key === this.key && this.synced; let dirty = JSON.stringify(sc) !== JSON.stringify(this.score); this.score = sc;
      if (JSON.stringify(P) !== JSON.stringify([this.players[1], this.players[2]])) { this.players = { 1: P[0], 2: P[1] }; dirty = true; if (this.view && same) { this.view.setup(this.st, this.skins(), store.d.look, this.opts()); } }
      if (this.pend && (this.pend.k !== key || log.length > this.pend.i || (this.pend.mv === 'q2' && log.includes('q2')))) { this.pend = null; this.net && this.net.set({ act: null }); }
      const want = this.pend && (this.pend.i === log.length || this.pend.mv === 'q2') ? log.concat(this.pend.mv) : log;
      if (same && this.log.every((m, i) => want[i] === m) && want.length >= this.log.length) { for (const m of want.slice(this.log.length)) if (!this.apply(m)) break; if (dirty) this.emit(); return; }
      const st = E.replay(cfg.rules, S.st === 2 ? 2 : 1, S.sd >>> 0, want); if (!st) return; if (!same) { this.t0 = Date.now(); this.ready = { me: '', other: '' }; } this.sid = S.sid; this.m = S.mt; this.rd = S.rd; this.q = S.q | 0; this.cfg = cfg; this.rules = cfg.rules; this.seed = S.sd >>> 0; this.starter = S.st === 2 ? 2 : 1; this.log = want; this.st = st; this.over = !!st.result; this.settled = true; this.turnAt = now(); const had = this.synced; this.synced = true; this.show(had && !want.length); this.emit();
    }
  }
  G.store = store; G.Table = Table; G.game = { rulesOf, alike, distinct, diff, uid };
})(globalThis.APLOMB = globalThis.APLOMB || {});
