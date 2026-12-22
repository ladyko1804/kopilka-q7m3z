var CACHE = "kopilka-v117";
var ASSETS = ["./", "./index.html", "./manifest.json", "./icon.svg", "./icon-192.png?v=109", "./icon-512.png?v=109"];

self.addEventListener("install", function (e) {
  e.waitUntil(
    caches.open(CACHE).then(function (c) {
      return c.addAll(ASSETS);
    }).then(function () {
      return self.skipWaiting();
    })
  );
});

self.addEventListener("activate", function (e) {
  e.waitUntil(
    caches.keys().then(function (keys) {
      return Promise.all(keys.map(function (k) {
        if (k !== CACHE) return caches.delete(k);
      }));
    }).then(function () {
      return self.clients.claim();
    })
  );
});

function timeoutFetch(req, ms) {
  return new Promise(function (resolve, reject) {
    var done = false;
    var t = setTimeout(function () {
      if (!done) { done = true; reject(new Error("timeout")); }
    }, ms);
    fetch(req).then(function (r) {
      if (!done) { done = true; clearTimeout(t); resolve(r); }
    }).catch(function (e) {
      if (!done) { done = true; clearTimeout(t); reject(e); }
    });
  });
}

self.addEventListener("fetch", function (e) {
  var req = e.request;
  if (req.method !== "GET") return;
  if (req.mode === "navigate") {
    e.respondWith(
      timeoutFetch(req, 3500)
        .then(function (r) { return r; })
        .catch(function () {
          return caches.match("./index.html").then(function (r) {
            return r || caches.match("./");
          });
        })
    );
    return;
  }
  e.respondWith(
    caches.match(req).then(function (hit) {
      return hit || fetch(req).then(function (r) {
        if (r && r.status === 200 && req.url.indexOf(self.location.origin) === 0) {
          var copy = r.clone();
          caches.open(CACHE).then(function (c) { c.put(req, copy); });
        }
        return r;
      });
    })
  );
});
