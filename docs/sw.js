// Guarda la app en el dispositivo para que abra al momento y sin cobertura. Cada versión baja solo los archivos que han cambiado.
// Las fotos las guarda la propia app aparte (api.js) y se borran al cerrar sesión: aquí no se tocan.
const CACHE = "comando-v166", SONIDO = "comando-sonido", MARCA = "x-huella";
// Huella de cada archivo, la escribe herramientas/huellas.py al publicar
const CARCASA = {"css/app.css":"204d67108d","css/juego.css":"5d7b163bc9","fonts/marcellus-latin-400-normal.woff2":"12cb13cfec","fonts/outfit-latin-wght-normal.woff2":"9e30df840c","icons/192.png":"b254bdf642","icons/corona.svg":"4ad630a220","index.html":"197d692c6e","js/admin.js":"d513d32327","js/admin2.js":"e6f3f72ab0","js/alerta.js":"1743918691","js/api.js":"71ebdd434c","js/app.js":"4096905bb6","js/arcade.js":"b1b63042ca","js/asedio.js":"dd5488555c","js/avisos.js":"cd529503db","js/backup.js":"54e5919be1","js/binder.js":"541738a466","js/bond.js":"2d01289be6","js/busco.js":"0fa55a8c0e","js/buzon.js":"ae5404cab4","js/caja.js":"9b7a9f1cbc","js/cambio.js":"ce782760aa","js/chart.js":"be24d4e9e6","js/cinturon.js":"f6c88a3b9f","js/cofre.js":"b5eb4cd6aa","js/combates.js":"52ce06ab77","js/cover.js":"87bc9d37b8","js/crop.js":"a537cc8701","js/cuadros.js":"34bf11e6d5","js/cumple.js":"4633f5b7a2","js/defensa.js":"82640421ad","js/directo.js":"c7a98d2b1d","js/dorsos.js":"72cbd18841","js/dup.js":"aadd6ec9ef","js/efectos.js":"f13d6b544d","js/escenarios.js":"bd30f65e3d","js/espacio.js":"8be37e234f","js/evento.js":"cc60b24141","js/eventos.js":"46ff7d53b5","js/foil.js":"7e9b31b1bb","js/fondos.js":"fb0a05f76a","js/fusion.js":"6582619d35","js/fx.js":"fb127773fc","js/games.js":"153160a772","js/gild.js":"125f370c27","js/golpes.js":"4954e5f9e7","js/guerra.js":"5cba8cdb0b","js/iconos.js":"3f5426ff10","js/inspect.js":"6e722df6eb","js/lejos.js":"ca4c32cb56","js/leyenda.js":"93a1470b50","js/logros.js":"8e800cd1ef","js/looks.js":"25beae3146","js/mapa.js":"bcb07c9d7d","js/marcos.js":"c471fe59f0","js/market.js":"57752712d7","js/mascotas.js":"a4ce5ea047","js/misiones.js":"a9640a6b10","js/musica.js":"888136e2d3","js/navidad.js":"9cc4202158","js/nivel.js":"e502dcc1ba","js/oferta.js":"affbcae59a","js/oido.js":"f78b7456e3","js/oro.js":"32da486f09","js/pack.js":"fbfb622a56","js/party.js":"0861658c3e","js/pase.js":"d76e450d4c","js/pc.js":"1276fef322","js/pisa.js":"80f3f014e5","js/pisadas.js":"2a40dfdd72","js/pistas.js":"c24c6dd371","js/premio.js":"2920d3783b","js/push.js":"dfc32ff673","js/quieta.js":"37ef7051f4","js/rarezas.js":"880d9b43fe","js/regalo.js":"84e79e55aa","js/reliquias.js":"692baf4cae","js/repes.js":"ad42f64551","js/reproductor.js":"0617b00898","js/social.js":"55ccda25cb","js/sound.js":"0efad6c2f5","js/story.js":"f8c4224e74","js/tatami.js":"88e86b4262","js/temporadas.js":"006c37339c","js/tienda.js":"99d7b031c9","js/tilt.js":"5954cd982d","js/trade.js":"b8eb122f89","js/trozo.js":"db13b2a31a","js/ui.js":"50aafa6697","js/version.js":"f52f966e93","js/versus.js":"ce652b8374","js/vitrinas.js":"253f4a04e6","js/zarmas.js":"d7a0a57f22","js/zaudio.js":"1a5ede051d","js/zcasino.js":"1155c2001d","js/zcosas.js":"f62145837c","js/zcuerpo.js":"13163ae392","js/zfin.js":"9e2cd4e516","js/zguia.js":"bf74e21ffe","js/zhub.js":"373f46605c","js/zluz.js":"ad50fd97cb","js/zmapas.js":"deef72c4ab","js/znavarte.js":"4414ceada7","js/znavidad.js":"0d8d36c8fd","js/znotas.js":"c046c544fb","js/zplano.js":"818ba3b2d1","js/zred.js":"71fac834d8","js/zretos.js":"2b5a9f7072","js/zropa.js":"d18dd92e9a","js/zsala.js":"41a09ddbbf","js/zsonido.js":"169fbe5471","js/ztarders.js":"969fe54ffc","js/ztarte.js":"e04cf78ac7","js/ztreglas.js":"9c478ae365","js/zvestir.js":"f691d2138c","js/zvoces.js":"06c0cd1ceb","manifest.webmanifest":"f6f14f9ef0","vendor/supabase.js":"4ec3b7e87b"};
const AUDIO = {"audio/carnaval.mp3":"cfa1b1616f","audio/cumple.mp3":"c48e7d15ec","audio/duelo.mp3":"0cf0c5e44d","audio/halloween.mp3":"8eb873ff02","audio/hispanidad.mp3":"847de0d62c","audio/hit.mp3":"a74fac4c5b","audio/mercado.mp3":"1a0f51d0ec","audio/navidad.mp3":"4cb3510672","audio/noche.mp3":"2e0a9fb6f6","audio/partida.mp3":"ea1fa66096","audio/primavera.mp3":"ee3c915572","audio/sanjuan.mp3":"81fd6646c5","audio/semanasanta.mp3":"a3efe4c95c","audio/valentin.mp3":"c398ad91ce","audio/verano.mp3":"ec65771799","audio/z/cas0.mp3":"0914633b79","audio/z/cas1.mp3":"4a391baf3f","audio/z/cas2.mp3":"9dacd3c8d4","audio/z/cas3.mp3":"71885421fb","audio/z/fx.mp3":"a1179f6adf","audio/z/nav0.mp3":"3933b7d140","audio/z/nav1.mp3":"108230e311","audio/z/nav2.mp3":"055f087940","audio/z/nav3.mp3":"ef917b5819"};
const base = new URL("./", self.location).href, ruta = (u) => u.split(/[?#]/)[0].slice(base.length) || "index.html";

// Baja un archivo y comprueba que es justo el de esta versión
async function traer(path, h) {
  const r = await fetch(`${base}${path}?h=${h}`, { cache: "no-store" }); if (!r.ok) throw new Error(`${path} ${r.status}`); const b = await r.arrayBuffer();
  const d = [...new Uint8Array(await crypto.subtle.digest("SHA-256", b))].slice(0, 5).map((x) => x.toString(16).padStart(2, "0")).join(""); if (d !== h) throw new Error(`${path} no es de esta versión`);
  return new Response(b, { headers: { "content-type": r.headers.get("content-type") || "application/octet-stream", [MARCA]: h } });
}
self.addEventListener("install", (e) => e.waitUntil((async () => {
  const mia = await caches.open(CACHE), viejas = (await caches.keys()).filter((k) => /^comando-v166\d+$/.test(k) && k !== CACHE), cola = Object.entries(CARCASA);
  const uno = async ([path, h]) => {
    for (const k of viejas) { const r = await (await caches.open(k)).match(base + path); if (r?.headers.get(MARCA) === h) return mia.put(base + path, r); }
    await mia.put(base + path, await traer(path, h));
  };
  // Si algo no llega bien, no se cambia de versión: se queda la que había y se vuelve a intentar luego
  await Promise.all(Array.from({ length: 8 }, async () => { while (cola.length) { const x = cola.pop(); await uno(x).catch(() => new Promise((ok) => setTimeout(ok, 1500)).then(() => uno(x))); } }));
  await self.skipWaiting();
})()));
self.addEventListener("activate", (e) => e.waitUntil((async () => {
  await Promise.all((await caches.keys()).filter((k) => ![CACHE, SONIDO, "comando-fotos"].includes(k)).map((k) => caches.delete(k)));
  const c = await caches.open(SONIDO); await Promise.all((await c.keys()).map(async (q) => { const r = await c.match(q); if (AUDIO[ruta(q.url)] !== r?.headers.get(MARCA)) await c.delete(q); }));
  await self.clients.claim();
})()));

self.addEventListener("fetch", (e) => {
  const q = e.request, url = new URL(q.url); if (q.method !== "GET" || !q.url.startsWith(base) || q.headers.has("range")) return;
  const path = q.mode === "navigate" ? "index.html" : ruta(q.url), red = () => fetch(q, q.mode === "navigate" ? undefined : { cache: "no-cache" });
  if (AUDIO[path]) return e.respondWith((async () => {
    const c = await caches.open(SONIDO), r = await c.match(base + path); if (r?.headers.get(MARCA) === AUDIO[path]) return r;
    try { const n = await traer(path, AUDIO[path]); e.waitUntil(c.put(base + path, n.clone())); return n; } catch { return red(); }
  })());
  // Con ?t= se pide a propósito lo último que haya publicado
  if (!CARCASA[path] || url.searchParams.has("t")) return;
  e.respondWith(caches.open(CACHE).then((c) => c.match(base + path)).then((r) => r || red()));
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
