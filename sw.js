// Faz o app abrir sem internet. Ao mudar os arquivos, basta publicar: a versão nova é buscada quando houver rede.
const C = 'treino-v1';
self.addEventListener('install', e => e.waitUntil(caches.open(C).then(c => c.addAll(['./index.html', './manifest.json', './icon.png'])).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  e.respondWith((async () => {
    const c = await caches.open(C);
    try {
      const r = await fetch(e.request, { signal: AbortSignal.timeout(4000) });
      if (r.ok || r.type === 'opaque') c.put(e.request, r.clone());
      return r;
    } catch {
      return (await c.match(e.request)) || (e.request.mode === 'navigate' && await c.match('./index.html')) || Response.error();
    }
  })());
});
