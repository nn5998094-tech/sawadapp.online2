/* Sawad Online — Service Worker (v58)
 * - Network-First for index.html so clients always get the latest images/frames/fixes
 * - Falls back cleanly to cache when offline or slow network
 * - Purges all stale caches automatically on VERSION bump
 */
const VERSION = 'v58';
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
    const page = await fetch('index.html?v=' + VERSION, { cache: 'no-store' });
    if (!page.ok) throw new Error('index ' + page.status);
    await cache.put('./', page.clone());
    await cache.put('index.html', page);
    await Promise.all(SHELL.filter((u) => u !== './' && u !== 'index.html').map((url) =>
      fetch(url, { cache: 'no-store' }).then((res) => (res && res.ok ? cache.put(url, res) : null)).catch(() => {})
    ));
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys
        .filter((k) => k.startsWith('sawad-') && k !== SHELL_CACHE && k !== ASSET_CACHE && k !== LIB_CACHE)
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

async function networkFirst(request, cacheName, fallbackUrl, timeoutMs = 4500) {
  const cache = await caches.open(cacheName);
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const fresh = await fetch(request, { cache: 'no-store', signal: controller.signal });
    clearTimeout(timer);
    if (fresh && fresh.ok) {
      cache.put('./', fresh.clone()).catch(() => {});
      cache.put('index.html', fresh.clone()).catch(() => {});
    }
    return fresh;
  } catch (e) {
    clearTimeout(timer);
    const cached = (await cache.match(request, { ignoreSearch: true })) || (fallbackUrl && await cache.match(fallbackUrl));
    if (cached) return cached;
    return fetch(request);
  }
}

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
      event.respondWith(networkFirst(req, SHELL_CACHE, 'index.html', 6000));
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
