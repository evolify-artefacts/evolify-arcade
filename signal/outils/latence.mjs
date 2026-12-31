import { build } from 'esbuild'; import { rmSync } from 'node:fs';
await build({ entryPoints: ['outils/latence.ts'], outfile: 'dist-test/latence.mjs', bundle: true, platform: 'node', format: 'esm', logLevel: 'error' }); await import(new URL('../dist-test/latence.mjs', import.meta.url).href); rmSync('dist-test', { recursive: true, force: true });
