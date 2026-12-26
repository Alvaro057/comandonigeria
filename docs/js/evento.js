// Eventos con ruleta: la rueda, la tirada y lo que puede tocar.
import { rpc, photo } from "./api.js";
import { $, esc, fmt, icon, crown, cardHTML, ava, loadPhotos, toast, sheet, label, sound, calm, wait } from "./ui.js";
import { tilt } from "./tilt.js";
import { reveal } from "./pack.js";

// Cada estilo: dos colores de gajo, aro, luz y cómo se llama no ganar nada
export const THEMES = {
  comando: { name: "Comando", seg: ["#4a1a86", "#1c1030"], rim: "#7c3fc0", glow: "#9a4fe8", none: "Nada", bulbs: ["#ffe08a", "#d9a6ff"] },
  navidad: { name: "Navidad", seg: ["#a81530", "#0d5a39"], rim: "#1d6b40", glow: "#d8223f", none: "Carbón", bulbs: ["#ffd467", "#ff4d5e", "#5cc8ff", "#3ddc84"] },
  fiesta: { name: "Fiesta", seg: ["#c2186b", "#1b3fa0"], rim: "#e0a21a", glow: "#ff4fa3", none: "Nada", bulbs: ["#ffffff", "#ffd467"] },
  halloween: { name: "Halloween", seg: ["#c4540c", "#24123a"], rim: "#5a2a86", glow: "#ff7a1a", none: "Telarañas", bulbs: ["#ff9a3d", "#9dff5c"] },
  verano: { name: "Verano", seg: ["#0b7f8f", "#d9702a"], rim: "#f0c968", glow: "#2ed1d9", none: "Arena", bulbs: ["#ffffff", "#ffe08a"] },
};
const TIER = { 1: "#c9ccd6", 2: "#3ddc84", 3: "#4da3ff", 4: "#b267ff", 5: "#ffcf4d", 6: "#ff4d4d", 7: "#ff9df5" };
const GIFT = { dust: ["dust", (n) => `${fmt(n)} de polvo`], crowns: ["crown2", (n) => (n === 1 ? "1 corona" : `${fmt(n)} coronas`)], pack: ["pack", (n) => (n === 1 ? "Un sobre general" : `${n} sobres generales`)], special: ["cards", (n) => (n === 1 ? "Un sobre de colección" : `${n} sobres de colección`)] };
export const giftName = (p) => GIFT[p.kind][1](p.n);
export const pct = (n) => `${Number(n).toLocaleString("es-ES", { maximumFractionDigits: 3 })} %`;
export const rest = (e) => Math.max(0, Math.round((100 - e.cards.reduce((n, c) => n + +c.pct, 0) - e.prizes.reduce((n, p) => n + +p.pct, 0)) * 1000) / 1000);

