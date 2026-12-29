// Pantalla de música: tus canciones, para escucharlas sin jugar.
import { rpc } from "./api.js";
import { $, $$, esc, icon, loadPhotos } from "./ui.js";
import { disc, previewBtn, wireHear } from "./pisa.js";
import { st, start, toggle, skip, seek, setShuffle, setLoop, setArt } from "./reproductor.js";

const time = (s) => { const n = Math.max(0, Math.floor(s || 0)); return `${Math.floor(n / 60)}:${String(n % 60).padStart(2, "0")}`; };
const cov = (s) => (s.cover ? `<img alt="" data-photo="${esc(s.cover)}">` : disc(s.name)); setArt(cov);
// La banda sonora del juego, para oírla entera
const OST = [["noche", "Noche en Lagos", 73, "Menú y Fusión"], ["mercado", "Mercadillo", 59, "Tienda"], ["partida", "Que no pare", 62, "Asedio, Defensa y juegos del día"], ["duelo", "Cara a cara", 41, "Combates"]].map(([f, name, secs, at]) => ({ id: `bso-${f}`, name, secs, at, file: `audio/${f}.mp3` }));
const LOOP = { all: "Repetir todas", one: "Repetir esta", off: "No repetir" };
export async function musica(app, me, { head }) {
  app.innerHTML = `${head("Mi música", "#/")}<div class="load"></div>`;
  const all = await rpc("songs_home"), mine = all.filter((s) => s.mine && s.audio), rest = all.filter((s) => !s.mine), ost = me.role === "admin" ? OST : [], total = mine.reduce((n, s) => n + +s.secs, 0); if (!location.hash.startsWith("#/musica")) return;
  app.innerHTML = `${head("Mi música", "#/")}${mine.length ? `<section class="mus-now" aria-label="Sonando"></section><div class="sec"><h2>Tus canciones</h2><span>${mine.length === 1 ? "1 canción" : `${mine.length} canciones`}, ${Math.round(total / 60)} min</span></div><div class="mus-list">${mine.map((s) => `<button data-s="${s.id}"><span class="mus-cov">${cov(s)}</span><span><b>${esc(s.name)}</b><small>${time(s.secs)}</small></span><em class="mus-eq" aria-hidden="true"><i></i><i></i><i></i></em></button>`).join("")}</div>` : `<div class="empty">${icon("music", "huge")}<h2>Todavía no tienes canciones</h2><p>Consíguelas en la tienda y escúchalas aquí cuando quieras.</p></div>`}
    ${ost.length ? `<div class="sec"><h2>Banda sonora</h2><span>${ost.length} temas</span></div><div class="mus-list">${ost.map((s) => `<button data-s="${s.id}"><span class="mus-cov">${cov(s)}</span><span><b>${esc(s.name)}</b><small>${esc(s.at)}</small></span><em class="mus-eq" aria-hidden="true"><i></i><i></i><i></i></em></button>`).join("")}</div>` : ""}
    ${rest.length ? `<div class="sec"><h2>Por conseguir</h2><span>${rest.length}</span></div><div class="mus-list off">${rest.map((s) => `<div><span class="mus-cov">${cov(s)}${previewBtn(s.preview, s.name)}</span><span><b>${esc(s.name)}</b><small>${s.unlock === "shop" ? "En la tienda" : "Se consigue como recompensa"}</small></span></div>`).join("")}</div>${rest.some((s) => s.unlock === "shop") ? `<a class="btn line big" href="#/tienda/canciones">Conseguir canciones</a>` : ""}` : ""}`;
  const box = $(".mus-now", app); wireHear(app); loadPhotos(app); if (!box) return; let id = null, drag = false;
  const draw = () => {
    if (!box.isConnected) return removeEventListener("reproductor", draw); const cur = st.song, s = cur || mine[0];
    if (id !== s.id) { id = s.id; box.innerHTML = `<div class="mus-back" aria-hidden="true">${cov(s)}</div><div class="mus-big">${cov(s)}</div><h2>${esc(s.name)}</h2><p>Comando Nigeria</p><input type="range" min="0" max="${Math.round(cur ? st.dur : s.secs)}" step="1" value="0" aria-label="Por dónde va"><div class="mus-t"><span></span><span></span></div><div class="mus-ctl"><button data-m="mix">${icon("shuf")}</button><button data-m="prev" aria-label="Anterior">${icon("rw")}</button><button class="mus-play" data-m="play"></button><button data-m="next" aria-label="Siguiente">${icon("ff")}</button><button data-m="loop"></button></div><small class="mus-say" aria-live="polite"></small>`; loadPhotos(box);
      const r = $("input", box); r.oninput = () => { drag = true; $(".mus-t span", box).textContent = time(r.value); r.style.setProperty("--p", `${(100 * r.value) / r.max}%`); }; r.onchange = () => { drag = false; seek(+r.value); };
      const on = (k, f) => ($(`[data-m="${k}"]`, box).onclick = f); on("play", () => (st.song ? toggle() : start(mine))); on("next", () => (st.song ? skip(1) : start(mine))); on("prev", () => (st.song ? skip(-1) : start(mine))); on("mix", () => { setShuffle(); say(st.shuffle ? "Orden aleatorio" : "En orden"); }); on("loop", () => { setLoop(); say(LOOP[st.loop]); }); }
    const p = $(".mus-play", box), live = st.on || st.wait; p.innerHTML = icon(live ? "pause" : "play"); p.setAttribute("aria-label", live ? "Pausar" : "Reproducir"); p.classList.toggle("wait", st.wait); box.classList.toggle("on", st.on);
    const m = $('[data-m="mix"]', box), l = $('[data-m="loop"]', box); m.setAttribute("aria-pressed", st.shuffle); m.setAttribute("aria-label", "Orden aleatorio"); l.innerHTML = `${icon("loop")}${st.loop === "one" ? "<em>1</em>" : ""}`; l.setAttribute("aria-pressed", st.loop !== "off"); l.setAttribute("aria-label", LOOP[st.loop]);
    $$(".mus-list [data-s]", app).forEach((b) => { const me_ = cur?.id === b.dataset.s; b.classList.toggle("on", me_); b.classList.toggle("go", me_ && st.on); }); tick();
  };
  let off; const say = (t) => { const e = $(".mus-say", box); e.textContent = t; clearTimeout(off); off = setTimeout(() => (e.textContent = ""), 1800); };
  const tick = () => { const r = $("input", box); if (!r || drag) return; const t = st.song ? st.time : 0, d = st.song ? st.dur : +mine[0].secs; r.max = Math.max(1, Math.round(d)); r.value = Math.round(t); r.style.setProperty("--p", `${(100 * t) / (d || 1)}%`); const [a, b] = $$(".mus-t span", box); a.textContent = time(t); b.textContent = time(d); };
  const clock = setInterval(() => (box.isConnected ? tick() : clearInterval(clock)), 500); addEventListener("reproductor", draw); draw();
  $$(".mus-list [data-s]", app).forEach((b) => (b.onclick = () => (st.song?.id === b.dataset.s ? toggle() : start(b.dataset.s.startsWith("bso-") ? ost : mine, b.dataset.s))));
}
