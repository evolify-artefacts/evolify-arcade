import { test } from 'node:test'; import assert from 'node:assert/strict'; import { statSync } from 'node:fs';
import { cle, fill, LG, line, modele, mots, paquet, PAQUETS } from '../src/content/worlds.ts'; import CONTEUR from '../src/audio/conteur.json'; import BRUITS from '../src/audio/bruits.json';
const C = CONTEUR as Record<string, Record<string, number[]>>;
test('chaque phrase du maître du jeu a son enregistrement', () => { for (const p of PAQUETS) for (const [a] of paquet(p)) assert.ok(C[p]?.[cle(a)], `${p} : ${a}`); });
test('les fichiers contiennent bien tout ce que dit leur index', () => { for (const [p, I] of [...Object.entries(C), ['bruits', BRUITS] as const]) { const n = statSync(`public/voix/${p}.mp3`).size; assert.equal(n, Object.values(I).reduce((a, x) => a + x[1], 0), p); } });
test('une phrase avec un prénom retrouve son enregistrement', () => { for (const n of ['Inès', 'Tom', 'Ève']) for (const l of [mots('village', true).say.dead, LG.heir, LG.verdict]) { const t = line(l, 1); assert.equal(modele(fill(t, n)), t); assert.ok(C.loup[cle(modele(fill(t, n)))]); } });
