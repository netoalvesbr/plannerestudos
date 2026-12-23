// EstudaAí: service worker do aplicativo no celular.
// Só guarda a tela "Sem conexão". O site e os dados vêm sempre da internet, para que as
// atualizações apareçam na hora e ninguém fique preso em uma versão antiga.
const VERSAO = 'estudaai-app-v1';
const OFFLINE = '/offline.html';
const GUARDAR = [OFFLINE, '/app/icone-192.png'];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(VERSAO).then((c) => c.addAll(GUARDAR)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys()
      .then((nomes) => Promise.all(nomes.filter((n) => n.startsWith('estudaai-app-') && n !== VERSAO).map((n) => caches.delete(n))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (req.mode === 'navigate') {
    e.respondWith(fetch(req).catch(() => caches.match(OFFLINE).then((r) => r || Response.error())));
  } else if (url.origin === self.location.origin && url.pathname === '/app/icone-192.png') {
    e.respondWith(caches.match(url.pathname).then((r) => r || fetch(req)));
  }
});
