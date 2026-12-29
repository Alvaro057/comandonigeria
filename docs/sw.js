// Guarda solo la "carcasa" de la app para que abra rápido y sin cobertura.
// Las fotos las guarda la propia app aparte (api.js) y se borran al cerrar sesión: aquí no se tocan.
const CACHE = "comando-v120";

self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (e) => e.waitUntil(
  caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== CACHE && k !== "comando-fotos").map((k) => caches.delete(k))))
    .then(() => self.clients.claim())));

self.addEventListener("fetch", (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== "GET" || url.origin !== location.origin) return;
  e.respondWith(
    fetch(e.request, e.request.mode === "navigate" ? undefined : { cache: "no-cache" }).then((res) => {
      if (res.ok) { const copy = res.clone(); e.waitUntil(caches.open(CACHE).then((c) => c.put(e.request, copy))); }
      return res;
    }).catch(async () => (await caches.match(e.request, { ignoreSearch: true })) ||
      (e.request.mode === "navigate" ? caches.match("./") : Response.error())));
});

// ── Avisos ──
self.addEventListener("push", (e) => {
  let d = {}; try { d = e.data.json(); } catch {}
  e.waitUntil(self.registration.showNotification(d.title || "Comando Nigeria", { body: d.body, icon: "icons/192.png", badge: "icons/192.png", data: { path: d.path || "#/" }, tag: d.path }));
});
self.addEventListener("notificationclick", (e) => {
  e.notification.close();
  const url = new URL(e.notification.data.path, self.registration.scope).href;
  e.waitUntil(self.clients.matchAll({ type: "window" }).then((w) => (w[0] ? w[0].navigate(url).then((c) => (c || w[0]).focus()) : self.clients.openWindow(url))));
});
