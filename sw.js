const CACHE = 'genesis-vb-v2.21';
const FILES = ['./', './index.html', './manifest.json', './icons/icon-192.png?v=2.3', './icons/icon-512.png?v=2.3', './icons/apple-touch-icon.png?v=2.3', './team.jpg', './court.webp', './training.css', './rally-rush.js?v=2.12', './record.js?v=2.15', './alerts.js?v=2.21', './dad.js?v=2.21'];
self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  const url = new URL(e.request.url);
  // App files: network first so updates show up, cache as backup for offline
  if (url.origin === location.origin) {
    e.respondWith(fetch(e.request).then(r => { const copy = r.clone(); caches.open(CACHE).then(c => c.put(e.request, copy)); return r; }).catch(() => caches.match(e.request).then(r => r || caches.match('./index.html'))));
    return;
  }
  // Google Fonts: cache first
  if (/fonts\.(googleapis|gstatic)\.com$/.test(url.hostname)) {
    e.respondWith(caches.match(e.request).then(r => r || fetch(e.request).then(res => { const copy = res.clone(); caches.open(CACHE).then(c => c.put(e.request, copy)); return res; })));
  }
});

// Workout alerts for Dad's phone
self.addEventListener('push', e => {
  let d = {};
  try { d = e.data.json(); } catch {}
  e.waitUntil(self.registration.showNotification(d.title || 'Volleyball update', {body: d.body || 'Open the app to see it.', icon: './icons/icon-192.png?v=2.3', badge: './icons/icon-192.png?v=2.3', tag: d.id || 'workout'}));
});
self.addEventListener('notificationclick', e => {
  e.notification.close();
  e.waitUntil(self.clients.matchAll({type: 'window', includeUncontrolled: true}).then(w => w.length ? w[0].focus() : self.clients.openWindow('./')));
});
