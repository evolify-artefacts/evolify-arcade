/* APLOMB — briques d'interface partagées (React + htm, sans compilation) */
(function (G) {
  'use strict';
  const html = window.htm.bind(React.createElement), { useState, useEffect, useRef, useReducer, useLayoutEffect } = React, { store } = G;
  const useTick = () => useReducer(x => x + 1, 0)[1];
  const useStore = () => { const f = useTick(); useEffect(() => store.sub(f), []); return store.d; };
  const Icon = ({ n, s }) => html`<svg class="i" viewBox="0 0 24 24" aria-hidden="true" style=${s ? { width: s, height: s } : null}><path d=${G.icons[n]} /></svg>`;
  const tap = f => e => { G.sound.unlock(); G.sound.tap(); G.haptics.tap(6); f && f(e); };

  /* un doigt qui glisse un peu sur un bouton compte quand même : le navigateur annule ce clic, on le rend */
  (() => {
    let p = null, ghost = null, gt = 0; const at = (x, y, b) => { const e = document.elementFromPoint(x, y); return e && b.contains(e); };
    addEventListener('pointerdown', e => { const b = e.pointerType !== 'mouse' && e.target.closest && e.target.closest('button'); p = b ? { b, id: e.pointerId, x: e.clientX, y: e.clientY, t: e.timeStamp } : null; }, true);
    addEventListener('pointercancel', () => { p = null; }, true);
    addEventListener('click', e => { if (!e.isTrusted) return; if (ghost && ghost.contains(e.target) && performance.now() - gt < 450) { ghost = null; e.stopPropagation(); e.preventDefault(); return; } if (p && p.b.contains(e.target)) p.done = true; }, true);
    addEventListener('pointerup', e => { const q = p; if (!q || q.id !== e.pointerId) return; const d = Math.hypot(e.clientX - q.x, e.clientY - q.y); if (d < 6 || d > 56 || e.timeStamp - q.t > 900 || !at(e.clientX, e.clientY, q.b)) return; setTimeout(() => { if (q.done || q.b.disabled || !q.b.isConnected) return; ghost = q.b; gt = performance.now(); q.b.click(); }, 80); }, true);
  })();

  /* jetons animés hors de la grille : une seule horloge, seulement ceux visibles */
  const live = new Set(); let lt = 0; (function run(n) { requestAnimationFrame(run); if (n - lt < 50 || document.hidden || !live.size) return; lt = n; for (const o of live) if (o.on) G.gl.skin(o.sk, o.x, o.px, n / 1000); })(0);
  const io = 'IntersectionObserver' in window ? new IntersectionObserver(es => es.forEach(e => { if (e.target._o) e.target._o.on = e.isIntersecting; })) : null;
  /* les shaders se compilent par petits lots pour ne jamais figer l'écran */
  const todo = []; let going = false; const pump = () => { const t = performance.now(); while (todo.length && performance.now() - t < 7) todo.shift()(); if (todo.length) requestAnimationFrame(pump); else going = false; };
  const later = f => { let off = false; todo.push(() => { if (!off) f(); }); if (!going) { going = true; requestAnimationFrame(pump); } return () => { off = true; }; };
  function Tok({ id, size, still }) {
    const r = useRef(); useEffect(() => { const c = r.current, sk = G.skins.get(id), px = Math.round(size * Math.min(2.5, window.devicePixelRatio || 1)); c.width = c.height = px; const x = c.getContext('2d'), stop = later(() => G.gl.skin(sk, x, px, 2.2)); if (still || !sk.anim || store.d.set.calm) return stop; const o = c._o = { sk, x, px, on: !io }; live.add(o); io && io.observe(c); return () => { stop(); live.delete(o); io && io.unobserve(c); }; }, [id, size, still]);
    return html`<canvas ref=${r} class="tok" style=${{ width: size, height: size }} aria-hidden="true" />`;
  }
  const Ava = ({ i, s }) => html`<svg class="ava" viewBox="0 0 100 100" width=${s || 40} height=${s || 40} aria-hidden="true" dangerouslySetInnerHTML=${{ __html: G.avatars.svg(i) }} />`;
  const Slider = ({ k, v, on, id }) => { const st = k.step || 1; return html`<label class="kn"><span>${k.l}</span><output>${v}${k.u ? ' ' + k.u : ''}</output><input id=${'k-' + id} type="range" min=${k.min} max=${k.max} step=${st} value=${v} style=${{ '--v': (v - k.min) / (k.max - k.min) * 100 + '%' }} onInput=${e => { G.sound.tick(); on(+e.target.value); }} /></label>`; };
  const Switch = ({ l, v, on, d }) => html`<button class="sw" role="switch" aria-checked=${!!v} onClick=${tap(() => on(!v))}><span>${l}${d ? html`<span class="soft sm" style=${{ display: 'block', fontWeight: 500 }}>${d}</span>` : null}</span><i /></button>`;
  const Seg = ({ o, v, on, l }) => html`<div class="seg" role="group" aria-label=${l}>${o.map(([k, n]) => html`<button key=${k} aria-pressed=${k === v} class=${k === v ? 'on' : ''} onClick=${tap(() => on(k))}>${n}</button>`)}</div>`;
  const Head = ({ t, back, children }) => html`<header class="head"><button class="ib glass" aria-label="Retour" onClick=${tap(back)}><${Icon} n="back" /></button><h2>${t}</h2><span class="sp" />${children}</header>`;
  function Sheet({ close, title, children }) { const r = useRef(); useEffect(() => { const p = document.activeElement; r.current && r.current.focus(); const k = e => e.key === 'Escape' && close(); addEventListener('keydown', k); return () => { removeEventListener('keydown', k); p && p.focus && p.focus(); }; }, []); return html`<div class="veil" onClick=${e => e.target === e.currentTarget && close()}><div class="sheet glass" role="dialog" aria-modal="true" aria-label=${title} tabIndex="-1" ref=${r} style=${{ outline: 'none' }}><div class="row"><h2 class="sp">${title}</h2><button class="ib" aria-label="Fermer" onClick=${tap(close)}><${Icon} n="close" /></button></div>${children}</div></div>`; }

  /* vignettes de modes : a, b joueurs · r relique · # bloc · * bonus · c cendre · o case vide */
  const ART = { classique: ['ooooo', 'oobao', 'oabbo', 'abaab'], conquete: ['ooooo', '*ooo*', 'obabo', 'aabba'], relique: ['ooooo', 'ooboo', 'oraro', 'abbar'], architecture: ['ooooo', 'o#o#o', 'ooboo', 'aabab'], gravite: ['oooab', 'ooobb', 'ooaab', 'ooobа'], memoire: ['ooooo', 'ooaoo', 'occbo', 'ccccc'], erosion: ['ooooo', 'oobao', 'xabbo', 'xxbaa'], balance: ['ooooo', 'ooooa', 'ooaba', 'oobab'], tandem: ['ooooo', 'oaaoo', 'obbao', 'abbab'], blitz: ['ooaoo', 'oobao', 'oabbo', 'abaab'], misere: ['ooooo', 'oaboo', 'obaao', 'babba'], tiroir: ['ooooo', 'oobao', 'oabbo', 'abxab'], maree: ['ooooo', 'oobao', 'oabbo', 'wwwww'], moisson: ['oobbb', 'aaaab', 'abbao', 'babab'], carre: ['ooooo', 'ooboo', 'oaabo', 'baabo'], labo: ['*ooo*', 'oo#oo', 'orbao', 'abcab'] };
  function Art({ id }) {
    const rows = ART[id] || ART.labo, A = '#d8323a', B = '#f2e7cf'; const dots = []; rows.forEach((r, y) => [...r].forEach((ch, x) => { const cx = 11 + x * 18.5, cy = 11 + y * 16.5; if (ch === '#') dots.push(html`<rect key=${x + '.' + y} x=${cx - 7} y=${cy - 7} width="14" height="14" rx="3" fill="currentColor" opacity=".55" />`); else { const f = { a: A, b: B, 'а': A, r: '#e0b04c', c: '#8f8e8b', w: '#6cc3e6' }[ch]; dots.push(html`<circle key=${x + '.' + y} cx=${cx} cy=${cy} r=${f ? 7.2 : 6.6} fill=${f || 'rgba(0,0,0,.28)'} stroke=${ch === 'x' ? A : ch === '*' ? '#ffd27a' : 'none'} stroke-width="1.8" stroke-dasharray=${ch === 'x' ? '2.4 2.6' : null} />`); if (f) dots.push(html`<circle key=${'i' + x + '.' + y} cx=${cx} cy=${cy} r="4.6" fill="none" stroke="rgba(0,0,0,.18)" stroke-width="1.2" />`); if (ch === '*') dots.push(html`<circle key=${'s' + x + '.' + y} cx=${cx} cy=${cy} r="2.2" fill="#ffd27a" />`); } }));
    const over = { tiroir: html`<path d="M48 66v7m-5-4l5 5l5-5" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" />`, moisson: html`<path d="M11 27.500H66.500M48 11H85" stroke="#ffd27a" stroke-width="3.200" stroke-linecap="round" />`, carre: html`<rect x="20" y="35" width="37" height="34" rx="7" fill="none" stroke="#ffd27a" stroke-width="3" />`, gravite: html`<path d="M12 60h26m-8-7l9 7l-9 7" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" />`, blitz: html`<g fill="none" stroke="currentColor" stroke-width="2.600" stroke-linecap="round"><circle cx="85" cy="13" r="9" /><path d="M85 8.500V13l3.500 2" /></g>`, misere: html`<path d="M14 62L62 12" stroke="currentColor" stroke-width="3.500" stroke-linecap="round" />` }[id];
    return html`<svg class="art" viewBox="0 0 96 74" aria-hidden="true"><g transform=${id === 'balance' ? 'rotate(7 48 40) translate(0 2) scale(.96)' : null}><rect x="1" y="1" width="94" height="${72 - 1}" rx="10" fill="rgba(0,0,0,.18)" />${dots}</g>${over}</svg>`;
  }
  G.ui = { html, later, useTick, useStore, Icon, tap, Tok, Ava, Slider, Switch, Seg, Head, Sheet, Art, useState, useEffect, useRef, useLayoutEffect };
})(globalThis.APLOMB = globalThis.APLOMB || {});
