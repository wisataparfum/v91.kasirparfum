self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', event => event.waitUntil(self.clients.claim()));
self.addEventListener('fetch', event => {
  if (event.request.mode !== 'navigate' || new URL(event.request.url).pathname !== '/') return;
  event.respondWith(fetch(event.request).catch(() => new Response(
    'Kasir memerlukan koneksi internet. Sambungkan perangkat dan muat ulang halaman.',
    { status: 503, headers: { 'Content-Type': 'text/plain; charset=utf-8' } }
  )));
});
