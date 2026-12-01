const CACHE = 'is-rf-v4';
const ASSETS = Array.of('./', './index.html', './manifest.json');

self.addEventListener('install', function(e) {
    self.skipWaiting();
    e.waitUntil(caches.open(CACHE).then(function(c) { return c.addAll(ASSETS); }));
});

self.addEventListener('activate', function(e) {
    e.waitUntil(
        caches.keys().then(function(keys) {
            return Promise.all(
                keys.filter(function(k) { return k !== CACHE; }).map(function(k) { return caches.delete(k); })
            );
        }).then(function() {
            return self.clients.claim();
        })
    );
});

self.addEventListener('fetch', function(e) {
    if (e.request.method !== 'GET' || !e.request.url.startsWith('http')) return;
    e.respondWith(
        fetch(e.request).then(function(res) {
            if (res && res.status === 200 && res.type === 'basic') {
                const copy = res.clone();
                caches.open(CACHE).then(function(c) { c.put(e.request, copy); });
            }
            return res;
        }).catch(function() {
            return caches.match(e.request).then(function(cached) {
                return cached || Response.error();
            });
        })
    );
});
