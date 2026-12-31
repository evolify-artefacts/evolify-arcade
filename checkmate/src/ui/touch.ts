/* CHECKMATE — un toucher ne se perd pas. Dès que le doigt glisse d'une quinzaine de pixels, le navigateur n'envoie plus de « click » : on le rend au bouton,
   sauf si le doigt est parti ailleurs ou si la page a défilé. */
const SLIDE = 56, EDGE = 14;
export function keepTaps() {
  let q: { id: number; b: HTMLElement; x: number; y: number } | null = null, clicked: Element | null = null, given: Element | null = null, at = 0;
  const inside = (b: HTMLElement, x: number, y: number) => { const r = b.getBoundingClientRect(); return x > r.left - EDGE && x < r.right + EDGE && y > r.top - EDGE && y < r.bottom + EDGE; };
  /* les événements « touch » et non « pointer » : le navigateur annule ces derniers dès qu'il croit à un défilement, même quand rien ne défile */
  addEventListener('touchstart', e => { const t = e.changedTouches[0], b = e.touches.length === 1 ? (e.target as Element).closest?.<HTMLElement>('button,.go') : null; q = b ? { id: t.identifier, b, x: t.clientX, y: t.clientY } : null; clicked = given = null; }, { capture: true, passive: true });
  addEventListener('touchcancel', () => { q = null; }, true); addEventListener('scroll', () => { q = null; }, true);
  addEventListener('click', e => { const b = (e.target as Element).closest?.<HTMLElement>('button,.go') || null; if (e.isTrusted && b && b === given && performance.now() - at < 400) { e.stopPropagation(); e.preventDefault(); return; } if (e.isTrusted) clicked = b; }, true);
  addEventListener('touchend', e => {
    const p = q, t = e.changedTouches[0]; q = null; if (!p || p.id !== t.identifier || Math.hypot(t.clientX - p.x, t.clientY - p.y) > SLIDE || !inside(p.b, t.clientX, t.clientY)) return;
    setTimeout(() => { if (clicked === p.b || !p.b.isConnected || (p.b as HTMLButtonElement).disabled) return; given = p.b; at = performance.now(); p.b.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true })); }, 50);
  }, true);
}
