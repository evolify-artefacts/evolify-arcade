/* MOTS D'ESPIONS — le doigt a droit à l'erreur. Sur un téléphone, un toucher qui glisse un peu n'est plus un clic pour le navigateur : ici, il compte quand même.
   Si le geste part d'un bouton et finit dessus ou tout près, le bouton répond. Un vrai défilement annule le geste ; un défilement annoncé par le navigateur mais qui n'a rien fait bouger, non : la fin du toucher est alors relue avec touchend. */
const PRES = 34, BORD = 16;
export function tolerant(root: Document = document) {
  let el: HTMLElement | null = null, id = -1, x0 = 0, y0 = 0, seen = false, done: HTMLElement | null = null, until = 0, coupe = false, sc: Element | null = null, s0 = 0, s1 = 0;
  const btn = (t: EventTarget | null) => (t as Element | null)?.closest?.<HTMLElement>('button,[data-doigt]') || null, off = () => { el = null; id = -1; coupe = false; };
  const fin = (x: number, y: number) => {
    const b = el; if (!b) return; off(); const r = b.getBoundingClientRect(), d = Math.hypot(x - x0, y - y0), dans = x > r.left - BORD && x < r.right + BORD && y > r.top - BORD && y < r.bottom + BORD; if (d > PRES && !dans) return;
    setTimeout(() => { if (seen || !b.isConnected || (b as HTMLButtonElement).disabled) return; done = b; until = performance.now() + 450; b.click(); }, 40);
  };
  root.addEventListener('pointerdown', e => { done = null; if (e.pointerType === 'mouse' || !e.isPrimary) { off(); return; } el = btn(e.target); id = e.pointerId; x0 = e.clientX; y0 = e.clientY; seen = false; coupe = false; sc = el?.closest('.scroll,.onglets,textarea') || null; s0 = sc?.scrollTop || 0; s1 = sc?.scrollLeft || 0; }, true);
  root.addEventListener('pointercancel', () => { if (el) coupe = true; }, true);
  root.addEventListener('touchend', e => { if (!coupe) return; const t = e.changedTouches[0], bouge = !!sc && (Math.abs(sc.scrollTop - s0) > 3 || Math.abs(sc.scrollLeft - s1) > 3); if (t && !bouge) fin(t.clientX, t.clientY); else off(); }, true); root.addEventListener('touchcancel', off, true);
  root.addEventListener('pointerup', e => { if (e.pointerId === id) fin(e.clientX, e.clientY); }, true);
  /* le clic du navigateur, s'il arrive : une seule réponse par geste */
  root.addEventListener('click', e => { if (!e.isTrusted) return; if (done && performance.now() < until && btn(e.target)) { e.stopPropagation(); e.preventDefault(); done = null; return; } seen = true; }, true);
}
