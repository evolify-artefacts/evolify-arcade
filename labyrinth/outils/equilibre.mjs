import { build } from 'esbuild'; import { rmSync } from 'node:fs'; import { spawnSync } from 'node:child_process';
const OUT = `dist-test/equilibre-${process.pid}.mjs`;
await build({ entryPoints: ['outils/equilibre.ts'], outfile: OUT, bundle: true, platform: 'node', format: 'esm', logLevel: 'error' }); spawnSync('node', [OUT, ...process.argv.slice(2)], { stdio: 'inherit' }); rmSync(OUT, { force: true });
