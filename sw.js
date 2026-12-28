// Chroma offline cache. Build stamps the version so updates replace old caches.
const BUILD = '939972e86d', CACHE = 'chroma-' + BUILD;
const CORE = ['manifest.webmanifest', 'icon-180.png', 'icon-192.png', 'icon-512.png'];   // small, needed at once
const EXTRA = ['sample.jpg', 'samples/cinema.jpg', 'samples/creator.jpg', 'samples/film.jpg', 'samples/galli.jpg', 'samples/heritage.jpg', 'samples/mono.jpg', 'samples/postcards.jpg', 'samples/walled.jpg', 'fonts/anton.woff2', 'fonts/cedarville-cursive.woff2', 'fonts/instrument-serif-italic.woff2', 'fonts/instrument-serif.woff2', 'fonts/inter.woff2', 'fonts/mona-sans.woff2', 'fonts/mrs-saint-delafield.woff2', 'fonts/pirata-one.woff2', 'fonts/space-mono-bold.woff2'];                                                            // photos and fonts: carried over from the last version
// The page is fetched by its build number and never from the browser's own cache, so an old copy cannot be stored as the new version.
async function install() {
  const c = await caches.open(CACHE), page = await fetch('index.html?v=' + BUILD, { cache: 'reload' });
  if (!page.ok || !(await page.clone().text()).includes(BUILD)) throw new Error('The new version is not published everywhere yet');
  await c.put('./', page.clone()); await c.put('index.html', page);
  await c.addAll(CORE.map(u => new Request(u, { cache: 'reload' })));
  await self.skipWaiting();
}
async function activate() {
  const c = await caches.open(CACHE), left = [];
  for (const u of EXTRA) { const old = await caches.match(u); if (old) await c.put(u, old); else left.push(u); }
  for (const n of await caches.keys()) if ((n.startsWith('chroma-') || n.startsWith('hydrix-')) && n !== CACHE) await caches.delete(n);
  await self.clients.claim();
  left.reduce((p, u) => p.then(() => c.add(u)).catch(() => {}), Promise.resolve());       // the rest arrives in the background
}
// Opening the app: the newest page if the connection answers quickly, else the stored one.
async function openPage(req) {
  const c = await caches.open(CACHE), stored = await c.match('./');
  const fresh = fetch(new Request(req.url, { cache: 'no-cache' })).then(async r => { if (r.ok) await c.put('./', r.clone()); return r; });
  if (!stored) return fresh;
  return Promise.race([fresh.then(r => (r.ok ? r : stored)).catch(() => stored), new Promise(r => setTimeout(() => r(stored), 2000))]);
}
self.addEventListener('install', e => e.waitUntil(install()));
self.addEventListener('activate', e => e.waitUntil(activate()));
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
  if (e.request.mode === 'navigate') { e.respondWith(openPage(e.request)); return; }
  e.respondWith(caches.match(e.request, { ignoreSearch: true }).then(hit => hit || fetch(e.request).then(res => {
    if (res.ok && /\/(fonts|samples)\/|sample\.jpg/.test(e.request.url)) { const copy = res.clone(); caches.open(CACHE).then(c => c.put(e.request, copy)); }
    return res;
  })));
});
