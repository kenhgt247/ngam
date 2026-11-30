// Bản mới: luôn lấy trang mới nhất từ mạng (chỉ dùng bản lưu khi mất mạng),
// tránh tình trạng người xem bị kẹt ở giao diện cũ sau mỗi lần cập nhật.
const CACHE_NAME = 'ngam-v2';

self.addEventListener('install', () => self.skipWaiting());

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    for (const k of await caches.keys()) if (k !== CACHE_NAME) await caches.delete(k);
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', event => {
  const req = event.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== self.location.origin) return;
  event.respondWith((async () => {
    try {
      const res = await fetch(req);
      if (res.ok && (req.mode === 'navigate' || /\/(assets|logo|cover|favicon|apple-touch)/.test(req.url))) {
        const c = await caches.open(CACHE_NAME);
        c.put(req.mode === 'navigate' ? '/' : req, res.clone());
      }
      return res;
    } catch (e) {
      const hit = await caches.match(req.mode === 'navigate' ? '/' : req);
      if (hit) return hit;
      throw e;
    }
  })());
});
