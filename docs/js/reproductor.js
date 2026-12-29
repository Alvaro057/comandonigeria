// Reproductor de canciones: sigue sonando mientras te mueves por la app y con la pantalla apagada. La pantalla está en musica.js.
import { pull, rpc } from "./api.js";
import { esc, icon, loadPhotos, toast, music } from "./ui.js";

const get = (k, d) => { try { return localStorage.getItem(k) ?? d; } catch { return d; } }, set = (k, v) => { try { localStorage.setItem(k, v); } catch {} };
const el = new Audio(); el.preload = "auto";
let list = [], order = [], at = -1, url = null, ask = 0, real = false, wait = false, bad = 0;
export const st = { get song() { return list[order[at]] || null; }, get on() { return !!this.song && real && !el.paused; }, get wait() { return wait; }, get time() { return real ? el.currentTime : 0; }, get radio() { return radio; }, get dur() { return (real && el.duration) || this.song?.secs || 0; }, shuffle: get("mus-mezcla") === "1", loop: get("mus-rep", "all") };
const tell = () => { bar(); dispatchEvent(new Event("reproductor")); };
// Un instante de silencio: así el iPhone deja que suene lo que venga después, aunque tarde en bajar
const hushClip = (() => { let u; return () => (u ||= URL.createObjectURL(new Blob([Uint8Array.from([82, 73, 70, 70, 52, 0, 0, 0, 87, 65, 86, 69, 102, 109, 116, 32, 16, 0, 0, 0, 1, 0, 1, 0, 64, 31, 0, 0, 128, 62, 0, 0, 2, 0, 16, 0, 100, 97, 116, 97, 16, 0, 0, 0, ...Array(16).fill(0)])], { type: "audio/wav" }))); })();
const mode = (t) => { try { navigator.audioSession.type = t; } catch {} };   // con "playback" el iPhone no lo calla al bloquear
const deal = (first) => { order = list.map((_, i) => i); if (st.shuffle) { for (let i = order.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [order[i], order[j]] = [order[j], order[i]]; } if (first >= 0) order = [first, ...order.filter((i) => i !== first)]; } at = first >= 0 ? order.indexOf(first) : 0; };

// Volumen propio del reproductor. El iPhone no deja tocar el de un audio, así que allí se le baja al propio archivo
const free = (() => { try { const a = new Audio(); a.volume = 0.5; return a.volume === 0.5 && get("mus-duro") !== "1"; } catch { return false; } })(), amp = (v) => v ** 1.700;
export const vol = { get v() { const x = parseFloat(get("mus-vol", "")); return x >= 0 && x <= 1 ? x : Math.min(1, music.volume / 0.85) ** (1 / 1.700); }, set(v, done) { set("mus-vol", v); if (free) el.volume = amp(v); else if (done) again(); } };
async function fitted(b) { if (free) { el.volume = amp(vol.v); return b; } if (vol.v > 0.97) return b; try { const { quieter } = await import("./trozo.js"), q = quieter(await b.arrayBuffer(), amp(vol.v)); return q ? new Blob([q], { type: "audio/mpeg" }) : b; } catch { return b; } }
let whole = null; async function again() { if (!real || radio || !whole) return; const mine = ask, b = await fitted(whole); if (mine !== ask) return; const t = el.currentTime, on = !el.paused, old = url; url = URL.createObjectURL(b); el.src = url; el.currentTime = t; if (on) el.play().catch(() => {}); setTimeout(() => URL.revokeObjectURL(old), 4000); }

