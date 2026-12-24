/* سواد أونلاين — Service Worker
 * - الصفحة الرئيسية: الشبكة أولاً (التحديثات تصل فوراً) مع نسخة احتياطية بدون إنترنت
 * - الملفات المضمّنة في assets/ (أسماؤها مشتقة من المحتوى): الكاش أولاً
 * - مكتبات CDN: تُحدَّث في الخلفية
 * - Firebase / Agora / WebRTC وكل ما هو مباشر: لا يتدخل فيه إطلاقاً
 * غيّر رقم VERSION عند كل نشر لإجبار الأجهزة على تجديد الكاش.
 */
const VERSION = 'v8';
const SHELL_CACHE = 'sawad-shell-' + VERSION;
const ASSET_CACHE = 'sawad-assets-v1';   // محتوى ثابت بأسماء هاش، لا يحتاج لتغيير الرقم
const LIB_CACHE = 'sawad-libs-' + VERSION;

const SHELL = [
  './',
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
  'www.gstatic.com'          // firebase-*-compat.js فقط (انظر الشرط في fetch)
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(SHELL_CACHE).then((cache) =>
      Promise.all(SHELL.map((url) => cache.add(url).catch(() => {})))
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
  );
});

self.addEventListener('message', (event) => {
  if (event.data === 'skipWaiting') self.skipWaiting();
});

async function networkFirst(request, cacheName, fallbackUrl) {
  const cache = await caches.open(cacheName);
  try {
    const fresh = await fetch(request);
    if (fresh && fresh.ok) cache.put(request, fresh.clone()).catch(() => {});
    return fresh;
  } catch (err) {
    const cached = (await cache.match(request, { ignoreSearch: true })) || (fallbackUrl && await cache.match(fallbackUrl));
    if (cached) return cached;
    throw err;
  }
}

// افتح المحفوظ فوراً، وراجع التحديث في الخلفية
async function openPage(event) {
  const cache = await caches.open(SHELL_CACHE);
  const saved = await cache.match('./');
  const update = fetch(event.request.url, { cache: 'no-cache' }).then(async (res) => {
    if (!res.ok) return res;
    const tag = (r) => r && (r.headers.get('etag') || r.headers.get('last-modified'));
    const changed = saved && tag(saved) !== tag(res);
    await cache.put('./', res.clone());
    if (changed) setTimeout(async () => (await self.clients.matchAll()).forEach((c) => c.postMessage('sawad-updated')), 1500);
    return res;
  });
  if (saved) { event.waitUntil(update.catch(() => {})); return saved; }
  return update;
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
  // الفيديو/الصوت يستخدم Range — اتركه للمتصفح مباشرة
  if (req.headers.has('range')) return;

  const url = new URL(req.url);

  if (url.origin === self.location.origin) {
    // صفحة التطبيق
    if (req.mode === 'navigate') {
      event.respondWith(openPage(event));
      return;
    }
    // ملفات الميديا المستخرجة (أسماؤها هاش المحتوى → ثابتة للأبد)
    if (url.pathname.includes('/assets/')) {
      event.respondWith(cacheFirst(req, ASSET_CACHE));
      return;
    }
    // sw.js نفسه لا يُخزَّن
    if (url.pathname.endsWith('/sw.js')) return;
    // باقي الملفات (manifest, icons, vendor)
    event.respondWith(staleWhileRevalidate(req, SHELL_CACHE));
    return;
  }

  // مكتبات CDN فقط
  if (CDN_HOSTS.includes(url.hostname)) {
    if (url.hostname === 'www.gstatic.com' && !url.pathname.startsWith('/firebasejs/')) return;
    event.respondWith(staleWhileRevalidate(req, LIB_CACHE));
  }
  // أي شيء آخر (firebaseio, googleapis, agora, ...) يمر مباشرة بدون تدخل
});
