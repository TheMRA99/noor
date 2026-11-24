/* Noor service worker — offline-first caching for the shell + fonts.
   With Tailwind and Vue vendored locally and the Arabic fonts self-
   hosted, an installed Noor now boots and renders fully offline. */
var CACHE = 'noor-v26';
var SHELL = [
  './',
  './index.html',
  './privacy.html',
  './manifest.webmanifest',
  './styles.css',
  './vendor/vue.global.prod.js',
  './assets/fonts/amiri-400.ttf',
  './assets/fonts/amiri-700.ttf',
  './assets/fonts/amiri-quran.ttf',
  './apple-touch-icon.png',
  './apple-touch-icon-precomposed.png',
  './favicon.png',
  './assets/icon.png',
  './assets/adaptive-icon.png',
  './assets/favicon.png',
  './assets/makers-mark.png'
];

self.addEventListener('install', function (e) {
  // cache:'reload' bypasses the browser's HTTP cache, so a new SW version
  // always caches the freshly deployed shell (not a 10-min-old copy).
  e.waitUntil(caches.open(CACHE).then(function (c) {
    return c.addAll(SHELL.map(function (u) { return new Request(u, { cache: 'reload' }); }));
  }));
  self.skipWaiting();
});

self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (keys) {
    return Promise.all(keys.filter(function (k) { return k !== CACHE; }).map(function (k) { return caches.delete(k); }));
  }));
  self.clients.claim();
});

self.addEventListener('fetch', function (e) {
  var url = e.request.url;
  // Let the Quran.com API pass through (always live); everything else network-first with cache fallback
  if (url.indexOf('api.quran.com') >= 0 || url.indexOf('everyayah.com') >= 0 || url.indexOf('verses.quran.com') >= 0) {
    e.respondWith(
      fetch(e.request).then(function (resp) {
        if (resp && resp.status === 200) {
          var rc = resp.clone();
          caches.open(CACHE).then(function (c) { c.put(e.request, rc); });
        }
        return resp;
      }).catch(function () { return caches.match(e.request); })
    );
    return;
  }
  e.respondWith(
    fetch(e.request).then(function (resp) {
      if (resp && resp.status === 200) {
        var rc = resp.clone();
        caches.open(CACHE).then(function (c) { c.put(e.request, rc); });
      }
      return resp;
    }).catch(function () {
      return caches.match(e.request).then(function (r) { return r || caches.match('./'); });
    })
  );
});
