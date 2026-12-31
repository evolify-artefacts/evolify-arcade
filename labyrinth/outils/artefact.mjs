/* prépare dist-artefact/ : la version publiée dans Claude (pas de service worker, pas de relais, lien d'invitation vers l'artefact) */
import { cpSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
const LIEN = 'https://claude.ai/artifact/EoeipBt6vshWuYaGXMwya2', D = 'dist-artefact'; rmSync(D, { recursive: true, force: true }); cpSync('dist', D, { recursive: true });
for (const f of ['sw.js', 'manifest.webmanifest', 'vendor/scan.js', 'licences/jsqr.txt', 'icons/icon-192.png', 'icons/icon-512.png', 'icons/maskable-512.png', 'icons/icon-180.png', 'planche.html', 'js/planche.js']) rmSync(`${D}/${f}`, { force: true });
/* une seule page de licences, pour publier moins de fichiers */
const T = [...readdirSync(`${D}/fonts`).filter(f => f.endsWith('.txt')).map(f => `${D}/fonts/${f}`), ...readdirSync(`${D}/licences`).map(f => `${D}/licences/${f}`)], txt = T.map(f => `===== ${f.split('/').pop().replace(/LICENSE-|\.txt/g, '')} =====\n\n${readFileSync(f, 'utf8')}`).join('\n\n'); T.forEach(f => rmSync(f)); writeFileSync(`${D}/licences/toutes.txt`, txt);
writeFileSync(`${D}/index.html`, readFileSync(`${D}/index.html`, 'utf8').replace(/<link rel="(manifest|apple-touch-icon)"[^>]*>\n/g, ''));
writeFileSync(`${D}/config.js`, `/* version Claude : la partie à plusieurs passe par la salle de l'artefact */\nwindow.LABYRINTH_CONFIG = { relays: [], stun: [], artifact: ${JSON.stringify(LIEN)} };\n`);
