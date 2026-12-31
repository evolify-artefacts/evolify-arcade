import test from 'node:test'; import assert from 'node:assert/strict';
import { START, fromFen, fromSan, legal, toFen } from '../src/engine/chess.ts'; import { Game, pgn } from '../src/engine/game.ts'; import { okOpt, startOf } from '../src/engine/modes.ts';
const run = (g: Game, s: string) => { for (const x of s.split(' ')) { const m = fromSan(g.now, x); assert.ok(m, x); assert.ok(g.play(m!), x); } return g; };
test('le classique part de la position officielle et ignore les règles des modes', () => {
  assert.equal(startOf({}), START); const g = run(new Game(startOf({}), null, {}), 'e4 e5 Ke2 Ke7 Ke3 Kf6 d4 exd4+ Kxd4'); assert.equal(g.res, null); assert.equal(g.save().opt, undefined);
  const h = run(new Game(), 'e4 f5 Qh5+ g6 Qxg6+ hxg6 Bb5 c6 Bxc6 dxc6'); assert.equal(h.res, null); });
test('roi de la colline', () => { const g = run(new Game(START, null, { mode: 'colline' }), 'e4 e5 Ke2 a6 Ke3 a5 d4 a4 dxe5 a3 Kd4'); assert.deepEqual(g.res, { win: 1, why: 'colline' }); assert.match(pgn(g, 'a', 'b'), /King of the Hill/);
  const k = new Game('8/8/8/3k4/8/8/8/K7 b - - 0 1', null, { mode: 'colline' }); run(k, 'Kc4'); assert.equal(k.res, null); });
test('trois échecs, sauvegarde et reprise', () => { const g = run(new Game(START, null, { mode: 'trois' }), 'e4 f5 Qh5+ g6 Qxg6+ hxg6 a3 a6 a4 e6 a5 Ke7 b3 Kf7 Bb2 b6 Bc4 b5'); assert.deepEqual(g.checks, [2, 0]); const l = Game.load(JSON.parse(JSON.stringify(g.save()))); assert.equal(l.opt.mode, 'trois'); run(l, 'Bxe6+'); assert.deepEqual(l.res, { win: 1, why: 'trois' }); l.undo(1); assert.equal(l.res, null); assert.deepEqual(l.checks, [2, 0]); });
test('handicaps : la bonne pièce part, le roque suit', () => { const f = (p: number, c: 1 | -1) => startOf({ odds: { p, c } });
  assert.equal(f(1, -1).split(' ')[0], 'rnbqkbnr/ppppp1pp/8/8/8/8/PPPPPPPP/RNBQKBNR'); assert.equal(f(5, 1).split(' ')[0].slice(-8), 'RNB1KBNR'); assert.equal(f(4, 1).split(' ')[2], 'Kkq'); assert.equal(f(2, -1).split('/')[0], 'r1bqkbnr');
  for (let n = 0; n < 960; n += 37) for (const p of [1, 2, 4, 5]) { const x = startOf({ mode: '960', odds: { p, c: 1 } }, n), q = fromFen(x); assert.equal([...q.b].filter(Boolean).length, 31); assert.equal(toFen(q), x); assert.ok(legal(q).length > 10); } });
test('réglages reçus d’un autre téléphone : seuls les choix connus passent', () => { assert.deepEqual(okOpt({ mode: 'triche', odds: { p: 6, c: 1 }, undo: 'x' }), {}); assert.deepEqual(okOpt({ mode: 'trois', odds: { p: 5, c: -1, z: 1 }, undo: false }), { mode: 'trois', odds: { p: 5, c: -1 }, undo: false }); });
