// Tu canción en Pisa Alpargatas: un MP3 tuyo que se queda en tu dispositivo. El servidor solo guarda sus datos y tus récords
import { rpc } from "./api.js";
import { $, $$, esc, fmt, icon, toast, run, sheet, sound, music } from "./ui.js";
import { DIFF, time, stage, drop, stomp, grade, gcls, gem2, markOf, hitsHTML, disc, hush } from "./pisa.js";
import { paint as paintBack } from "./fondos.js";
const base = () => new Promise((ok, no) => { const r = indexedDB.open("micancion", 1); r.onupgradeneeded = () => r.result.createObjectStore("c"); r.onsuccess = () => ok(r.result); r.onerror = r.onblocked = () => no(new Error("Este navegador no deja guardar la canción.")); });
const hace = async (modo, f) => { const d = await base(); try { return await new Promise((ok, no) => { const t = d.transaction("c", modo), q = f(t.objectStore("c")); t.oncomplete = () => ok(q.result); t.onerror = t.onabort = () => no(new Error("No hay sitio en el dispositivo para guardar la canción.")); }); } finally { d.close(); } };
const lee = (u) => hace("readonly", (s) => s.get(u)).catch(() => null), guarda = (u, v) => hace("readwrite", (s) => s.put(v, u));
// El MP3 que hay en este dispositivo, si es el que está puesto
export async function miMp3(me) { const [S, L] = await Promise.all([rpc("mi_cancion"), lee(me.username || me.display_name)]); return S.c && L?.huella === S.c.huella ? { n: S.c.nombre, blob: L.blob } : null; }
export async function miArchivo(me) { const [S, L] = await Promise.all([rpc("mi_cancion"), lee(me.username || me.display_name)]); return S.c && L?.huella === S.c.huella ? { ...L, nombre: S.c.nombre } : null; }
let sonido = null;   // [huella, audio ya listo]

