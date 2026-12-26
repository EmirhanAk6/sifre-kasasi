// Çevrimdışı çalışma için uygulama dosyalarını önbelleğe alır. Kasa verisine dokunmaz.
const C = 'kasa-v9';
const ONEK = 'kasa-v'; // aynı adreste (emirhanak6.github.io) başka uygulamalar da var: yalnızca kendi eski önbelleklerimizi sil
const FILES = ['./', 'index.html', 'manifest.webmanifest', 'icon.svg', 'icon-192.png', 'icon-512.png'];
self.addEventListener('install', e => { e.waitUntil(caches.open(C).then(c => c.addAll(FILES))); self.skipWaiting(); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x.startsWith(ONEK) && x !== C).map(x => caches.delete(x))))); self.clients.claim(); });
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  // Önce ağ (güncellemeler gelsin), çevrimdışıysa önbellek
  e.respondWith(fetch(e.request).then(r => { const cp = r.clone(); caches.open(C).then(c => c.put(e.request, cp)); return r; })
    .catch(() => caches.open(C).then(c => c.match(e.request, {ignoreSearch: true}).then(r => r || c.match('index.html')))));
});
