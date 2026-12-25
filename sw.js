// Chroma offline cache. Build stamps the version so updates replace old caches.
const CACHE = 'chroma-3a1e3041dc';
const ASSETS = ['./', 'index.html', 'sample.jpg', 'manifest.webmanifest', 'icon-180.png', 'icon-192.png', 'icon-512.png', 'samples/cinema.jpg', 'samples/creator.jpg', 'samples/film.jpg', 'samples/galli.jpg', 'samples/heritage.jpg', 'samples/mono.jpg', 'samples/postcards.jpg', 'samples/walled.jpg', 'fonts/anton.woff2', 'fonts/cedarville-cursive.woff2', 'fonts/instrument-serif-italic.woff2', 'fonts/instrument-serif.woff2', 'fonts/inter.woff2', 'fonts/mona-sans.woff2', 'fonts/mrs-saint-delafield.woff2', 'fonts/pirata-one.woff2', 'fonts/space-mono-bold.woff2'];
self.addEventListener('install', e => e.waitUntil(caches.open(CACHE).then(c => c.addAll(ASSETS)).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(n => (n.startsWith('chroma-') || n.startsWith('hydrix-')) && n !== CACHE).map(n => caches.delete(n)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  // Android share sheet → Chroma: keep the shared photo for the page to pick up
  if (e.request.method === 'POST' && new URL(e.request.url).pathname.endsWith('/share')) {
    e.respondWith((async () => {
      try {
        const f = (await e.request.formData()).get('photo');
        if (f && f.size) await (await caches.open('share-inbox')).put('shared-photo', new Response(f, { headers: { 'content-type': f.type || 'image/jpeg', 'x-name': encodeURIComponent(f.name || 'Photo') } }));
      } catch (err) {}
      return Response.redirect(new URL('./?share=1', self.registration.scope).href, 303);
    })());
    return;
  }
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(caches.match(e.request, { ignoreSearch: true }).then(hit => hit || fetch(e.request).then(res => {
    if (res.ok && e.request.url.includes('/fonts/')) { const copy = res.clone(); caches.open(CACHE).then(c => c.put(e.request, copy)); }
    return res;
  })));
});
