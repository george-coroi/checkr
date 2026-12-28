// Fresh copy when online, saved copy when offline
self.addEventListener('install', e => e.waitUntil(caches.open('ft').then(c => c.addAll(['./', 'style.css', 'app.js', 'notes.js', 'calc.js', 'calcpad.js', 'engine.js', 'why.js', 'line.model.js', 'line.js', 'write.html', 'write.js', 'icon.png', 'manifest.json']))));
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  e.respondWith(fetch(e.request).then(r => {
    if (r.ok) { const copy = r.clone(); caches.open('ft').then(c => c.put(e.request, copy)); }
    return r;
  }).catch(() => caches.match(e.request, { ignoreSearch: true })));
});
