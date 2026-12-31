/* une position de milieu de partie, pour l'écran Style et les vignettes */
import { Game } from '../engine/game.ts';
export const demo = () => { const g = new Game({ k: 2 }); for (const a of 'm67 m13 m58 m22 h30 v44 h27 h50 m49 m31 k30 m32 v19 h13 m40 v12'.split(' ')) if (!g.play(a)) console.warn('démo', a); return g; };
export const trails = (g: Game, i = g.s.length - 1) => g.now.pos.map((_, p) => { const L: number[] = []; for (let j = 0; j <= i; j++) { const c = g.s[j].pos[p]; if (c >= 0 && L[L.length - 1] !== c) L.push(c); } return L; });
