import { clear, distinct, fill, sit } from '../src/lobby.ts';
/* le code compact des QR codes redonne exactement la même liaison ; les codes tapés sont nettoyés */
import test from 'node:test'; import assert from 'node:assert/strict'; import { type Ticket, pack, toSdp, read, unpack } from '../src/net/rtc.ts'; import { cleanCode } from '../src/net/bus.ts';
const T: Ticket = { type: 'offer', id: 4242, ufrag: 'aB3+', pwd: 'abcdefghijklmnopqrstuvwx', fp: Uint8Array.from({ length: 32 }, (_, i) => i * 7 % 256), cand: [{ k: 0, a: '192.168.1.24', p: 50123 }, { k: 1, a: '81.2.69.160', p: 61000 }] };
test('aller et retour du code compact', () => { const c = pack(T); assert.match(c, /^[A-Za-z0-9_-]+$/); assert.ok(c.length < 220); const u = unpack(c); assert.equal(u.type, T.type); assert.equal(u.id, T.id); assert.equal(u.ufrag, T.ufrag); assert.equal(u.pwd, T.pwd); assert.deepEqual([...u.fp], [...T.fp]); assert.deepEqual(u.cand, T.cand); });
test('la description reconstruite garde l’essentiel', () => { const r = read(toSdp(T), 'offer', T.id); assert.equal(r.pwd, T.pwd); assert.deepEqual([...r.fp], [...T.fp]); });
test('un code abîmé est refusé', () => { assert.throws(() => unpack('pas-un-code')); });
test('codes de partie', () => { assert.equal(cleanCode(' AB3 k-9x '), 'ab3k9x'); assert.equal(cleanCode('https://exemple.fr#partie-ab3k9x'), 'ab3k9x'); });
test('deux téléphones neufs : jamais le même visage ni le même nom', () => {
  const P = (id: string, name: string, av: string) => ({ id, name, av }), ps = clear(fill([P('h', 'Nino', 'nino')])), uni = () => { assert.equal(new Set(ps.map(p => p.av)).size, ps.length); assert.equal(new Set(ps.map(p => p.name.toLowerCase())).size, ps.length); };
  for (let i = 0; i < 7; i++) { const q = distinct(ps, P('g' + i, i % 2 ? 'Joueur' : 'Nino', 'nino')); assert.ok(sit(ps, q)); uni(); assert.deepEqual(distinct(ps, P('g' + i, i % 2 ? 'Joueur' : 'Nino', 'nino')), q); }
});
test('un nom choisi en double reçoit un numéro, et les robots s’effacent', () => {
  const ps = clear(fill([{ id: 'h', name: 'Léa', av: 'zoe' }])); assert.ok(!ps.some(p => p.bot && p.av === 'zoe')); const q = distinct(ps, { id: 'g', name: 'léa', av: 'marius' }); assert.equal(q.name, 'léa 2'); assert.equal(q.av, 'marius'); sit(ps, q); assert.equal(ps.filter(p => p.av === 'marius').length, 1); assert.deepEqual(distinct(ps, { id: 'g', name: 'léa', av: 'marius' }), q);
});
