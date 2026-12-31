/* APLOMB — l'air du décor (poussière, neige, pétales, pluie…) et les confettis de victoire. Deux canvas légers, 30 images/s. */
(function (G) {
  'use strict';
  const TAU = Math.PI * 2, rnd = (a, b) => a + Math.random() * (b - a);
  /* n : nombre pour un écran de téléphone · v : vitesse · r : taille (px) */
  const KIND = {
    poussiere: { n: 26, vx: [-3, 7], vy: [-6, 3], r: [.8, 2.1], c: ['#fff3d0'], a: .55, tw: 1 }, neige: { n: 46, vx: [-9, 9], vy: [22, 52], r: [1.2, 3.4], c: ['#ffffff'], a: .85, sway: 14 }, petales: { n: 20, vx: [-22, -6], vy: [18, 40], r: [3.5, 6.5], c: ['#ffd3e2', '#f79bb9', '#ffeaf1'], a: .9, sway: 22, shape: 'petal' },
    lucioles: { n: 20, vx: [-9, 9], vy: [-8, 8], r: [1.4, 2.6], c: ['#f6ff9a', '#ffe27a'], a: .95, tw: 2.2, glow: 1 }, bulles: { n: 22, vx: [-4, 4], vy: [-34, -14], r: [1.8, 5], c: ['#d8f7ff'], a: .5, sway: 8, shape: 'ring' }, braises: { n: 30, vx: [-9, 14], vy: [-60, -22], r: [.9, 2.3], c: ['#ff9a3d', '#ffd36a', '#ff5a1f'], a: .95, sway: 12, tw: 4, glow: 1 },
    pluie: { n: 60, vx: [-30, -18], vy: [520, 760], r: [8, 17], c: ['#cfe3f2'], a: .30, shape: 'streak' }, etoiles: { n: 22, vx: [-.4, .4], vy: [-.4, .4], r: [.8, 1.9], c: ['#ffffff', '#cfe0ff'], a: .95, tw: 1.7, glow: 1 }, brume: { n: 7, vx: [4, 13], vy: [-1, 1], r: [70, 150], c: ['#ffffff'], a: .085, shape: 'puff' }, sable: { n: 24, vx: [26, 70], vy: [-6, 6], r: [.7, 1.7], c: ['#fff0d0'], a: .5 }, confettis: { n: 14, vx: [-6, 6], vy: [8, 20], r: [2.5, 4.5], c: ['#ff8fa3', '#ffd166', '#8ecae6', '#b79ae0'], a: .7, sway: 14, shape: 'rect' },
  };
  let cv, c, W = 0, H = 0, kind = '', P = [], last = 0, calm = false, fx, f, C = [], fl = 0;
  const seed = (k, anew) => ({ x: rnd(-20, W + 20), y: anew ? (k.vy[0] + k.vy[1] > 0 ? -20 : H + 20) : rnd(0, H), vx: rnd(...k.vx), vy: rnd(...k.vy), r: rnd(...k.r), c: k.c[Math.random() * k.c.length | 0], p: rnd(0, TAU), s: rnd(.6, 1.4), a: rnd(0, TAU), w: rnd(-2, 2) });
  function size() { const w = innerWidth, h = innerHeight; if (w === W && h === H) return; W = w; H = h; for (const x of [cv, fx]) { x.width = w; x.height = h; } fill(); }
  function fill() { const k = KIND[kind]; P = k ? Array.from({ length: Math.round(k.n * Math.min(2.4, Math.max(1, W * H / 300000))) }, () => seed(k)) : []; if (c) c.clearRect(0, 0, W, H); }
  function draw(n) {
    requestAnimationFrame(draw); if (document.hidden) { last = n; return; }
    if (C.length || fl) party(n); if (n - last < 32) return; const dt = Math.min(.06, (n - last) / 1000); last = n; const k = KIND[kind]; if (!k || calm) return; const t = n / 1000; c.clearRect(0, 0, W, H);
    for (let i = 0; i < P.length; i++) {
      const p = P[i]; p.x += (p.vx + (k.sway ? Math.sin(t * p.s + p.p) * k.sway : 0)) * dt; p.y += p.vy * dt; p.a += p.w * dt; const m = k.shape === 'puff' ? p.r : 24; if (p.y > H + m || p.y < -m || p.x < -m - 20 || p.x > W + m + 20) { if (k.shape === 'puff' || Math.abs(p.vx) > Math.abs(p.vy)) { p.x = p.vx > 0 ? -m : W + m; p.y = rnd(0, H); } else { P[i] = seed(k, true); continue; } }
      const al = k.a * (k.tw ? .25 + .75 * Math.pow(.5 + .5 * Math.sin(t * k.tw * p.s + p.p), 2) : 1); c.globalAlpha = al; c.fillStyle = c.strokeStyle = p.c;
      if (k.shape === 'streak') { c.lineWidth = 1.1; c.beginPath(); c.moveTo(p.x, p.y); c.lineTo(p.x - p.vx * .022, p.y - p.r); c.stroke(); } else if (k.shape === 'ring') { c.lineWidth = 1; c.beginPath(); c.arc(p.x, p.y, p.r, 0, TAU); c.stroke(); c.globalAlpha = al * .9; c.beginPath(); c.arc(p.x - p.r * .35, p.y - p.r * .35, p.r * .2, 0, TAU); c.fill(); }
      else if (k.shape === 'petal' || k.shape === 'rect') { c.save(); c.translate(p.x, p.y); c.rotate(p.a); c.scale(1, .35 + .65 * Math.abs(Math.cos(p.a * 1.3))); if (k.shape === 'rect') c.fillRect(-p.r, -p.r * .55, p.r * 2, p.r * 1.1); else { c.beginPath(); c.moveTo(-p.r, 0); c.quadraticCurveTo(0, -p.r * .95, p.r, 0); c.quadraticCurveTo(0, p.r * .95, -p.r, 0); c.fill(); } c.restore(); }
      else if (k.shape === 'puff') { const g = c.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.r); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g; c.save(); c.translate(p.x, p.y); c.scale(1, .5); c.translate(-p.x, -p.y); c.beginPath(); c.arc(p.x, p.y, p.r, 0, TAU); c.fill(); c.restore(); }
      else { if (k.glow) { c.globalAlpha = al * .22; c.beginPath(); c.arc(p.x, p.y, p.r * 3.2, 0, TAU); c.fill(); c.globalAlpha = al; } c.beginPath(); c.arc(p.x, p.y, p.r, 0, TAU); c.fill(); }
    } c.globalAlpha = 1;
  }
  /* 7 ruban · 8 étincelle de feu d'artifice · 9 jeton qui rebondit */
  function special(p, dt) {
    f.save();
    if (p.k === 9) {
      p.vy += 1500 * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.a += p.vx * dt / p.r; const g = H - p.r * .8; if (p.y > g && p.vy > 0) { p.y = g; p.vy *= -.46; p.vx *= .8; }
      f.globalAlpha = Math.min(1, (p.l - p.t) * 2.5); f.translate(p.x, p.y); f.rotate(p.a); f.drawImage(p.img, -p.r * 1.2, -p.r * 1.2, p.r * 2.4, p.r * 2.4);
    } else if (p.k === 8) {
      const q = Math.exp(-2.1 * dt), ox = p.x, oy = p.y; p.vx *= q; p.vy = p.vy * q + 150 * dt; p.x += p.vx * dt; p.y += p.vy * dt; const k = 1 - p.t / p.l; f.globalAlpha = Math.max(0, k) * (k < .45 ? .55 + .45 * Math.sin(p.t * 40 + p.p) : 1); f.lineCap = 'round'; f.lineWidth = p.r * (.4 + k); f.strokeStyle = p.c; f.beginPath(); f.moveTo(ox - p.vx * .055, oy - p.vy * .055); f.lineTo(p.x, p.y); f.stroke(); f.fillStyle = '#fff'; f.beginPath(); f.arc(p.x, p.y, p.r * .55 * k, 0, TAU); f.fill();
    } else {
      p.vy += (150 - p.vy) * dt * 1.6; p.y += p.vy * dt; p.x += (p.vx + Math.sin(p.t * 2.2 + p.p) * 30) * dt; p.vx *= 1 - 1.2 * dt; f.globalAlpha = Math.min(1, (p.l - p.t) * 2); f.translate(p.x, p.y); f.rotate(p.a * .25); f.lineCap = 'round';
      for (let i = 0; i < 13; i++) { const X = j => Math.sin(j * .75 + p.t * 6 + p.p) * p.r * 1.7, Y = j => -j * p.r * 1.05; f.strokeStyle = p.c; f.lineWidth = p.r * (.55 + .45 * Math.abs(Math.cos(i * .75 + p.t * 6 + p.p))); f.beginPath(); f.moveTo(X(i), Y(i)); f.lineTo(X(i + 1), Y(i + 1)); f.stroke(); }
    }
    f.restore();
  }
  let pl = 0; function party(n) { const dt = Math.min(.04, (n - (pl || n)) / 1000); pl = n; f.clearRect(0, 0, W, H); if (!C.length) { fl = 0; pl = 0; return; } for (const p of C) { p.t += dt; if (p.t < 0 || p.t >= p.l) continue; if (p.k > 6) { special(p, dt); continue; } p.vy += 520 * dt; p.vx *= 1 - 1.5 * dt; p.vy *= 1 - 1.15 * dt; p.x += (p.vx + Math.sin(p.t * 5 + p.p) * 26) * dt; p.y += p.vy * dt; p.a += p.w * dt; f.save(); f.globalAlpha = Math.min(1, (p.l - p.t) * 2.2); f.translate(p.x, p.y); f.rotate(p.a); f.scale(1, Math.cos(p.t * p.s * 7)); f.fillStyle = p.c; if (p.k === 0) f.fillRect(-p.r, -p.r * .6, p.r * 2, p.r * 1.2); else if (p.k === 1) { f.beginPath(); f.arc(0, 0, p.r * .8, 0, TAU); f.fill(); } else { f.beginPath(); for (let i = 0; i < 10; i++) { const A = i * Math.PI / 5, R = i % 2 ? p.r * .5 : p.r * 1.2; f[i ? 'lineTo' : 'moveTo'](Math.sin(A) * R, -Math.cos(A) * R); } f.fill(); } f.restore(); } C = C.filter(p => p.t < p.l && (p.k === 9 || p.y < H + 30)); fl = 1; }
  G.ambient = {
    init() { cv = document.getElementById('amb'); fx = document.getElementById('fx'); if (!cv || !fx) return; c = cv.getContext('2d'); f = fx.getContext('2d'); size(); addEventListener('resize', size); requestAnimationFrame(draw); },
    set(k, cl) { calm = cl; if (!cv) return; if (k !== kind) { kind = k; fill(); } if (cl) c.clearRect(0, 0, W, H); },
    WINS: [['confettis', 'Confettis'], ['jetons', 'Pluie de jetons'], ['feux', 'Feu d’artifice'], ['rubans', 'Rubans'], ['sobre', 'Sobre']],
    stop() { C = []; },
    party(cols, big, kind, skin) {
      if (calm || !fx || kind === 'sobre') return; const col = () => cols[Math.random() * cols.length | 0], base = { a: rnd(0, TAU), w: 0, s: 1 };
      if (kind === 'jetons') { const s = 128, img = document.createElement('canvas'); img.width = img.height = s; G.gl.skin(G.skins.get(skin), img.getContext('2d'), s, 2.2); for (let i = 0; i < (big ? 46 : 28); i++) C.push({ ...base, k: 9, img, x: rnd(0, W), y: rnd(-H * .5, -40), vx: rnd(-110, 110), vy: rnd(0, 200), r: rnd(15, 27), a: rnd(0, TAU), l: 3.4, t: -rnd(0, .7) }); return; }
      if (kind === 'feux') { for (let j = 0; j < (big ? 10 : 6); j++) { const x = rnd(W * .12, W * .88), y = rnd(H * .12, H * .5), d = j * .24, c1 = col(), c2 = col(), v0 = rnd(230, 380); for (let i = 0; i < 46; i++) { const A = TAU * i / 46 + rnd(-.05, .05), v = v0 * (i % 2 ? 1 : .62) * rnd(.9, 1.1); C.push({ ...base, k: 8, x, y, vx: Math.cos(A) * v, vy: Math.sin(A) * v, r: rnd(2, 3.4), c: i % 2 ? c1 : c2, p: rnd(0, TAU), l: rnd(1, 1.6), t: -d }); } } return; }
      if (kind === 'rubans') { for (let i = 0; i < (big ? 34 : 20); i++) C.push({ ...base, k: 7, x: rnd(0, W), y: rnd(-60, 0), vx: rnd(-60, 60), vy: rnd(200, 620), r: rnd(5, 8), c: col(), a: rnd(-1.4, 1.4), p: rnd(0, TAU), l: rnd(3, 4.4), t: -rnd(0, .6) }); return; }
      const add = (x, y, a, n) => { for (let i = 0; i < n; i++) { const A = a + rnd(-.42, .42), v = rnd(420, 980) * Math.min(1.25, H / 700); C.push({ x, y, vx: Math.cos(A) * v, vy: Math.sin(A) * v, r: rnd(3.5, 7), c: cols[Math.random() * cols.length | 0], a: rnd(0, TAU), w: rnd(-7, 7), p: rnd(0, TAU), s: rnd(.6, 1.3), l: rnd(1.9, 3.3), t: 0, k: Math.random() * 3 | 0 }); } }; add(-10, H * .72, -1.05, big ? 70 : 38); add(W + 10, H * .72, -Math.PI + 1.05, big ? 70 : 38); if (big) setTimeout(() => { for (let i = 0; i < 70; i++) C.push({ x: rnd(0, W), y: rnd(-80, -10), vx: 0, vy: rnd(20, 160), r: rnd(3.5, 7), c: cols[Math.random() * cols.length | 0], a: 0, w: rnd(-7, 7), p: rnd(0, TAU), s: rnd(.6, 1.3), l: 3.6, t: 0, k: Math.random() * 3 | 0 }); }, 420); },
  };
})(globalThis.APLOMB = globalThis.APLOMB || {});
