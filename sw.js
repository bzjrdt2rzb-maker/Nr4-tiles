// Offline-Unterstützung: erst Netz (immer aktuell), sonst Zwischenspeicher
const CACHE = 'hexwelt-v8';
const CORE = ['./', 'index.html', 'style.css', 'manifest.webmanifest', 'icons/icon.svg', 'icons/icon-192.png',
  'src/main.js', 'src/hex.js', 'src/geo.js', 'src/ui.js', 'src/icons.js', 'src/settings.js', 'src/i18n.js', 'src/audio.js',
  'src/render.js', 'src/fx.js', 'src/thumbs.js', 'src/screens.js', 'src/terrain.js', 'src/detail.js', 'src/grass.js', 'src/themes/index.js', 'src/themes/skandinavien.js'];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(CORE)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  const ours = url.origin === location.origin || url.hostname === 'cdn.jsdelivr.net' || url.hostname.endsWith('gstatic.com') || url.hostname === 'fonts.googleapis.com';
  if (!ours) return;
  e.respondWith(
    fetch(req).then((res) => {
      if (res.ok || res.type === 'opaque') { const copy = res.clone(); caches.open(CACHE).then((c) => c.put(req, copy)); }
      return res;
    }).catch(() => caches.match(req).then((r) => r || caches.match('index.html'))),
  );
});
