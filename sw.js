/* Offline-Hülle: App-Dateien aus dem Cache, im Hintergrund aktualisieren.
 * Anfragen an GitHub laufen nie über den Cache. */
const CACHE = 'chad-app-v40';
const ASSETS = ['./', 'index.html', 'styles.css', 'app.js', 'manifest.webmanifest', 'icons/icon-192.png', 'icons/icon-512.png', 'icons/badge-96.png', 'sounds/ding.wav', 'body/front.webp', 'body/back.webp'];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(ASSETS.map((u) => new Request(u, { cache: 'reload' })))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== self.location.origin) return;
  e.respondWith(caches.open(CACHE).then(async (cache) => {
    const cached = await cache.match(e.request, { ignoreSearch: true });
    const fresh = fetch(e.request).then((res) => { if (res.ok) cache.put(e.request, res.clone()); return res; }).catch(() => null);
    return cached || (await fresh) || (e.request.mode === 'navigate' ? cache.match('index.html') : Response.error());
  }));
});

/* Mitteilung zur Pause: Antippen holt die App nach vorn, "Weiter" beendet die Pause. */
self.addEventListener('notificationclick', (e) => {
  e.notification.close();
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((cs) => {
    const c = cs[0];
    if (e.action === 'skip') { if (c) c.postMessage({ type: 'skip-rest' }); return null; }
    return c ? c.focus() : self.clients.openWindow('./');
  }));
});
