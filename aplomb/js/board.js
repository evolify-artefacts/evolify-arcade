/* APLOMB — la grille vivante : dessin, physique de chute, fil à plomb, particules, visée. Indépendant de React. */
(function (G) {
  'use strict';
  const E = G.engine, TAU = Math.PI * 2;
  /* icônes sur 24×24, partagées avec l'interface */
  G.icons = {
    dissoudre: 'M12 4.5a7.5 7.5 0 0 1 5.3 2.2M19.5 12a7.5 7.5 0 0 1-2.2 5.3M12 19.5a7.5 7.5 0 0 1-5.3-2.2M4.5 12a7.5 7.5 0 0 1 2.2-5.3M9.5 9.5l5 5M14.5 9.5l-5 5',
    glisser: 'M3.5 12a4 4 0 1 0 8 0a4 4 0 1 0-8 0M14 12h6.5M17.5 8.8l3.2 3.2l-3.2 3.2',
    verrou: 'M6 11h12v8.5H6zM8.5 11V8a3.5 3.5 0 0 1 7 0v3M12 14.2v2.2',
    restart: 'M19.5 12a7.500 7.500 0 1 1-2.300-5.400M19.500 3.500v4.500H15', home: 'M4 11.500L12 5l8 6.500M6.500 10v9.500h11V10M10 19.500v-5h4v5', bot: 'M7 8.500h10a2.500 2.500 0 0 1 2.500 2.500v5a2.500 2.500 0 0 1-2.500 2.500H7A2.500 2.500 0 0 1 4.500 16v-5A2.500 2.500 0 0 1 7 8.500zM12 8.500V5M9.300 13v.8M14.700 13v.8', bulb: 'M9.500 18h5M10.500 20.500h3M8.500 14.500a5.500 5.500 0 1 1 7 0c-.8.700-1 1.200-1 2h-5c0-.800-.2-1.300-1-2z', book: 'M12 6.500C10 5 7 4.500 4 5v13c3-.5 6 0 8 1.500c2-1.500 5-2 8-1.500V5c-3-.5-6 0-8 1.500zM12 6.500v13', dice: 'M5 5h14v14H5zM9 9v.1M15 15v.1M15 9v.1M9 15v.1M12 12v.1', tiroir: 'M4.500 5h15v9h-15zM8 9.500h.1M12 9.500h.1M16 9.500h.1M12 16v5M9 18.500l3 3l3-3', lueur: 'M12 4v2.500M12 17.500V20M4 12h2.500M17.500 12H20M6.300 6.300l1.800 1.800M15.900 15.900l1.800 1.800M17.700 6.300l-1.800 1.800M8.100 15.900l-1.800 1.800M9 12a3 3 0 1 0 6 0a3 3 0 1 0-6 0',
    back: 'M14.5 5.5L8 12l6.5 6.5', close: 'M6 6l12 12M18 6L6 18', undo: 'M8.5 5.5L4.5 9.5l4 4M5 9.5h9a5 5 0 0 1 0 10h-3', menu: 'M5 7h14M5 12h14M5 17h9', sound: 'M4.5 9.5v5h3.2l4.3 3.8V5.7L7.7 9.5zM15.5 9a4.2 4.2 0 0 1 0 6M18 6.5a7.8 7.8 0 0 1 0 11', mute: 'M4.5 9.5v5h3.2l4.3 3.8V5.7L7.7 9.5zM16 9.5l5 5M21 9.5l-5 5',
    share: 'M12 15V4M8 7.5L12 3.5l4 4M6 11.5v8h12v-8', copy: 'M9 9h10v10H9zM5 15V5h10', check: 'M5 12.5l4.5 4.5L19 7.5', plus: 'M12 5v14M5 12h14', trash: 'M5 7h14M9.5 7V4.5h5V7M7 7l.8 12.5h8.4L17 7', star: 'M12 4l2.4 5.1l5.6.7l-4.1 3.8l1.1 5.5L12 16.4l-5 2.7l1.1-5.5L4 9.8l5.6-.7z', play: 'M8 5.5l10.5 6.5L8 18.5z', two: 'M4 9a3.5 3.5 0 1 0 7 0a3.5 3.5 0 1 0-7 0M13 15a3.5 3.5 0 1 0 7 0a3.5 3.5 0 1 0-7 0', wifi: 'M4 10a12 12 0 0 1 16 0M7 13.5a7.5 7.5 0 0 1 10 0M10.2 17a3 3 0 0 1 3.6 0', brush: 'M4 20c3 0 4.5-1 4.5-3a2.5 2.5 0 0 1 4 2c0 1.500-2 2.500-8.500 1M11 15L19.500 4.500M13.500 17.500L20.500 6', chart: 'M5 19.500V13M10 19.500V5M15 19.500v-9M20 19.500V8', flag: 'M6 20.500V4.500h11l-2.500 4l2.500 4H6', info: 'M12 11v6M12 7.500v.2M3.500 12a8.500 8.500 0 1 0 17 0a8.500 8.500 0 1 0-17 0', swap: 'M7 4.500L3.500 8L7 11.500M4 8h13M17 12.500l3.500 3.500l-3.500 3.500M20 16H7', edit: 'M5 19l1-4L16 5l3 3L9 18zM14 7l3 3', smile: 'M3.500 12a8.500 8.500 0 1 0 17 0a8.500 8.500 0 1 0-17 0M8.500 14a4 4 0 0 0 7 0M9 9.500v.5M15 9.500v.5', eye: 'M2.500 12s3.500-6 9.500-6s9.500 6 9.500 6s-3.500 6-9.500 6s-9.500-6-9.500-6M9.500 12a2.500 2.500 0 1 0 5 0a2.500 2.500 0 1 0-5 0', gear: 'M9 12a3 3 0 1 0 6 0a3 3 0 1 0-6 0M12 3.500v3M12 17.500v3M3.500 12h3M17.500 12h3M6 6l2.100 2.100M15.900 15.900L18 18M18 6l-2.100 2.100M8.100 15.900L6 18', relique: 'M12 3.500l8.500 8.500l-8.500 8.500L3.500 12zM12 8.500l3.500 3.500l-3.500 3.500L8.500 12z',
  };
  const MUTE = new Proxy({}, { get: () => () => { } });
  const R0 = .44;                               // rayon d'un jeton, en cases
  const ease = t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;

  function holePath(c, kind, x, y, r) {
    c.beginPath();
    if (kind === 'doux') { const a = r * .97, q = r * .42; c.roundRect ? c.roundRect(x - a, y - a, a * 2, a * 2, q) : c.arc(x, y, r, 0, TAU); }
    else if (kind === 'hexa') { for (let i = 0; i < 6; i++) { const a = TAU * i / 6 + TAU / 12, b = r * 1.10; c[i ? 'lineTo' : 'moveTo'](x + Math.cos(a) * b, y + Math.sin(a) * b); } c.closePath(); }
    else if (kind === 'fleur') { for (let i = 0; i <= 72; i++) { const a = TAU * i / 72, b = r * (.985 + .055 * Math.cos(a * 8)); c[i ? 'lineTo' : 'moveTo'](x + Math.cos(a) * b, y + Math.sin(a) * b); } c.closePath(); }
    else if (kind === 'octo') { for (let i = 0; i < 8; i++) { const a = TAU * i / 8 + TAU / 16, b = r * 1.055; c[i ? 'lineTo' : 'moveTo'](x + Math.cos(a) * b, y + Math.sin(a) * b); } c.closePath(); }
    else if (kind === 'etoile') { for (let i = 0; i <= 96; i++) { const a = TAU * i / 96, b = r * (.97 + .075 * Math.pow(Math.abs(Math.cos(a * 6)), .6)); c[i ? 'lineTo' : 'moveTo'](x + Math.cos(a) * b, y + Math.sin(a) * b); } c.closePath(); }
    else c.arc(x, y, r, 0, TAU);
  }

  class BoardView {
    constructor(canvas, cb) { this.cv = canvas; this.mute = false; this.c = canvas.getContext('2d'); this.cb = cb || {}; this.tok = new Map(); this.parts = []; this.sprites = {}; this.hang = { x: 0, vx: 0, th: 0, om: 0, a: 0, lane: 0, user: false }; this.gen = 0; this.time = 0; this.opt = { marks: false, calm: false, aim: true }; this.targets = null; this.win = null; this.lockA = {}; this.last = 0; this.ambient = 0; this.loop = this.loop.bind(this); this.raf = requestAnimationFrame(this.loop); }
    get snd() { return this.mute ? MUTE : G.sound; }
    destroy() { cancelAnimationFrame(this.raf); this.dead = true; }

    /* look : {board, tint, hole} · skins : {1:id, 2:id} */
    setup(state, skins, look, opt) {
      const k = JSON.stringify([state.R, state.C, state.rules.blocks, state.rules.grav, look]), sk = JSON.stringify(skins); Object.assign(this.opt, opt || {});
      this.skins = { 1: G.skins.get(skins[1]), 2: G.skins.get(skins[2]), 3: G.skins.get('_relique'), 0: G.skins.get('_cendre') };
      if (sk !== this.kSk) { this.kSk = sk; this.sprites = {}; for (const t of this.tok.values()) t.sk = this.skins[t.o]; }
      if (k !== this.kLook) { this.kLook = k; this.look = look; this.board = G.scenes.getBoard(look.board); this.geo = null; }
      this.st = this.st || state; this.layout(state); this.dirty = true;
    }
    layout(state) {
      const s = state || this.st; if (!s || !this.W) return; const gv = s.rules.grav, side = gv === 'spin' ? 1.02 : s.rules.tilt ? .72 : .32, top = 1.95, bot = gv !== 'none' ? 1.30 : .52;
      const dpr = Math.min(window.devicePixelRatio || 1, 2.5), cols = s.C + side * 2, rows = s.R + top + bot, cell = Math.floor(Math.min(this.W / cols, this.H / rows, 92) * dpr), key = [cell, s.R, s.C, gv, dpr].join();
      if (this.geo && this.geo.key === key) return; const w = Math.round(cell * cols), h = Math.round(cell * rows);
      this.geo = { key, cell, ox: side * cell, oy: top * cell, w, h, dpr, side, top, bot }; this.cv.width = w; this.cv.height = h; this.cv.style.width = w / dpr + 'px'; this.cv.style.height = h / dpr + 'px'; this.sprites = {}; this.plates(s); this.dirty = true; this.cb.onLayout && this.cb.onLayout(this.geo);
    }
    resize(W, H) { if (W === this.W && H === this.H) return; this.W = W; this.H = H; this.layout(); }
    px(i) { const g = this.geo, C = this.st.C; return [g.ox + (i % C + .5) * g.cell, g.oy + (Math.floor(i / C) + .5) * g.cell]; }

    /* ——— plaques fixes, dessinées une seule fois ——— */
    plates(s) {
      const g = this.geo, L = g.cell, b = this.board, mk = () => { const c = document.createElement('canvas'); c.width = g.w; c.height = g.h; return c; }, pad = .20 * L, x = g.ox - pad, y = g.oy - pad, w = s.C * L + pad * 2, h = s.R * L + pad * 2, rad = .40 * L, tint = this.look.tint || '#1d3f94', dead = new Set(s.rules.blocks), glass = ['verre', 'brume', 'aqua'].includes(b.id), neon = b.id.startsWith('neon'), gl0 = b.glow ? b.glow[0] : tint, gl1 = b.glow ? b.glow[1] : tint;
      const front = this.front = mk(), f = front.getContext('2d'), back = this.back = mk(), k = back.getContext('2d'), rr = (c, X, Y, W, H, q) => { c.beginPath(); c.roundRect ? c.roundRect(X, Y, W, H, q) : c.rect(X, Y, W, H); };
      const foot = s.rules.grav === 'none', H = .435 * L;
      /* ombre portée et socle */
      k.save(); k.shadowColor = 'rgba(0,0,0,.42)'; k.shadowBlur = L * .42; k.shadowOffsetY = L * .16; k.fillStyle = 'rgba(0,0,0,.55)'; if (!glass) { rr(k, x, y, w, h, rad); k.fill(); } k.restore();
      if (!glass) { k.globalCompositeOperation = 'destination-out'; rr(k, x + 1, y + 1, w - 2, h - 2, rad); k.fill(); k.globalCompositeOperation = 'source-over'; }
      /* fond des trous : sombre, laisse deviner le décor */
      k.save(); rr(k, x + 1, y + 1, w - 2, h - 2, rad); k.clip(); k.globalAlpha = glass ? 1 : .74; k.fillStyle = b.edge[2]; k.fillRect(x, y, w, h); k.restore();
      if (foot) for (const c of [f]) { const fx = x - .02 * L, fy = y + h - .10 * L, fw = w + .04 * L, fh = .30 * L; c.save(); c.shadowColor = 'rgba(0,0,0,.45)'; c.shadowBlur = L * .22; c.shadowOffsetY = L * .07; c.fillStyle = '#000'; rr(c, fx, fy, fw, fh, L * .10); if (!glass) c.fill(); c.restore(); c.save(); rr(c, fx, fy, fw, fh, L * .10); c.clip(); G.scenes.board(b, tint, c, fx, fy, fw, fh, fw / L, fh / L); const q = c.createLinearGradient(0, fy, 0, fy + fh); q.addColorStop(0, 'rgba(255,255,255,.22)'); q.addColorStop(.3, 'rgba(0,0,0,.08)'); q.addColorStop(1, 'rgba(0,0,0,.42)'); c.fillStyle = q; c.fillRect(fx, fy, fw, fh); c.restore(); }
      /* plaque avant */
      f.save(); rr(f, x, y, w, h, rad); f.clip(); f.clearRect(x, y, w, h); G.scenes.board(b, tint, f, x, y, w, h, w / L, h / L);
      const lg = f.createLinearGradient(x, y, x + w * .6, y + h); lg.addColorStop(0, 'rgba(255,255,255,.16)'); lg.addColorStop(.45, 'rgba(255,255,255,0)'); lg.addColorStop(1, 'rgba(0,0,0,.20)'); f.fillStyle = lg; f.fillRect(x, y, w, h); f.restore();
      /* chant biseauté */
      f.lineWidth = Math.max(1, L * .035); let e = f.createLinearGradient(x, y, x, y + h); e.addColorStop(0, b.edge[1]); e.addColorStop(.12, 'rgba(255,255,255,.06)'); e.addColorStop(.9, 'rgba(0,0,0,.10)'); e.addColorStop(1, b.edge[0]); f.strokeStyle = neon ? gl0 : e; if (neon) { f.shadowColor = gl0; f.shadowBlur = L * .25; } f.globalAlpha = .85; rr(f, x + f.lineWidth / 2, y + f.lineWidth / 2, w - f.lineWidth, h - f.lineWidth, rad); f.stroke(); if (neon) f.stroke(); f.globalAlpha = 1; f.shadowBlur = 0;
      for (let i = 0; i < s.R * s.C; i++) {
        const cx = g.ox + (i % s.C + .5) * L, cy = g.oy + (Math.floor(i / s.C) + .5) * L;
        if (dead.has(i)) { f.save(); holePath(f, this.look.hole, cx, cy, H * .92); f.fillStyle = 'rgba(0,0,0,.20)'; f.fill(); f.lineWidth = L * .03; f.strokeStyle = 'rgba(0,0,0,.38)'; f.stroke(); f.translate(0, L * .022); f.strokeStyle = 'rgba(255,255,255,.22)'; f.stroke(); f.translate(0, -L * .022); f.clip(); f.strokeStyle = 'rgba(0,0,0,.22)'; f.lineWidth = L * .045; for (let q = -4; q < 5; q++) { f.beginPath(); f.moveTo(cx + q * L * .16 - L * .5, cy + L * .5); f.lineTo(cx + q * L * .16 + L * .5, cy - L * .5); f.stroke(); } f.restore(); continue; }
        /* découpe */
        f.save(); f.globalCompositeOperation = 'destination-out'; holePath(f, this.look.hole, cx, cy, H); f.fill(); f.restore();
        /* ombre de la plaque sur l'intérieur */
        f.save(); holePath(f, this.look.hole, cx, cy, H); f.clip(); f.shadowColor = glass || neon ? 'rgba(0,0,0,.28)' : 'rgba(0,0,0,.62)'; f.shadowBlur = L * .13; f.shadowOffsetX = L * .035; f.shadowOffsetY = L * .07; f.strokeStyle = '#000'; f.lineWidth = L * .10; holePath(f, this.look.hole, cx, cy, H + L * .052); f.stroke(); f.restore();
        /* paroi du trou : sombre en haut à gauche, éclairée en bas à droite */
        const lw = L * .038; let q = f.createLinearGradient(cx - H * .7, cy - H * .8, cx + H * .7, cy + H * .8); q.addColorStop(0, b.edge[0]); q.addColorStop(.42, 'rgba(0,0,0,.12)'); q.addColorStop(.60, 'rgba(255,255,255,.05)'); q.addColorStop(1, b.edge[1]); const gc = (i % s.C + Math.floor(i / s.C)) % 2 ? gl1 : gl0; f.strokeStyle = neon ? gc : q; f.lineWidth = lw; if (neon) { f.shadowColor = gc; f.shadowBlur = L * .16; f.lineWidth = L * .03; } holePath(f, this.look.hole, cx, cy, H + lw * .4); f.globalAlpha = neon ? .9 : .8; f.stroke(); f.globalAlpha = 1; f.shadowBlur = 0;
      }
    }
    sprite(sk) {
      const size = Math.ceil(this.geo.cell * R0 * 2 * G.gl.PAD); let s = this.sprites[sk.id]; if (!s) { const c = document.createElement('canvas'); c.width = c.height = size; s = this.sprites[sk.id] = { c, x: c.getContext('2d'), t: -9 }; }
      const live = sk.anim && !this.opt.calm; if (s.t < 0 || (live && this.time - s.t > .032)) { G.gl.skin(sk, s.x, size, live ? this.time : 2.2); s.t = this.time; } return s.c;
    }

    /* ——— état ——— */
    sync(state) {                                // pose l'état sans animation
      this.gen++; this.busy = false; const old = this.tok; this.st = state; this.tok = new Map(); this.parts = []; this.layout(state); if (!this.geo) { this.pending = state; }
      state.ids.forEach((id, i) => { if (id) { const o = state.cells[i], p = old.get(id); this.tok.set(id, { id, o, sk: this.skins[o], x: i % state.C, y: Math.floor(i / state.C), a: 1, sq: 0, sv: 0, rot: p ? p.rot : 0, ash: E.hidden(state, id) ? 1 : 0, pop: 0 }); } });
      this.lines(state); this.rope = null; this.prev = null; this.win = null; if (state.result && state.result.cells.length) this.showWin(state, true); this.hang.a = 0; this.dirty = true;
    }
    /* Moisson : trait discret sur les alignements déjà marqués */
    lines(state) { this.pts = state.rules.points ? [1, 2].flatMap(p => E.linesOf(state, p).map(w => ({ p, w }))) : null; }
    /* aperçu de la prochaine bascule : les jetons glissent vers leur future place, puis reviennent */
    preview(to) { if (this.busy) return; const C = this.st.C, go = (t, x, y) => { const a = this.time, X = t.x, Y = t.y; t.m = now => { const k = Math.min(1, (now - a) / .34), q = ease(k); t.x = X + (x - X) * q; t.y = Y + (y - Y) * q; if (k >= 1) t.m = null; }; }; this.prev = to; (to || this.st).ids.forEach((id, i) => { const t = id && this.tok.get(id); if (t) go(t, i % C, Math.floor(i / C)); }); this.dirty = true; }
    /* vidage : le fond s'ouvre et tout tombe, comme sur un vrai jeu */
    async drain() {
      if (!this.tok.size || !this.geo) return; const gen = ++this.gen; this.busy = true; this.win = null; this.hang.a = 0; this.pts = null; if (this.opt.calm) return; const [ax, ay] = this.axis(this.st.dir), s = this.st; this.snd.drain(this.tok.size); let last = 0;
      for (const t of this.tok.values()) { const deep = ay ? (ay > 0 ? s.R - 1 - t.y : t.y) : (ax > 0 ? s.C - 1 - t.x : t.x), lane = ay ? t.x : t.y, d = .02 + lane * .028 + deep * .034 + Math.random() * .03; last = Math.max(last, d); t.f = null; t.m = null; t.out = { at: this.time + d, v: 0, ax, ay }; t.vr = (Math.random() - .5) * 5; } await this.wait(last + .46); if (gen === this.gen) this.tok.clear();
    }
    async apply(state, evs) {                    // joue les événements d'un coup
      const gen = ++this.gen; this.busy = true; const from = this.st; this.st = state; this.prev = null; this.targets = null; const ok = () => gen === this.gen && !this.dead; let placed = false;
      for (const ev of evs) {
        if (!ok()) return false;
        if (ev.t === 'drop') { await this.drop(ev, from); placed = true; }
        else if (ev.t === 'gain') { this.burst(ev.at, 'glint', 14, ['#ffe2a0', '#ffffff']); this.snd.gain(); this.cb.onGain && this.cb.onGain(ev); await this.wait(.18); }
        else if (ev.t === 'waste') this.burst(ev.at, 'dust', 6, ['#8a8a8a', '#bbbbbb']);
        else if (ev.t === 'remove') { const t = this.tok.get(ev.id); if (t) { await this.wait(ev.how === 'erosion' ? .10 : .02); if (!ok()) return false; this.tok.delete(ev.id); this.burst(ev.at, t.sk.id === '_cendre' ? 'dust' : G.mat(t.sk.mat).part, 22, t.sk.col); this.snd.crumble(); await this.wait(.20); } }
        else if (ev.t === 'fall') await this.fallAll(ev);
        else if (ev.t === 'pop') { const t = this.tok.get(ev.id); if (t) { const [ax, ay] = this.axis(ev.dir); t.out = { at: this.time, v: 3, ax, ay }; t.vr = (Math.random() - .5) * 4; this.snd.lock(); await this.wait(.17); setTimeout(() => this.tok.delete(ev.id), 420); } }
        else if (ev.t === 'tide') { this.wave = { t: this.time, dir: ev.dir }; this.snd.wave(); for (const w of ev.ids) { const x = w.at % state.C; setTimeout(() => { if (this.dead) return; const t = this.tok.get(w.id); if (t) { this.tok.delete(w.id); this.burst(w.at, 'drop', 7, ['#bfefff', '#5fc4e8', '#ffffff']); } }, this.opt.calm ? 0 : 120 + x * 62); } await this.wait(this.opt.calm ? .1 : .22 + state.C * .062); }
        else if (ev.t === 'peek') { this.flash = this.time; this.snd.gain(); await this.wait(.2); }
        else if (ev.t === 'gravity') { this.snd.shift(); this.hang.a = 0; this.cb.onShift && this.cb.onShift(ev.dir); await this.wait(this.opt.calm ? .1 : .42); }
        else if (ev.t === 'hop') await this.hop(ev);
        else if (ev.t === 'lock') { this.lockA[ev.lane] = this.time; this.snd.lock(); await this.wait(.25); }
        else if (ev.t === 'recolor') { const t = this.tok.get(ev.id); if (t) { t.flip = this.time; this.snd.tap(); await this.wait(.16); t.o = ev.o; t.sk = this.skins[ev.o]; await this.wait(.16); } }
        else if (ev.t === 'end') { await this.wait(.16); if (!ok()) return false; if (state.result && state.result.cells.length) this.showWin(state); }
      }
      if (!ok()) return false; this.lines(state); this.busy = false; this.dirty = true; return true;
    }
    wait(s) { return new Promise(r => setTimeout(r, s * 1000)); }
    axis(dir) { return { D: [0, 1], U: [0, -1], R: [1, 0], L: [-1, 0] }[dir]; }
    /* le jeton suspendu glisse au-dessus de sa file, le fil lâche, il tombe */
    hangAt(dir, lane) { const s = this.st, o = { D: 1.36, U: .96, R: .74, L: .74 }[dir]; return dir === 'D' ? [lane, -o] : dir === 'U' ? [lane, s.R - 1 + o] : dir === 'R' ? [-o, lane] : [s.C - 1 + o, lane]; }
    async drop(ev) {
      const s = this.st, gen = this.gen, [ax, ay] = this.axis(ev.dir), tx = ev.to % s.C, ty = Math.floor(ev.to / s.C), sk = this.skins[ev.o], m = G.mat(sk.mat), from = this.hang.a > .2 ? this.hang.x : (E.nLanes({ dir: ev.dir, R: s.R, C: s.C }) - 1) / 2, [sx, sy] = this.hangAt(ev.dir, from), [ex, ey] = this.hangAt(ev.dir, ev.lane);
      const t = { id: ev.id, o: ev.o, sk, x: sx, y: sy, a: 1, sq: 0, sv: 0, rot: 0, ash: 0, pop: 0, held: true, vr: ['blob', 'slime', 'fantome', 'eau', 'mercure', 'digital', 'magie'].includes(sk.mat) || ['Créatures', 'Vivants'].includes(sk.fam) ? 0 : (Math.random() - .5) * .9 }; this.tok.set(ev.id, t); const th0 = this.hang.th; this.hang.a = 0;
      const gap = Math.abs(ex - sx) + Math.abs(ey - sy); if (gap > .05 && !this.opt.calm) { const d = Math.min(.26, .07 + gap * .040), T0 = this.time; await new Promise(r => { t.m = now => { const k = Math.min(1, (now - T0) / d), q = ease(k); t.x = sx + (ex - sx) * q; t.y = sy + (ey - sy) * q; t.lean = Math.sin(k * Math.PI) * Math.sign((ex - sx) || (ey - sy)) * Math.min(.34, gap * .1); if (k >= 1) { t.m = null; t.lean = 0; r(); } }; }); if (gen !== this.gen || this.dead) return; }
      t.held = false; t.x = ex; t.y = ey; this.rope = { t: this.time, x: ex, y: ey, dir: ev.dir }; this.snd.snip(); const dist = Math.abs(tx - ex) + Math.abs(ty - ey); this.snd.slide(Math.min(.7, Math.sqrt(2 * dist / (62 * m.g))), m.m); return this.launch(t, tx, ty, ax, ay);
    }
    launch(t, tx, ty, ax, ay) {                  // renvoie une promesse tenue au premier contact
      if (this.opt.calm) { t.x = tx; t.y = ty; this.impact(t, 12, ax, ay, true); return this.wait(.12); }
      return new Promise(r => { t.f = { tx, ty, ax, ay, v: 0, n: 0, hit: r }; });
    }
    async fallAll(ev) { const [ax, ay] = this.axis(ev.dir), C = this.st.C, W = []; for (const m of ev.mv) { const t = this.tok.get(m.id); if (t) W.push(this.launch(t, m.to % C, Math.floor(m.to / C), ax, ay)); } await Promise.all(W); await this.wait(.10); }
    async hop(ev) {
      const t = this.tok.get(ev.id); if (!t) return; const C = this.st.C, [ax, ay] = this.axis(this.st.dir), tx = ev.to % C, ty = Math.floor(ev.to / C), ex = ay ? null : (ax > 0 ? -.74 : C - .26), ey = ay ? (ay > 0 ? -.98 : this.st.R - .02) : null, x0 = t.x, y0 = t.y; t.front = false;
      const move = (x1, y1, d) => new Promise(r => { const a = this.time, X = t.x, Y = t.y; t.m = now => { const k = Math.min(1, (now - a) / d), q = ease(k); t.x = X + (x1 - X) * q; t.y = Y + (y1 - Y) * q; if (k >= 1) { t.m = null; r(); } }; });
      if (this.opt.calm) { t.x = tx; t.y = ty; return this.wait(.1); } this.snd.slide(.3, .5); await move(ex == null ? x0 : ex, ey == null ? y0 : ey, .26); await move(ex == null ? tx : ex, ey == null ? ty : ey, .17); await this.launch(t, tx, ty, ax, ay);
    }
    impact(t, v, ax, ay, silent) {
      const m = G.mat(t.sk.mat), s = this.st, depth = ay ? (ay > 0 ? 1 - t.y / Math.max(1, s.R - 1) : t.y / Math.max(1, s.R - 1)) : .5; t.sv += m.sq * v * 1.15; this.snd.hit(t.ash > .5 ? 'pierre' : t.sk.mat, v, depth, (t.x / Math.max(1, s.C - 1)) * 2 - 1, this.board.sound, ay ? Math.round(t.x) : Math.round(t.y));
      if (this.opt.calm) return; const k = Math.min(1, v / 24); if (k > .4) t.fl = { t: this.time, k }; this.shake = { a: Math.max(this.shake ? this.shake.a * .5 : 0, m.m * k * .020), t: this.time, ax, ay };
      for (const u of this.tok.values()) if (u !== t && !u.f && Math.abs((u.x - t.x) * ay) < .1 && Math.abs((u.y - t.y) * ax) < .1) { const d = (u.x - t.x) * ax + (u.y - t.y) * ay; if (d > .4 && d < 3.5) { u.nv = (u.nv || 0) + m.m * k * .55 / d; u.sv += G.mat(u.sk.mat).sq * v * .35 / d; } }
      if (k > .35) { const [cx, cy] = [t.x + ax * R0, t.y + ay * R0]; this.spray(cx, cy, m.part, Math.round(3 + 6 * k), t.sk.col, ax, ay, .6); } if (k > .3 && !silent) this.cb.onImpact && this.cb.onImpact(k, m);
    }
    showWin(state, instant) { const cells = state.result.cells.slice(), w = state.result.winner; this.win = { cells: new Set(cells), t: this.time + (instant ? -9 : 0), w, order: cells }; const C = state.C; cells.sort((a, b) => (a % C - b % C) || (a - b)); if (!instant && !this.opt.calm) this.shake = { a: .055, t: this.time, ax: .5, ay: 1 }; if (!instant) cells.forEach((i, k) => setTimeout(() => { if (!this.dead && this.win) { const t = this.tok.get(state.ids[i]); if (t) this.burst(i, G.mat(t.sk.mat).part, 9, t.sk.col); } }, 90 * k + 60)); }

    /* ——— particules ——— */
    burst(i, kind, n, col) { this.spray(i % this.st.C, Math.floor(i / this.st.C), kind, n, col, 0, 0, 1); }
    spray(x, y, kind, n, col, ax, ay, pw) {
      if (this.opt.calm) return; const P = { dust: [.05, 1.6, 5, .45], flake: [.075, 1.3, 1.2, .9], spark: [.022, 4.2, 11, .38], drop: [.05, 2.6, 12, .55], glint: [.05, 2.0, 1, .6], fluff: [.045, 1.0, 1.5, .7], confetti: [.05, 2.6, 8, .7], mist: [.10, .9, -.6, .6], bubble: [.055, 1.2, -2.2, .7], shard: [.05, 3.0, 11, .5], ember: [.035, 2.0, -3, .6], bolt: [.04, 4.5, 0, .22], star: [.05, 1.6, 0, .7], implode: [.035, -1.6, 0, .4], pixel: [.06, 2.6, 9, .5] }[kind] || [.05, 2, 5, .5];
      for (let k = 0; k < n && this.parts.length < 260; k++) { const a = Math.random() * TAU, v = P[1] * (.4 + Math.random() * .9) * pw; let vx = Math.cos(a) * v, vy = Math.sin(a) * v; if (ax) vx = -Math.abs(vx) * ax * .6; if (ay) vy = -Math.abs(vy) * ay * .6; const off = kind === 'implode' ? .7 : .12 + .25 * Math.random(); this.parts.push({ k: kind, x: x + Math.cos(a) * off * (ay ? 1 : .7), y: y + Math.sin(a) * off * (ax || !ay ? .7 : .1), vx, vy, g: P[2] * .5, r: P[0] * (.5 + Math.random()), l: P[3] * (.6 + Math.random() * .6), t: 0, c: col[k % col.length], a: Math.random() * TAU, w: (Math.random() - .5) * 12 }); }
    }

    /* ——— visée ——— */
    aim(lane, on, user) { if (user != null) this.hang.user = user; if (lane != null && lane !== this.hang.lane) { this.hang.lane = lane; this.dirty = true; } this.aiming = on; }
    laneAt(clientX, clientY) { const g = this.geo; if (!g) return -1; const b = this.cv.getBoundingClientRect(), d = this.st.dir, X = (clientX - b.left) / b.width * g.w, Y = (clientY - b.top) / b.height * g.h, v = d === 'D' || d === 'U' ? (X - g.ox) / g.cell : (Y - g.oy) / g.cell, n = E.nLanes(this.st); return v < -1.1 || v > n + 1.1 ? -1 : Math.max(0, Math.min(n - 1, Math.floor(v))); }
    cellAt(clientX, clientY) { const g = this.geo; if (!g) return -1; const b = this.cv.getBoundingClientRect(), c = Math.floor(((clientX - b.left) / b.width * g.w - g.ox) / g.cell), r = Math.floor(((clientY - b.top) / b.height * g.h - g.oy) / g.cell); return c < 0 || r < 0 || c >= this.st.C || r >= this.st.R ? -1 : r * this.st.C + c; }

    /* ——— boucle ——— */
    loop(now) {
      if (this.dead) return; this.raf = requestAnimationFrame(this.loop); now /= 1000; let dt = Math.min(.04, now - (this.last || now)); this.last = now; this.time += dt; if (!this.geo || !this.st) return;
      const moving = this.step(dt), live = !this.opt.calm && ([...this.tok.values()].some(t => t.sk.anim) || (this.aiming && this.skins[this.st.turn].anim) || Object.keys(this.st.bonus).length || (this.win && this.time - this.win.t < 4) || this.targets || this.st.rules.erosion);
      if (moving || this.dirty || (live && this.time - this.ambient > .032)) { this.ambient = this.time; this.dirty = false; this.draw(); }
    }
    step(dt) {
      let on = false; const N = 3, h = dt / N;
      for (const t of this.tok.values()) {
        if (t.m) { t.m(this.time); on = true; }
        if (t.f) {
          on = true; const f = t.f, m = G.mat(t.sk.mat); if (m.trail && !this.opt.calm && Math.random() < .75) this.spray(t.x - f.ax * .3, t.y - f.ay * .3, m.trail, 1, t.sk.col, 0, 0, .35); for (let i = 0; i < N && t.f; i++) {
            f.v += (62 * m.g - (m.drag || 0) * 4 * f.v) * h; t.x += f.ax * f.v * h; t.y += f.ay * f.v * h; t.rot += (t.vr || 0) * h; const d = (t.x - f.tx) * f.ax + (t.y - f.ty) * f.ay;
            if (d >= 0) { t.x = f.tx; t.y = f.ty; const v = f.v; if (f.hit) { f.hit(); f.hit = null; } this.impact(t, v, f.ax, f.ay); f.n++; t.vr = (t.vr || 0) * -.3; if (f.n > m.nb || v * m.e < 1.1) { t.f = null; t.vr = 0; } else f.v = -v * m.e * (f.n > 1 ? .7 : 1); }
          }
        }
        if (t.out && this.time >= t.out.at) { on = true; t.out.v += 58 * dt; t.x += t.out.ax * t.out.v * dt; t.y += t.out.ay * t.out.v * dt; t.rot += (t.vr || 0) * dt; if (t.y > this.st.R + 1.6 || t.y < -3 || t.x < -2.5 || t.x > this.st.C + 1.5) t.a = 0; } else if (t.out) on = true;
        if (t.fl) { on = true; if (this.time - t.fl.t > .22) t.fl = null; }
        if (t.sq || t.sv) { on = true; t.sv += (-520 * t.sq - 17 * t.sv) * dt; t.sq += t.sv * dt; if (Math.abs(t.sq) < .002 && Math.abs(t.sv) < .04) t.sq = t.sv = 0; }
        if (t.nv || t.nd) { on = true; t.nv = (t.nv || 0) + (-900 * (t.nd || 0) - 34 * (t.nv || 0)) * dt; t.nd = (t.nd || 0) + t.nv * dt; if (Math.abs(t.nd) < .0008 && Math.abs(t.nv) < .02) t.nd = t.nv = 0; }
        const want = E.hidden(this.st, t.id) ? 1 : 0; if (t.ash !== want) { on = true; t.ash += Math.sign(want - t.ash) * dt * (want ? 1.4 : 3); if (Math.abs(want - t.ash) < .03) t.ash = want; }
        if (t.flip) { on = true; if (this.time - t.flip > .34) t.flip = 0; }
      }
      /* fil à plomb : le jeton suspendu suit la file visée et balance */
      const H = this.hang, show = this.aiming && !this.busy && !this.st.result ? 1 : 0; if (H.a !== show) { on = true; H.a = Math.max(0, Math.min(1, H.a + (show ? dt * 7 : -dt * 14))); }
      if (H.a > 0) { const px = H.x, acc = (H.lane - H.x) * 520 - H.vx * 38; H.vx += acc * dt; H.x += H.vx * dt; const la = (H.vx - (H.pv || 0)) / Math.max(dt, .001); H.pv = H.vx; H.om += (-120 * Math.sin(H.th) - la * .085 - 5.2 * H.om) * dt; H.th = Math.max(-.9, Math.min(.9, H.th + H.om * dt)); if (Math.abs(H.vx) > .02 || Math.abs(H.om) > .02 || Math.abs(H.lane - H.x) > .002) on = true; } else { H.x = H.lane; H.vx = H.pv = H.th = H.om = 0; }
      if (this.parts.length) { on = true; for (const p of this.parts) { p.t += dt; p.vy += p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vx *= 1 - 1.6 * dt; p.a += p.w * dt; } this.parts = this.parts.filter(p => p.t < p.l); }
      if (this.rope) { on = true; if (this.time - this.rope.t > .30) this.rope = null; } if (this.wave) { on = true; if (this.time - this.wave.t > .5 + this.st.C * .062) this.wave = null; } if (this.flash) { on = true; if (this.time - this.flash > .5) this.flash = 0; }
      if (this.shake && this.time - this.shake.t < .22) on = true; else this.shake = null; return on;
    }
    token(t, x, y, scale, front) {
      const c = this.c, L = this.geo.cell, S = L * R0 * 2 * G.gl.PAD * scale, ad = this.st.dir === 'D' || this.st.dir === 'U', q = Math.max(-.28, Math.min(.28, t.sq || 0)); c.save(); c.translate(x, y);
      if (t.f && G.mat(t.sk.mat).sq > .03) { const k = Math.min(.16, Math.abs(t.f.v) * .006); ad ? c.scale(1 - k * .7, 1 + k) : c.scale(1 + k, 1 - k * .7); }
      if (q) { const u = 1 + q * .75, w = 1 - q; if (ad) { c.translate(0, q * L * R0 * (this.st.dir === 'D' ? 1 : -1)); c.scale(u, w); } else { c.translate(q * L * R0 * (this.st.dir === 'R' ? 1 : -1), 0); c.scale(w, u); } }
      if (t.flip) c.scale(Math.max(.04, Math.abs(Math.cos((this.time - t.flip) / .32 * Math.PI))), 1); if (t.rot) c.rotate(t.rot); if (t.a < 1) c.globalAlpha = Math.max(0, t.a);
      if (t.ash < 1) c.drawImage(this.sprite(t.sk), -S / 2, -S / 2, S, S); if (t.ash > 0) { c.globalAlpha = t.ash; c.drawImage(this.sprite(this.skins[0]), -S / 2, -S / 2, S, S); c.globalAlpha = 1; }
      if (t.fl) { const k = 1 - (this.time - t.fl.t) / .22; if (k > 0) { c.save(); c.globalCompositeOperation = 'lighter'; c.globalAlpha = k * k * .34 * t.fl.k; c.drawImage(this.sprite(t.ash > .5 ? this.skins[0] : t.sk), -S / 2, -S / 2, S, S); c.restore(); } }
      if (this.opt.marks && t.o < 3 && t.ash < .5) { c.rotate(-(t.rot || 0)); c.lineWidth = L * .085; c.strokeStyle = 'rgba(0,0,0,.65)'; c.beginPath(); if (t.o === 1) { c.moveTo(0, -L * .13); c.lineTo(0, L * .13); } else c.arc(0, 0, L * .105, 0, TAU); c.lineCap = 'round'; c.stroke(); c.lineWidth = L * .042; c.strokeStyle = '#fff'; c.stroke(); } c.restore();
    }
    icon(name, x, y, size, col, w) { const c = this.c, k = size / 24; c.save(); c.translate(x - size / 2, y - size / 2); c.scale(k, k); c.lineWidth = w || 1.9; c.lineCap = c.lineJoin = 'round'; c.strokeStyle = col; c.stroke(new Path2D(G.icons[name])); c.restore(); }
    draw() {
      const c = this.c, g = this.geo, s = this.st, L = g.cell, at = (x, y) => [g.ox + (x + .5) * L, g.oy + (y + .5) * L]; c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, g.w, g.h);
      if (this.shake) { const k = (this.time - this.shake.t) / .22, a = this.shake.a * L * (1 - k) * Math.cos(k * 26); c.translate(this.shake.ax * a, this.shake.ay * a); }
      c.drawImage(this.back, 0, 0); const T = this.time;
      for (const k in s.bonus) { const [x, y] = this.px(+k), p = .5 + .5 * Math.sin(T * 2.2 + +k); c.save(); const q = c.createRadialGradient(x, y, 0, x, y, L * .42); q.addColorStop(0, `rgba(255,205,110,${.42 + .16 * p})`); q.addColorStop(1, 'rgba(255,190,90,.05)'); c.fillStyle = q; c.beginPath(); c.arc(x, y, L * .43, 0, TAU); c.fill(); c.restore(); this.icon(s.bonus[k], x, y, L * .52, '#fff3d2', 2); }
      const W = this.win, el = W ? T - W.t : 0, popped = [];
      const oldest = s.rules.erosion && !s.result ? [1, 2].map(p => s.queue[p].length >= s.rules.erosion && p === s.turn ? s.queue[p][0] : 0) : [];
      for (const t of this.tok.values()) { if (t.held || t.out) { if (t.out && t.a > 0) { const [x, y] = at(t.x, t.y); this.token(t, x, y, 1); } continue; } const i = Math.round(t.y) * s.C + Math.round(t.x); if (W && W.cells.has(i) && !t.f) { popped.push([t, i]); continue; } const nd = (t.nd || 0), [x, y] = at(t.x + (s.dir === 'R' ? nd : s.dir === 'L' ? -nd : 0), t.y + (s.dir === 'D' ? nd : s.dir === 'U' ? -nd : 0)); if (oldest.includes(t.id)) t.a = .62 + .25 * Math.sin(T * 5); else t.a = 1; this.token(t, x, y, 1); }
      if (this.wave) { const w = (T - this.wave.t) / .062 - 2, D = this.wave.dir, hor = D === 'D' || D === 'U'; c.save(); if (hor) { const y = g.oy + (D === 'D' ? s.R - 1 : 0) * L, x = g.ox + w * L, q = c.createLinearGradient(x - L * 2.6, 0, x + L * .5, 0); q.addColorStop(0, 'rgba(90,190,230,0)'); q.addColorStop(.6, 'rgba(70,175,225,.75)'); q.addColorStop(.93, 'rgba(225,248,255,.95)'); q.addColorStop(1, 'rgba(255,255,255,0)'); c.beginPath(); c.rect(g.ox, y, s.C * L, L); c.clip(); c.fillStyle = q; c.beginPath(); c.moveTo(x - L * 2.6, y + L); for (let k = 0; k <= 14; k++) { const X = x - L * 2.6 + k / 14 * L * 3.1; c.lineTo(X, y + L * (.14 + .10 * Math.sin(k * 1.1 + T * 14))); } c.lineTo(x + L * .5, y + L); c.fill(); } c.restore(); }
      if (W) { c.save(); c.globalAlpha = Math.min(1, el * 2.5) * .5; c.fillStyle = '#05060a'; const p = .1 * L; c.fillRect(g.ox - p, g.oy - p, s.C * L + p * 2, s.R * L + p * 2); c.restore(); }
      c.drawImage(this.front, 0, 0);
      /* rayon de visée */
      if (this.hang.user && this.hang.a > .3 && !this.busy && !s.result && !this.prev) { const l = this.hang.lane, inf = (this.lanes || [])[l]; if (inf && !inf.why) { const D = s.dir === 'D' || s.dir === 'U', [x, y] = at(D ? l : 0, D ? 0 : l), q = D ? c.createLinearGradient(0, g.oy, 0, g.oy + s.R * L) : c.createLinearGradient(g.ox, 0, g.ox + s.C * L, 0); q.addColorStop(s.dir === 'D' || s.dir === 'R' ? 0 : 1, 'rgba(255,250,230,.26)'); q.addColorStop(s.dir === 'D' || s.dir === 'R' ? 1 : 0, 'rgba(255,250,230,.03)'); c.save(); c.globalAlpha = this.hang.a; c.fillStyle = q; if (D) c.fillRect(x - L / 2, g.oy - .2 * L, L, (s.R + .4) * L); else c.fillRect(g.ox - .2 * L, y - L / 2, (s.C + .4) * L, L); c.restore(); } }
      if (this.pts && !W) for (const { p, w } of this.pts) { const [x0, y0] = this.px(w[0]), [x1, y1] = this.px(w[w.length - 1]); c.save(); c.lineCap = 'round'; c.globalAlpha = .85; c.lineWidth = L * .15; c.strokeStyle = 'rgba(0,0,0,.45)'; c.beginPath(); c.moveTo(x0, y0); c.lineTo(x1, y1); c.stroke(); c.lineWidth = L * .08; c.strokeStyle = this.skins[p].col[0]; c.stroke(); c.lineWidth = L * .028; c.strokeStyle = '#fff'; c.stroke(); c.restore(); }
      if (this.flash) { c.save(); c.globalAlpha = Math.max(0, 1 - (T - this.flash) / .5) * .5; c.fillStyle = '#fff3cf'; c.fillRect(g.ox - .2 * L, g.oy - .2 * L, (s.C + .4) * L, (s.R + .4) * L); c.restore(); }
      /* files fermées */
      if (!s.result) for (const l of this.lanes || []) if (l.why && l.why !== 'full') { const D = s.dir === 'D' || s.dir === 'U', d0 = s.dir === 'D' ? -.62 : s.dir === 'U' ? s.R - .38 : s.dir === 'R' ? -.62 : s.C - .38, [x, y] = D ? at(l.lane, d0) : at(d0, l.lane); c.save(); c.globalAlpha = .30; c.fillStyle = '#000'; if (D) c.fillRect(x - L / 2, g.oy - .2 * L, L, (s.R + .4) * L); else c.fillRect(g.ox - .2 * L, y - L / 2, (s.C + .4) * L, L); c.restore(); if (l.why === 'lock') this.icon('verrou', x, y, L * .5, '#fff', 2); }
      /* cibles d'un pouvoir */
      if (this.targets) for (const q of this.targets) { const p = .5 + .5 * Math.sin(T * 5), col = '#ffe2a0'; let X, Y; if (q.lane != null) { [X, Y] = at(s.dir === 'D' || s.dir === 'U' ? q.lane : (s.dir === 'R' ? -.62 : s.C - .38), s.dir === 'D' ? -.55 : s.dir === 'U' ? s.R - .45 : q.lane); c.save(); c.lineWidth = L * .05; c.strokeStyle = col; c.globalAlpha = .6 + .4 * p; c.beginPath(); c.arc(X, Y, L * (.27 + .03 * p), 0, TAU); c.stroke(); c.restore(); this.icon(q.icon || 'verrou', X, Y, L * .34, col, 2.2); } else { [X, Y] = this.px(q.idx); c.save(); c.lineWidth = L * .06; c.strokeStyle = q.sel ? '#fff' : col; c.globalAlpha = q.sel ? 1 : .55 + .45 * p; c.beginPath(); c.arc(X, Y, L * (.43 + .02 * p), 0, TAU); c.stroke(); c.restore(); } }
      /* alignement gagnant : les jetons sortent devant la grille */
      if (W && W.order.length > 1 && s.result.why !== 'points' && el > .1) { const k = Math.min(1, (el - .1) / .45), [x0, y0] = this.px(W.order[0]), [x1, y1] = this.px(W.order[W.order.length - 1]); c.save(); c.globalCompositeOperation = 'lighter'; c.lineCap = 'round'; for (const [w, a] of [[1.05, .10], [.62, .14]]) { c.strokeStyle = `rgba(255,232,170,${a * (1 + .25 * Math.sin(T * 4))})`; c.lineWidth = L * w; c.beginPath(); c.moveTo(x0, y0); c.lineTo(x0 + (x1 - x0) * k, y0 + (y1 - y0) * k); c.stroke(); } if (k < 1) { const hx = x0 + (x1 - x0) * k, hy = y0 + (y1 - y0) * k, h = c.createRadialGradient(hx, hy, 0, hx, hy, L * .8); h.addColorStop(0, 'rgba(255,255,255,.95)'); h.addColorStop(.3, 'rgba(255,236,180,.5)'); h.addColorStop(1, 'rgba(255,220,140,0)'); c.fillStyle = h; c.beginPath(); c.arc(hx, hy, L * .8, 0, TAU); c.fill(); } c.restore(); }
      popped.sort((a, b) => W.order.indexOf(a[1]) - W.order.indexOf(b[1])).forEach(([t, i], k) => { const u = Math.max(0, Math.min(1, (el - k * .09) / .5)), sp = u <= 0 ? 0 : 1 - Math.pow(2, -9 * u) * Math.cos(u * 9.5), calmW = this.opt.calm, fade = Math.max(0, Math.min(1, (3.7 - el) / .8)), ola = calmW || el > 3.7 || el < .9 ? 0 : fade * Math.pow(Math.max(0, Math.sin((el - .9) * 4.6 - k * .62)), 3), breathe = .06 * ola, [x, y0] = at(t.x, t.y), y = y0 - L * .20 * ola, z = 1 + (.17 + breathe) * sp; if (sp > .01) { c.save(); c.shadowColor = 'rgba(0,0,0,.55)'; c.shadowBlur = L * .22 * sp; c.shadowOffsetY = L * .12 * sp; c.fillStyle = 'rgba(0,0,0,.4)'; c.beginPath(); c.arc(x, y, L * R0 * .93, 0, TAU); if (!['bulle', 'fantome'].includes(t.sk.mat)) c.fill(); c.restore(); } const age = el - k * .09; if (!calmW && age > 0 && age < .75) { const q = age / .75; c.save(); c.globalCompositeOperation = 'lighter'; c.globalAlpha = (1 - q) * (1 - q) * .8; c.lineWidth = L * .13 * (1 - q) + 1; c.strokeStyle = t.sk.col[0]; c.beginPath(); c.arc(x, y, L * (.44 + .85 * (1 - (1 - q) * (1 - q))), 0, TAU); c.stroke(); c.lineWidth *= .35; c.strokeStyle = '#fff'; c.stroke(); c.restore(); } t.a = 1; this.token(t, x, y - L * .03 * sp, z); if (sp > .5) { c.save(); c.globalAlpha = .75; c.lineWidth = L * .035; c.strokeStyle = '#fff'; c.beginPath(); c.arc(x, y - L * .03 * sp, L * R0 * z * 1.03, 0, TAU); c.stroke(); c.restore(); } });
      if (this.hang.a > 0 && !this.busy) this.drawHang(at);
      for (const t of this.tok.values()) if (t.held) { const [x, y] = at(t.x, t.y); this.string(x, y, this.st.dir, L, t.lean || 0, 1); this.token(t, x, y, .96); }
      if (this.rope) { const k = (T - this.rope.t) / .30, [x, y] = at(this.rope.x, this.rope.y); if (k < 1) this.string(x, y, this.rope.dir, L, .16 * Math.sin(k * 22) * (1 - k), 1 - k, k * L * 1.2); }
      for (const p of this.parts) { const [x, y] = at(p.x, p.y), k = 1 - p.t / p.l, r = p.r * L; c.globalAlpha = Math.min(1, k * 1.8) * (p.k === 'mist' ? .3 : p.k === 'dust' ? .6 : 1); c.fillStyle = c.strokeStyle = p.c; c.beginPath(); if (p.k === 'spark' || p.k === 'bolt') { c.lineWidth = r; c.lineCap = 'round'; c.moveTo(x, y); c.lineTo(x - p.vx * L * .045, y - p.vy * L * .045); c.stroke(); } else if (p.k === 'pixel') c.fillRect(x - r / 2, y - r / 2, r, r); else if (p.k === 'confetti' || p.k === 'shard') { c.save(); c.translate(x, y); c.rotate(p.a); c.fillRect(-r, -r * .4, r * 2, r * .8); c.restore(); } else if (p.k === 'glint' || p.k === 'star') { const q = r * (1.2 + k); c.moveTo(x, y - q); c.quadraticCurveTo(x, y, x + q, y); c.quadraticCurveTo(x, y, x, y + q); c.quadraticCurveTo(x, y, x - q, y); c.quadraticCurveTo(x, y, x, y - q); c.fill(); } else if (p.k === 'flake') { c.lineWidth = Math.max(1, r * .22); c.lineCap = 'round'; for (let q = 0; q < 3; q++) { const A = p.a + q * Math.PI / 3; c.moveTo(x - Math.cos(A) * r, y - Math.sin(A) * r); c.lineTo(x + Math.cos(A) * r, y + Math.sin(A) * r); } c.stroke(); } else if (p.k === 'bubble') { c.lineWidth = L * .018; c.arc(x, y, r, 0, TAU); c.stroke(); } else { c.arc(x, y, r * (p.k === 'mist' ? 2.2 - k : .4 + .6 * k), 0, TAU); c.fill(); } } c.globalAlpha = 1;
    }
    string(x, y, dir, L, lean, al, up) { const c = this.c, ang = { D: 0, U: Math.PI, R: -Math.PI / 2, L: Math.PI / 2 }[dir]; c.save(); c.translate(x, y); c.rotate(ang); c.translate(0, -(up || 0)); c.globalAlpha = al; for (const [w, col, o] of [[.036, 'rgba(0,0,0,.35)', .02], [.024, '#f3e6c8', 0]]) { c.strokeStyle = col; c.lineWidth = L * w; c.beginPath(); c.moveTo(L * o + lean * L * 2.2, -L * 3); c.quadraticCurveTo(L * o + lean * L * .7, -L * 1.2, L * o, -L * R0 * .9); c.stroke(); } c.restore(); }
    drawHang(at) {
      const c = this.c, g = this.geo, s = this.st, L = g.cell, H = this.hang, d = s.dir, relic = this.relic, sk = relic ? this.skins[3] : this.skins[s.turn], info = (this.lanes || [])[H.lane], bad = info && info.why, k = ease(H.a);
      const ang = { D: 0, U: Math.PI, R: -Math.PI / 2, L: Math.PI / 2 }[d], [hx, hy] = this.hangAt(d, H.x), [X, Y] = at(hx, hy), len = L * 1.0, bob = this.opt.calm ? 0 : .025 * L * Math.sin(this.time * 2.3), fall = H.a < 1 ? 1 - Math.pow(2, -8 * H.a) * Math.cos(H.a * 8) : 1; c.save(); c.translate(X, Y); c.rotate(ang); c.translate(0, -len - L * 1.5 * (1 - fall) + bob); c.rotate(H.th * (d === 'D' || d === 'L' ? 1 : -1) - (this.lean || 0)); c.globalAlpha = Math.min(1, H.a * 2.5) * (bad ? .4 : 1);
      c.strokeStyle = 'rgba(0,0,0,.35)'; c.lineWidth = L * .036; c.beginPath(); c.moveTo(L * .02, -L * 2); c.lineTo(L * .02, len - L * R0 * .9); c.stroke(); c.strokeStyle = '#f3e6c8'; c.lineWidth = L * .024; c.beginPath(); c.moveTo(0, -L * 2); c.lineTo(0, len - L * R0 * .9); c.stroke(); c.translate(0, len); c.rotate(-ang); this.token({ sk, o: relic ? 3 : s.turn, a: Math.min(1, H.a * 2.5) * (bad ? .4 : 1), ash: 0 }, 0, 0, 1.02); c.restore(); if (!this.opt.calm) this.dirty = true;
      if (H.user && info && !bad && info.at >= 0 && this.opt.ghost !== false) { const [x, y] = this.px(info.at); c.save(); c.globalAlpha = k * (.30 + .08 * Math.sin(this.time * 4)); c.lineWidth = L * .035; c.strokeStyle = '#fff'; c.setLineDash([L * .10, L * .09]); c.beginPath(); c.arc(x, y, L * .34, 0, TAU); c.stroke(); c.restore(); if (!this.opt.calm) this.dirty = true; }
    }
  }
  G.BoardView = BoardView;
})(globalThis.APLOMB = globalThis.APLOMB || {});
