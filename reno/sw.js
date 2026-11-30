// Devis Réno – service worker : l'app marche sans internet après la première ouverture.
const V = 'devis-reno-v1';
const SHELL = ['./', 'index.html', 'manifest.webmanifest', 'pdf-lib.min.js', 'icon-192.png', 'icon-512.png', 'icon-maskable-512.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(V).then(c => c.addAll(SHELL)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k.startsWith('devis-reno-') && k !== V).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

const put = (req, res) => { const copy = res.clone(); caches.open(V).then(c => c.put(req, copy)); return res; };

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);

  // Page : réseau d'abord (pour recevoir les mises à jour), sinon la copie hors-ligne.
  if (req.mode === 'navigate') {
    e.respondWith(fetch(req).then(res => put('index.html', res)).catch(() => caches.match('index.html')));
    return;
  }
  // Fichiers de l'app : copie hors-ligne d'abord.
  if (url.origin === location.origin) {
    e.respondWith(caches.match(req).then(hit => hit || fetch(req).then(res => put(req, res))));
    return;
  }
  // Polices Google : gardées en cache pour le mode hors-ligne.
  if (/fonts\.(googleapis|gstatic)\.com$/.test(url.hostname)) {
    e.respondWith(caches.match(req).then(hit => hit || fetch(req).then(res => put(req, res))));
  }
});
