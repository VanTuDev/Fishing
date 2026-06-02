const CACHE = 'fishing-v1';
const PRECACHE = ['/', '/index.html'];

self.addEventListener('install', (e) => {
  e.waitUntil(
    caches.open(CACHE).then((c) => c.addAll(PRECACHE))
  );
  self.skipWaiting();
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k)))
    )
  );
  self.clients.claim();
});

// Cache-first cho assets tĩnh, bỏ qua API và non-GET
self.addEventListener('fetch', (e) => {
  // Chỉ xử lý GET request
  if (e.request.method !== 'GET') return;

  const url = new URL(e.request.url);

  // Bỏ qua API requests — luôn lấy từ network
  if (url.pathname.startsWith('/api') || url.hostname !== self.location.hostname) return;

  e.respondWith(
    fetch(e.request)
      .then((res) => {
        if (res.ok) {
          const clone = res.clone();
          caches.open(CACHE).then((c) => c.put(e.request, clone));
        }
        return res;
      })
      .catch(() => caches.match(e.request).then((r) => r || caches.match('/index.html')))
  );
});
