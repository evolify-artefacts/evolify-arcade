import { build } from 'esbuild'; import { rmSync } from 'node:fs';
await build({ entryPoints: ['outils/equilibre.ts'], outfile: 'dist-sim/equilibre.mjs', bundle: true, platform: 'node', format: 'esm', logLevel: 'error' }); await import(new URL('../dist-sim/equilibre.mjs', import.meta.url).href); rmSync('dist-sim', { recursive: true, force: true });
