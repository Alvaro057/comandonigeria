// Avisos del admin a pantalla completa: mensaje, regalo, rasca, pregunta y encuesta.
import { rpc } from "./api.js";
import { $, $$, esc, fmt, icon, calm, sound, toast, wait, picsHTML, wirePics } from "./ui.js";
import { sparks } from "./pack.js";
import { giftName } from "./evento.js";

export const KINDS = {
  mensaje: { name: "Mensaje", icon: "news", hue: 275, hint: "Un texto, con imágenes si quieres. Ideal para noticias. No lleva premio." },
  regalo: { name: "Regalo", icon: "pack", hue: 330, hint: "Una caja que se abre al tocarla. Todos se llevan lo mismo." },
  rasca: { name: "Rasca", icon: "dust", hue: 42, hint: "Se rasca con el dedo. Toca al azar entre un quinto y el premio entero." },
  pregunta: { name: "Pregunta", icon: "target", hue: 200, hint: "Con una respuesta buena. Solo gana quien acierta, y hay un intento." },
  encuesta: { name: "Encuesta", icon: "list", hue: 160, hint: "Votan y ven el resultado. El premio, si lo pones, es para todo el que vota." },
};
const later = new Set();   // los que ha dejado para luego en esta visita
export const waiting = (me) => (me.alerts || []).filter((a) => !later.has(a.id));
export const left = (to) => { const m = Math.max(1, Math.round((new Date(to) - Date.now()) / 6e4)); return m >= 2880 ? `${Math.floor(m / 1440)} días` : m >= 60 ? `${Math.floor(m / 60)} h` : `${m} min`; };
const coinIcon = (c) => ({ dust: icon("dust", "gem"), crowns: icon("crown2", "coin"), pack: icon("pack"), special: icon("cards") })[c] || "";
const prize = (a, n = a.amount) => giftName({ kind: a.coin, n });

const BOX = `<svg class="gbox" viewBox="0 0 240 240" aria-hidden="true"><defs><linearGradient id="gb1" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#b267ff"/><stop offset="1" stop-color="#4a1a86"/></linearGradient><linearGradient id="gb2" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffe9a8"/><stop offset="1" stop-color="#c8902a"/></linearGradient></defs>
  <ellipse cx="120" cy="222" rx="86" ry="10" fill="#000" opacity=".5"/><g><rect x="42" y="106" width="156" height="112" rx="10" fill="url(#gb1)"/><rect x="42" y="106" width="156" height="22" fill="#000" opacity=".22"/><rect x="106" y="106" width="28" height="112" fill="url(#gb2)"/></g>
  <g class="glid"><rect x="30" y="74" width="180" height="40" rx="9" fill="url(#gb1)"/><rect x="30" y="74" width="180" height="12" rx="6" fill="#fff" opacity=".18"/><rect x="104" y="74" width="32" height="40" fill="url(#gb2)"/><path d="M120 74C96 74 62 62 66 38C69 20 100 26 120 74C140 26 171 20 174 38C178 62 144 74 120 74Z" fill="url(#gb2)"/><path d="M118 70C104 62 82 56 82 44C84 36 102 42 118 70ZM122 70C136 62 158 56 158 44C156 36 138 42 122 70Z" fill="#8a5a10" opacity=".55"/><circle cx="120" cy="72" r="13" fill="#fff0b8"/></g></svg>`;

