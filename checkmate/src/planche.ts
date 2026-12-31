/* page de travail : un ensemble complet en situation */
import { Stage } from './scene/stage.ts'; import { getSet, type FormId } from './scene/themes.ts'; import { fromFen } from './engine/chess.ts';
const q = new URLSearchParams(location.search), cv = document.createElement('canvas'); document.body.style.cssText = 'margin:0;background:#000'; document.body.append(cv); cv.style.cssText = 'width:100vw;height:100vh;display:block';
const s = new Stage(cv, true), S = getSet(q.get('s') || 'horizon'); s.level = 0; s.size(innerWidth, innerHeight); s.setInsets(+(q.get('t') || 110), 6, +(q.get('b') || 150), 6);
s.setLook({ form: (q.get('f') || S.f) as FormId, matter: q.get('m') || S.m, board: q.get('bd') || S.b, decor: q.get('d') || S.d }); s.setPosition(fromFen(q.get('fen') || 'r1bqk2r/pppp1ppp/2n2n2/2b1p3/2B1P3/2NP1N2/PPP2PPP/R1BQK2R w KQkq - 0 1').b);
s.setView({ plat: q.has('plat'), flip: q.has('flip'), shot: (q.get('shot') || 'jeu') as any }); if (!q.has('nu')) s.setMarks({ sel: 26, last: [52, 36], dots: [33, 19, 35, 44], caps: [53], check: q.has('chk') ? 60 : undefined });
(window as any).stage = s; setTimeout(() => { for (let i = 0; i < 4; i++) s.frame(.05, 3000 + i); (window as any).info = s.r.info.render; (window as any).ready = 1; }, 300);
