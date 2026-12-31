/* OVERLIMIT — le toucher. Sur un téléphone, un doigt qui glisse d'une quinzaine de pixels fait disparaître l'événement « click » : la carte demandée ne vient pas.
   Sur l'écran de jeu et les gros boutons fixes, on lit donc le doigt qui se lève. Les zones qui défilent gardent le comportement normal. */
const ZONE = '.game,.hero,.menu,.bas,footer,header', KEEP = '.scroll,input,label', PLAY = 'button,[data-tap]', SLOP = 26;
export function toucher() {
  let d: { el: HTMLElement; id: number } | null = null, mute = 0;
  addEventListener('pointerdown', e => { mute = 0; d = null; if (e.pointerType === 'mouse' || !e.isPrimary) return; const t = e.target as HTMLElement, el = t.closest?.<HTMLElement>(PLAY); if (el && el.closest(ZONE) && !t.closest(KEEP)) d = { el, id: e.pointerId }; }, true);
  addEventListener('pointercancel', () => { d = null; }, true);
  addEventListener('pointerup', e => { const o = d; d = null; if (!o || o.id !== e.pointerId || !o.el.isConnected || (o.el as HTMLButtonElement).disabled) return; const r = o.el.getBoundingClientRect(), x = e.clientX, y = e.clientY; if (x < r.left - SLOP || x > r.right + SLOP || y < r.top - SLOP || y > r.bottom + SLOP) return; mute = performance.now(); o.el.click(); }, true);
  /* le « click » du navigateur, s'il vient quand même, ne doit pas compter deux fois */
  addEventListener('click', e => { if (e.isTrusted && e.detail > 0 && mute && performance.now() - mute < 700) { mute = 0; e.stopPropagation(); e.preventDefault(); } }, true);
}
