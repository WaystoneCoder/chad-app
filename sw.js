/* Offline-Hülle: App-Dateien aus dem Cache, im Hintergrund aktualisieren.
 * Anfragen an GitHub laufen nie über den Cache.
 * Kartendaten (map/) haben eigene Caches, die ein Update der App überleben: Kacheln und Ortsnamen je Kartenstand (?v=),
 * einmal geladen bleiben sie am Gerät; map/index.json kommt aus dem Cache und wird im Hintergrund erneuert. */
const CACHE = 'chad-app-v65';
const MAP = 'chad-map-';
const ASSETS = ['./', 'index.html', 'styles.css', 'medal.js', 'land.json', 'app.js', 'manifest.webmanifest', 'icons/icon-192.png', 'icons/icon-512.png', 'icons/badge-96.png', 'sounds/ding.wav', 'body/front.webp', 'body/back.webp', 'vendor/leaflet/leaflet.js', 'vendor/leaflet/leaflet.css'];
let mapSeen = null;
async function mapFetch(req, url) {
  const v = url.searchParams.get('v');
  if (!v) {
    const c = await caches.open(MAP + 'index'), hit = await c.match(url.pathname);
    const fresh = fetch(req).then((res) => { if (res.ok) c.put(url.pathname, res.clone()); return res; }).catch(() => null);
    return hit || (await fresh) || Response.error();
  }
  const c = await caches.open(MAP + v), hit = await c.match(req);
  if (hit) return hit;
  const res = await fetch(req);
  if (res.ok) {
    c.put(req, res.clone());
    if (v !== mapSeen) { mapSeen = v; caches.keys().then((ks) => ks.filter((k) => k.startsWith(MAP) && k !== MAP + v && k !== MAP + 'index').forEach((k) => caches.delete(k))); }      // alter Kartenstand
  }
  return res;
}

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(ASSETS.map((u) => new Request(u, { cache: 'reload' })))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== CACHE && !k.startsWith(MAP)).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== self.location.origin) return;
  if (/\/map\/(?:\d+\/\d+\/\d+|places|index)\.json$/.test(url.pathname)) { e.respondWith(mapFetch(e.request, url).catch(() => Response.error())); return; }
  e.respondWith(caches.open(CACHE).then(async (cache) => {
    const cached = await cache.match(e.request, { ignoreSearch: true });
    const fresh = fetch(e.request).then((res) => { if (res.ok) cache.put(e.request, res.clone()); return res; }).catch(() => null);
    return cached || (await fresh) || (e.request.mode === 'navigate' ? cache.match('index.html') : Response.error());
  }));
});

/* Mitteilungen von Chad (Web-Push, verschickt von der Action im Daten-Repo). Ist die App gerade offen, holt sie nur die neuen Daten. */
self.addEventListener('push', (e) => {
  let m = {}; try { m = e.data.json(); } catch (err) { /* leer */ }
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((cs) => {
    const c = cs.find((x) => x.visibilityState === 'visible');
    if (c && m.k !== 'hello') { c.postMessage({ type: 'fresh' }); return null; }
    return self.registration.showNotification(m.t || 'Chad', { body: m.b || '', tag: 'chad-' + (m.k || 'push'), icon: 'icons/icon-192.png', badge: 'icons/badge-96.png', lang: 'de', data: { u: m.u || '' } });
  }));
});

/* Antippen holt die App nach vorn. Mitteilung zur Pause: „Weiter“ beendet die Pause. Mitteilung von Chad: öffnet die passende Seite. */
self.addEventListener('notificationclick', (e) => {
  e.notification.close();
  const u = (e.notification.data || {}).u || '';
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((cs) => {
    const c = cs[0];
    if (e.action === 'skip') { if (c) c.postMessage({ type: 'skip-rest' }); return null; }
    if (!c) return self.clients.openWindow('./' + (u ? '#' + encodeURIComponent(u) : ''));
    if (u) c.postMessage({ type: 'open', u });
    return c.focus();
  }));
});
