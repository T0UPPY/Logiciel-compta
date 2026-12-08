/* Garde l'appli (pas tes données) sur le téléphone pour qu'elle s'ouvre même sans réseau.
   Les échanges avec Dropbox ne passent jamais par ce cache. */
const VERSION = "ma-compta-1.1.0";
const SHELL = ["./", "index.html", "mobile.css", "mobile.js", "core.js", "coffre-web.js", "dropbox.js", "lib/scrypt.umd.min.js",
  "fonts/montserrat-latin-wght-normal.woff2", "fonts/public-sans-latin-wght-normal.woff2",
  "icons/icon-192.png", "icons/apple-touch-icon.png", "manifest.webmanifest"];
self.addEventListener("install", e => { e.waitUntil(caches.open(VERSION).then(c => c.addAll(SHELL)).then(() => self.skipWaiting())); });
self.addEventListener("activate", e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k !== VERSION).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener("fetch", e => {
  const u = new URL(e.request.url);
  if (e.request.method !== "GET" || u.origin !== location.origin) return;   // Dropbox : toujours en direct
  // réseau d'abord (pour recevoir les mises à jour), cache si pas de réseau
  e.respondWith(fetch(e.request).then(r => {
    if (r.ok && !u.search) { const copy = r.clone(); caches.open(VERSION).then(c => c.put(e.request, copy)); }
    return r;
  }).catch(() => caches.match(e.request, { ignoreSearch: true }).then(r => r || caches.match("index.html"))));
});
