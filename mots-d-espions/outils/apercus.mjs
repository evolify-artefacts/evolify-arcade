/* dessine les icônes à partir de public/icons/icon.svg : npm run apercus (demande Playwright) */
import { readFileSync } from 'node:fs'; import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)('playwright'), b = await chromium.launch(), p = await b.newPage(), svg = readFileSync('public/icons/icon.svg', 'utf8').replace(/ rx="114"/, '');
for (const [n, s, k] of [['icon-180', 180, 1], ['icon-192', 192, 1], ['icon-512', 512, 1], ['maskable-512', 512, .8]]) { await p.setViewportSize({ width: s, height: s }); await p.setContent(`<body style="margin:0;background:#f2ab9c;overflow:hidden"><div style="width:${s}px;height:${s}px;transform:scale(${k})">${svg.replace('<svg', '<svg width="100%" height="100%"')}</div>`); await p.screenshot({ path: `public/icons/${n}.png` }); }
await b.close(); console.log('icônes prêtes');
