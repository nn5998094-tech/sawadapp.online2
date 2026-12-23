// بدون أي تخزين: يمسح كاش النسخ القديمة
self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", e => e.waitUntil((async () => {
  const keys = await caches.keys();
  await Promise.all(keys.map(k => caches.delete(k)));
  await self.clients.claim();
  if (keys.length) (await self.clients.matchAll({ type: "window" })).forEach(c => c.navigate(c.url));
})()));
