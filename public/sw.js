// Bản mới: luôn lấy trang mới nhất từ mạng (chỉ dùng bản lưu khi mất mạng),
// tránh tình trạng người xem bị kẹt ở giao diện cũ sau mỗi lần cập nhật.
const CACHE_NAME = 'ngam-v3';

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

// Thông báo "câu ngẫm mỗi sáng"
self.addEventListener('push', event => {
  let d = {};
  try { d = event.data ? event.data.json() : {}; } catch (e) { d = { body: event.data && event.data.text() }; }
  event.waitUntil(self.registration.showNotification(d.title || 'Câu ngẫm hôm nay', {
    body: d.body || 'Mở NGẪM để đọc câu hôm nay.', icon: '/logo-192.png', badge: '/favicon-48.png',
    data: { url: d.url || '/' }, tag: 'ngam-hom-nay', renotify: false,
  }));
});
self.addEventListener('notificationclick', event => {
  event.notification.close();
  const url = (event.notification.data && event.notification.data.url) || '/';
  event.waitUntil((async () => {
    const all = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
    for (const c of all) { if ('focus' in c) { c.navigate(url).catch(() => {}); return c.focus(); } }
    return self.clients.openWindow(url);
  })());
});
