// Pantalla propia de Ztarders: elegir mapa y jugar, objetos, clasificación y ajustes.
import { rpc } from "./api.js";
import { $, $$, esc, fmt, icon, ava, loadPhotos, toast, run, sheet, sound, calm } from "./ui.js";
import { launch } from "./arcade.js";
import { crear, accept } from "./zsala.js";
import { notas, have, unread, notasHTML, notasWire, LAST } from "./znotas.js";
import { mixHTML, mixWire } from "./zsonido.js";
import { retos, wear as wearGun, META, NOMBRE } from "./zretos.js";
import { GUNS } from "./ztreglas.js";
import { MAPAS, PROXIMO } from "./zmapas.js";
import { ROPA, TIPO, TRAJES, MUERTES, LUCES, muestra, paintGun } from "./zropa.js";

const TABS = [["jugar", "Jugar"], ["equipo", "Objetos"], ["ranking", "Ranking"], ["ajustes", "Ajustes"]], NADA = { zpiel: "Soldado", zarma: "Sin camuflaje", zmuerte: "Sangre", zluz: "Luz cálida" };
const opt = (k, v) => { try { if (v === undefined) return localStorage.getItem(k) !== "0"; localStorage.setItem(k, v ? "1" : "0"); } catch {} return true; };
let tab = "jugar", map = "casino", kind = "zpiel";
export async function zhub(app, me, { refresh, route, head, arg }) {
  tab = arg === "mapas" ? "jugar" : TABS.some(([k]) => k === arg) ? arg : "jugar"; app.innerHTML = `${head("Ztarders", "#/juegos")}<div class="load"></div>`; import("./ztarders.js").catch(() => {}); import("./zvoces.js").then((m) => m.loadVoices()).catch(() => {});
  let arms = {}, [z, s, q] = [];
  [z, s, q] = await Promise.all([rpc("ztarders_home"), rpc("games_state"), rpc("zt_inicio"), notas().catch(() => {}), retos(true).then((r) => (arms = r)).catch(() => {})]); if (!location.hash.startsWith("#/ztarders")) return;
  const week = s.weeks?.ztarders || [], best = s.best?.ztarders || 0, place = week.findIndex((r) => r.me), again = async () => { [z] = await Promise.all([rpc("ztarders_home"), refresh().catch(() => {})]); };
  const item = (k) => z.items.find((a) => a.kind === "zmapa" && a.style === k), owned = (k) => MAPAS[k].free || item(k)?.mine, keys = Object.keys(MAPAS), bits = (n) => `${icon("bit", "bitc")} ${fmt(n)}`;
  if (!MAPAS[map]) map = keys[0];

  // Lo que llevas hecho en un mapa
  const file = (k) => {
    const m = MAPAS[k], a = q.mine?.[k] || { round: 0, step: 0 }, n = have().size, team = q.teams[0], row = (d, h, t, x) => `<button data-${d}><b>${h}</b><span>${t}</span>${x}</button>`;
    return `${row("secret", "El secreto", a.step >= m.pasos.length ? `Completado ${z.eggs === 1 ? "1 vez" : `${z.eggs} veces`}` : a.step ? `${a.step} de ${m.pasos.length} pasos descubiertos` : "Nadie te va a decir por dónde empezar", `<i class="zf-pips">${m.pasos.map((_, i) => `<u class="${i < a.step ? "on" : ""}"></u>`).join("")}</i>`)}
      ${m.notas ? row("story", "La historia", n ? `${n} de ${LAST} notas${unread() ? `, ${unread()} sin leer` : ""}` : "Hay notas escondidas por las salas", `<i class="zf-bar"><u style="width:${(100 * n) / LAST}%"></u></i>`) : ""}
      ${row("rank", "Tu récord", a.round || best ? [a.round && `Ronda ${a.round}`, best && `${fmt(best)} puntos`].filter(Boolean).join(", ") : "Aún no has jugado", `<em>${place >= 0 ? `${place + 1}.º esta semana` : team ? `Mejor equipo: ronda ${team.round}` : ""}</em>`)}`;
  };
  // 100 bajas con un arma: gana un acabado que solo se consigue así
  const pic = {}, guns = () => `<p class="hint">Consigue ${META} bajas con un arma, sumando todas tus partidas, y ganas su acabado.</p><div class="zr-guns">${Object.entries(NOMBRE).map(([k, n]) => { const a = arms[k] || { n: 0 }; return `<button data-gun="${k}" class="${a.done ? (a.on ? "on" : "") : "zno"}" ${a.done ? `aria-pressed="${!!a.on}"` : "disabled"}><img alt="" src="${(pic[k] ||= paintGun(k, false, `m_${k}`, 3).toDataURL())}"><span><b>${GUNS[k].n}</b><small>${n}</small></span>${a.done ? `<em>${a.on ? "Puesto" : "Quitado"}</em>` : `<em>${a.n}/${META}</em><i class="zf-bar"><u style="width:${(100 * a.n) / META}%"></u></i>`}</button>`; }).join("")}</div>`;
  const views = {
    jugar: () => `<div class="zm-rail" data-rail tabindex="0" role="group" aria-label="Mapas">${keys.map((k, i) => `<article data-map="${k}">${MAPAS[k].art}<div><small>Mapa ${i + 1}</small><h2>${MAPAS[k].n}</h2><p>${MAPAS[k].d}</p></div></article>`).join("")}<article data-map="">${PROXIMO.art}<div><small>Próximamente</small><h2>${PROXIMO.n}</h2><p>${have().has(LAST) ? "Ya sabes dónde es. Falta poco para poder entrar." : "La última nota del casino dice dónde es."}</p></div></article></div><div class="zm-dots" aria-hidden="true">${[...keys, ""].map((k) => `<i data-dot="${k}"></i>`).join("")}</div><div data-panel></div>`,
    equipo: () => { const l = z.items.filter((a) => a.kind === kind).sort((a, b) => b.mine - a.mine || a.secret - b.secret || a.price - b.price), cur = me.look?.[kind]?.s, cnt = (k) => { const x = z.items.filter((a) => a.kind === k); return `${x.filter((a) => a.mine).length}/${x.length}`; };
      return `<div class="zo-stage"><canvas data-stage aria-label="Así vas en la partida"></canvas><span>${bits(me.bits)}</span></div><div class="zo-kinds" role="group" aria-label="Tipo de objeto">${Object.keys(ROPA).map((k) => `<button data-kind="${k}" aria-pressed="${k === kind}">${TIPO[k]}<small>${cnt(k)}</small></button>`).join("")}<button data-kind="retos" class="wide" aria-pressed="${kind === "retos"}">Retos de armas<small>${Object.values(arms).filter((a) => a.done).length}/${Object.keys(NOMBRE).length} dominadas</small></button></div>
      ${kind === "retos" ? guns() : `<div class="zh-goods"><button data-off="${kind}" class="${cur ? "" : "on"}">${kind === "zpiel" ? `<img alt="" src="${muestra("zpiel", "soldado")}">` : `<i>${icon("close")}</i>`}<b>${NADA[kind]}</b><em>${cur ? "Tuyo" : "Puesto"}</em></button>${l.map((a) => (a.secret && !a.mine ? `<button data-lock class="zlk"><i>?</i><b>Secreto</b><em>Completa un secreto</em></button>` : `<button data-a="${a.id}" class="${cur === a.style ? "on" : ""} ${a.secret ? "rare" : ""}"><img alt="" src="${muestra(kind, a.style)}"><b>${esc(a.name)}</b><em>${a.mine ? (cur === a.style ? "Puesto" : "Tuyo") : bits(a.price)}</em></button>`)).join("")}</div>`}`; },
    ranking: () => { const rows = (l, f) => l.map((r, i) => `<div class="zh-row ${r.me ? "me" : ""}"><b>${i + 1}</b>${ava(r.who)}<span>${esc(r.me ? "Tú" : r.who)}</span><b>${f(r)}</b></div>`).join(""), rounds = (q.rounds || []).filter((r) => r.map === map);
      return `<section><h2>Puntos de esta semana</h2>${week.length ? rows(week, (r) => fmt(r.score)) : `<p class="hint">Nadie ha jugado todavía esta semana.</p>`}<p class="hint">El primero gana 1 sobre de colección si han jugado al menos 2.</p></section>
      <section><h2>Ronda más alta</h2>${rounds.length ? rows(rounds, (r) => `Ronda ${r.round}`) : `<p class="hint">Se cuenta desde hoy, jugando solo.</p>`}</section>
      ${q.teams.length ? `<section><h2>Mejores equipos</h2>${q.teams.map((r, i) => `<div class="zh-row team"><b>${i + 1}</b><span>${r.who.map(esc).join(", ")}</span><b>Ronda ${r.round}</b></div>`).join("")}</section>` : ""}
      ${z.hunters.length ? `<section><h2>Han completado el secreto</h2>${rows(z.hunters.map((r) => ({ ...r, me: r.who === me.display_name })), (r) => `${r.n} ${r.n === 1 ? "vez" : "veces"}`)}</section>` : ""}`; },
    ajustes: () => `<section><h2>Volumen</h2>${mixHTML()}</section><section><h2>Mandos</h2><label class="tick"><input type="checkbox" data-o="zauto" ${opt("zauto") ? "checked" : ""}>Disparar solo al más cercano</label><label class="tick"><input type="checkbox" data-o="zvibra" ${opt("zvibra") ? "checked" : ""}>Vibración</label></section>
      <section><h2>Cómo se juega</h2><ul class="zh-how"><li>En el móvil, pulgar izquierdo para moverte y derecho para apuntar. En el ordenador, WASD y ratón.</li><li>Ganas puntos eliminando zombis y tapando ventanas. Con ellos abres salas y compras armas y ventajas.</li><li>Las rondas no se acaban nunca. Cada 5 llega un jefe, algunas son de perros y desde la 15 hay apagones, niebla y otras sorpresas.</li><li>Puedes llevar 4 ventajas a la vez. Un arma ya mejorada se puede volver a mejorar para darle un efecto.</li><li>Si te quedas sin munición, toca el arma para cambiarla.</li><li>En equipo, quédate junto a quien caiga para levantarlo.</li><li>El plano está en el menú de pausa.</li></ul></section>`,
  };
  // El personaje con todo lo que lleva puesto
  const stage = () => { const c = $("[data-stage]", app); if (!c) return; const w = c.clientWidth, h = c.clientHeight, d = Math.min(3, devicePixelRatio || 1), g = c.getContext("2d"), L = me.look || {}; c.width = w * d; c.height = h * d; g.scale(d, d); const lc = LUCES[L.zluz?.s]?.c || "#ffe4b0", X = w / 2, Y = h - 26, t = TRAJES[L.zpiel?.s] || TRAJES.soldado, m = MUERTES[L.zmuerte?.s]?.c || ["#8a1410", "#6a0f0c", "#a01c14"];
    const f = g.createRadialGradient(X, Y, 8, X, Y, w * 0.6); f.addColorStop(0, "#4a221a"); f.addColorStop(1, "#4a221a00"); g.fillStyle = f; g.fillRect(0, 0, w, h); g.globalCompositeOperation = "lighter"; g.globalAlpha = 0.55; const b = g.createLinearGradient(X + 40, 0, w, 0); b.addColorStop(0, lc); b.addColorStop(1, `${lc}00`); g.fillStyle = b; g.beginPath(); g.moveTo(X + 60, Y - 50); g.lineTo(w, Y - 128); g.lineTo(w, Y + 14); g.fill(); g.globalCompositeOperation = "source-over"; g.globalAlpha = 1;
    let r = 5; const R = () => (r = (r * 16807) % 2147483647) / 2147483647; for (let i = 0; i < 26; i++) { g.fillStyle = m[(R() * m.length) | 0]; g.beginPath(); g.ellipse(X - 30 - R() * 110, Y + 2 + R() * 16, 1.500 + R() * 7, 1 + R() * 3, 0, 0, 7); g.fill(); }
    g.fillStyle = "#000a"; g.beginPath(); g.ellipse(X, Y + 6, 46, 11, 0, 0, 7); g.fill(); g.fillStyle = "#12100d"; g.fillRect(X - 24, Y - 14, 18, 18); g.fillRect(X + 6, Y - 14, 18, 18); g.drawImage(t.body(), X - 48, Y - 72, 96, 77); g.drawImage(t.head(), X - 44, Y - 146, 88, 88); g.save(); g.translate(X - 6, Y - 62); g.rotate(-0.06); g.drawImage(paintGun("fusil", false, arms.fusil?.done && arms.fusil.on ? "m_fusil" : L.zarma?.s, 4), -34, -22, 132, 68); g.restore(); };

  const paint = () => {
    app.innerHTML = `${head("Ztarders", "#/juegos")}<div class="zhub"><nav class="zh-tabs" aria-label="Ztarders">${TABS.map(([k, n]) => `<button data-tab="${k}" ${k === tab ? 'aria-current="page"' : ""}>${n}</button>`).join("")}</nav><div class="zh-view v-${tab}">${views[tab]()}</div></div>`; loadPhotos(app);
    $$("[data-tab]", app).forEach((b) => (b.onclick = () => { tab = b.dataset.tab; history.replaceState(null, "", `#/ztarders/${tab}`); sound.slide(0.1); paint(); scrollTo(0, 0); }));
    $$("[data-kind]", app).forEach((b) => (b.onclick = () => { kind = b.dataset.kind; sound.slide(0.1); const y = scrollY; paint(); scrollTo(0, y); })); $$("[data-o]", app).forEach((x) => (x.onchange = () => opt(x.dataset.o, x.checked)));
    $$("[data-gun]", app).forEach((b) => (b.onclick = () => run(b, async () => { await wearGun(b.dataset.gun, !arms[b.dataset.gun].on); sound.snap(); const y = scrollY; paint(); scrollTo(0, y); })));
    if ($(".zmix", app)) mixWire(app); if (tab === "equipo") stage(); if (tab === "jugar") rail();
    $$("[data-lock]", app).forEach((b) => (b.onclick = () => toast("Se consigue completando el secreto de un mapa")));
    $$("[data-off]", app).forEach((b) => (b.onclick = () => run(b, async () => { await rpc("equip", { p_kind: b.dataset.off, p_id: null }); const { [b.dataset.off]: _, ...l } = me.look || {}; me.look = l; paint(); refresh().catch(() => {}); })));
    $$("[data-a]", app).forEach((b) => (b.onclick = () => { const a = z.items.find((x) => x.id === b.dataset.a); a.mine ? run(b, async () => { if (me.look?.[a.kind]?.s === a.style) return; await wear(a); sound.snap(); paint(); refresh().catch(() => {}); }) : buy(a); }));
  };
  const wear = async (a) => { if (!(a.kind in ROPA)) return; await rpc("equip", { p_kind: a.kind, p_id: a.id }); me.look = { ...me.look, [a.kind]: { s: a.style, id: a.id } }; };
  function buy(a) {
    const miss = a.price - me.bits, w = sheet(`${a.kind in ROPA ? `<img class="zh-big" alt="" src="${muestra(a.kind, a.style)}">` : ""}<h2>${esc(a.name)}</h2>${miss > 0 ? `<p class="hint">Te faltan ${fmt(miss)} bits.</p><button class="btn big" data-ok>Entendido</button>` : `<button class="btn big" data-buy>Comprar por ${fmt(a.price)} bits</button><p class="hint">Saldo tras la compra: ${fmt(-miss)}</p>`}`, { cls: "buy" });
    $("[data-ok]", w)?.addEventListener("click", () => w.close()); $("[data-buy]", w)?.addEventListener("click", (e) => run(e.target, async () => { await rpc("buy_accessory", { p_id: a.id }); await wear(a); w.close(); sound.reveal(3); toast(a.kind === "zmapa" ? "Mapa comprado" : "Comprado y puesto"); me.bits -= a.price; await again(); paint(); }));
  }

  // Los mapas se pasan con el dedo; debajo cambia todo lo de ese mapa
  function rail() {
    const r = $("[data-rail]", app), cards = $$("article", r); let cur = null;
    const pick = (k) => { if (k === cur) return; cur = k; if (k) map = k; cards.forEach((c) => c.classList.toggle("on", c.dataset.map === k)); $$("[data-dot]", app).forEach((d) => d.classList.toggle("on", d.dataset.dot === k)); panel(k); };
    const near = () => { const m = r.scrollLeft + r.clientWidth / 2; return cards.reduce((a, c) => (Math.abs(c.offsetLeft + c.offsetWidth / 2 - m) < Math.abs(a.offsetLeft + a.offsetWidth / 2 - m) ? c : a)); }; r.addEventListener("scroll", () => requestAnimationFrame(() => pick(near().dataset.map)), { passive: true });
    const go = (c) => r.scrollTo({ left: c.offsetLeft - (r.clientWidth - c.offsetWidth) / 2, behavior: calm() ? "auto" : "smooth" }); cards.forEach((c) => (c.onclick = () => c.dataset.map !== cur && go(c))); r.onkeydown = (e) => { const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (!d) return; e.preventDefault(); const c = cards[cards.findIndex((c) => c.dataset.map === cur) + d]; if (c) go(c); };
    const c0 = cards.find((c) => c.dataset.map === map); r.scrollLeft = c0.offsetLeft - (r.clientWidth - c0.offsetWidth) / 2; pick(map);
  }
  function panel(k) {
    const h = $("[data-panel]", app); if (!h) return; if (!k) { h.innerHTML = `<p class="zm-soon">Cada mapa nuevo tendrá sus salas, su secreto, sus notas y su propio récord.</p>`; return; }
    h.innerHTML = `${owned(k) ? `<div class="zh-two"><button class="zh-play" data-play>Jugar solo</button><button class="zh-play team" data-team>En equipo</button></div>` : `<button class="zh-play" data-map-buy>Comprar por ${fmt(item(k)?.price || 0)} bits</button>`}<div class="zh-open" data-open></div><div class="zm-file">${file(k)}</div>`;
    $("[data-play]", h)?.addEventListener("click", () => launch("ztarders", { me, refresh, route })); $("[data-team]", h)?.addEventListener("click", (e) => run(e.currentTarget, () => crear(me, { refresh, route }))); $("[data-map-buy]", h)?.addEventListener("click", () => item(k) && buy(item(k)));
    $("[data-rank]", h).onclick = () => $('[data-tab="ranking"]', app).click(); $("[data-story]", h)?.addEventListener("click", () => { const w = sheet(`<h2>La historia</h2>${notasHTML(me.display_name)}`, { cls: "zstory", onclose: () => panel(k) }); notasWire(w); });
    $("[data-secret]", h).onclick = () => { const st = q.mine?.[k]?.step || 0, m = MAPAS[k]; sheet(`<h2>El secreto</h2><p>${st >= m.pasos.length ? "Lo has completado. Cada vez que lo repitas te llevas otro objeto que no se vende." : "Los pasos se descubren jugando. Al completarlos te llevas un objeto que no se vende."}</p><ol class="zf-steps">${m.pasos.map(([n, d], i) => `<li class="${i < st ? "on" : ""}"><i>${i + 1}</i><b>${i < st ? n : "Sin descubrir"}</b>${i < st ? `<span>${d}</span>` : ""}</li>`).join("")}</ol>`, { cls: "zstory" }); };
    rooms();
  }
  // Salas abiertas de los demás, al día mientras se mira la pantalla
  function rooms() { const h = $("[data-open]", app); if (!h) return; h.innerHTML = q.open.map((r) => `<div>${ava(r.who)}<span><b>Sala de ${esc(r.who)}</b><small>${r.n} de 4 jugadores</small></span><button class="btn" data-r="${r.id}" ${r.n > 3 ? "disabled" : ""}>Unirse</button></div>`).join(""); loadPhotos(h); $$("[data-r]", h).forEach((b) => (b.onclick = () => run(b, () => accept(b.dataset.r, me, { refresh, route })))); }
  paint(); const poll = setInterval(async () => { if (!app.querySelector(".zhub")) return clearInterval(poll); if (document.hidden || tab !== "jugar" || $("#overlay > .play")) return; const n = await rpc("zt_inicio").catch(() => null); if (n && JSON.stringify(n.open) !== JSON.stringify(q.open)) { q = n; rooms(); } }, 5000);
}