// list = avisos por enseñar. En modo prueba no se llama al servidor.
export function alerta(list, { done, test } = {}) {
  if (!list.length || $("#alerta")) return;
  const el = document.createElement("div"); el.id = "alerta"; el.tabIndex = -1; el.setAttribute("role", "dialog"); el.setAttribute("aria-modal", "true"); el.setAttribute("aria-label", "Aviso");
  el.innerHTML = `<canvas class="afx"></canvas><div class="sglow"></div><button class="link sskip">Luego</button><div class="abody"></div>`;
  document.body.append(el); el.focus({ preventScroll: true });
  const fx = sparks($("canvas", el)), body = $(".abody", el), skip = $(".sskip", el); let at = 0, used = false;
  const close = () => { el.classList.add("bye"); document.removeEventListener("keydown", key); setTimeout(() => el.remove(), 350); done?.(used); };
  const next = () => { if (++at >= list.length) return close(); paint(); };
  const key = (e) => { if (e.key === "Escape" && !skip.hidden) skip.click(); }; document.addEventListener("keydown", key);
  const mid = (x) => { const b = x.getBoundingClientRect(); return [b.left + b.width / 2, b.top + b.height / 2]; };

  function paint() {
    const a = list[at], K = KINDS[a.kind]; let sent = false;
    el.style.setProperty("--k", `hsl(${K.hue} 80% 62%)`); skip.hidden = a.kind === "mensaje"; skip.textContent = test ? "Cerrar" : "Luego";
    skip.onclick = () => { if (!test) later.add(a.id); next(); };
    const lead = a.coin ? `<p class="aprize">${coinIcon(a.coin)}${a.kind === "rasca" ? "Hasta " : a.kind === "pregunta" ? "Si aciertas, " : ""}${prize(a).replace(/^U/, a.kind === "regalo" || a.kind === "encuesta" ? "U" : "u")}</p>` : "";
    const extra = [a.left > 0 && a.left < 1000 ? (a.left === 1 ? "Queda 1 recompensa" : `Quedan ${a.left} recompensas`) : "", a.kind !== "mensaje" ? `Termina en ${left(a.ends_at)}` : ""].filter(Boolean).join(". ");
    body.innerHTML = `<div class="astage">${a.kind === "regalo" ? `<button class="agift" aria-label="Abrir el regalo">${BOX}</button>` : a.kind === "rasca" ? `<div class="scratch"><div class="under" aria-live="polite">${icon("dust")}</div><canvas aria-label="Rasca aquí"></canvas></div>` : a.images?.length ? picsHTML(a.images) : `<div class="medal">${icon(K.icon)}</div>`}</div>
      <div class="atxt">${["regalo", "rasca"].includes(a.kind) ? picsHTML(a.images) : ""}<h2>${esc(a.title)}</h2>${a.body ? `<p>${esc(a.body)}</p>` : ""}${a.kind === "regalo" ? "" : lead}<div class="aopts">${a.options.map((o, i) => `<button data-o="${i}"><span>${esc(o)}</span></button>`).join("")}</div><p class="ares" role="status" aria-live="polite"></p>${extra ? `<p class="hint aend">${extra}</p>` : ""}</div>
      <button class="btn big" ${["pregunta", "encuesta"].includes(a.kind) ? "hidden" : ""}>${a.kind === "mensaje" ? "Entendido" : a.kind === "regalo" ? "Abrir regalo" : "Revelar"}</button>`;
    wirePics(body); const btn = $(".btn.big", body), res = $(".ares", body);
    if (!calm()) body.animate([{ opacity: 0, transform: "translateY(24px) scale(.96)" }, { opacity: 1, transform: "none" }], { duration: 380, easing: "cubic-bezier(.2,1.2,.35,1)" });
    sound.slide?.();
    const ask = async (choice = null) => {
      if (sent) return null; sent = true; skip.hidden = true;
      if (test) return { coin: a.coin, amount: a.kind === "pregunta" && choice !== a.answer ? 0 : a.kind === "rasca" ? Math.max(1, Math.ceil(a.amount * 0.5)) : a.amount, answer: a.answer, votes: a.options.map((_, i) => (i === choice ? 1 : 0)) };
      try { const r = await rpc("answer_alert", { p_id: a.id, p_choice: choice }); used = true; later.add(a.id); return r; }
      catch (e) { sent = false; skip.hidden = false; if (/^ALERT_/.test(e.code || "")) { toast(e.message, true); later.add(a.id); next(); } else toast(e.code ? e.message : "Algo ha fallado. Vuelve a probar en un momento.", true); return null; }
    };
    const end = (txt, good, host) => {
      $(".aend", body)?.remove(); $(".aprize", body)?.remove(); res.textContent = txt; res.classList.toggle("yes", !!good); btn.hidden = false; btn.disabled = false; btn.textContent = at < list.length - 1 ? "Siguiente" : good ? "¡Genial!" : "Cerrar"; btn.onclick = next; btn.focus({ preventScroll: true });
      if (good) { const [x, y] = mid(host); sound.reveal(a.coin === "special" ? 4 : 3); fx.ring(x, y, "#ffd467", 8); fx.burst(x, y, ["#ffd467", "#fff", "#d59bff"], 70, 0.9); navigator.vibrate?.(30); }
    };
    const won = (r) => (r.amount ? `Recompensa: ${prize(a, r.amount).replace(/^U/, "u")}` : r.late ? "Recompensas agotadas" : "");

    if (a.kind === "mensaje") btn.onclick = async () => { btn.disabled = true; if (await ask()) next(); else btn.disabled = false; };
    if (a.kind === "regalo") {
      const box = $(".agift", body), open = async () => {
        if (sent) return; btn.disabled = true; box.classList.add("shake"); sound.suck?.(0.5); const [r] = await Promise.all([ask(), wait(calm() ? 0 : 750)]); box.classList.remove("shake"); if (!r) return (btn.disabled = false);
        box.classList.add("open"); sound.snap?.(); await wait(calm() ? 0 : 260);
        if (r.amount) box.insertAdjacentHTML("beforeend", `<div class="gout">${coinIcon(a.coin)}<b>${a.coin === "dust" || a.coin === "crowns" ? `+${fmt(r.amount)}` : r.amount > 1 ? `×${r.amount}` : ""}</b></div>`);
        end(won(r), r.amount, box);
      };
      box.onclick = btn.onclick = open;
    }
    if (a.kind === "rasca") scratch(a, { ask, end, won, btn });
    $$("[data-o]", body).forEach((o) => (o.onclick = async () => {
      if (sent) return; const i = +o.dataset.o, all = $$("[data-o]", body); all.forEach((x) => (x.disabled = true)); o.classList.add("mine"); const r = await ask(i); if (!r) return all.forEach((x) => { x.disabled = false; x.classList.remove("mine"); });
      if (a.kind === "pregunta") { const ok = i === r.answer; all[r.answer]?.classList.add("good"); if (!ok) { o.classList.add("bad"); sound.thud(); } else if (!r.amount) sound.reveal(2); end(ok ? `¡Correcto!${r.amount || r.late ? ` ${won(r)}` : ""}` : "Respuesta incorrecta", r.amount, o); }
      else { const t = r.votes.reduce((x, y) => x + y, 0) || 1; all.forEach((x, k) => { const p = Math.round((100 * r.votes[k]) / t); x.style.setProperty("--p", `${p}%`); x.classList.add("voted"); x.insertAdjacentHTML("beforeend", `<b>${p} %</b>`); }); if (!r.amount) sound.reveal(2); end(r.amount ? `Gracias por votar. ${won(r)}` : "Gracias por votar", r.amount, o); }
    }));
  }

  // Rasca: se borra la capa dorada con el dedo. El premio lo decide el servidor al primer toque.
  function scratch(a, { ask, end, won, btn }) {
    const host = $(".scratch", body), under = $(".under", host), c = $("canvas", host), g = c.getContext("2d"), dpr = Math.min(2, devicePixelRatio || 1), W = host.clientWidth, H = host.clientHeight; c.width = W * dpr; c.height = H * dpr; g.scale(dpr, dpr);
    const f = g.createLinearGradient(0, 0, W, H); [["#8a5a10", 0], ["#f3cf73", 0.3], ["#c8902a", 0.5], ["#ffe9a8", 0.72], ["#a06c16", 1]].forEach(([x, o]) => f.addColorStop(o, x)); g.fillStyle = f; g.fillRect(0, 0, W, H);
    const cr = new Path2D("M12 62L2 18l27 17L50 2l21 33 27-17-10 44c-25-7-51-7-76 0z"); g.fillStyle = "#7a530640"; for (let y = 0, r = 0; y < H + 30; y += 34, r++) for (let x = r % 2 ? -10 : 14; x < W; x += 52) { g.save(); g.translate(x, y); g.scale(0.26, 0.26); g.fill(cr); g.restore(); }
    let r = null, last = null, over = false, moves = 0; g.globalCompositeOperation = "destination-out"; g.lineCap = "round"; g.lineWidth = 46;
    const start = async () => { r = await ask(); if (!r) return; under.innerHTML = r.amount ? `${coinIcon(a.coin)}<b>${a.coin === "dust" || a.coin === "crowns" ? `+${fmt(r.amount)}` : `×${r.amount}`}</b>` : "<b>Agotado</b>"; check(); };
    const check = () => { if (over || !r) return; const d = g.getImageData(0, 0, c.width, c.height).data; let n = 0, t = 0; for (let i = 3; i < d.length; i += 4 * 97) { t++; if (d[i] < 40) n++; } if (n / t > 0.5) finish(); };
    const finish = () => { if (over || !r) return; over = true; c.style.pointerEvents = "none"; c.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 350, fill: "forwards" }); end(won(r), r.amount, host); };
    const at_ = (e) => { const b = c.getBoundingClientRect(); return [e.clientX - b.left, e.clientY - b.top]; };
    c.onpointerdown = (e) => { try { c.setPointerCapture(e.pointerId); } catch {} last = at_(e); if (!r) start(); };
    c.onpointermove = (e) => { if (!last || over) return; const p = at_(e); g.beginPath(); g.moveTo(...last); g.lineTo(...p); g.stroke(); last = p; if (++moves % 4 === 0) { sound.noise(0.05, 3200, 0.16, { send: 0 }); fx.flecks(e.clientX, e.clientY, 2); } if (moves % 12 === 0) check(); };
    c.onpointerup = c.onpointercancel = () => { last = null; check(); };
    btn.onclick = async () => { btn.disabled = true; if (!r) await start(); btn.disabled = false; finish(); };
  }
  paint();
}
