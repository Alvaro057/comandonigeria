// Guarda solo la "carcasa" de la app para que abra rápido y sin cobertura.
// Las fotos y los datos vienen de otro dominio y NUNCA se guardan aquí.
const CACHE = "comando-v3";

self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (e) => e.waitUntil(
  caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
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
