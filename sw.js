var CACHE = 'fridge-log-v1';
var ASSETS = ['./', './index.html', './manifest.json', './favicon.ico', './icon-192.png', './icon-512.png', './apple-touch-icon.png'];

self.addEventListener('install', function (e) {
  e.waitUntil(
    caches.open(CACHE).then(function (c) { return c.addAll(ASSETS); })
      .then(function () { return self.skipWaiting(); })
      .catch(function () { return self.skipWaiting(); })
  );
});

self.addEventListener('activate', function (e) {
  e.waitUntil(
    caches.keys().then(function (keys) {
      return Promise.all(keys.filter(function (k) { return k !== CACHE; })
        .map(function (k) { return caches.delete(k); }));
    }).then(function () { return self.clients.claim(); })
  );
});

function isHtml(req, url) {
  if (req.mode === 'navigate') return true;
  if (url.pathname === '/' || /\/$/.test(url.pathname)) return true;
  return /\/index\.html$/.test(url.pathname);
}
function isManifest(url) { return /\/manifest\.json$/.test(url.pathname); }

self.addEventListener('fetch', function (e) {
  var req = e.request;
  if (req.method !== 'GET') return;
  var url;
  try { url = new URL(req.url); } catch (err) { return; }
  if (url.origin !== location.origin) return;

  if (isHtml(req, url) || isManifest(url)) {
    e.respondWith(
      fetch(req, { cache: 'no-store' }).then(function (res) {
        var copy = res.clone();
        var target = isHtml(req, url) ? './index.html' : './manifest.json';
        caches.open(CACHE).then(function (c) { c.put(target, copy); }).catch(function () { });
        return res;
      }).catch(function () {
        return caches.match(isHtml(req, url) ? './index.html' : './manifest.json')
          .then(function (hit) { return hit || caches.match(req); });
      })
    );
    return;
  }

  e.respondWith(
    caches.match(req).then(function (hit) {
      return hit || fetch(req).then(function (res) {
        if (res && res.ok) {
          var copy = res.clone();
          caches.open(CACHE).then(function (c) { c.put(req, copy); }).catch(function () { });
        }
        return res;
      });
    }).catch(function () { return caches.match(req); })
  );
});
