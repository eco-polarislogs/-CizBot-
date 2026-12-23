// Oyunu bir kez açan, internet gitse de tek kişilik modları oynayabilir.
// Yeni sürümde VERSION artırılır; eski dosyalar silinir.
const VERSION = 'cizbot-2.5.0';
const FILES = ['./', 'css/style.css', 'js/main.js', 'model/model.json', 'model/doodles.json', 'vendor/three.min.js', 'vendor/socket.io.min.js', 'manifest.webmanifest', 'icons/icon-192.png'];

self.addEventListener('install', e => e.waitUntil(caches.open(VERSION).then(c => c.addAll(FILES)).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k !== VERSION).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== location.origin || /^\/(api|saglik|socket\.io|ekran)/.test(url.pathname)) return;
  // Önce ağ (güncel sürüm), olmazsa saklanan kopya
  e.respondWith(fetch(e.request).then(res => {
    if (res.ok) { const copy = res.clone(); caches.open(VERSION).then(c => c.put(e.request, copy)); }
    return res;
  }).catch(() => caches.match(e.request, { ignoreSearch: true }).then(hit => hit ?? Response.error())));
});
