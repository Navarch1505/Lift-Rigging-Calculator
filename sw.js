// Offline cache for Lift Rigging Calculator. Bump CACHE with each revision.
const CACHE = 'lrc-rev01';
const ASSETS = ["./", "index.html", "engine.js", "manifest.webmanifest", "fonts/barlow-400.woff2", "fonts/barlow-600.woff2", "fonts/barlowcond-600.woff2", "fonts/barlowcond-700.woff2", "icons/icon-192.png", "icons/icon-512.png", "icons/icon-maskable-512.png", "icons/apple-touch-icon.png", "icons/favicon-32.png"];
self.addEventListener('install', e => e.waitUntil(caches.open(CACHE).then(c => c.addAll(ASSETS)).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  e.respondWith(caches.match(e.request, { ignoreSearch: true }).then(r => r || fetch(e.request)));
});
