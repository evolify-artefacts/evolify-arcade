import { Game } from './engine/game.ts'; import { choose } from './engine/bot.ts';
onmessage = e => { const { id, s, lv, ms, ban } = e.data, g = Game.load(s), B = new Set<string>(ban); postMessage({ id, a: choose(g.now, lv, ms, Math.random, a => B.has(a)) }); };
