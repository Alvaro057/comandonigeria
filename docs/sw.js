// Guarda la app en el dispositivo para que abra al momento y sin cobertura. Cada versión baja solo los archivos que han cambiado.
// Las fotos las guarda la propia app aparte (api.js) y se borran al cerrar sesión: aquí no se tocan.
const CACHE = "comando-v183", SONIDO = "comando-sonido", MARCA = "x-huella";
// Huella de cada archivo, la escribe herramientas/huellas.py al publicar
const CARCASA = {"css/app.css":"a7dc723aaa","css/juego.css":"2ebd58af5a","css/torreverso.css":"cdf0239eb0","fonts/marcellus-latin-400-normal.woff2":"12cb13cfec","fonts/outfit-latin-wght-normal.woff2":"9e30df840c","icons/192.png":"b254bdf642","icons/corona.svg":"4ad630a220","index.html":"197d692c6e","js/admin.js":"d513d32327","js/admin2.js":"e6f3f72ab0","js/alerta.js":"1743918691","js/api.js":"5ac63c9257","js/app.js":"1e35d6fc42","js/arcade.js":"02bdbb2c8d","js/asedio.js":"dd5488555c","js/avisos.js":"cd529503db","js/backup.js":"54e5919be1","js/binder.js":"541738a466","js/bond.js":"2d01289be6","js/busco.js":"0fa55a8c0e","js/buzon.js":"ae5404cab4","js/caja.js":"9b7a9f1cbc","js/cambio.js":"d3995637a0","js/chart.js":"be24d4e9e6","js/cinturon.js":"f6c88a3b9f","js/coches.js":"4eec00b91e","js/cofre.js":"b5eb4cd6aa","js/combates.js":"52ce06ab77","js/cover.js":"87bc9d37b8","js/crop.js":"a537cc8701","js/cuadros.js":"34bf11e6d5","js/cumple.js":"4633f5b7a2","js/defensa.js":"82640421ad","js/directo.js":"c7a98d2b1d","js/dorsos.js":"72cbd18841","js/dup.js":"aadd6ec9ef","js/efectos.js":"f13d6b544d","js/escenarios.js":"bd30f65e3d","js/espacio.js":"8be37e234f","js/evento.js":"cc60b24141","js/eventos.js":"46ff7d53b5","js/foil.js":"7e9b31b1bb","js/fondos.js":"87045c4bfc","js/fusion.js":"6582619d35","js/fx.js":"fb127773fc","js/games.js":"dd77c66778","js/gild.js":"125f370c27","js/golpes.js":"4954e5f9e7","js/guerra.js":"5cba8cdb0b","js/iconos.js":"3f5426ff10","js/inspect.js":"6e722df6eb","js/lejos.js":"ca4c32cb56","js/leyenda.js":"93a1470b50","js/logros.js":"8e800cd1ef","js/looks.js":"fc4cdad592","js/mapa.js":"bcb07c9d7d","js/marcos.js":"c471fe59f0","js/market.js":"57752712d7","js/mascotas.js":"a4ce5ea047","js/misiones.js":"a9640a6b10","js/musica.js":"888136e2d3","js/navidad.js":"9cc4202158","js/nivel.js":"e502dcc1ba","js/oferta.js":"affbcae59a","js/oido.js":"f78b7456e3","js/oro.js":"32da486f09","js/pack.js":"fbfb622a56","js/party.js":"0861658c3e","js/pase.js":"be3ed42fbf","js/pc.js":"1276fef322","js/pisa.js":"9d8d379001","js/pisadas.js":"2a40dfdd72","js/pistas.js":"c24c6dd371","js/premio.js":"2920d3783b","js/push.js":"dfc32ff673","js/quieta.js":"37ef7051f4","js/rarezas.js":"880d9b43fe","js/regalo.js":"84e79e55aa","js/reliquias.js":"692baf4cae","js/repes.js":"ad42f64551","js/reproductor.js":"0617b00898","js/social.js":"55ccda25cb","js/sound.js":"55b87ad5f6","js/story.js":"f8c4224e74","js/tatami.js":"88e86b4262","js/temporadas.js":"006c37339c","js/tienda.js":"99d7b031c9","js/tilt.js":"5954cd982d","js/torreverso.js":"0f46cf0ce0","js/trade.js":"b8eb122f89","js/trozo.js":"db13b2a31a","js/tvarte.js":"33f105ec14","js/tvhub.js":"c5fa9f0dcc","js/tvmapas.js":"4240c34cd1","js/tvmundo.js":"87e5bd5ec2","js/tvreglas.js":"3923b68b73","js/tvsonido.js":"a7e4dc7411","js/ui.js":"50aafa6697","js/version.js":"c441252254","js/versus.js":"ce652b8374","js/vitrinas.js":"253f4a04e6","js/zarmas.js":"3803aa77f8","js/zaudio.js":"7d1dd13fff","js/zcasino.js":"9fbd0d9bd9","js/zcosas.js":"72b8aa484b","js/zcuerpo.js":"2f76df071c","js/zfin.js":"16a4b7bff2","js/zguia.js":"58058e9d77","js/zhub.js":"15b493e1c0","js/zluz.js":"8ac8c214bd","js/zmapas.js":"227989b26b","js/zmetarte.js":"8cfbc181da","js/zmetro.js":"eeedb34cdf","js/znavarte.js":"4414ceada7","js/znavidad.js":"0d8d36c8fd","js/znotas.js":"dc5ed37eb2","js/zplano.js":"9bdd70ce37","js/zred.js":"71fac834d8","js/zretos.js":"c8f7f0cd5a","js/zropa.js":"e62582e7c5","js/zsala.js":"5853d6edbf","js/zsonido.js":"169fbe5471","js/ztarders.js":"1963689dd1","js/ztarte.js":"c4b7cd6378","js/ztreglas.js":"10525080af","js/zvestir.js":"5b10aa56e4","js/zvoces.js":"f45c529827","manifest.webmanifest":"f6f14f9ef0","vendor/supabase.js":"4ec3b7e87b"};
const AUDIO = {"audio/carnaval.mp3":"cfa1b1616f","audio/cumple.mp3":"c48e7d15ec","audio/duelo.mp3":"0cf0c5e44d","audio/halloween.mp3":"8eb873ff02","audio/hispanidad.mp3":"847de0d62c","audio/hit.mp3":"a74fac4c5b","audio/mercado.mp3":"1a0f51d0ec","audio/navidad.mp3":"4cb3510672","audio/noche.mp3":"2e0a9fb6f6","audio/partida.mp3":"ea1fa66096","audio/primavera.mp3":"ee3c915572","audio/sanjuan.mp3":"81fd6646c5","audio/semanasanta.mp3":"a3efe4c95c","audio/valentin.mp3":"c398ad91ce","audio/verano.mp3":"ec65771799","audio/z/cas0.mp3":"0914633b79","audio/z/cas1.mp3":"4a391baf3f","audio/z/cas2.mp3":"9dacd3c8d4","audio/z/cas3.mp3":"71885421fb","audio/z/fx.mp3":"a1179f6adf","audio/z/met0.mp3":"3b90d0039b","audio/z/met1.mp3":"cc5d28103e","audio/z/met2.mp3":"2ea328d1dd","audio/z/met3.mp3":"f176c0d096","audio/z/nav0.mp3":"3933b7d140","audio/z/nav1.mp3":"108230e311","audio/z/nav2.mp3":"055f087940","audio/z/nav3.mp3":"ef917b5819","audio/z/tmit1.mp3":"e288158074","audio/z/tmit2.mp3":"c44990d8ee","audio/z/tmit3.mp3":"45aba2f48b","audio/z/tpre1.mp3":"e0b86615a5","audio/z/tpre2.mp3":"e848be73da","audio/z/tpre3.mp3":"c89695e601","audio/z/tren.mp3":"82e0d3198b","huida/armas.js":"65dce8df2b","huida/balon.js":"4d9194bae0","huida/barlow-condensed-latin-600-normal.woff2":"1db1bfc7c7","huida/barlow-condensed-latin-800-italic.woff2":"2a3e8ed1cd","huida/campo.js":"77007cec6c","huida/circuito.js":"ddba8b3ad7","huida/cosas.js":"942db05c2b","huida/hui1.mp3":"79617da7a3","huida/hui2.mp3":"50f5a27568","huida/huida.js":"61e4e2a6ec","huida/index.html":"69a984e8b9","huida/juego.js":"e109d8e7a2","huida/m/cbalon-roscon.webp":"74e632f409","huida/m/cestela-estrella.webp":"954dc4227f","huida/m/cgol-caramelos.webp":"c6c0cbea74","huida/m/coche-dromedario.webp":"d69a5b40c7","huida/m/coche-reyes.webp":"e28b9fe999","huida/m/coche-tizon.webp":"a15a872aac","huida/m/ctecho-corona.webp":"621a6b3de5","huida/m/ctecho-regalos.webp":"0c40f3cef5","huida/piezas.js":"54051697c0","huida/red.js":"2d1d3b5b07","huida/ruido.js":"74c26c7fd4","huida/three.core.min.js":"f84ae785eb","huida/three.module.min.js":"33171231c7"};
const base = new URL("./", self.location).href, ruta = (u) => u.split(/[?#]/)[0].slice(base.length) || "index.html";

// Baja un archivo y comprueba que es justo el de esta versión
async function traer(path, h) {
  const r = await fetch(`${base}${path}?h=${h}`, { cache: "no-store" }); if (!r.ok) throw new Error(`${path} ${r.status}`); const b = await r.arrayBuffer();
  const d = [...new Uint8Array(await crypto.subtle.digest("SHA-256", b))].slice(0, 5).map((x) => x.toString(16).padStart(2, "0")).join(""); if (d !== h) throw new Error(`${path} no es de esta versión`);
  return new Response(b, { headers: { "content-type": r.headers.get("content-type") || "application/octet-stream", [MARCA]: h } });
}
self.addEventListener("install", (e) => e.waitUntil((async () => {
  const mia = await caches.open(CACHE), viejas = (await caches.keys()).filter((k) => /^comando-[v]\d+$/.test(k) && k !== CACHE), cola = Object.entries(CARCASA);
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
  const marco = q.destination === "iframe", path = q.mode === "navigate" && !marco ? "index.html" : ruta(q.url), red = () => fetch(q, q.mode === "navigate" ? undefined : { cache: "no-cache" });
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
