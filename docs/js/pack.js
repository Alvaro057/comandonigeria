// Apertura: rasgar el sobre con el dedo y girar las cartas una a una.
import { rpc, photo } from "./api.js";
import { FX_COLOR } from "./fx.js";
import { $, $$, esc, fmt, icon, cardHTML, backHTML, label, packArt, loadPhotos, toast, wait, calm, sound } from "./ui.js";

const SEAM = 8.4; // % de altura donde acaba el cierre del sobre
const COLORS = { 1: "#dfe4ea", 2: "#3ddc7f", 3: "#4a9bff", 4: "#b56bff", 5: "#ffcf57", 6: "#ff3b3b", 7: "#ff7ae0" };

export function mountPack(host, col, { ready, onOpened, rarities }) {
  // Borde irregular, distinto en cada sobre
  const edge = Array.from({ length: 41 }, (_, i) => [i * 2.5, SEAM + (Math.random() - 0.5) * 0.9]);
  const cut = (p) => {
    const pts = edge.filter(([x]) => x < p);
    const y = SEAM; return [...pts, [p, y]];
  };
  const poly = (pts) => `polygon(${pts.map(([x, y]) => `${x}% ${y}%`).join(",")})`;
  const art = packArt(col.cover, col.name);
  host.innerHTML = `<div class="pack ${ready ? "" : "spent"}"><div class="glow"></div>
    <div class="lay body">${art}</div><div class="lay rest">${art}</div><div class="lay torn">${art}</div>
    <div class="slit"></div><i class="shine"></i></div>`;
  loadPhotos(host);
  const el = $(".pack", host), body = $(".body", el), rest = $(".rest", el), torn = $(".torn", el), slit = $(".slit", el);
  body.style.clipPath = poly([...edge, [100, 100], [0, 100]]);
  let p = 0, busy = false, start = null, raf;

  function draw() {
    const P = p * 100, c = cut(P);
    torn.style.clipPath = P > 0 ? poly([[0, 0], [P, 0], ...c.reverse()]) : "inset(0 0 100% 0)";
    torn.style.transformOrigin = `${P}% ${SEAM}%`;
    torn.style.transform = `rotate(${p * 13}deg) translateY(${-p * 3}%)`;
    rest.style.clipPath = P >= 100 ? "inset(0 0 100% 0)" : poly([[P, 0], [100, 0], ...edge.filter(([x]) => x > P).reverse(), [P, SEAM]]);
    slit.style.width = `${Math.max(0, Math.min(P, 91.5) - 8.5)}%`; slit.style.opacity = P > 9 ? 1 : 0;
  }
  function glide(to, ms) {
    return new Promise((done) => {
      const from = p, t0 = performance.now();
      cancelAnimationFrame(raf);
      const step = (t) => {
        const k = Math.min(1, (t - t0) / (calm() ? 1 : ms));
        p = from + (to - from) * (1 - (1 - k) ** 3); draw();
        k < 1 ? (raf = requestAnimationFrame(step)) : done();
      };
      raf = requestAnimationFrame(step);
    });
  }
  draw();

  async function open() {
    if (busy) return;
    if (!ready) return toast(col.id ? "Los sobres temáticos se abren con sobres extra." : "No te quedan sobres. Mañana tienes otro gratis.", true);
    busy = true; el.classList.add("opening");
    sound.noise(0.35, 2600, 0.3); navigator.vibrate?.([12, 30, 12, 30, 20]);
    const request = rpc("open_pack", { p_collection: col.id }).then(async (r) => {
      // Fotos listas antes de girar nada, para que no salga una carta vacía
      await Promise.race([Promise.all(r.cards.map((c) => photo(c.photo_path))), wait(8000)]);
      return r;
    });
    request.catch(() => {});
    await glide(1, 380);
    try {
      el.classList.add("wait");
      const result = await request;
      el.classList.remove("wait"); el.classList.add("gone");
      sound.tone(130, 0, 0.8, 0.2, "sine");
      await wait(calm() ? 50 : 620);
      reveal(result, rarities, onOpened);
    } catch (e) {
      el.classList.remove("wait", "opening");
      await glide(0, 300); busy = false;
      toast(e.message, true);
    }
  }

  el.addEventListener("pointerdown", (e) => {
    if (busy || !ready) return ready ? undefined : open();
    start = e.clientX; el.setPointerCapture(e.pointerId); cancelAnimationFrame(raf); sound.ctx();
  });
  let last = 0;
  el.addEventListener("pointermove", (e) => {
    if (start === null || busy) return;
    p = Math.max(0, Math.min(1, (e.clientX - start) / (el.clientWidth * 0.75))); draw();
    if (Math.abs(p - last) > 0.05) { last = p; sound.noise(0.06, 3400, 0.16); navigator.vibrate?.(6); }
    if (p >= 0.98) { start = null; open(); }
  });
  const end = () => { if (start === null) return; start = null; p > 0.5 ? open() : glide(0, 260); };
  el.addEventListener("pointerup", end); el.addEventListener("pointercancel", end);
  return { open };
}

