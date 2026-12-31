/* APLOMB — un seul contexte WebGL pour tout peindre (jetons, grilles, décors). Résultat copié dans des canvas 2D.
   Sans WebGL, un rendu 2D plus simple prend le relais. */
(function (G) {
  'use strict';
  let cv, gl, buf, dead = false; const progs = {};
  const VS = 'attribute vec2 q;varying vec2 v;uniform vec2 sc;void main(){v=q*sc;gl_Position=vec4(q,0.,1.);}';
  function init() {
    if (gl || dead) return gl; cv = document.createElement('canvas');
    try { gl = cv.getContext('webgl', { alpha: true, premultipliedAlpha: true, antialias: false, powerPreference: 'low-power' }); } catch (e) { }
    if (!gl) { dead = true; return null; }
    cv.addEventListener('webglcontextlost', e => { e.preventDefault(); for (const k in progs) delete progs[k]; gl = null; });
    buf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, buf); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); return gl;
  }
  function prog(key, fs) {
    if (key in progs) return progs[key]; const mk = (ty, src) => { const s = gl.createShader(ty); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS) && !gl.isContextLost()) { console.error('shader ' + key + ' : ' + gl.getShaderInfoLog(s)); (G.shaderErrors = G.shaderErrors || []).push(key); return null; } return s; };
    const a = mk(gl.VERTEX_SHADER, VS), b = mk(gl.FRAGMENT_SHADER, fs); if (!a || !b) return (progs[key] = null);
    const p = gl.createProgram(); gl.attachShader(p, a); gl.attachShader(p, b); gl.bindAttribLocation(p, 0, 'q'); gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) return (progs[key] = null);
    const u = {}; for (const n of ['t', 'px', 'sc', 'dim', 'c1', 'sz']) u[n] = gl.getUniformLocation(p, n); return (progs[key] = { p, u });
  }
  /* rend un shader en w×h et le pose sur ctx à (x,y) */
  function paint(key, fs, w, h, set, ctx, x, y, dw, dh) {
    if (!init() || gl.isContextLost()) return false; w = Math.max(1, Math.round(w)); h = Math.max(1, Math.round(h)); const P = prog(key, fs); if (!P) return false;
    if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; } gl.viewport(0, 0, w, h); gl.useProgram(P.p); gl.enableVertexAttribArray(0); gl.bindBuffer(gl.ARRAY_BUFFER, buf); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0); set(gl, P.u); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); gl.drawArrays(gl.TRIANGLES, 0, 3); ctx.drawImage(cv, x, y, dw == null ? w : dw, dh == null ? h : dh); return true;
  }
  const PAD = 1.12;                              // marge autour du disque dans l'image
  const TAIL = '\nvoid main(){vec2 p=v;float r=length(p);vec4 c=skin(p,r,atan(p.y,p.x));c.a=clamp(c.a,0.,1.);gl_FragColor=vec4(clamp(c.rgb,0.,1.)*c.a,c.a);}';
  function skin(sk, ctx, size, time) {
    ctx.clearRect(0, 0, size, size);
    const ok = paint('s:' + sk.id, G.skins.LIB + sk.glsl + TAIL, size, size, (g, u) => { g.uniform1f(u.t, time || 0); g.uniform1f(u.px, 2 * PAD / size); g.uniform2f(u.sc, PAD, PAD); }, ctx, 0, 0);
    if (!ok) { const c = size / 2, R = c / PAD, a = ctx.createRadialGradient(c - R * .35, c - R * .4, R * .1, c, c, R); a.addColorStop(0, sk.col[1]); a.addColorStop(.35, sk.col[0]); a.addColorStop(1, sk.col[0]); ctx.fillStyle = a; ctx.beginPath(); ctx.arc(c, c, R, 0, 7); ctx.fill(); ctx.strokeStyle = 'rgba(0,0,0,.25)'; ctx.lineWidth = R * .06; ctx.beginPath(); ctx.arc(c, c, R * .72, 0, 7); ctx.stroke(); }
  }
  G.gl = { paint, skin, PAD, ok: () => !!init() };
})(globalThis.APLOMB = globalThis.APLOMB || {});