// Reparte los gajos: cartas bien separadas y, entre medias, premios y vacíos
export function segments(e) {
  const cs = e.cards.slice(0, 3).map((c, i) => ({ kind: "card", tier: c.tier, i, thumb: c.thumb_path })), gifts = e.prizes.map((p, i) => ({ ...p, i })).filter((p) => +p.pct > 0), miss = rest(e) > 0;
  let n = Math.max(12, cs.length + gifts.length + (miss ? 2 : 0)); n += n % 2;
  const fill = [], left = n - cs.length; const pool = [...gifts]; let g = 0;
  for (let i = 0; i < left; i++) fill.push(g < pool.length && (left - i <= pool.length - g || i % 2 === 0 || !miss) ? pool[g++] : miss ? { kind: "none" } : pool.length ? pool[g++ % pool.length] : { kind: "none" });
  const out = Array(n).fill(null); cs.forEach((c, i) => (out[Math.round((i * n) / cs.length)] = c));
  return out.map((x) => x || fill.shift());
}
const polar = (r, a) => [r * Math.sin(a), -r * Math.cos(a)].map((v) => v.toFixed(2));
const put = (name, s, color, x = 0, y = 0) => `<svg x="${x - s / 2}" y="${y - s / 2}" width="${s}" height="${s}" viewBox="0 0 24 24" class="wi" style="color:${color}">${icon(name).replace(/^<svg[^>]*>|<\/svg>$/g, "")}</svg>`;
export function wheel(segs, theme) {
  const T = THEMES[theme] || THEMES.comando, n = segs.length, w = (2 * Math.PI) / n, id = `w${Math.random().toString(36).slice(2, 7)}`;
  const face = segs.map((s, i) => {
    const a = i * w, [x1, y1] = polar(168, a - w / 2), [x2, y2] = polar(168, a + w / 2), card = s.kind === "card", c = card ? TIER[s.tier] : "#fff";
    const inside = card && s.thumb ? `<g transform="rotate(-4)"><rect x="-25" y="-34" width="50" height="66" rx="6" fill="#0d0b12"/><image data-face="${esc(s.thumb)}" x="-23" y="-32" width="46" height="62" preserveAspectRatio="xMidYMid slice"/><rect x="-24" y="-33" width="48" height="64" rx="5" fill="none" stroke="${c}" stroke-width="4"/></g>`
      : card ? `<g transform="rotate(-6)"><rect x="-17" y="-24" width="34" height="47" rx="5" fill="#0d0b12" stroke="${c}" stroke-width="3"/><path d="M12 62L2 18l27 17L50 2l21 33 27-17-10 44c-25-7-51-7-76 0z" transform="translate(-10.500 -8)scale(.21)" fill="${c}"/></g>`
      : s.kind === "none" ? `<text y="5" class="wn">${T.none}</text>`
      : `${put(GIFT[s.kind][0], 27, s.kind === "crowns" ? "#ffd467" : s.kind === "dust" ? "#9fe8ff" : "#fff", 0, -9)}<text y="24" class="wt">${s.kind === "pack" || s.kind === "special" ? (s.n > 1 ? `×${s.n}` : "Sobre") : fmt(s.n)}</text>`;
    return `<path d="M0 0L${x1} ${y1}A168 168 0 0 1 ${x2} ${y2}Z" fill="${card ? `url(#${id}g)` : T.seg[i % 2]}" stroke="#f0c968" stroke-width="1.500" stroke-opacity=".55"/><g transform="rotate(${(a * 180) / Math.PI})translate(0 -122)${n > 10 ? "scale(.86)" : ""}">${inside}</g>`;
  }).join("");
  const bulbs = Array.from({ length: 24 }, (_, i) => { const [x, y] = polar(182, (i + 0.5) * (Math.PI / 12)); return `<circle cx="${x}" cy="${y}" r="4.300" fill="${T.bulbs[i % T.bulbs.length]}" class="wb ${i % 2 ? "b" : ""}"/>`; }).join("");
  const wreath = theme === "navidad" ? Array.from({ length: 72 }, (_, i) => { const a = (i * Math.PI) / 36, [x, y] = polar(182 + (i % 3) * 5 - 5, a); return `<ellipse cx="${x}" cy="${y}" rx="15" ry="5" transform="rotate(${i * 5 + (i % 2 ? 38 : -34)} ${x} ${y})" fill="${["#1c6b3d", "#155432", "#2b8a50"][i % 3]}"/>`; }).join("") : "";
  return `<svg class="wsvg" viewBox="-206 -206 412 412" aria-hidden="true"><defs><radialGradient id="${id}g" gradientUnits="userSpaceOnUse" cx="0" cy="0" r="168"><stop offset=".2" stop-color="#6b4704"/><stop offset=".78" stop-color="#d9a336"/><stop offset="1" stop-color="#ffe08a"/></radialGradient><radialGradient id="${id}s" gradientUnits="userSpaceOnUse" cx="0" cy="-60" r="230"><stop offset="0" stop-color="#fff" stop-opacity=".16"/><stop offset=".55" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".4"/></radialGradient></defs>
    <circle r="194" fill="${T.rim}"/><circle r="194" fill="none" stroke="#f0c968" stroke-width="${wreath ? 0 : 3}"/>${wreath}<circle r="172" fill="#0c0a10"/><g class="wrot">${face}</g><circle r="168" fill="url(#${id}s)"/><circle r="170" fill="none" stroke="#f0c968" stroke-width="4"/>${bulbs}
    <circle r="35" fill="#0d0b12" stroke="#f0c968" stroke-width="4"/><path d="M12 62L2 18l27 17L50 2l21 33 27-17-10 44c-25-7-51-7-76 0z" transform="translate(-21 -14)scale(.42)" fill="#f0c968"/></svg>`;
}
// Las fotos de las cartas dentro de la rueda
const faces = (el) => el.querySelectorAll("[data-face]").forEach(async (i) => { const u = await photo(i.dataset.face); if (u) i.setAttribute("href", u); });
const pin = `<svg class="wpin" viewBox="0 0 60 70" aria-hidden="true"><path d="M30 68L14 30a18 18 0 1132 0z" fill="#f0c968" stroke="#7a5306" stroke-width="2"/><circle cx="30" cy="22" r="8" fill="#fff6d8"/></svg>`;
const left = (to) => { const s = Math.max(0, Math.ceil((new Date(to) - Date.now()) / 1000)), h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60); return h >= 48 ? `${Math.floor(h / 24)} días` : h ? `${h} h ${String(m).padStart(2, "0")} min` : m ? `${m} min ${String(s % 60).padStart(2, "0")} s` : `${s} s`; };
export const every = (h) => (h == 1 ? "hora" : h < 1 ? `${Math.round(h * 60)} minutos` : `${Number(h).toLocaleString("es-ES")} horas`);