function burst(canvas, color, n, tier) {
  if (calm()) return;
  const dpr = Math.min(2, devicePixelRatio), W = (canvas.width = innerWidth * dpr), H = (canvas.height = innerHeight * dpr), g = canvas.getContext("2d");
  const rainbow = ["#ff5fd0", "#7a5cff", "#35c8ff", "#4dffb0", "#ffe45c"];
  const ps = Array.from({ length: n }, () => {
    const a = Math.random() * 6.283, v = (2 + Math.random() * 11) * dpr;
    return { x: W / 2, y: H * 0.44, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 2 * dpr, r: (1 + Math.random() * 3.500) * dpr, l: 1, d: 0.006 + Math.random() * 0.014, c: tier === 7 ? rainbow[(Math.random() * 5) | 0] : Math.random() > 0.3 ? color : "#fff" };
  });
  const id = (canvas._id = (canvas._id || 0) + 1);
  (function tick() {
    if (!canvas.isConnected || canvas._id !== id) return;
    g.clearRect(0, 0, W, H); let alive = 0;
    for (const q of ps) {
      if (q.l <= 0) continue; alive++;
      q.x += q.vx; q.y += q.vy; q.vx *= 0.975; q.vy = q.vy * 0.975 + 0.09 * dpr; q.l -= q.d;
      g.globalAlpha = Math.max(0, q.l); g.fillStyle = q.c;
      g.beginPath(); g.moveTo(q.x, q.y - q.r * 2); g.lineTo(q.x + q.r * 0.6, q.y); g.lineTo(q.x, q.y + q.r * 2); g.lineTo(q.x - q.r * 0.6, q.y); g.fill();
    }
    if (alive) requestAnimationFrame(tick); else g.clearRect(0, 0, W, H);
  })();
}

