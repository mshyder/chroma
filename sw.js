// Chroma offline cache. Build stamps the version so updates replace old caches.
const CACHE = 'chroma-a725ee9421';
const ASSETS = ['./', 'index.html', 'sample.jpg', 'manifest.webmanifest', 'icon-180.png', 'icon-192.png', 'icon-512.png', 'fonts/anton.woff2', 'fonts/instrument-serif-italic.woff2', 'fonts/instrument-serif.woff2', 'fonts/inter.woff2', 'fonts/mrs-saint-delafield.woff2', 'fonts/noto-nastaliq-urdu.woff2', 'fonts/pirata-one.woff2', 'fonts/space-mono-bold.woff2'];
self.addEventListener('install', e => e.waitUntil(caches.open(CACHE).then(c => c.addAll(ASSETS)).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(n => (n.startsWith('chroma-') || n.startsWith('hydrix-')) && n !== CACHE).map(n => caches.delete(n)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(caches.match(e.request, { ignoreSearch: true }).then(hit => hit || fetch(e.request)));
});
