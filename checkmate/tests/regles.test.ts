import test from 'node:test';
import assert from 'node:assert/strict';
import { Chess } from 'chess.js';
import { B, K, N, Q, canMate, deadMaterial, fromFen, fromSan, legal, perft, play, san, start960, targets, toFen, START, unpack, pack } from '../src/engine/chess.ts';
import { Game, pgn } from '../src/engine/game.ts';
import { LEGENDS } from '../src/content/legendes.ts';

/* nombres de référence publiés (chessprogramming.org) */
const REF: [string, number[]][] = [
  [START, [20, 400, 8902, 197281]],
  ['r3k2r/p1ppqpb1/bn2pnp1/3PN3/1p2P3/2N2Q1p/PPPBBPPP/R3K2R w KQkq - 0 1', [48, 2039, 97862]],
  ['8/2p5/3p4/KP5r/1R3p1k/8/4P1P1/8 w - - 0 1', [14, 191, 2812, 43238]],
  ['r3k2r/Pppp1ppp/1b3nbN/nP6/BBP1P3/q4N2/Pp1P2PP/R2Q1RK1 w kq - 0 1', [6, 264, 9467]],
  ['rnbq1k1r/pp1Pbppp/2p5/8/2B5/8/PPP1NnPP/RNBQK2R w KQ - 1 8', [44, 1486, 62379]],
  ['r4rk1/1pp1qppp/p1np1n2/2b1p1B1/2B1P1b1/P1NP1N2/1PP1QPPP/R4RK1 w - - 0 10', [46, 2079, 89890]],
];
for (const [f, l] of REF) test('perft ' + f, () => l.forEach((n, i) => assert.equal(perft(fromFen(f), i + 1), n)));
const R960: [string, number[]][] = [
  ['bqnb1rkr/pp3ppp/3ppn2/2p5/5P2/P2P4/NPP1P1PP/BQ1BNRKR w HFhf - 2 9', [21, 528, 12189, 326672]],
  ['2nnrbkr/p1qppppp/8/1ppb4/6PP/3PP3/PPP2P2/BQNNRBKR w HEhe - 1 9', [21, 807, 18002]],
];
for (const [f, l] of R960) test('perft Chess960 ' + f, () => l.forEach((n, i) => assert.equal(perft(fromFen(f), i + 1), n)));

