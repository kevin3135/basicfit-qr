/* Offline-cache voor de Basic-Fit QR-generator.
   Eenmaal geopend op een https-adres (of localhost) blijft de app werken zonder internet.
   De hoofd-pagina wordt online net-first geladen zodat updates meteen zichtbaar zijn. */
var CACHE = 'bfqr-v4';
var ASSETS = [
  './',
  './index.html',
  './manifest.webmanifest',
  './icon.svg',
  './icon-192.png',
  './icon-512.png',
  './apple-touch-icon.png'
];

self.addEventListener('install', function (event) {
  event.waitUntil(
    caches.open(CACHE).then(function (cache) { return cache.addAll(ASSETS); }).then(function () {
      return self.skipWaiting();
    })
  );
});

self.addEventListener('activate', function (event) {
  event.waitUntil(
    caches.keys().then(function (keys) {
      return Promise.all(keys.filter(function (k) { return k !== CACHE; }).map(function (k) { return caches.delete(k); }));
    }).then(function () { return self.clients.claim(); })
  );
});

self.addEventListener('fetch', function (event) {
  if (event.request.method !== 'GET') return;
  var url = new URL(event.request.url);
  if (url.origin !== self.location.origin) return;

  var isPagina = event.request.mode === 'navigate' ||
    url.pathname === '/' || url.pathname.slice(-1) === '/' || url.pathname.slice(-11) === '/index.html';

  if (isPagina) {
    // Net-first: nieuwe versie van de generator direct laden; offline uit de cache.
    event.respondWith(
      fetch(event.request, { cache: 'no-store' }).then(function (response) {
        if (response && response.ok) {
          var copy = response.clone();
          caches.open(CACHE).then(function (cache) { cache.put('./index.html', copy); });
        }
        return response;
      }).catch(function () {
        return caches.match('./index.html').then(function (cached) {
          if (cached) return cached;
          return caches.match('./').then(function (root) { return root || caches.match('./index.html'); });
        });
      })
    );
    return;
  }

  // Overige bestanden (iconen, manifest): cache-first, daarna netwerk.
  event.respondWith(
    caches.match(event.request, { ignoreSearch: true }).then(function (cached) {
      if (cached) return cached;
      return fetch(event.request).then(function (response) {
        if (response && response.ok) {
          var copy = response.clone();
          caches.open(CACHE).then(function (cache) { cache.put(event.request, copy); });
        }
        return response;
      });
    })
  );
});
