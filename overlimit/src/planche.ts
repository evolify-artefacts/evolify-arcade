/* seulement en développement : les vignettes de l'écran Style, pour outils/apercus.mjs. Les murs et les fonds sont photographiés sur la vraie scène. */
import { BACK, BACKS, FAMILIES, slot } from './scene/cards.ts'; import { bcard } from './engine/base.ts'; import { Stage } from './scene/stage.ts'; import { GROUNDS, UNIVERS, WALLS } from './scene/walls.ts'; import { paintCard } from './ui/images.tsx';
const W = 400, H = 275; document.body.style.margin = '0'; const cv = document.createElement('canvas'); cv.style.cssText = `width:${W}px;height:${H}px;display:block`; document.body.append(cv);
const wait = (n: number) => new Promise(r => setTimeout(r, n)); let S: Stage;
(window as any).apercus = {
  cartes: [...FAMILIES.map(f => 'c-' + f.id), ...BACKS.map(b => 'd-' + b.id)], scenes: [...UNIVERS.map(u => 'u-' + u.id), ...WALLS.map(w => 'e-' + w.id), ...GROUNDS.map(g => 'f-' + g.id)],
  carte: async (n: string) => (await paintCard(n[0] === 'c' ? n.slice(2) : 'onde', n[0] === 'c' ? slot(3, 6) : BACK, n.slice(2), 200)).toDataURL('image/webp', .86),
  face: async (f: string, i: number) => (await paintCard(f, i, 'cible', 110)).toDataURL('image/png'),
  scene: async (n: string) => {
    if (!S) { S = new Stage(cv); S.size(W, H); } const k = n[0], id = n.slice(2), u = UNIVERS.find(x => x.id === id), look = u ? { cards: u.id, back: u.back, wall: u.wall, ground: u.ground } : { cards: 'onde', back: 'cible', wall: k === 'e' ? id : 'scene', ground: k === 'f' ? id : 'ondes' };
    await S.setLook(look); S.clear(); await wait(500); if (k !== 'u') { S.toys([1, 0, 2, 0, 1]); S.setAreas({ x: 0, y: -400, w: W, h: 60 }, k === 'e' ? { x: 0, y: 40, w: W, h: H - 80 } : { x: 0, y: H + 20, w: W, h: 100 }); } else { S.present([bcard(7), bcard(12), bcard(4)]); S.setAreas({ x: 40, y: 8, w: W - 80, h: 172 }, { x: 0, y: 178, w: W, h: 97 }); }
    await wait(1700);
  },
};
