// Service worker de Nova Eventos (app de productores): la app abre sin internet.
// Supabase nunca se cachea; lo que se registra sin señal queda en la cola
// local de la página (IndexedDB) y se envía al volver la señal.
// CACHE_NAME lo cambia scripts/deploy-productor.ps1 en cada publicación.
const CACHE_NAME = 'nova-eventos-51010270b66e';
const APP_SHELL = ['./', './index.html', './manifest.json', './icon-192.png', './icon-512.png', './vendor/supabase.min.js'];
self.addEventListener('install', (e) => {
  e.waitUntil((async () => {
    const cache = await caches.open(CACHE_NAME);
    await Promise.allSettled(APP_SHELL.map((u) => cache.add(u)));
    await self.skipWaiting();
  })());
});
self.addEventListener('activate', (e) => {
  e.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter((k) => (k.startsWith('nova-eventos-') || k.startsWith('nova-productor-')) && k !== CACHE_NAME).map((k) => caches.delete(k)));
    await self.clients.claim();
  })());
});
self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== location.origin) return; // Supabase y demás: directo a la red
  e.respondWith((async () => {
    const cache = await caches.open(CACHE_NAME);
    try {
      const r = await fetch(e.request);
      if (r.ok) cache.put(e.request, r.clone());
      return r;
    } catch (err) {
      const c = await cache.match(e.request, { ignoreSearch: true });
      if (c) return c;
      throw err;
    }
  })());
});
