/* Service worker Penjaga Gerbang. VERSION harus sama dengan GAME_VERSION di data.js. */
const VERSION = "1.20.8";
const CACHE = "penjaga-gerbang-v" + VERSION;
const SHELL = ["./", "index.html", "data.js", "sim.js", "brain.js", "ui-core.js", "ui-draw.js", "ui-sprites.js", "ui-actors.js", "ui-scene.js", "ui-panel.js", "ui-settings.js", "manifest.webmanifest", "icon-192.png", "icon-512.png"];
self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => Promise.all(SHELL.map((u) => c.add(u).catch(() => {})))).then(() => self.skipWaiting()));
});
self.addEventListener("activate", (e) => {
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== CACHE && k.indexOf("penjaga-gerbang-") === 0).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener("fetch", (e) => {
  const r = e.request;
  if (r.method !== "GET" || new URL(r.url).origin !== self.location.origin) return;
  e.respondWith(fetch(r).then((res) => {
    if (res && res.ok) { const cp = res.clone(); caches.open(CACHE).then((c) => c.put(r, cp)).catch(() => {}); }
    return res;
  }).catch(() => caches.match(r).then((m) => m || (r.mode === "navigate" ? caches.match("index.html").then((x) => x || caches.match("./")) : undefined))));
});
