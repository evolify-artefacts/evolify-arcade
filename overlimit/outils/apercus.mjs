/* Dessine une fois pour toutes les vignettes de l'écran Style et les icônes, avec le vrai code du jeu.
   À relancer après avoir modifié une carte, un dos, une enceinte ou un fond : npm run dev, puis npm run apercus (demande Playwright). */
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'; import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)('playwright'), url = process.argv[2] || 'http://localhost:5205'; mkdirSync('public/apercus', { recursive: true });
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }), save = (n, d) => writeFileSync(`public/apercus/${n}.webp`, Buffer.from(d.split(',')[1], 'base64')), N = 4;
const run = async k => { const p = await b.newPage({ viewport: { width: 400, height: 275 } }); await p.goto(url + '/planche.html'); await p.waitForFunction('window.apercus'); const { cartes, scenes } = await p.evaluate('({cartes:apercus.cartes,scenes:apercus.scenes})');
  for (let i = k; i < cartes.length; i += N) save(cartes[i], await p.evaluate(n => apercus.carte(n), cartes[i]));
  for (let i = k; i < scenes.length; i += N) { await p.evaluate(n => apercus.scene(n), scenes[i]); const d = 'data:image/png;base64,' + (await p.screenshot()).toString('base64'); save(scenes[i], await p.evaluate(async d => { const m = new Image(); m.src = d; await m.decode(); const c = document.createElement('canvas'); c.width = m.width; c.height = m.height; c.getContext('2d').drawImage(m, 0, 0); return c.toDataURL('image/webp', .84); }, d)); } };
await Promise.all(Array.from({ length: N }, (_, k) => run(k)));
/* icônes : le fichier icon.svg sans coins arrondis, et une version plus petite dans son cadre pour Android */
const svg = readFileSync('public/icons/icon.svg', 'utf8').replace(/ rx="\d+"/g, ''), p = await b.newPage(); for (const [n, s, k] of [['icon-180', 180, 1], ['icon-192', 192, 1], ['icon-512', 512, 1], ['maskable-512', 512, .8]]) { await p.setViewportSize({ width: s, height: s }); await p.setContent(`<body style="margin:0;background:linear-gradient(90deg,#c9f227 50%,#ff4326 50%);overflow:hidden"><div style="width:${s}px;height:${s}px;transform:scale(${k})">${svg.replace('<svg', '<svg width="100%" height="100%"')}</div>`); await p.screenshot({ path: `public/icons/${n}.png` }); }
await b.close(); console.log('vignettes prêtes');
