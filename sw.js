// Faz o app abrir sem internet. Ao mudar os arquivos, aumente a versão: a nova é buscada quando houver rede.
const C = 'treino-v5';
const ARQUIVOS = ['./index.html', './app.css', './corpo.js', './analise.js', './jogo.js', './meta.js', './medalhas.js', './app.js', './manifest.json', './icon.png'];
self.addEventListener('install', e => e.waitUntil(caches.open(C).then(c => c.addAll(ARQUIVOS.map(u => new Request(u, { cache: 'reload' })))).then(() => self.skipWaiting())));
// apaga só os caches antigos deste app: outros sites do mesmo endereço têm os deles
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(n => /^treino-v\d+$/.test(n) && n !== C).map(n => caches.delete(n)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  e.respondWith((async () => {
    const c = await caches.open(C);
    try {
      const r = await fetch(e.request, { cache: 'no-cache', signal: AbortSignal.timeout(4000) });
      if (r.ok || r.type === 'opaque') c.put(e.request, r.clone());
      return r;
    } catch {
      return (await c.match(e.request)) || (e.request.mode === 'navigate' && await c.match('./index.html')) || Response.error();
    }
  })());
});