// Tarjeta de Inicio
export const eventCard = (e) => `<a class="evcard" href="#/evento/${e.id}" style="--g:${(THEMES[e.theme] || THEMES.comando).glow}"><div class="evw">${wheel(segments({ cards: [{ tier: 6, pct: 1 }, { tier: 5, pct: 1 }], prizes: [{ kind: "crowns", n: 5, pct: 1 }, { kind: "dust", n: 15, pct: 1 }] }), e.theme)}</div><div class="gc-txt"><h2>${esc(e.name)}</h2><p>${e.ready ? "Tienes una tirada gratis" : `Otra tirada en ${left(e.next_at)}`}</p><em class="ends">Termina en ${left(e.ends_at)}</em></div>${icon("next")}</a>`;

export async function evento(app, me, { refresh, head, arg, drawNav }) {
  const id = me.events?.some((x) => x.id === arg) ? arg : me.events?.[0]?.id;
  if (!id) { app.innerHTML = `${head("Evento", "#/")}<div class="empty">${crown()}<h2>Ahora no hay ningún evento</h2><p>Cuando empiece el próximo lo verás en Inicio.</p><a class="btn" href="#/">Volver a Inicio</a></div>`; return; }
  app.innerHTML = `${head("Evento", "#/")}<div class="load"></div>`;
  let e = await rpc("event_view", { p_event: id }), segs = segments(e), ang = 0, busy = false;
  const T = THEMES[e.theme] || THEMES.comando, rar = (t) => me.rarities.find((r) => r.tier === t)?.name || "";
  app.innerHTML = `${head(e.name, "#/")}<div class="evs" style="--g:${T.glow}">
    <p class="evend">Termina en <span data-end>${left(e.ends_at)}</span></p>
    <div class="wheel">${pin}${wheel(segs, e.theme)}</div>
    <p class="evmsg" role="status" aria-live="polite"></p><button class="btn big" data-spin></button><p class="hint mid">Una tirada gratis cada ${every(e.every)}. No se acumulan.</p>
    <section class="evin"></section></div>`;
  const rot = $(".wrot", app), pn = $(".wpin", app), b = $("[data-spin]", app), msg = $(".evmsg", app), box = $(".wheel", app); faces(box);
  const button = () => { if (busy) return; const ready = e.ready || (e.next_at && new Date(e.next_at) <= new Date()); b.disabled = !ready; const t = ready ? "Tirar" : `Otra tirada en ${left(e.next_at)}`; if (b.textContent !== t) b.textContent = t; box.classList.toggle("ready", !!ready); };
  function lists() {
    const own = e.cards.filter((c) => c.owned).length, none = rest(e);
    $(".evin", app).innerHTML = `${e.cards.length ? `<div class="sec"><h2>Cartas que puedes ganar</h2><span>Tienes ${own} de ${e.cards.length}</span></div><div class="evprizes">${e.cards.map((c, i) => `<button data-see="${i}" aria-label="Ver ${esc(c.name)}, ${esc(rar(c.tier))}">${cardHTML({ ...c, owned: true })}<b>${esc(c.name || "")}</b><span class="rar t${c.tier}">${pct(c.pct)}</span>${c.owned ? `<em class="have">${icon("check")}La tienes</em>` : ""}</button>`).join("")}</div><p class="hint">Solo salen en esta ruleta.</p>` : ""}
      <div class="sec"><h2>Probabilidad por tirada</h2></div><table class="odds">${e.cards.length ? `<tr><td class="gold">Alguna de sus cartas</td><td>${pct(e.cards.reduce((n, c) => n + +c.pct, 0))}</td></tr>` : ""}${e.prizes.filter((p) => +p.pct).map((p) => `<tr><td>${giftName(p)}</td><td>${pct(p.pct)}</td></tr>`).join("")}${none ? `<tr><td>${T.none}${T.none === "Nada" ? "" : " (nada)"}</td><td>${pct(none)}</td></tr>` : ""}</table>
      <div class="sec"><h2>Cartas que ya han tocado</h2></div>${e.wins.length ? e.wins.map((w) => `<div class="line">${ava(w.who)}<div><b>${esc(w.who)}</b><span>${esc(w.name)}, <span class="rar t${w.tier}">${esc(rar(w.tier).toLowerCase())}</span></span></div></div>`).join("") : `<p class="hint">Todavía ninguna. Puedes ser el primero.</p>`}`;
    app.querySelectorAll("[data-see]").forEach((x) => (x.onclick = () => { const c = e.cards[+x.dataset.see], s = sheet(`<div class="tilt">${cardHTML({ ...c, owned: true }, { full: true })}</div>${label(c, rar(c.tier))}<h2>${esc(c.name)}</h2><p class="meta">${c.owned ? "Ya la tienes." : "Todavía no la tienes."} Toca en 1 de cada ${fmt(Math.max(1, Math.round(100 / c.pct)))} tiradas.</p>`, { cls: "detail" }); loadPhotos(s); tilt(s.querySelector(".tilt")); }));
    loadPhotos($(".evin", app));
  }
  lists(); button();
  const clock = setInterval(() => { if (!b.isConnected) return clearInterval(clock); button(); $("[data-end]", app).textContent = left(e.ends_at); }, 1000);

  b.onclick = async () => {
    if (busy) return; busy = true; b.disabled = true; b.textContent = "Girando"; msg.textContent = ""; msg.className = "evmsg"; sound.whoosh(); sound.ctx?.();
    box.classList.remove("ready"); box.classList.add("spin"); box.scrollIntoView({ block: "center", behavior: "smooth" });
    let r = null, err = null; rpc("spin_event", { p_event: e.id }).then((x) => (r = x), (x) => (err = x));
    const step = 360 / segs.length, V = 620, set = (a) => rot.setAttribute("transform", `rotate(${a.toFixed(2)})`); let last = performance.now(), notch = Math.floor((ang + step / 2) / step), v = 0;
    const tick = (hard) => { const k = Math.floor((ang + step / 2) / step); if (k === notch) return; notch = k; sound.noise(0.03, 2600, hard ? 0.4 : 0.22, { type: "highpass", send: 0.1 }); pn.animate([{ transform: "rotate(-20deg)" }, { transform: "none" }], { duration: 130, easing: "ease-out" }); if (hard) navigator.vibrate?.(6); };
    // Primero coge velocidad; cuando llega el resultado, frena justo en su gajo
    await new Promise((ok) => (function go(t) { const dt = Math.min(0.05, Math.max(0, (t - last) / 1000)); last = t; v = Math.min(V, v + V * 1.700 * dt); ang += v * dt; set(ang); tick(); if (!b.isConnected || ((r || err) && (v >= V || calm()))) return ok(); requestAnimationFrame(go); })(last));
    if (!b.isConnected) return refresh();
    const stop = () => { busy = false; box.classList.remove("spin"); };
    if (err) { stop(); toast(err.code ? err.message : "Algo ha fallado. Vuelve a probar en un momento.", true); try { e = await rpc("event_view", { p_event: e.id }); } catch {} return button(); }
    const fits = segs.map((s, i) => [s, i]).filter(([s]) => (r.kind === "card" ? s.kind === "card" && s.i === e.cards.findIndex((c) => c.id === r.card.id) : r.kind === "none" ? s.kind === "none" : s.kind === r.kind && s.i === r.i));
    const any = segs.map((s, i) => [s, i]).filter(([s]) => s.kind === r.kind), list = fits.length ? fits : any.length ? any : [[segs[0], 0]], at = list[Math.floor(Math.random() * list.length)][1];
    const goal = -at * step + (Math.random() - 0.5) * step * 0.7, from = ang; let D = goal - (from % 360); while (D < 1500) D += 360;
    const time = calm() ? 0.01 : (3 * D) / V, t0 = performance.now();
    await new Promise((ok) => (function go(t) { const u = Math.min(1, Math.max(0, (t - t0) / 1000 / time)); ang = from + D * (1 - (1 - u) ** 3); set(ang); tick(u > 0.6); if (u >= 1 || !b.isConnected) return ok(); requestAnimationFrame(go); })(t0));
    if (!b.isConnected) return refresh();
    await wait(260); stop();
    e.ready = false; e.next_at = r.next_at;
    const again = async () => { try { [e] = await Promise.all([rpc("event_view", { p_event: e.id }), refresh()]); } catch {} if (!b.isConnected) return; const s2 = segments(e); if (JSON.stringify(s2) !== JSON.stringify(segs)) { segs = s2; } lists(); button(); drawNav("evento"); };
    if (r.kind === "card") {
      sound.boom(1.2); box.classList.add("jackpot"); msg.textContent = "¡Una carta de la ruleta!"; msg.classList.add("big"); await wait(calm() ? 100 : 1100); box.classList.remove("jackpot");
      r.completed?.forEach((n) => toast(`Has completado ${n}: +3 sobres de colección`));
      reveal({ cards: [r.card], mission: 0 }, me.rarities, again, { single: true, anthem: true }); return;
    }
    if (r.kind === "none") { sound.thud(); msg.textContent = `${T.none === "Nada" ? "Esta vez, nada" : T.none}. A la próxima.`; }
    else { sound.reveal(r.kind === "dust" ? 2 : r.kind === "special" ? 4 : 3); msg.textContent = `Has ganado ${giftName(r).replace(/^U/, "u")}`; msg.classList.add("got"); }
    if (!calm()) msg.animate([{ opacity: 0, transform: "scale(.7)" }, { opacity: 1, transform: "scale(1.080)", offset: 0.6 }, { opacity: 1, transform: "none" }], { duration: 420, easing: "ease-out" });
    again();
  };
}
