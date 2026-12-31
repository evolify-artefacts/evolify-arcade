/* sort en JSON tout ce que le conteur doit dire : { paquet: [[clé, phrase]] } */
import { build } from 'esbuild';
const r = await build({ entryPoints: ['src/content/worlds.ts'], bundle: true, format: 'esm', write: false, logLevel: 'error' }), m = await import('data:text/javascript;base64,' + Buffer.from(r.outputFiles[0].text).toString('base64')), o = {};
for (const p of m.PAQUETS) o[p] = [...new Map(m.paquet(p).map(([a, d]) => [m.cle(a), d.replace(/\u2060/g, '').replace(/\u00a0/g, ' ')]))];
console.log(JSON.stringify(o));
