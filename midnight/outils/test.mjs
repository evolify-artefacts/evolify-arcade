import { build } from 'esbuild'; import { readdirSync, rmSync } from 'node:fs'; import { spawnSync } from 'node:child_process';
const only = process.argv[2], f = readdirSync('tests').filter(x => only ? x === only + '.ts' || x === only + '.test.ts' : x.endsWith('.test.ts'));
await build({ entryPoints: f.map(x => 'tests/' + x), outdir: 'dist-test', bundle: true, platform: 'node', format: 'esm', outExtension: { '.js': '.mjs' }, external: ['node:*'], logLevel: 'error' });
const r = spawnSync('node', [...(only === 'equilibre' || only === 'cartes' ? [] : ['--test', '--test-reporter=spec']), ...f.map(x => 'dist-test/' + x.replace('.ts', '.mjs'))], { stdio: 'inherit' }); rmSync('dist-test', { recursive: true, force: true }); process.exit(r.status);
