/* prépare dist-artefact/ : la version publiée dans Claude (pas de service worker, pas de relais, lien d'invitation vers l'artefact) */
import { cpSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
const LIEN = 'https://claude.ai/artifact/RNwB4GwpsLWeFk4BDY4KCt'; const D = 'dist-artefact'; rmSync(D, { recursive: true, force: true }); cpSync('dist', D, { recursive: true });
for (const f of ['sw.js', 'manifest.webmanifest', 'icons/icon-192.png', 'icons/icon-512.png', 'icons/icon-maskable.png', 'icons/icon-180.png']) rmSync(`${D}/${f}`);
writeFileSync(`${D}/index.html`, readFileSync(`${D}/index.html`, 'utf8').replace(/<link rel="(manifest|apple-touch-icon)"[^>]*>\n/g, ''));
writeFileSync(`${D}/config.js`, `/* version Claude : la partie à deux passe par la salle de l'artefact */\nwindow.CHECKMATE_CONFIG = { relays: [], stun: [], artifact: ${JSON.stringify(LIEN)} };\n`);
