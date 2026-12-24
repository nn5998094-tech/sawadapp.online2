/* سواد أونلاين — Service Worker (v20)
 * - تحديث فوري بدون كاش قديم: cache: 'no-store' عند جلب index.html والملفات الأساسية
 * - يمسح أي كاش قديم تلقائياً عند كل نشر جديد لرقم VERSION
 * - لا يتدخل إطلاقاً في Firebase / Agora / WebRTC
 */
const VERSION = 'v29';
const SHELL_CACHE = 'sawad-shell-' + VERSION;
const ASSET_CACHE = 'sawad-assets-v1';
const LIB_CACHE = 'sawad-libs-' + VERSION;

const SHELL = [
  './',
  'index.html',
  'manifest.json',
  'icons/icon-192.png',
  'icons/icon-512.png',
  'icons/icon.svg',
  'icons/apple-touch-icon.png'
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
  event.waitUntil(
    caches.open(SHELL_CACHE).then((cache) =>
      Promise.all(SHELL.map((url) =>
        fetch(new Request(url, { cache: 'no-store' }))
          .then((res) => (res && res.ok ? cache.put(url, res) : null))
          .catch(() => {})
      ))
    ).then(() => self.skipWaiting())
  );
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

async function networkFirstNoStore(request, cacheName, fallbackUrl) {
  const cache = await caches.open(cacheName);
  try {
    const reqUrl = typeof request === 'string' ? request : request.url;
    const fresh = await fetch(reqUrl, { cache: 'no-store' });
    if (fresh && fresh.ok) cache.put(request, fresh.clone()).catch(() => {});
    return fresh;
  } catch (err) {
    const cached = (await cache.match(request, { ignoreSearch: true })) || (fallbackUrl && await cache.match(fallbackUrl));
    if (cached) return cached;
    throw err;
  }
}

async function cacheFirst(request, cacheName) {
  const cache = await caches.open(cacheName);
  const hit = await cache.match(request);
  if (hit) return hit;
  const res = await fetch(request);
  if (res && res.ok && res.status === 200) cache.put(request, res.clone()).catch(() => {});
  return res;
}

async function staleWhileRevalidate(request, cacheName) {
  const cache = await caches.open(cacheName);
  const hit = await cache.match(request);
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
      event.respondWith(networkFirstNoStore(req, SHELL_CACHE, 'index.html'));
      return;
    }
    if (url.pathname.includes('/assets/')) {
      event.respondWith(cacheFirst(req, ASSET_CACHE));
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