// Comando Nigeria FM: tras la primera canción y luego cada tres, suena la cuña entre tema y tema
const EVERY = 3; let radio = false, since = EVERY - 1, spot = null, cue = null, asked = null;
export const cunas = { get on() { return get("mus-radio", "1") === "1"; }, set on(v) { set("mus-radio", v ? "1" : "0"); } };
const tune = () => (asked ||= rpc("ztarders_voces").then((r) => r?.list?.radio && pull("canciones", r.list.radio)).then((b) => { cue = b; spot = b ? URL.createObjectURL(new Blob([b], { type: b.type || "audio/mpeg" })) : null; }).catch(() => { asked = null; }));
async function onAir() {
  const mine = ask; radio = true; tell(); if (!free && cue) { const old = spot; spot = URL.createObjectURL(await fitted(cue)); URL.revokeObjectURL(old); if (mine !== ask) return; } el.src = spot; try { navigator.mediaSession.metadata = new MediaMetadata({ title: "Comando Nigeria FM", artist: "Estás escuchando", artwork: [{ src: new URL("icons/512.png", document.baseURI).href, sizes: "512x512", type: "image/png" }] }); } catch {}
  try { await el.play(); } catch (e) { if (radio && mine === ask && e.name !== "AbortError") { radio = false; skip(1, true); } }
}
const get_ = (s) => (s.file ? fetch(s.file).then((r) => (r.ok ? r.blob() : null)) : pull("canciones", s.audio));
async function load() {
  const s = st.song, mine = ++ask; radio = false; if (!s) return; wait = true; if (cunas.on) tune(); real = false; tell(); mode("playback");
  const b = await get_(s).catch(() => null); if (mine !== ask) return;
  if (!b) { wait = false; el.pause(); tell(); return toast("No se ha podido cargar la canción", true); }
  whole = b.type ? b : new Blob([b], { type: "audio/mpeg" }); const ready = await fitted(whole); if (mine !== ask) return; const old = url; url = URL.createObjectURL(ready); real = true; el.src = url; if (old) setTimeout(() => URL.revokeObjectURL(old), 4000);
  try { await el.play(); bad = 0; } catch (e) { if (mine === ask && e.name !== "AbortError") { wait = false; tell(); } return; } if (mine !== ask) return; wait = false; card(s); tell();
  const n = list[order[(at + 1) % order.length]]; if (n && n !== s) get_(n).catch(() => {});   // la siguiente, ya preparada
}
function card(s) {
  if (!("mediaSession" in navigator)) return; const m = navigator.mediaSession; try { m.metadata = new MediaMetadata({ title: s.name, artist: "Comando Nigeria", album: "Banda sonora", artwork: [{ src: new URL("icons/512.png", document.baseURI).href, sizes: "512x512", type: "image/png" }] }); } catch {}
  for (const [k, f] of [["play", toggle], ["pause", toggle], ["previoustrack", () => skip(-1)], ["nexttrack", () => skip(1)], ["seekto", (e) => seek(e.seekTime)]]) try { m.setActionHandler(k, f); } catch {}
}
// Empieza una canción de una lista. Hay que llamarla desde un toque
export function start(songs, id) {
  dispatchEvent(new Event("cancion")); music.hold = true; music.stop(); list = songs; if (!real || el.paused) { real = false; el.src = hushClip(); el.play().catch(() => {}); }
  deal(id ? list.findIndex((s) => s.id === id) : st.shuffle ? Math.floor(Math.random() * list.length) : 0); load();
}
export function toggle() { if (!st.song) return; if (wait) return pausa(); if (st.on) return pausa(); dispatchEvent(new Event("cancion")); music.hold = true; music.stop(); mode("playback"); if (!real) return load(); el.play().catch(() => {}); }
export function pausa() { if (!st.song) return; if (wait) { ask++; wait = false; } el.pause(); tell(); }
export function skip(n, auto) {
  if (!st.song) return; if (n < 0 && real && !radio && el.currentTime > 4) return seek(0); if (auto && st.loop === "one") { seek(0); return el.play().catch(() => {}); }
  let i = at + n; if (i >= order.length) { if (auto && st.loop === "off") { at = 0; real = false; ask++; el.pause(); return tell(); } if (st.shuffle) { const last = order[at]; deal(-1); if (order[0] === last && order.length > 1) order.push(order.shift()); } i = 0; } if (i < 0) i = order.length - 1; at = i; load();
}
export const seek = (s) => { if (real && isFinite(s)) { el.currentTime = Math.max(0, Math.min(s, (el.duration || 1) - 0.3)); tell(); } };
export const setShuffle = () => { st.shuffle = !st.shuffle; set("mus-mezcla", st.shuffle ? "1" : "0"); if (st.song) deal(order[at]); tell(); };
export const setLoop = () => { st.loop = { all: "one", one: "off", off: "all" }[st.loop] || "all"; set("mus-rep", st.loop); tell(); };
export function cierra(quiet) { ask++; radio = false; el.pause(); wait = real = false; at = -1; list = order = []; mode("ambient"); try { navigator.mediaSession.metadata = null; } catch {} music.hold = false; if (!quiet) music.play(); tell(); }
el.addEventListener("ended", () => { if (!real) return; if (radio) { radio = false; return skip(1, true); } if (cunas.on && spot && st.loop !== "one" && !(st.loop === "off" && at + 1 >= order.length) && ++since >= EVERY) { since = 0; return onAir(); } skip(1, true); });
el.addEventListener("error", () => { if (!real) return; if (radio) { radio = false; spot = null; return skip(1, true); } real = false; if (++bad < 3 && list.length > 1) skip(1); else { bad = 0; toast("No se ha podido reproducir la canción", true); tell(); } });
for (const e of ["play", "pause"]) el.addEventListener(e, () => real && tell()); el.addEventListener("timeupdate", () => { const i = document.querySelector("#mus-bar .mus-line i"); if (i) i.style.width = `${(100 * st.time) / (st.dur || 1)}%`; });
addEventListener("salir", () => cierra(true)); addEventListener("hashchange", () => setTimeout(bar, 0));

// Barra pequeña de abajo: sale en todas las pantallas menos en la de música
let art = () => ""; export const setArt = (f) => (art = f);
let shown = "";
function bar() {
  const s = st.song, here = location.hash.startsWith("#/musica"), off = !s || here; document.body.classList.toggle("mus-on", !off); let b = document.querySelector("#mus-bar"); if (off) { shown = ""; return b?.remove(); }
  const key = `${s.id}${st.on}${wait}${radio}`; if (b && key === shown) return; shown = key; if (!b) { b = document.createElement("aside"); b.id = "mus-bar"; b.setAttribute("aria-label", "Reproductor"); document.body.append(b); }
  b.innerHTML = `<a href="#/musica"><span class="mus-cov ${st.on ? "spin" : ""}">${art(s)}</span><span><b>${radio ? "Comando Nigeria FM" : esc(s.name)}</b><small>${wait ? "Cargando" : st.on ? "Sonando" : "En pausa"}</small></span></a><button data-m="play" aria-label="${st.on ? "Pausar" : "Reproducir"}">${icon(st.on || wait ? "pause" : "play")}</button><button data-m="next" aria-label="Siguiente">${icon("ff")}</button><button data-m="x" aria-label="Cerrar reproductor">${icon("close")}</button><i class="mus-line"><i style="width:${(100 * st.time) / (st.dur || 1)}%"></i></i>`;
  loadPhotos(b); b.querySelector('[data-m="play"]').onclick = toggle; b.querySelector('[data-m="next"]').onclick = () => skip(1); b.querySelector('[data-m="x"]').onclick = () => cierra();
}
