/* une très longue partie doit tenir dans l'envoi le plus étroit (4 Ko dans Claude) */
import test from 'node:test'; import assert from 'node:assert/strict'; import { longMoves, shortMoves } from '../src/envoi.ts';
test('aller et retour, promotions comprises', () => { const m = ['e2e4', 'a7a8b', 'b2b1n', 'e8h8', 'h7h8q']; assert.deepEqual(longMoves(shortMoves(m)), m); });
test('300 coups tiennent largement', () => { assert.ok(shortMoves(Array(600).fill('e2e4')).length + 900 < 4096); });
