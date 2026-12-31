/* planche de contrôle, seulement en développement : toutes les cartes sur une page */
import { back, BACK, BACKS, drawFace, FAMILIES, slotOf, unslot } from './scene/cards.ts'; import { font } from './scene/fonts.ts'; import { ctx, H, mk, W } from './scene/paint.ts';
if (!location.search.includes('vide')) void (async () => { document.body.style.cssText = 'margin:8px;background:#667'; const q = new URLSearchParams(location.search).get('f'), add = (k: HTMLCanvasElement, w: number) => { k.style.cssText = `width:${w}px;border-radius:${w / 10}px;margin:2px`; document.body.append(k); };
  for (const f of FAMILIES) { if (q && f.id !== q) continue; await font(f.font); for (const i of q ? Array.from({ length: 78 }, (_, i) => i) : [0, 6, 9, 26, 45, 57, 68, 73, 76]) { const [a, v] = unslot(i), k = mk(W, H); drawFace(f, ctx(k), ctx(mk(W, H)), a, v); add(k, q ? 150 : 100); } document.body.append(document.createElement('br')); }
  if (!q) for (const b of BACKS) { const k = mk(W, H); back(b.id).draw(ctx(k), ctx(mk(W, H))); add(k, 120); } (window as any).ready = true; })();
import { TABLES } from './scene/tables.ts'; import { cardUrl, setUrl, tableUrl } from './ui/images.tsx';
/* pour outils/apercus.mjs */
(window as any).apercus = { liste: [...FAMILIES.flatMap(f => ['c-' + f.id, 's-' + f.id]), ...BACKS.map(b => 'd-' + b.id), ...TABLES.map(t => 't-' + t.id)], url: (n: string) => { const k = n[0], id = n.slice(2); return k === 'c' ? cardUrl(id, slotOf(4, 17), '') : k === 'd' ? cardUrl('', BACK, id) : k === 's' ? setUrl(id) : tableUrl(id); } };
