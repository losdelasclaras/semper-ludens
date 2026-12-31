/* Primero la red y preguntando siempre si hay algo nuevo (GitHub Pages deja 10 min de caché); sin conexión, lo guardado. */
const CAJA = 'semper-1';
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(clients.claim()));
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin || u.pathname.endsWith('.apk')) return;
  const clave = u.origin + u.pathname;
  e.respondWith(fetch(e.request, { cache: 'no-cache' }).then(r => {
    if (r.ok) { const c = r.clone(); e.waitUntil(caches.open(CAJA).then(k => k.put(clave, c))); }
    return r;
  }).catch(async () => (await caches.match(clave)) || Response.error()));
});
