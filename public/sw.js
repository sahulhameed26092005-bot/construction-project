// Keeps app files for a quick start and shows the offline page. API answers are never stored.
const C = 'plt-2';
self.addEventListener('install', e => { e.waitUntil(caches.open(C).then(c => c.addAll(['/offline.html', '/brand/symbol.svg']))); self.skipWaiting(); });
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x !== C).map(x => caches.delete(x)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url); if (e.request.method !== 'GET' || u.origin !== location.origin || u.pathname.startsWith('/api/')) return;
  if (e.request.mode === 'navigate') { e.respondWith(fetch(e.request).catch(() => caches.match('/offline.html'))); return; }
  if (u.pathname.startsWith('/_next/static/')) e.respondWith(caches.match(e.request).then(r => r || fetch(e.request).then(n => { if (n.ok) { const k = n.clone(); caches.open(C).then(c => c.put(e.request, k)); } return n; })));
});
