/* le code compact des QR codes redonne exactement la même liaison ; les codes tapés sont nettoyés ; les messages tiennent dans une salle */
import test from 'node:test'; import assert from 'node:assert/strict'; import { type Ticket, pack, toSdp, read, unpack } from '../src/net/rtc.ts'; import { cleanCode } from '../src/net/bus.ts';
import { Game } from '../src/engine/game.ts'; import { CLASSIC } from '../src/engine/reversi.ts';
const T: Ticket = { type: 'offer', id: 4242, ufrag: 'aB3+', pwd: 'abcdefghijklmnopqrstuvwx', fp: Uint8Array.from({ length: 32 }, (_, i) => i * 7 % 256), cand: [{ k: 0, a: '192.168.1.24', p: 50123 }, { k: 1, a: '81.2.69.160', p: 61000 }] };
test('aller et retour du code compact', () => { const c = pack(T); assert.match(c, /^[A-Za-z0-9_-]+$/); assert.ok(c.length < 220); const u = unpack(c); assert.equal(u.type, T.type); assert.equal(u.id, T.id); assert.equal(u.ufrag, T.ufrag); assert.equal(u.pwd, T.pwd); assert.deepEqual([...u.fp], [...T.fp]); assert.deepEqual(u.cand, T.cand); });
test('la description reconstruite garde l’essentiel', () => { const r = read(toSdp(T), 'offer', T.id); assert.equal(r.pwd, T.pwd); assert.deepEqual([...r.fp], [...T.fp]); });
test('un code abîmé est refusé', () => { assert.throws(() => unpack('pas-un-code')); });
test('codes de partie', () => { assert.equal(cleanCode(' AB3 k-9x '), 'ab3k9x'); assert.equal(cleanCode('https://exemple.fr/eclipse/#partie-ab3k9x'), 'ab3k9x'); });
test('la plus longue partie tient dans un message de salle (4 Ko)', () => { const R = { ...CLASSIC, n: 12 }, g = new Game(R); let s = 5; while (!g.res) g.play(g.legal[(s = s * 48271 % 2147483647) % g.legal.length]); assert.ok(g.moves.length > 100); assert.ok(JSON.stringify(g.save()).length < 3000, String(JSON.stringify(g.save()).length)); });
