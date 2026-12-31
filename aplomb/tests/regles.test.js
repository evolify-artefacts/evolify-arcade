/* Vérifie le moteur de règles sans navigateur : node tests/regles.test.js
   Pour chaque mode : la démonstration se joue en entier, 300 parties au hasard vont jusqu'au bout,
   et rejouer la liste des coups redonne exactement le même état. */
const fs = require('fs'), vm = require('vm'), path = require('path');
for (const f of ['engine', 'modes']) vm.runInThisContext(fs.readFileSync(path.join(__dirname, '../js', f + '.js'), 'utf8'));
const { engine: E, modes } = globalThis.APLOMB;
let bad = 0; const ko = (...a) => { bad++; console.log('KO', ...a); };
for (const m of modes.list) {
  if (m.demo) {
    let s = E.create(m.demo.rules, 1, 1); if (m.demo.bonus) s.bonus = { ...m.demo.bonus };
    for (const mv of m.demo.steps.flatMap(x => x[1].split(' ').filter(Boolean))) { const q = E.play(s, mv); if (!q) { ko('démo', m.id, mv); break; } s = q.s; }
  }
  const R = E.normalize(m.rules); let done = 0;
  for (let seed = 1; seed <= 300; seed++) {
    let s = E.create(R, 1, seed); const log = [], rand = E.rng(seed * 7);
    while (!s.result && log.length < 400) { const L = E.legal(s), mv = L[Math.floor(rand() * L.length)], q = mv && E.play(s, mv); if (!q) { ko('coup', m.id, seed, mv); break; } s = q.s; log.push(mv); }
    if (s.result) done++; if (JSON.stringify(E.replay(R, 1, seed, log)) !== JSON.stringify(s)) ko('relecture', m.id, seed);
  }
  if (done !== 300) ko('parties non terminées', m.id, 300 - done);
}
console.log(bad ? bad + ' erreur(s)' : modes.list.length + ' modes vérifiés, aucune erreur'); process.exit(bad ? 1 : 0);
