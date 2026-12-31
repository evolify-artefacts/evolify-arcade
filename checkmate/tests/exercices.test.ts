/* chaque exercice n'a qu'une solution, et la solution annoncée mate vraiment */
import test from 'node:test'; import assert from 'node:assert/strict';
import EX from '../src/content/exercices.json'; import { LEGENDS } from '../src/content/legendes.ts'; import { Game } from '../src/engine/game.ts';
import { type Position, fromFen, fromSan, inCheck, legal, pack, play } from '../src/engine/chess.ts';
const mate = (p: Position) => inCheck(p) && !legal(p).length, m1 = (p: Position) => legal(p).filter(m => mate(play(p, m)));
test('40 mats en un coup', () => { const l = EX.filter(e => e.n === 1); assert.equal(l.length, 40); for (const e of l) assert.deepEqual(m1(fromFen(e.f)).map(pack), [e.k]); });
test('40 mats en deux coups', () => { const l = EX.filter(e => e.n === 2); assert.equal(l.length, 40); for (const e of l) { const p = fromFen(e.f); assert.equal(m1(p).length, 0); const ok = legal(p).filter(m => { const q = play(p, m), r = legal(q); return r.length > 0 && r.every(x => m1(play(q, x)).length > 0); }); assert.deepEqual(ok.map(pack), [e.k]); } });
test('les parties de légende se rejouent jusqu’au mat', () => { for (const l of LEGENDS) { const g = new Game(); for (const s of l.san.split(' ')) { const m = fromSan(g.now, s); assert.ok(m, l.id + ' ' + s); g.play(m!); } assert.equal(g.res?.why, 'mat', l.id); } });
