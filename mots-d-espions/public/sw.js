/* MOTS D'ESPIONS — mode hors ligne : tout le jeu est gardé sur l'appareil. La liste et la version sont écrites à l'assemblage. */
const V = 'mots-d-espions-__VERSION__', L = __LISTE__;
self.addEventListener('install', e => e.waitUntil(caches.open(V).then(c => c.addAll(['./', 'config.js', ...L].map(u => new Request(u, { cache: 'reload' })))).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x.startsWith('mots-d-espions-') && x !== V).map(x => caches.delete(x)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url); if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  /* la page et les réglages : réseau d'abord, copie si hors ligne ; le reste : copie d'abord */
  const fresh = e.request.mode === 'navigate' || u.pathname.endsWith('/config.js');
  e.respondWith(caches.open(V).then(async c => { const key = e.request.mode === 'navigate' ? './' : e.request, hit = await c.match(key, { ignoreSearch: true }); if (hit && !fresh) return hit; try { const r = await Promise.race([fetch(e.request), new Promise((_, n) => setTimeout(() => n(0), hit ? 2500 : 30000))]); if (r.ok && fresh) c.put(key, r.clone()); return r; } catch (x) { if (hit) return hit; throw x; } }));
});
