// Service Worker: Offline-Start und automatische Updates. Tagebuch und Produkte liegen in IndexedDB, nicht hier.
// Unter derselben Adresse liegen weitere Apps. Deshalb nur eigene Caches (Präfix) aufräumen
// und die Dateien bei jedem Start ergänzen, falls eine andere App den Cache gelöscht hat.
const PREFIX = 'kalorien-', CACHE = PREFIX + 'v0-12-0';
const SHELL = ['./', './style.css', './app.js', './core.js', './foods.js', './foods2.js', './extra.js', './stats.js', './animals.js', './search.js', './scan.js', './blur.js', './scan-worker.js', './manifest.webmanifest',
  './icons/icon-192.png', './icons/apple-touch-icon.png', './vendor/zxing-reader.js', './vendor/zxing_reader.wasm'];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(SHELL.map((u) => new Request(u, { cache: 'no-cache' })))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k.startsWith(PREFIX) && k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
async function heal() {
  const c = await caches.open(CACHE);
  await Promise.all(SHELL.map(async (u) => { if (!(await c.match(u))) await c.add(u).catch(() => {}); }));
}
async function networkFirst(req) {
  const key = req.mode === 'navigate' ? './' : req;
  try {
    const res = await fetch(req, { cache: 'no-cache', signal: AbortSignal.timeout(4000) });
    if (res.ok) { const copy = res.clone(); (await caches.open(CACHE)).put(key, copy); }
    return res;
  } catch (err) {
    const hit = await caches.match(key, { cacheName: CACHE, ignoreSearch: true });
    if (hit) return hit;
    throw err;
  }
}
async function cacheFirst(req) {
  return (await caches.match(req, { cacheName: CACHE })) || fetch(req);
}
self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== location.origin) return;
  if (e.request.mode === 'navigate') e.waitUntil(heal());
  e.respondWith(url.pathname.includes('/vendor/') ? cacheFirst(e.request) : networkFirst(e.request));
});