test('60 parties au hasard, coup par coup, identiques à chess.js', () => {
  let s = 7; const rnd = () => (s = (s * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff;
  for (let g = 0; g < 60; g++) {
    const c = new Chess(); const me = new Game();
    for (let i = 0; i < 160 && !me.res; i++) {
      const a = me.legal.map(m => san(me.now, m)).sort(), b = c.moves().sort(); assert.deepEqual(a, b, toFen(me.now));
      const m = me.legal[Math.floor(rnd() * me.legal.length)]; c.move(san(me.now, m)); me.play(m);
      assert.equal(toFen(me.now).split(' ').slice(0, 3).join(' '), c.fen().split(' ').slice(0, 3).join(' '));
      const w = (me as Game).res?.why; if (w === 'mat') assert.ok(c.isCheckmate()); if (w === 'pat') assert.ok(c.isStalemate());
      assert.equal(me.repeats >= 3, c.isThreefoldRepetition());
    }
  }
});
test('les 960 positions : fous de couleurs opposées, roi entre les tours, toutes différentes', () => {
  const all = new Set<string>(); for (let n = 0; n < 960; n++) { const r = start960(n).split('/')[0]; all.add(r); assert.ok(/r.*k.*r/.test(r)); assert.notEqual(r.indexOf('b') % 2, r.lastIndexOf('b') % 2); fromFen(start960(n)); }
  assert.equal(all.size, 960); assert.equal(start960(518), START);
});
test('Chess960 : écriture et relecture des droits de roque', () => { for (let n = 0; n < 960; n += 7) { const p = fromFen(start960(n)); assert.deepEqual(fromFen(toFen(p)).rooks, p.rooks, start960(n)); } });
test('roque 960 : la tour qui découvre un échec interdit le roque', () => { const p = fromFen('4k3/8/8/8/8/8/8/qRK5 w B - 0 1'); assert.ok(!legal(p).some(m => m.flag)); });
test('roque classique : toucher g1 ou la tour h1', () => { const p = fromFen('4k3/8/8/8/8/8/8/4K2R w K - 0 1'), l = legal(p), m = l.find(x => x.flag === 'oo')!; assert.deepEqual(targets(p, m, l), [6, 7]); const n = play(p, m); assert.equal(toFen(n), '4k3/8/8/8/8/8/8/5RK1 b - - 1 1'); });
test('matériel insuffisant', () => {
  for (const f of ['8/8/4k3/8/8/4K3/8/8 w - - 0 1', '8/8/4k3/8/8/4KN2/8/8 w - - 0 1', '8/8/4kb2/8/8/4K3/8/8 w - - 0 1', '5b2/8/4k3/8/8/4K3/8/2B5 w - - 0 1']) assert.ok(deadMaterial(fromFen(f)), f);
  for (const f of ['8/8/4k3/8/8/3NKN2/8/8 w - - 0 1', '2b5/8/4k3/8/8/4K3/8/2B5 w - - 0 1', '8/8/4k3/8/7P/4K3/8/8 w - - 0 1', '8/8/4kn2/8/8/4KN2/8/8 w - - 0 1']) assert.ok(!deadMaterial(fromFen(f)), f);
  assert.ok(!canMate(fromFen('8/8/4kq2/8/8/4KN2/8/8 w - - 0 1'), 1)); assert.ok(canMate(fromFen('8/8/4kr2/8/8/4KN2/8/8 w - - 0 1'), 1)); assert.ok(!canMate(fromFen('8/8/4kq2/8/8/4K3/8/8 w - - 0 1'), 1));
});
const mv = (g: Game, l: string, t?: number) => l.split(' ').forEach(s => { const m = fromSan(g.now, s); assert.ok(m, s); g.play(m, t); });
test('triple répétition réclamable, quintuple automatique', () => { const g = new Game(); mv(g, 'Nf3 Nf6 Ng1 Ng8'); assert.equal(g.claim, null); mv(g, 'Nf3 Nf6 Ng1 Ng8'); assert.equal(g.claim, 'triple'); mv(g, 'Nf3 Nf6 Ng1 Ng8 Nf3 Nf6 Ng1 Ng8'); assert.deepEqual(g.res, { win: 0, why: 'cinq' }); });
test('50 coups réclamable, 75 automatique, le mat passe avant', () => {
  const g = new Game('4k3/8/8/8/8/8/8/R3K3 w - - 99 80'); mv(g, 'Ra2'); assert.equal(g.claim, '50');
  const h = new Game('4k3/8/8/8/8/8/8/R3K3 w - - 149 80'); mv(h, 'Ra2'); assert.equal(h.res!.why, '75');
  const m = new Game('4k3/7R/8/8/8/8/8/R3K3 w - - 149 80'); mv(m, 'Ra8#'); assert.equal(m.res!.why, 'mat');
});
test('horloge : départ après deux coups, incrément, drapeau, annulation', () => {
  const g = new Game(START, { base: [10000, 10000], inc: 2000 }); mv(g, 'e4', 0); mv(g, 'e5', 5000); assert.deepEqual(g.left, [10000, 10000]);
  mv(g, 'Nf3', 8000); assert.equal(g.remaining(1, 8000), 9000); g.undo(1, 9000); assert.equal(g.remaining(1, 9000), 10000);
  assert.ok(!g.tick(18999)); assert.ok(g.tick(19001)); assert.deepEqual(g.res, { win: -1, why: 'temps' });
  const h = new Game('4k3/8/8/8/8/8/P7/4K3 w - - 0 1', { base: [1000, 1000], inc: 0 }); mv(h, 'a3', 1); mv(h, 'Kd7', 1); h.tick(5000); assert.deepEqual(h.res, { win: 0, why: 'temps-materiel' });
});
test('sauvegarde et relecture', () => { const g = new Game(start960(12), { base: [60000, 60000], inc: 0 }); for (let i = 0; i < 30; i++) g.play(g.legal[(i * 7) % g.legal.length], i * 100); const h = Game.load(JSON.parse(JSON.stringify(g.save(3000)))); assert.equal(toFen(h.now), toFen(g.now)); assert.deepEqual(h.sans, g.sans); });
for (const l of LEGENDS) test('partie historique : ' + l.title, () => { const g = new Game(); mv(g, l.san); assert.equal(g.res?.why, 'mat'); assert.deepEqual(g.sans, l.san.split(' ')); const c = new Chess(); c.loadPgn(pgn(g, 'A', 'B')); assert.ok(c.isCheckmate()); });
test('promotion en quatre pièces, sous-promotion notée', () => { const p = fromFen('8/P3k3/8/8/8/8/8/4K3 w - - 0 1'); assert.deepEqual(legal(p).filter(m => m.promo).map(m => m.promo).sort(), [N, B, 4, Q].sort()); assert.equal(san(p, unpack(p, 'a7a8n')!), 'a8=N'); assert.equal(pack(unpack(p, 'a7a8q')!), 'a7a8q'); assert.equal(K, 6); });
test('un coup refusé est expliqué', async () => { const { refuse, fromFen: F, square: s } = await import('../src/engine/chess.ts');
  const p = F('4r1k1/8/8/8/8/8/4N3/4K2R w K - 0 1'); assert.equal(refuse(p, s('e2')), 'cloue'); assert.equal(refuse(p, s('e2'), s('c3')), 'cloue'); assert.equal(refuse(p, s('h1')), ''); assert.equal(refuse(p, s('h1'), s('g2')), '');
  const q = F('4r1k1/8/8/8/8/8/PP6/R3K3 w - - 0 1'); assert.equal(refuse(q, s('a2')), 'echec'); assert.equal(refuse(q, s('a1'), s('b1')), 'echec'); assert.equal(refuse(q, s('e1'), s('e2')), 'roi'); assert.equal(refuse(q, s('e1'), s('d1')), '');
  assert.equal(refuse(F('rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1'), s('a1')), 'bloque'); });
