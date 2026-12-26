/* Sawad Online — Service Worker (v100)
 * - Instant launch from cache (never blocks splash screen re-downloading 21MB index.html)
 * - Purges all old caches cleanly on VERSION bump
 */
const VERSION = 'v100';
const SHELL_CACHE = 'sawad-shell-' + VERSION;
const ASSET_CACHE = 'sawad-assets-' + VERSION;
const LIB_CACHE = 'sawad-libs-' + VERSION;

const SHELL = [
  './',
  'index.html',
  'manifest.json',
  'icon-192.png',
  'icon-512.png',
  'icon.svg',
  'apple-touch-icon.png'
];

const PACK_CACHE = 'sawad-pack'; // الصور: بتنزل مرة واحدة وتفضل مع التحديثات

const CDN_HOSTS = [
  'cdn.tailwindcss.com',
  'unpkg.com',
  'cdn.jsdelivr.net',
  'fonts.googleapis.com',
  'fonts.gstatic.com',
  'www.gstatic.com'
];

self.addEventListener('install', (event) => {
  event.waitUntil((async () => {
    const cache = await caches.open(SHELL_CACHE);
    const page = await fetch('index.html?v=' + VERSION, { cache: 'reload' });
    if (!page.ok) throw new Error('index ' + page.status);
    const pack = (await page.clone().text()).match(/assets\.js\?h=\w+/);
    if (pack) {
      const pc = await caches.open(PACK_CACHE);
      if (!(await pc.match(pack[0]))) {
        const res = await fetch(pack[0]);
        if (!res.ok) throw new Error('assets ' + res.status);
        await pc.put(pack[0], res);
      }
      const keep = new URL(pack[0], self.location.href).href;
      for (const k of await pc.keys()) if (k.url !== keep) await pc.delete(k);
    }
    await cache.put('./', page.clone());
    await cache.put('index.html', page);
    await Promise.all(SHELL.filter((u) => u !== './' && u !== 'index.html').map((url) =>
      fetch(url).then((res) => (res && res.ok ? cache.put(url, res) : null)).catch(() => {})
    ));
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys
        .filter((k) => k.startsWith('sawad-') && k !== SHELL_CACHE && k !== ASSET_CACHE && k !== LIB_CACHE && k !== PACK_CACHE)
        .map((k) => caches.delete(k)))
    ).then(() => self.clients.claim())
     .then(() => self.clients.matchAll({ type: 'window', includeUncontrolled: true }))
     .then((clients) => clients.forEach((c) => {
       try { c.postMessage({ type: 'SW_UPDATED', version: VERSION }); } catch (e) {}
     }))
  );
});

self.addEventListener('message', (event) => {
  if (event.data === 'skipWaiting') self.skipWaiting();
});

async function staleWhileRevalidate(request, cacheName, fallbackUrl) {
  const cache = await caches.open(cacheName);
  const hit = (await cache.match(request, { ignoreSearch: true })) || (fallbackUrl && await cache.match(fallbackUrl));
  const update = fetch(request).then((res) => {
    if (res && (res.ok || res.type === 'opaque')) cache.put(request, res.clone()).catch(() => {});
    return res;
  }).catch(() => null);
  return hit || (await update) || Response.error();
}

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  if (req.headers.has('range')) return;

  const url = new URL(req.url);
  if (url.origin === self.location.origin) {
    if (url.pathname.endsWith('/sw.js')) return;
    if (req.mode === 'navigate' || url.pathname.endsWith('/index.html') || url.pathname.endsWith('/')) {
      event.respondWith(caches.open(SHELL_CACHE).then(async (cache) =>
        (await cache.match('index.html')) || fetch(req)));
      return;
    }
    if (url.pathname.endsWith('/assets.js')) {
      event.respondWith(caches.open(PACK_CACHE).then(async (pc) => {
        const hit = await pc.match(req);
        if (hit) return hit;
        const res = await fetch(req);
        if (res.ok) pc.put(req, res.clone()).catch(() => {});
        return res;
      }));
      return;
    }
    event.respondWith(staleWhileRevalidate(req, SHELL_CACHE));
    return;
  }

  if (CDN_HOSTS.includes(url.hostname)) {
    if (url.hostname === 'www.gstatic.com' && !url.pathname.startsWith('/firebasejs/')) return;
    event.respondWith(staleWhileRevalidate(req, LIB_CACHE));
  }
});
