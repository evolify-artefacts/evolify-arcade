/* Rassemble tous les jeux dans _site/, chacun dans son sous-dossier, avec la page d'accueil.
   node outils/assembler.mjs            assemble tout
   node outils/assembler.mjs --verifier installe, vérifie les types et lance les tests avant */
import { execFileSync } from 'node:child_process';
import { cpSync, existsSync, mkdirSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';
process.chdir(fileURLToPath(new URL('..', import.meta.url)));

const jeux = JSON.parse(readFileSync('jeux.json', 'utf8')), verifier = process.argv.includes('--verifier');
const npm = (cwd, ...a) => execFileSync('npm', a, { cwd, stdio: 'inherit' });
const parcourir = d => readdirSync(d).flatMap(f => { const p = d + '/' + f; return statSync(p).isDirectory() ? parcourir(p) : [p]; });
rmSync('_site', { recursive: true, force: true }); mkdirSync('_site'); writeFileSync('_site/.nojekyll', '');

for (const { id } of jeux) {
  console.log(`\n=== ${id}`);
  const but = `_site/${id}`;
  if (existsSync(`${id}/package.json`)) {
    if (verifier || !existsSync(`${id}/node_modules`)) npm(id, 'ci', '--no-audit', '--no-fund');
    if (verifier) { npm(id, 'run', 'types'); npm(id, 'test'); }
    npm(id, 'run', 'build');
    cpSync(`${id}/dist`, but, { recursive: true });
  } else {
    /* site statique : copié tel quel, sans les fichiers de travail */
    if (verifier && existsSync(`${id}/tests/regles.test.js`)) execFileSync('node', ['tests/regles.test.js'], { cwd: id, stdio: 'inherit' });
    cpSync(id, but, { recursive: true, filter: p => !/^[^/]+\/(tests|outils|supabase|README\.md)$/.test(p.replaceAll('\\', '/')) });
    const sw = `${but}/sw.js`, code = existsSync(sw) ? readFileSync(sw, 'utf8') : '';
    if (code.includes('__LISTE__')) {
      const l = parcourir(but).map(p => p.slice(but.length + 1)).filter(p => !/^(sw\.js|config\.js|LICENSE|\.nojekyll)$/.test(p)).sort(), h = createHash('sha1');
      for (const p of l) h.update(readFileSync(`${but}/${p}`));
      writeFileSync(sw, code.replace('__LISTE__', JSON.stringify(l)).replace('__VERSION__', h.digest('hex').slice(0, 10)));
    }
  }
  if (!existsSync(`${but}/index.html`)) throw new Error(`${id} : pas de page index.html`);
}

/* page d'accueil */
const html = s => s.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('"', '&quot;');
const icone = id => ['icons/icon-maskable-512.png', 'icons/icon-512.png'].find(p => existsSync(`_site/${id}/${p}`) && (p.includes('maskable') ? ['after', 'la-cave', 'scoreboard'].includes(id) : true));
cpSync('accueil', '_site', { recursive: true });
writeFileSync('_site/index.html', readFileSync('accueil/index.html', 'utf8').replace('<!--JEUX-->', jeux.map(j =>
  `<li><a href="${j.id}/"><img src="${j.id}/${icone(j.id)}" alt="" width="512" height="512"><span class="t"><b>${html(j.nom)}</b><span>${html(j.quoi)}</span>${j.joueurs ? `<small>${j.joueurs} joueurs</small>` : ''}</span></a></li>`).join('\n')));
console.log(`\n${jeux.length} jeux dans _site/`);
