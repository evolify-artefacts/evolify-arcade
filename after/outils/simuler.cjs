/* À lancer après avoir changé des cartes ou le tirage : node outils/simuler.cjs [parties] [cartes]
   Un même groupe joue plusieurs parties de suite, avec des votes au hasard mais typés, et on compte ce qui se répète. */
const fs = require('fs'), path = require('path'), R = path.join(__dirname, '..'), w = global.window = global;
[...fs.readFileSync(path.join(R, 'index.html'), 'utf8').matchAll(/js\/([a-z-]+\.js)/g)].map(m => m[1]).filter(f => /^(jeu-|suites|modeles|souvenirs|content|engine|rules)/.test(f)).forEach(f => (0, eval)(fs.readFileSync(path.join(R, 'js', f), 'utf8')));
const C = w.AFTER_CONTENT, E = w.AFTER_ENGINE, NB = +process.argv[2] || 100, LEN = +process.argv[3] || 30, faux = [];
const dit = (ok, x) => { if (!ok && faux.length < 30) faux.push(x); };
let g = 7; const al = () => { g = (g + 0x6D2B79F5) >>> 0; let t = Math.imul(g ^ g >>> 15, g | 1); t ^= t + Math.imul(t ^ t >>> 7, t | 61); return ((t ^ t >>> 14) >>> 0) / 4294967296; }, un = a => a[Math.floor(al() * a.length)];
const NOMS = ['Inès', 'Hugo', 'Léa', 'Omar', 'Zoé', 'Max', 'Ana', 'Yann'];
const joueurs = (n, o) => NOMS.slice(0, n).map((name, i) => ({ id: 'pj' + i + 'aa', name, gender: ['f', 'm', 'f', 'm', 'x', 'm', 'f', ''][i], intimate: true, dark: true, flirt: true, physical: true, excl: [], ...((o || {})[i] || {}) }));
const opts = { yesno: ['0', '1'], hot: ['0', '1'], never: ['0', '1'], wyr: ['A', 'B'], flag: ['g', 'b', 'r', 'd'], price: ['0', '1', '2', '3', '4'] };
/* une manche jouée : ce que app.js transmet au moteur */
function manche(s, i, P) {
  const c = i.card && C.BY_ID.get(i.card), deck = c && c.deck, votes = {}, n = {}; if (i.sur) return;
  const cibles = deck === 'point' || deck === 'who' ? P.map(p => p.id) : i.mode === 'clash' ? i.active : opts[deck];
  if (cibles) P.forEach((p, k) => { const v = deck === 'point' || deck === 'who' ? (al() < .45 ? cibles[1] : un(cibles)) : al() < .6 ? cibles[k % cibles.length] : un(cibles); votes[p.id] = v; n[v] = (n[v] || 0) + 1; });
  if (cibles) E.record(s, i, { deck, n, votes: i.show ? votes : null });
  if (i.mode === 'clash') { const t = Object.entries(n).sort((a, b) => b[1] - a[1])[0][0]; s.wins[t] = (s.wins[t] || 0) + 1; }
  if (i.mode === 'tod' && !i.choice) E.chooseSide(s, un(Object.keys(i.alt)));
  const ecrits = i.mode === 'fill' ? P.map(p => ({ x: 'une réponse de ' + p.name, by: p.id })) : null, c2 = i.card && C.BY_ID.get(i.card);
  E.note(s, i, { deck: c2 && c2.deck, n: ecrits ? { 0: 1, 1: 3 } : n, votes: i.show && !ecrits ? votes : null, ecrits, passe: al() < .1, coin: deck === 'coin' ? { named: un(P.filter(p => p.id !== i.active[0])).id, montre: al() < .5 } : null, pris: i.mode === 'impostor' ? al() < .5 : null });
}
function serie(tone, o) {
  const pr = E.PRESETS[tone], P = joueurs((o && o.n) || 5, o && o.lim), st = { history: {}, vu: {}, amis: {}, gout: {}, np: 0 }, r = { cartes: 0, rappels: 0, tetes: 0, doubles: 0, dyn: 0, hot: 0, revues: [], jeux: {}, sol: {}, types: {}, tet: 0, proches: 0, ev: 0 };
  for (let k = 0; k < ((o && o.parties) || NB); k++) {
    st.np++; const ctx = { cards: C.CARDS, byId: id => C.BY_ID.get(id), hidden: new Set(), favs: new Set(o && o.favs || []), ...st };
    const s = E.create({ players: P, modes: (o && o.modes) || pr.modes, ax: E.axObj(pr.ax), hot: pr.hot, tone, auto: true, len: LEN, only: !!(o && o.modes), events: true }); s.rng = Math.floor(al() * 4e9); let re = 0, n = 0, avant = null; const noms = {};
    const max = E.plafond(s, P);
    for (let j = 0; j < LEN; j++) {
      const x = E.next(s, ctx); if (x.exhausted) { dit(false, tone + ' épuisé à ' + j + ' : ' + x.exhausted); break; }
      const i = s.hist[s.idx], fait0 = i.card && (st.history[i.card] || 0); manche(s, i, P); const c = i.card && C.BY_ID.get(i.card), L = E.vues(i, ctx);
      if (c) {
        n++; r.jeux[c.mode] = (r.jeux[c.mode] || 0) + 1; if (i.echo) { r.rappels++; r.types[i.echo] = (r.types[i.echo] || 0) + 1; } if (i.sur) r.tetes++; if (c.queue) r.doubles++; if (c.main) r.dyn++; if (c.ax.s >= 3) r.hot++;
        if (!i.echo && (c.main ? st.history['~' + c.main + i.vars[c.main]] : c.mode === 'tod' ? st.history[c.id] : fait0)) re++;
        if (avant && c.motifs.some(m => avant.motifs.includes(m))) r.proches++; avant = c;
        for (const l of ['fr', 'en']) { const t = C.resolve(c[l], { lang: l, name: id => s.names[id], gender: id => (P.find(p => p.id === id) || {}).gender, map: i.map, vars: i.vars, x: i.x }); dit(!/[{}…]…|\{|\}|undefined|\bnull\b|NaN/.test(t) && !(i.echo && /«\s*»|“”/.test(t)), i.card + ' ' + t); if (process.env.VOIR && l === (process.env.VOIR === 'en' ? 'en' : 'fr') && (i.echo || c.main) && k < 3) console.log((i.echo || c.id) + ' [' + c.deck + '] ' + t); }
        if (tone === 'work') dit(c.work || c.clean, 'travail ' + c.id);
        dit(Object.values(i.vars || {}).every((v, q) => (C.VARS[Object.keys(i.vars)[q]][v].s || 0) <= max), 'valeur osée ' + c.id);
        dit([...(i.active || [])].every(id => E.allows(P.find(p => p.id === id), c, true)) && Object.values(i.map || {}).every(id => E.allows(P.find(p => p.id === id), c, false)), 'limite ' + c.id);
        dit(new Set(Object.values(i.map || {})).size === Object.values(i.map || {}).length, 'doublon ' + c.id);
      } else r.ev++;
      [...(i.active || []), ...(i.named || []), ...(i.sur ? [i.sur] : [])].forEach(id => { noms[id] = (noms[id] || 0) + 1; r.sol[id] = (r.sol[id] || 0) + 1; }); L.forEach(id => { st.history[id] = (st.history[id] || 0) + 1; st.vu[id] = st.np; }); r.cartes++;
    }
    const v = P.map(p => noms[p.id] || 0); r.tet = Math.max(r.tet, Math.max(...v) - Math.min(...v)); r.revues.push(Math.round(re / Math.max(1, n) * 100));
    P.forEach((p, q) => { st.amis[p.id] = { sn: (s.mem.sn || {})[p.id] || '', ti: ['Avocat du diable', 'Devil’s Advocate'], np: st.np, rep: (st.amis[p.id] || {}).rep || {} }; const R = s.mem.rep[p.id] || {}; for (const x in R) st.amis[p.id].rep[x] = (st.amis[p.id].rep[x] || 0) + R[x]; });
  }
  const pc = x => Math.round(x / r.cartes * 1000) / 10 + ' %', prem = r.revues.findIndex(x => x > 0) + 1;
  console.log('\n' + (o && o.nom || tone) + ' · ' + r.revues.length + ' parties de ' + LEN + ' cartes, ' + P.length + ' joueurs');
  console.log('  première carte déjà vue : ' + (prem ? 'partie ' + prem : 'jamais') + ' · déjà vues, parties 1-20 / 21-50 / 51-100 : ' + [[0, 20], [20, 50], [50, 100]].map(([a, b]) => { const l = r.revues.slice(a, b); return l.length ? Math.round(l.reduce((x, y) => x + y, 0) / l.length) + ' %' : '-'; }).join(' / '));
  console.log('  rappels ' + pc(r.rappels) + ' · dans la tête ' + pc(r.tetes) + ' · double fond ' + pc(r.doubles) + ' · dynamiques ' + pc(r.dyn) + ' · osées ' + pc(r.hot) + ' · même idée deux fois de suite ' + pc(r.proches));
  console.log('  sollicitations ' + JSON.stringify(Object.values(r.sol)) + ' · plus grand écart dans une partie ' + r.tet); console.log('  jeux ' + JSON.stringify(r.jeux) + ' · rappels ' + JSON.stringify(r.types));
}
serie('friends'); serie('party'); serie('close', { n: 4 }); serie('meet', { parties: Math.min(NB, 30) }); serie('work', { parties: Math.min(NB, 20), n: 6 });
serie('friends', { nom: 'une personne réservée', parties: Math.min(NB, 30), lim: { 1: { intimate: false, dark: false, flirt: false, physical: false } } }); serie('friends', { nom: 'à trois', parties: Math.min(NB, 30), n: 3 }); serie('friends', { nom: 'à deux', parties: Math.min(NB, 10), n: 2, modes: undefined });
Object.keys(C.MODES).filter(m => m !== 'chaos').forEach(m => serie('party', { nom: 'seulement ' + m, modes: [m], parties: Math.min(NB, 4), n: 5 }));
const ko = C.validate().filter(x => !x.ok); console.log('\nCartes : ' + C.CARDS.length + ' · contrôle : ' + (ko.length ? JSON.stringify(ko) : 'tout est bon')); console.log(faux.length ? 'PROBLÈMES\n' + faux.join('\n') : 'Aucun problème.'); process.exit(faux.length || ko.length ? 1 : 0);
