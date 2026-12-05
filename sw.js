// Offline-Unterstützung: eigene Dateien erst aus dem Netz (immer aktuell), sonst aus dem Zwischenspeicher.
// Feste Versionen vom CDN (three@0.160.0) und Schriftdateien ändern sich nie: direkt aus dem Zwischenspeicher (schnellerer Start).
const CACHE = 'hexwelt-v37';
const CORE = ['./', 'index.html', 'style.css', 'manifest.webmanifest', 'icons/icon.svg', 'icons/icon-192.png',
  'src/main.js', 'src/hex.js', 'src/geo.js', 'src/ui.js', 'src/icons.js', 'src/settings.js', 'src/i18n.js', 'src/audio.js',
  'src/render.js', 'src/fx.js', 'src/thumbs.js', 'src/screens.js', 'src/terrain.js', 'src/detail.js', 'src/grass.js', 'src/themes/index.js', 'src/themes/skandinavien.js', 'src/themes/mittelmeer.js', 'src/themes/kit.js', 'src/themes/ambient.js', 'src/themes/japan.js', 'src/themes/wueste.js', 'src/themes/tropen.js', 'src/themes/kanada.js', 'src/themes/schwebend.js', 'src/themes/common.js', 'src/themes/schottland.js', 'src/themes/niederlande.js', 'src/themes/island.js', 'src/themes/marokko.js', 'src/themes/australien.js', 'src/themes/kenia.js', 'src/themes/indien.js', 'src/themes/china.js', 'src/themes/peru.js', 'src/themes/mexiko.js'];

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
  const fixed = (url.hostname === 'cdn.jsdelivr.net' && /@\d+\.\d+\.\d+\//.test(url.pathname)) || url.hostname === 'fonts.gstatic.com';
  if (fixed) {
    e.respondWith(caches.match(req).then((hit) => hit || fetch(req).then((res) => {
      if (res.ok || res.type === 'opaque') { const copy = res.clone(); caches.open(CACHE).then((c) => c.put(req, copy)); }
      return res;
    })));
    return;
  }
  e.respondWith(
    fetch(req).then((res) => {
      if (res.ok || res.type === 'opaque') { const copy = res.clone(); caches.open(CACHE).then((c) => c.put(req, copy)); }
      return res;
    }).catch(() => caches.match(req).then((r) => r || caches.match('index.html'))),
  );
});
