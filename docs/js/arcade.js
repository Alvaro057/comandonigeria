// Sala de juegos: portada del día, ranking, récords y la pantalla de partida.
import { rpc } from "./api.js";
import { $, $$, esc, fmt, icon, toast } from "./ui.js";
import { GAMES, play, cover } from "./games.js";

const left = (d) => { const s = Math.max(0, (new Date(d) - Date.now()) / 1000); return `${Math.floor(s / 3600)} h ${String(Math.floor((s % 3600) / 60)).padStart(2, "0")} min`; };
const pts = (n) => `${fmt(n)} ${n === 1 ? "punto" : "puntos"}`;

// Tarjeta de Inicio
export async function homeCard(el) {
  const s = await rpc("games_state"), g = GAMES[s.today], me = s.ranking.findIndex((r) => r.me);
  if (!el.isConnected) return;
  el.innerHTML = `<div class="gc-art">${cover(s.today)}</div><div class="gc-txt"><span>Juego de hoy</span><h2>${g.name}</h2><p>${s.earned >= s.cap ? "Ya tienes el polvo de hoy" : `Gana hasta ${s.cap - s.earned} de polvo`}${me >= 0 ? `. Vas ${me + 1}.º` : ""}</p></div><i class="gc-play">${icon("play")}</i>`;
  el.classList.remove("wait");
}

export async function arcade(app, me, { head, refresh, route }) {
  app.innerHTML = `${head("Juegos")}<div class="load"></div>`;
  const s = await rpc("games_state"), g = GAMES[s.today], mine = s.ranking.find((r) => r.me), top = s.ranking.slice(0, 3), rest = s.ranking.slice(3, 10);
  const day = (i) => (i === 0 ? "Hoy" : i === 1 ? "Mañana" : new Date(Date.now() + i * 864e5).toLocaleDateString("es-ES", { weekday: "long" }).replace(/^./, (c) => c.toUpperCase()));
  const pod = [top[1], top[0], top[2]].map((r, i) => (r ? `<div class="pod p${[2, 1, 3][i]}"><div class="ava sm">${esc(r.who[0].toUpperCase())}</div><b>${esc(r.me ? "Tú" : r.who)}</b><span>${fmt(r.score)}</span><i>${[2, 1, 3][i]}</i></div>` : "<div></div>")).join("");
  app.innerHTML = `${head("Juegos")}
    <article class="hero"><div class="hero-art">${cover(s.today)}</div><div class="hero-in"><p class="hero-t">Juego de hoy. Cambia en <span data-left>${left(s.reset_at)}</span></p><h2>${g.name}</h2><p>${g.how}</p><button class="btn big" data-g="${s.today}">${icon("play")} Jugar</button></div></article>
    <div class="earn"><div><span>${icon("dust", "gem")} Polvo de hoy</span><b>${s.earned} de ${s.cap}</b></div><div class="bar"><i style="width:${(100 * s.earned) / s.cap}%"></i></div></div>
    <section><div class="sec"><h2>Ranking de hoy</h2>${mine ? `<span>Tu mejor: ${fmt(mine.score)}</span>` : ""}</div>
      ${top.length ? `<div class="podium">${pod}</div>${rest.map((r, i) => `<div class="line ${r.me ? "meline" : ""}"><b class="pos">${i + 4}</b><div><b>${esc(r.me ? "Tú" : r.who)}</b></div><b>${fmt(r.score)}</b></div>`).join("")}` : `<p class="hint">Nadie ha jugado todavía. El primer puesto está libre.</p>`}
      <p class="hint prize">${icon("crown2")} Quien acabe el día primero gana 50 de polvo, si jugáis al menos dos.${s.yesterday ? ` Ayer ganó ${esc(s.yesterday.who)} con ${pts(s.yesterday.score)}.` : ""}</p></section>
    <section><div class="sec"><h2>Todos los juegos</h2></div><div class="shelf">${s.order.map((k, i) => `<button data-g="${k}" class="${i ? "" : "now"}"><div class="sh-art">${cover(k)}<em>${day(i)}</em></div><b>${GAMES[k].name}</b><span>${s.best[k] ? `Tu récord: ${fmt(s.best[k])}` : "Sin jugar"}</span>${s.tops[k] ? `<span class="topr">${esc(s.tops[k].who)}, ${fmt(s.tops[k].best)}</span>` : ""}</button>`).join("")}</div>
      <p class="hint">Solo el juego de hoy da polvo y cuenta para el ranking. Los demás, para practicar y batir récords.</p></section>`;
  $$("[data-g]").forEach((b) => (b.onclick = () => session(b.dataset.g, { me, refresh, route, today: s.today, rar: s })));
}

