// Fresh copy when online, saved copy when offline.
// 'no-cache' asks the server about every file. Without it the browser may keep an old page for ten minutes and run it with new code
self.addEventListener('activate', e => e.waitUntil(clients.claim()));
self.addEventListener('install', e => { skipWaiting(); e.waitUntil(caches.open('ft-test').then(c => c.addAll(['./', 'style.css', 'app.js', 'pen.js', 'notes.js', 'calc.js', 'calcpad.js', 'engine.js', 'why.js', 'line.model.js', 'picture.model.js', 'picture.js', 'sense.js', 'sense.model.js', 'line.js', 'split.js', 'page.js', 'reader.worker.js', '../icon.png', 'manifest.json'].map(f => new Request(f, { cache: 'no-cache' }))))); });
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  e.respondWith(fetch(e.request, { cache: 'no-cache' }).then(r => {
    if (r.ok) { const copy = r.clone(); caches.open('ft-test').then(c => c.put(e.request.url.split('?')[0], copy)); }
    return r;
  }).catch(() => caches.match(e.request, { ignoreSearch: true })));
});