export async function miCancion(box, me, { refresh, dif, vuelve, route }) {
  const yo = me.username || me.display_name; let S, L; try { [S, L] = await Promise.all([rpc("mi_cancion"), lee(yo)]); } catch { box.hidden = true; return; } if (!box.isConnected) return;
  const c = S.c, aqui = c && L?.huella === c.huella, d = dif(), b = c?.marcas[d], n = c?.notas[d], falta = Math.max(0, S.precio - me.bits);
  const elegir = (txt, cls) => `<label class="${cls}">${txt}<input type="file" accept="audio/*,.mp3,.m4a,.wav,.ogg" data-f></label>`;
  box.innerHTML = !c ? `${elegir(`${icon("music")}<span><b>Pon tu canción</b><small>Elige un MP3 tuyo y juégalo. ${falta ? `Te faltan ${fmt(falta)} bits` : `Cuesta ${S.precio} bits`}</small></span>${icon("plus")}`, `vsbtn mican ${falta ? "off" : ""}`)}`
    : `<div class="mican2"><div class="scov">${disc(c.nombre)}</div><div class="mic-t"><small>Tu canción</small><b>${esc(c.nombre)}</b><p>${aqui ? `${fmt(n)} notas. ${b ? `Tu récord: ${fmt(b.s)} ${gem2(b.s, n, b.m)}` : "Sin puntuación"}` : "En este dispositivo no está el archivo. Vuelve a elegir el mismo, gratis"}</p></div>${aqui ? `<button class="btn round" data-jugar aria-label="Jugar ${esc(c.nombre)}">${icon("play")}</button>` : ""}<div class="mic-p">${aqui ? `<button class="btn line" data-juntos>${icon("people")} Jugarla en equipo</button>` : ""}${elegir(aqui ? `Cambiar canción, ${S.precio} bits` : "Elegir archivo", aqui ? "link" : "btn")}</div></div>`;
  $("[data-f]", box).onclick = (e) => { if (!c && falta) { e.preventDefault(); toast(`Te faltan ${fmt(falta)} bits. Se ganan jugando.`, true); } };
  $("[data-f]", box).onchange = (e) => { const f = e.target.files[0]; e.target.value = ""; if (f) pon(f).catch((x) => toast(x.message, true)); };
  $("[data-juntos]", box)?.addEventListener("click", (e) => run(e.currentTarget, async () => { hush(); music.context(); await (await import("./zsala.js")).crear(me, { refresh, route }, `co:pisa:${dif()}`); }));
  $("[data-jugar]", box)?.addEventListener("click", () => juega(c, L));

  async function pon(file) {
    hush(); if (file.size > 25e6) throw new Error("Pesa demasiado: 25 MB como mucho."); music.context(); toast("Escuchando la canción"); const datos = await file.arrayBuffer(), huella = [...new Uint8Array(await crypto.subtle.digest("SHA-256", datos))].map((x) => x.toString(16).padStart(2, "0")).join("");
    let buf; try { buf = await music.context().decodeAudioData(datos.slice(0)); } catch { throw new Error("Ese audio no se ha podido leer. Prueba con un MP3."); }
    if (buf.duration < 30 || buf.duration > 600) throw new Error(buf.duration < 30 ? "Es muy corta: tiene que durar 30 segundos o más." : "Es muy larga: 10 minutos como mucho.");
    const igual = c?.huella === huella, precio = igual ? 0 : S.precio, falta = precio - me.bits, h = sheet(`<h2>${igual ? "Es tu canción" : c ? "Cambiar tu canción" : "Tu canción"}</h2><form><label>Nombre<input name="nm" maxlength="40" required autocomplete="off"></label><p class="hint" data-i>Dura ${time(buf.duration)}. Sacando los ritmos…</p><button type="button" class="btn line" data-try disabled>${icon("play")} Probar 25 segundos</button>${c && !igual ? `<p class="hint">Sustituye a «${esc(c.nombre)}» y sus récords se pierden.</p>` : ""}<p class="hint">El archivo se queda en este dispositivo. Solo se lo pasa a quien invites a jugarla en equipo, y no se guarda en su móvil.</p><button class="btn big" disabled data-ok>${falta > 0 ? `Te faltan ${fmt(falta)} bits` : precio ? `Usarla por ${precio} bits` : "Usarla"}</button></form>`), f = $("form", h); f.nm.value = igual ? c.nombre : file.name.replace(/\.[^.]+$/, "").slice(0, 40);
    const segs = Math.floor(buf.duration * 10) / 10, { listen } = await import("./chart.js?5"), onda = await listen(buf, 0, segs), w = new Worker(new URL("./oido.js?5", import.meta.url), { type: "module" }); let r;
    try { r = await new Promise((ok, no) => { w.onmessage = (e) => ok(e.data); w.onerror = () => no(new Error("No se han podido sacar los ritmos de esta canción.")); w.postMessage(onda, [onda.buffer]); }); } catch (e) { h.close(); throw e; } finally { w.terminate(); }
    if (!h.isConnected) return; const T = r.charts, notas = Object.fromEntries(Object.keys(DIFF).map((k) => [k, T[k].length])); if (Object.values(notas).some((x) => x < 5)) { h.close(); throw new Error("A esta canción casi no se le oye el ritmo. Prueba con otra."); }
    $("[data-i]", h).textContent = `Dura ${time(segs)}. ${Object.entries(DIFF).map(([k, [x]]) => `${x}: ${fmt(notas[k])}`).join(", ")} notas.`; $("[data-try]", h).disabled = false; $("[data-ok]", h).disabled = falta > 0;
    $("[data-try]", h).onclick = (e) => run(e.currentTarget, async () => { const el = stage(); await stomp(el, { buf, secs: Math.min(25, segs), notes: T.n.filter((x) => x[0] < 24000), diff: "n", bpm: r.bpm, skin: me.look?.pista?.s, back: me.look?.fondo?.s, wear: me.look }); drop(el); });
    f.onsubmit = (e) => { e.preventDefault(); run($("[data-ok]", h), async () => {
      // Primero el archivo: si no cabe, no se cobra
      const viejo = await lee(yo), nombre = f.nm.value.trim(); navigator.storage?.persist?.().catch(() => {}); await guarda(yo, { huella, blob: new Blob([datos], { type: file.type || "audio/mpeg" }), charts: T, bpm: r.bpm, segs });
      try { await rpc("pon_mi_cancion", { p_huella: huella, p_nombre: nombre, p_segs: segs, p_notas: notas }); } catch (x) { if (viejo) await guarda(yo, viejo).catch(() => {}); throw x; }
      sonido = [huella, buf]; h.close(); sound.reveal(4); toast(precio ? "Tu canción está lista" : "Hecho"); await refresh().catch(() => {}); vuelve();
    }); };
  }
  function juega(c, L) {
    hush(); music.context(); const el = stage(); let sucio = false; const cierra = async () => { drop(el); if (sucio) await refresh().catch(() => {}); vuelve(); };
    const ronda = async () => {
      const d = dif(); el.innerHTML = `<div class="gm"><h1>${esc(c.nombre)}</h1><p>${DIFF[d][0]}</p><div class="load"></div></div>`; let id;
      try { if (sonido?.[0] !== c.huella) sonido = [c.huella, await music.context().decodeAudioData(await L.blob.arrayBuffer())]; id = await rpc("empieza_mi_cancion", { p_diff: d }); await Promise.race([paintBack(me.look?.fondo?.s || "fiesta").catch(() => {}), new Promise((r) => setTimeout(r, 2500))]); } catch (e) { toast(e.message, true); return cierra(); }
      if (!el.isConnected) return; const res = await stomp(el, { buf: sonido[1], secs: L.segs, notes: L.charts[d], diff: d, bpm: L.bpm, who: me.display_name, skin: me.look?.pista?.s, back: me.look?.fondo?.s, wear: me.look }); if (!res) return cierra();
      let k = null, why = ""; const mk = markOf(res); try { k = await rpc("acaba_mi_cancion", { p_run: id, p_score: res.score, p_combo: res.combo, p_marca: mk }); sucio = true; } catch (e) { why = e.message; }
      const gr = grade(res.score, res.total, mk), x = document.createElement("div"); x.className = `end ${k?.record ? "rec" : ""}`;
      x.innerHTML = `<div class="gm"><p class="gm-tag">${k?.record ? "¡Nuevo récord!" : why ? esc(why) : esc(c.nombre)}</p><b class="total">${fmt(res.score)}</b><p class="bigg ${gcls(gr)}">${gr}</p>${k && !k.record ? `<p class="pplace">Tu récord: ${fmt(k.best)}</p>` : ""}${hitsHTML(res)}<div class="res"><div><span>Racha</span><b>${res.combo}</b><small>seguidas</small></div>${k ? `<div><span>Bits</span><b class="bitc">${k.bits ? `+${k.bits}` : "0"}</b><small>${k.valid ? `Hoy llevas ${fmt(k.bits_today)}` : "Puntuación insuficiente"}</small></div>` : ""}</div><button class="btn big" data-otra>${icon("replay")} Repetir</button><button class="link" data-out>Salir</button></div>`;
      el.append(x); sound.reveal(k?.record ? 5 : 2); $("[data-otra]", x).onclick = ronda; $("[data-out]", x).onclick = cierra;
    }; ronda();
  }
}
