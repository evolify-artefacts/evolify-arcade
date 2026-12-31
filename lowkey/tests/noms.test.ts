import { test } from 'node:test'; import assert from 'node:assert/strict'; import { distinct } from '../src/net/noms.ts';
const A = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h', 'i'];
test('huit téléphones neufs reçoivent huit noms et huit personnages, stables au rappel', () => {
  const ps: { id: string; name: string; av: string }[] = []; const neuf = (i: number) => ({ id: 'x' + i, name: 'Joueur 1', av: 'a' }); for (let i = 0; i < 8; i++) ps.push(distinct(neuf(i), ps, A));
  assert.deepEqual(ps.map(p => p.name), [1, 2, 3, 4, 5, 6, 7, 8].map(n => 'Joueur ' + n)); assert.equal(new Set(ps.map(p => p.av)).size, 8); ps.slice(1).forEach((p, i) => assert.deepEqual(distinct(neuf(i + 1), ps, A), p));
});
test('un nom choisi et libre ne change pas, un nom long reste dans la limite', () => {
  const ps = [{ id: '1', name: 'Maximilienne-A', av: 'a' }]; assert.deepEqual(distinct({ id: '2', name: 'Léo', av: 'b' }, ps, A), { id: '2', name: 'Léo', av: 'b' }); const q = distinct({ id: '2', name: 'maximilienne-a', av: 'b' }, ps, A); assert.ok(q.name.length <= 14 && q.name.endsWith(' 2'));
});
