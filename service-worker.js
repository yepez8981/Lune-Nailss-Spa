var CACHE_NAME = 'lune-academia-v1';
var APP_FILES = [
  './', './index.html', './student.html', './admin.html', './styles.css',
  './app.webmanifest', './icons/icon-192.png', './icons/icon-512.png'
];

self.addEventListener('install', function (event) {
  event.waitUntil(caches.open(CACHE_NAME).then(function (cache) { return cache.addAll(APP_FILES); }).then(function () { return self.skipWaiting(); }));
});

self.addEventListener('activate', function (event) {
  event.waitUntil(caches.keys().then(function (keys) {
    return Promise.all(keys.filter(function (key) { return key.indexOf('lune-academia-') === 0 && key !== CACHE_NAME; }).map(function (key) { return caches.delete(key); }));
  }).then(function () { return self.clients.claim(); }));
});

self.addEventListener('fetch', function (event) {
  var request = event.request;
  if (request.method !== 'GET' || new URL(request.url).origin !== self.location.origin) return;
  if (request.mode === 'navigate') {
    event.respondWith(fetch(request).then(function (response) {
      var copy = response.clone();
      caches.open(CACHE_NAME).then(function (cache) { cache.put(request, copy); });
      return response;
    }).catch(function () { return caches.match(request, { ignoreSearch: true }).then(function (cached) { return cached || caches.match('./student.html'); }); }));
    return;
  }
  event.respondWith(caches.match(request).then(function (cached) {
    var fresh = fetch(request).then(function (response) {
      if (response && response.ok) caches.open(CACHE_NAME).then(function (cache) { cache.put(request, response.clone()); });
      return response;
    }).catch(function () { return cached; });
    return cached || fresh;
  }));
});
