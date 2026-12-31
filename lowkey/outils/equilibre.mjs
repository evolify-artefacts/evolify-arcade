import { build } from 'esbuild'; import { spawnSync } from 'node:child_process';
await build({ entryPoints: ['outils/equilibre.ts'], outfile: 'dist-test/equilibre.mjs', bundle: true, platform: 'node', format: 'esm', logLevel: 'error' });
process.exit(spawnSync('node', ['dist-test/equilibre.mjs', ...process.argv.slice(2)], { stdio: 'inherit' }).status);
