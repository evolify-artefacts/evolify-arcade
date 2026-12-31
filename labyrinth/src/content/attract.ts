/* LABYRINTH — l'accueil vivant : deux coureurs jouent une vraie partie derrière le menu */
import { choose } from '../engine/bot.ts'; import { Game } from '../engine/game.ts'; import { apply, moves } from '../engine/maze.ts'; import type { Stage } from '../scene/stage.ts'; import { BOTS, dressed, type Player } from '../store.ts';
export function attract(st: Stage, me: Player) {
  let on = true; const wait = (ms: number) => new Promise(r => setTimeout(r, ms)), trail = (g: Game) => g.now.pos.map((_, p) => g.s.map(s => s.pos[p]).filter((c, i, l) => i === 0 || c !== l[i - 1]));
  st.onCue = () => { }; void (async () => {
    while (on) { const foes = BOTS.filter(b => b.ch !== me.ch), ps = dressed([me, foes[Math.random() * foes.length | 0]]), g = new Game({ n: 9, p: 2, w: 10, k: 0, b: 0, r: false }); for (const a of ['m67', 'm13', 'm58', 'h48', 'v35', 'm22']) g.play(a); st.tidy(); st.setBoard(g.r, ps); st.sync(g.now, trail(g)); st.setGhost(null); st.setMarks({}); st.setSide(0); st.setShot('accueil');
      while (on && !g.over && g.mv.length < 70) { st.setTurn(g.turn); await wait(st.level ? 850 : 2500); if (!on) return; if (document.hidden) continue; const b = g.now, seen = new Set(g.s.map(x => x.turn + ':' + x.pos.join())), ban = moves(b).map(m => 'm' + m.to).filter(a => { const x = apply(b, a); return seen.has(x.turn + ':' + x.pos.join()); }), a = choose(b, 1, 20, Math.random, x => ban.includes(x)); if (!g.play(a)) break; await st.play(b, a, g.now); }
      if (!on) return; await wait(g.over ? 500 : 0); st.setTurn(-1); await wait(3200); } })();
  return () => { on = false; st.tidy(); };
}
