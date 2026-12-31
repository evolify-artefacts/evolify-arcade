/* APLOMB — un salon à distance : relie le réseau (net.js) à la rencontre (game.js). */
(function (G) {
  'use strict';
  const { store, Table, net } = G;
  class Session {
    constructor(role, code) { this.role = role; this.code = code; this.subs = new Set(); this.up = 0; this.alive = false; this.phase = 'lobby'; this.peer = null; this.table = null; this.err = ''; this.emo = {}; this.sid = G.game.uid(); this.em = null; this.recal = ''; this.born = Date.now();
      /* au retour de veille ou d'une autre app, les liaisons ont souvent été coupées sans prévenir */
      this.vis = () => { if (document.hidden) this.hid = Date.now(); else if (this.n) { const long = !this.hid || Date.now() - this.hid > 2500; this.hid = 0; this.n.wake(long ? 1 : 0); } }; this.wakeF = () => { if (this.n) this.n.wake(1); };
      document.addEventListener('visibilitychange', this.vis); window.addEventListener('online', this.wakeF); window.addEventListener('pageshow', this.wakeF); this.tick = setInterval(() => this.watch(), 500); }
    /* ce qui cloche dans la liaison, ou '' : '' | 'moi' (plus aucun relais) | 'autre' (l'autre ne répond plus) | 'parti' */
    watch() { const c = this.trouble(); if (c !== this.bad) { this.bad = c; if (!c && this.recal === 'non') this.recal = ''; this.emit(); } }
    trouble() { if (this.err || Date.now() - this.born < 3000) return ''; if (this.left) return 'parti'; if (!this.up) { this.down = this.down || Date.now(); return Date.now() - this.down > 700 ? 'moi' : ''; } this.down = 0; return this.alive || (this.role === 'host' ? !this.peer : !this.table) ? '' : 'autre'; }
    /* le bouton « Se reconnecter » : tout est refait, et l'état de l'hôte fait foi. recal : 'va', puis 'ok' ou 'non' */
    async reconnect() {
      if (this.recal === 'va') return; const say = r => { this.recal = r; this.emit(); }; say('va'); const t0 = Date.now(), id = this.rid = (this.rid || 0) + 1, pause = ms => new Promise(r => setTimeout(r, ms));
      if (this.n) this.n.wake(2); await pause(300);
      /* un hôte encore seul n'attend personne : retrouver un relais suffit */
      const back = () => !!(this.n && this.up && (this.n.heard() > t0 + 250 || (this.role === 'host' && !this.peer)));
      while (Date.now() - t0 < 9000 && !this.shut && !back()) await pause(150);
      if (this.shut) return; const ok = back(); this.watch(); say(ok ? 'ok' : 'non'); await pause(ok ? 2200 : 4500); if (this.rid === id && this.recal !== 'va' && !this.shut) say('');
    }
    on(f) { this.subs.add(f); return () => this.subs.delete(f); } emit() { this.subs.forEach(f => f()); }
    get me() { const p = store.prof(store.d.me); return { id: this.pid(), name: p.name, av: p.av, skin: p.skin }; }
    /* hôte : lui et son invité, avec des jetons toujours différents */
    pair() { const a = this.me, b = this.peer; return { 1: a, 2: b && { ...b, skin: G.game.distinct(b.skin, a.skin) } }; }
    pid() { let k = store.d.device; if (!k) { k = 'd' + G.game.uid() + G.game.uid(); store.up({ device: k }); } return k; }
    async open(resume) {
      const net_ = u => { this.up = u; this.emit(); }, emo = (who, i) => { this.emo = { ...this.emo, [who]: { i, t: Date.now() } }; G.sound.tap(); this.emit(); setTimeout(() => this.emit(), 3100); };
      try {
        if (this.role === 'host') {
          if (resume) { this.sid = resume.sid; }
          this.n = await net.host(this.code, {
            gid: resume && resume.gid, onNet: net_, onPeer: a => { this.alive = a; if (a) G.sound.hello(); this.emit(); }, onClash: () => { if (this.phase === 'lobby' && !this.peer) { this.err = 'pris'; this.emit(); } },
            onGuest: p => { if (JSON.stringify(p) !== JSON.stringify(this.peer)) { this.peer = p; if (this.table) { this.table.players = this.pair(); this.table.view && this.table.view.setup(this.table.st, this.table.skins(), store.d.look, this.table.opts()); this.table.emit(); } this.push(); this.save(); this.emit(); } },
            onAct: a => { if (this.table) { this.table.guestAct(a); this.push(); } }, onReady: k => { const t = this.table; if (t && k === t.key && t.st.result && t.ready.other !== k) { t.ready.other = k; t.emit(); this.advance(); } }, onTaken: () => { this.gone = true; this.err = 'ailleurs'; if (this.table) { this.table.destroy(); this.table = null; } this.phase = 'lobby'; this.emit(); },
            onEmote: i => emo('peer', i), onRestart: k => { const t = this.table; if (t && k === t.key && !t.st.result && this.rsO !== k) { this.rsO = k; this.again(); this.emit(); } },
          });
          if (resume && resume.table) { this.peer = resume.peer; this.begin(resume.table); } else if (resume && resume.peer) this.peer = resume.peer; this.push(); this.save();
        } else {
          this.n = await net.guest(this.code, this.me, { onNet: net_, onHost: a => { this.alive = a; if (a) G.sound.hello(); this.emit(); }, onBye: () => { this.left = true; this.emit(); }, onState: S => this.take(S, emo) }); this.save();
        }
      } catch (e) { this.err = (e && e.code) || 'reseau'; if (!(e && e.code)) console.error(e); } this.emit(); return this;
    }
    /* hôte */
    begin(saved) {
      if (this.table) this.table.destroy(); const cfg = saved ? saved.cfg : store.d.cfg; this.mt = saved ? saved.m : (this.mt || 0) + 1; const t = this.table = new Table({ remote: 'host', side: 1, players: this.pair(), cfg: JSON.parse(JSON.stringify(cfg)), sid: this.sid, m: this.mt }); if (saved) t.restore(saved);
      t.net = this.n; t.onSave = () => { this.mt = t.m; this.push(); this.save(); }; this.phase = 'play'; this.push(); this.save(); this.emit();
    }
    lobby() { if (this.table) { this.table.destroy(); this.table = null; } this.phase = 'lobby'; this.push(); this.save(); this.emit(); }
    push() { if (this.role !== 'host' || !this.n) return; const base = { ph: this.phase, em: this.em, host: this.me }; this.n.set(this.table ? { ...this.table.wire(base), rk: this.table.ready.me, rs: this.rsM } : { ...base, sid: this.sid, mode: store.d.cfg.mode, peer: this.peer && this.peer.name }); }
    advance() { const t = this.table; if (t && t.st.result && t.ready.me === t.key && t.ready.other === t.key) t.next(); }
    /* invité */
    take(S, emo) {
      this.left = false; this.host = net.okProf(S.host); this.spec = !!S.gid && S.gid !== this.me.id; if (S.em && (!this.lastEm || this.lastEm !== S.em[0])) { this.lastEm = S.em[0]; if (Date.now() - S.em[0] < 15000) emo('peer', S.em[1] | 0); }
      try {
        if (S.ph === 'play' && S.cfg && S.p) { if (!this.table) { const P = S.p.map(net.okProf); this.table = new Table({ remote: 'guest', side: this.spec ? -1 : 2, players: { 1: P[0], 2: P[1] }, cfg: { mode: G.modes.get(S.cfg.mode).id, rules: S.cfg.rules, fmt: S.cfg.fmt }, sid: '-' }); this.table.net = this.n; } this.table.side = this.spec ? -1 : 2; this.phase = 'play'; this.table.follow(S); if (S.rs !== this.rsO) { this.rsO = S.rs; } if (S.rk !== this.table.ready.other) { this.table.ready.other = S.rk; this.table.emit(); } }
        else { if (this.table) { this.table.destroy(); this.table = null; } this.phase = 'lobby'; this.mode = G.modes.get(S.mode).name; }
      } catch (e) { console.error(e); } this.emit();
    }
    next() { const t = this.table; if (!t || !t.st.result) return; t.ready.me = t.key; if (this.role === 'host') { this.push(); this.advance(); } else this.n.set({ ready: t.key }); t.emit(); }
    /* recommencer la manche : il faut l'accord des deux */
    restart() { const t = this.table; if (!t || t.st.result) return; this.rsM = t.key; if (this.role === 'host') { this.push(); this.again(); } else this.n.set({ rs: t.key }); this.emit(); }
    again() { const t = this.table; if (this.role === 'host' && t && this.rsM === t.key && this.rsO === t.key) { t.redeal(); t.bak = null; } }
    emote(i) { this.em = [Date.now(), i]; if (this.role === 'host') this.push(); else this.n.set({ em: this.em }); this.emo = { ...this.emo, me: { i, t: Date.now() } }; this.emit(); setTimeout(() => this.emit(), 3100); }
    look() { if (this.role === 'guest' && this.n) this.n.set({ prof: this.me }); else { if (this.table) { const t = this.table; t.players = this.pair(); t.view && t.view.setup(t.st, t.skins(), store.d.look, t.opts()); t.emit(); } this.push(); } }
    save() { if (this.gone) return; store.up({ resume: { t: this.role, code: this.code, sid: this.sid, gid: this.n && this.n.gid && this.n.gid(), peer: this.peer, table: this.role === 'host' && this.table ? this.table.dump() : null, at: Date.now() } }); }
    close() { this.shut = true; clearInterval(this.tick); document.removeEventListener('visibilitychange', this.vis); window.removeEventListener('online', this.wakeF); window.removeEventListener('pageshow', this.wakeF); if (this.n) this.n.close(); if (this.table) this.table.destroy(); if (!this.gone) store.up({ resume: null }); }
  }
  G.Session = Session;
})(globalThis.APLOMB = globalThis.APLOMB || {});