export function reveal(result, rarities, done, { single = false, title = "Tu sobre" } = {}) {
  const { cards } = result, name = (t) => rarities.find((r) => r.tier === t).name;
  const el = document.createElement("div");
  el.className = "reveal"; el.setAttribute("role", "dialog"); el.setAttribute("aria-label", "Cartas del sobre");
  el.innerHTML = `<div class="rays"></div><div class="flash"></div><canvas></canvas>
    <div class="count" aria-hidden="true">${single ? "" : cards.map(() => "<i></i>").join("")}</div>
    ${single ? "" : `<button class="skip">Ver todas</button>`}
    <button class="stage" aria-label="Girar carta">${cards.map((c, i) => `<div class="slot" style="--i:${i};z-index:${10 - i}"><div class="flip"><div class="face bk">${backHTML()}</div><div class="face ft">${cardHTML(c, { full: true })}</div></div></div>`).join("")}</button>
    <div class="info" aria-live="polite"><p class="tip">Toca para girar</p></div>`;
  $("#overlay").append(el); loadPhotos(el);
  const slots = $$(".slot", el), info = $(".info", el), stage = $(".stage", el), canvas = $("canvas", el);
  let i = 0, up = false, busy = false;
  const place = () => slots.forEach((s, k) => s.style.setProperty("--i", Math.max(0, k - i)));
  const mood = (t) => { el.style.setProperty("--c", COLORS[t]); el.dataset.tier = t; };
  stage.focus();

  async function flip() {
    const c = cards[i], s = slots[i], quick = calm();
    const hot = Math.max(c.tier, c.effect ? 4 : 0), color = c.effect ? FX_COLOR[c.effect] : COLORS[c.tier];
    busy = true; mood(c.tier); if (c.effect) el.style.setProperty("--c", color);
    if (hot >= 4 && !quick) {           // tensión antes de las buenas
      s.classList.add("charge"); el.classList.add("dark");
      if (c.tier >= 5) { sound.tone(55, 0, 1.300, 0.3, "sine"); [0, 1, 2, 3, 4, 5].forEach((k) => sound.tone(110 * 1.120 ** k, k * 0.17, 0.25, 0.06)); }
      navigator.vibrate?.(c.tier >= 5 ? [20, 60, 20, 50, 30, 40, 40, 30, 60] : [15, 60, 25]);
      await wait(c.tier >= 5 ? 1250 : 550);
      s.classList.remove("charge");
    }
    s.classList.add("up"); sound.noise(0.12, 1800, 0.12);
    await wait(quick ? 0 : 230);
    sound.reveal(c.tier);
    if (c.tier >= 5) { el.classList.add("big"); navigator.vibrate?.([80, 40, 160]); }
    else if (hot === 4) el.classList.add("mid");
    if (hot >= 3) burst(canvas, color, { 3: 30, 4: 70, 5: 190, 6: 230, 7: 280 }[hot] + (c.effect ? 50 : 0), c.effect === "holo" ? 7 : c.tier);
    if (c.effect) [1319, 1568, 2093].forEach((n, k) => sound.tone(n, 0.25 + k * 0.09, 0.7, 0.05, "sine"));
    info.innerHTML = `${label(c, name(c.tier))}<h2>${esc(c.name)}</h2><p class="${c.is_new ? "new" : "dup"}">${c.is_new ? "Nueva en tu álbum" : `Repetida, ya tienes ${c.copies}`}</p>`;
    $$(".count i", el)[i]?.style.setProperty("background", COLORS[c.tier]);
    stage.setAttribute("aria-label", i < cards.length - 1 ? "Siguiente carta" : "Continuar");
    await wait(quick ? 0 : c.tier >= 5 ? 900 : 260);
    up = true; busy = false;
  }
  async function next() {
    busy = true; el.classList.remove("big", "mid", "dark"); canvas._id = (canvas._id || 0) + 1; canvas.getContext("2d").clearRect(0, 0, canvas.width, canvas.height);
    if (single) return finish();
    if (i === cards.length - 1) return summary();
    slots[i].classList.add("out"); i++; place();
    info.innerHTML = `<p class="tip">Toca para girar</p>`; stage.setAttribute("aria-label", "Girar carta");
    await wait(calm() ? 0 : 220); up = false; busy = false;
  }
  stage.onclick = () => { if (!busy) up ? next() : flip(); };
  const skip = $(".skip", el);
  if (skip) skip.onclick = () => { if (!busy) summary(); };

  function finish() { el.remove(); done?.(); }
  function summary() {
    el.className = "reveal sum"; el.style.removeProperty("--c");
    const gained = result.mission;
    el.innerHTML = `<h1>${esc(title)}</h1><div class="grid five">${cards.map((c) => `<figure>${cardHTML(c)}<figcaption><b>${esc(c.name)}</b><span class="${c.is_new ? "new" : "dup"}">${c.is_new ? "Nueva" : `Tienes ${c.copies}`}</span></figcaption></figure>`).join("")}</div>
      ${gained ? `<p class="gain">${icon("dust")} +${fmt(gained)} de polvo por la misión diaria</p>` : ""}
      <button class="btn big">Continuar</button>`;
    loadPhotos(el); $(".btn", el).onclick = finish; $(".btn", el).focus();
  }
}