function session(key, { refresh, route, today }) {
  const g = GAMES[key], el = document.createElement("div"), from = document.activeElement;
  el.className = "play"; el.setAttribute("role", "dialog"); el.setAttribute("aria-modal", "true"); el.setAttribute("aria-label", g.name);
  $("#overlay").append(el); let run, engine, dirty = false;
  const close = async () => { engine?.stop(); el.remove(); if (dirty) await refresh().catch(() => {}); from?.focus?.(); route(); };

  function intro() {
    el.innerHTML = `<div class="gm"><div class="gm-art">${cover(key)}</div><h1>${g.name}</h1><p>${g.how}</p><p class="gm-tag">${key === today ? "Da polvo y cuenta para el ranking de hoy" : "Partida libre: no da polvo"}</p><button class="btn big" data-go>${icon("play")} Empezar</button><button class="link" data-x>Volver</button></div>`;
    $("[data-go]", el).onclick = start; $("[data-x]", el).onclick = close; $("[data-go]", el).focus({ preventScroll: true });
  }
  function start() {
    engine?.stop();
    // Sin conexión se puede jugar igual, pero no se guarda
    run = rpc("start_game", { p_game: key }).catch(() => null);
    el.innerHTML = `<canvas tabindex="0" aria-label="${g.name}"></canvas><div class="hud"><b data-s>0</b></div><button class="x" data-x aria-label="Salir del juego">${icon("close")}</button>`;
    const n = $("[data-s]", el), cv = $("canvas", el); cv.focus({ preventScroll: true });
    engine = play(cv, key, { onScore(v) { n.textContent = v; n.classList.remove("hit"); void n.offsetWidth; n.classList.add("hit"); }, onOver: over });
    $("[data-x]", el).onclick = close;
  }
  async function over(score) {
    const box = document.createElement("div"); box.className = "end";
    box.innerHTML = `<div class="gm"><p class="gm-tag" data-r aria-live="polite">Guardando partida</p><b class="total">0</b><p data-b></p><div class="load"></div></div>`;
    $(".hud", el)?.remove(); $("[data-x]", el)?.remove(); el.append(box);
    const t = $(".total", box), t0 = performance.now(); (function up(now) { const q = Math.min(1, (now - t0) / 550); t.textContent = fmt(Math.round(score * (1 - (1 - q) ** 3))); if (q < 1 && t.isConnected) requestAnimationFrame(up); })(t0);
    let r = null, why = "";
    try { const id = await run; if (id) { r = await rpc("finish_game", { p_run: id, p_score: score }); dirty = true; } else why = "Sin conexión: esta partida no se ha guardado"; } catch (e) { why = e.message; }
    if (!box.isConnected) return;
    $(".load", box).remove(); $("[data-r]", box).textContent = r ? (r.record ? "¡Nuevo récord!" : "Fin de la partida") : "Fin de la partida"; if (r?.record) box.classList.add("rec");
    $("[data-b]", box).textContent = r ? (r.record ? pts(score).replace(/^\S+ /, "") : `Tu récord: ${fmt(r.best)}`) : why;
    const rows = r?.daily ? `<div class="res"><div><span>Polvo</span><b>${r.dust ? `+${r.dust}` : "0"}</b><small>${r.earned >= 40 ? "Tope de hoy alcanzado" : `${r.earned} de 40 hoy`}</small></div><div><span>Puesto</span><b>${r.place}.º</b><small>${r.place === 1 ? "Vas en cabeza" : "En el ranking de hoy"}</small></div></div>` : "";
    $(".gm", box).insertAdjacentHTML("beforeend", `${rows}<button class="btn big" data-again>${icon("replay")} Otra vez</button><button class="link" data-x>Salir</button>`);
    $("[data-again]", box).onclick = start; $("[data-x]", box).onclick = close;
    setTimeout(() => $("[data-again]", box)?.focus({ preventScroll: true }), 250);   // para que un toque de más no reinicie
  }
  el.addEventListener("keydown", (e) => e.key === "Escape" && close());
  intro();
}
