/* LABYRINTH — un doigt qui glisse un peu sur un bouton l'a quand même touché. Sur écran tactile, le navigateur annule ce clic (il croit à un défilement) : on le rend, sauf si la page a vraiment défilé. */
export function tolerant() {
  let d: { b: HTMLButtonElement; x: number; y: number } | null = null, seen: Element | null = null, made: Element | null = null, at = 0;
  const btn = (n: EventTarget | null) => n instanceof Element ? n.closest('button') : null, o = { capture: true, passive: true };
  addEventListener('touchstart', e => { const b = e.touches.length === 1 ? btn(e.target) : null, t = e.touches[0]; d = b && { b, x: t.clientX, y: t.clientY }; seen = null; }, o);
  addEventListener('touchcancel', () => { d = null; }, o); addEventListener('scroll', () => { d = null; }, o);
  addEventListener('click', e => { const b = btn(e.target); if (e.isTrusted && b && b === made && performance.now() - at < 500) { e.stopImmediatePropagation(); e.preventDefault(); return; } seen = b; }, true);
  addEventListener('touchend', e => { const q = d, t = e.changedTouches[0]; d = null; if (!q || !t) return; const m = Math.hypot(t.clientX - q.x, t.clientY - q.y); if (m < 3 || m > 30 || btn(document.elementFromPoint(t.clientX, t.clientY)) !== q.b) return; setTimeout(() => { if (seen === q.b || !q.b.isConnected || q.b.disabled) return; made = q.b; at = performance.now(); q.b.click(); }, 60); }, o);
  /* Safari zoome la page entière quand on pince : ici, le pincement est pour le plateau */
  addEventListener('gesturestart', e => e.preventDefault(), { passive: false });
}
