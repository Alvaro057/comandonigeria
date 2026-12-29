// Apertura: rasgar el sobre, carga de energía, explosión y cartas una a una.
import { rpc, photo } from "./api.js";
import { FX_COLOR } from "./fx.js";
import { tilt } from "./tilt.js";
import { $, $$, esc, fmt, icon, cardHTML, backHTML, label, packArt, loadPhotos, toast, wait, calm, sound, music, seekHTML } from "./ui.js";

const SEAM = 8.4; // % de altura donde acaba el cierre del sobre
const GOLD = ["#ffd257", "#fff3c0", "#c98a17", "#ffe9a0", "#8a5208", "#ffffff"];
const COLORS = { 1: "#dfe4ea", 2: "#3ddc7f", 3: "#4a9bff", 4: "#b56bff", 5: "#ffcf57", 6: "#ff3b3b", 7: "#ff7ae0", 8: "#ff2f55", 9: "#eef3ff" };
const BLOOD = ["#ff2f55", "#d9a441", "#fff3c0", "#b3122f"];
const RAINBOW = ["#ff5fd0", "#7a5cff", "#35c8ff", "#4dffb0", "#ffe45c"];
const buzz = (p) => navigator.vibrate?.(p);
const R = Math.random;

// ── Partículas a pantalla completa ──
export function sparks(canvas) {
  const dpr = Math.min(matchMedia("(pointer: coarse)").matches ? 1.5 : 2, devicePixelRatio), g = canvas.getContext("2d");
  let W, H, parts = [], rings = [], rain = null, on = false, last = 0, owed = 0;
  const size = () => { W = canvas.width = innerWidth * dpr; H = canvas.height = innerHeight * dpr; };
  size();
  const pick = (c) => (Array.isArray(c) ? c[(R() * c.length) | 0] : R() > 0.28 ? c : "#fff");
  function step() {
    if (rain && parts.length < 260) for (let i = 0; i < 2; i++) parts.push({ k: "star", x: R() * W, y: -10, vx: (R() - 0.5) * dpr, vy: (1.500 + R() * 2.500) * dpr, r: (1.500 + R() * 3) * dpr, l: 1, d: 0.0045, c: pick(rain), a: 0, va: 0, dr: 1 });
    rings = rings.filter((q) => q.l > 0);
    for (const q of rings) { q.r += q.v; q.v *= 0.965; q.l -= q.d; }
    parts = parts.filter((q) => q.l > 0 && q.y < H + 40);
    for (const q of parts) {
      if (q.pull) { q.x += (q.tx - q.x) * q.pull; q.y += (q.ty - q.y) * q.pull; q.pull *= 1.045; if (Math.hypot(q.tx - q.x, q.ty - q.y) < 14 * dpr) q.l = 0; }
      else { q.x += q.vx; q.y += q.vy; q.vx *= q.dr; q.vy = q.vy * q.dr + (q.k === "foil" ? 0.22 : q.dr === 1 ? 0 : 0.07) * dpr; }
      q.l -= q.d; q.a += q.va;
    }
  }
  function tick(now) {
    if (!canvas.isConnected) return;
    owed = Math.min(50, owed + now - last); last = now;   // paso fijo: igual de rápido a 60 que a 120 Hz
    while (owed >= 16) { step(); owed -= 16.67; }
    g.clearRect(0, 0, W, H); g.globalCompositeOperation = "lighter";
    for (const q of rings) if (q.l > 0) { g.globalAlpha = Math.max(0, q.l); g.strokeStyle = q.c; g.lineWidth = q.w * q.l; g.beginPath(); g.arc(q.x, q.y, q.r, 0, 6.283); g.stroke(); }
    for (const q of parts) {
      g.globalCompositeOperation = q.k === "foil" ? "source-over" : "lighter"; g.globalAlpha = Math.max(0, Math.min(1, q.l * 1.400)); g.fillStyle = q.c;
      if (q.k === "foil") { g.save(); g.translate(q.x, q.y); g.rotate(q.a); g.scale(1, Math.cos(q.a * 2.300)); g.beginPath(); g.moveTo(-q.r, -q.r * 0.6); g.lineTo(q.r * 0.8, -q.r); g.lineTo(q.r, q.r * 0.7); g.lineTo(-q.r * 0.5, q.r); g.fill(); g.restore(); }
      else { g.beginPath(); g.moveTo(q.x, q.y - q.r * 2); g.lineTo(q.x + q.r * 0.6, q.y); g.lineTo(q.x, q.y + q.r * 2); g.lineTo(q.x - q.r * 0.6, q.y); g.fill(); }
    }
    if (parts.length || rings.length || rain) requestAnimationFrame(tick); else { on = false; g.clearRect(0, 0, W, H); }
  }
  const go = () => { if (!on && !calm()) { on = true; last = performance.now(); owed = 16; requestAnimationFrame(tick); } };
  const P = (x, y) => [x * dpr, y * dpr];
  return {
    burst(x, y, c, n, force = 1) { [x, y] = P(x, y); for (let i = 0; i < n; i++) { const a = R() * 6.283, v = (2 + R() * 12) * dpr * force; parts.push({ k: "star", x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, r: (1 + R() * 3.500) * dpr, l: 1, d: 0.008 + R() * 0.014, c: pick(c), a: 0, va: 0, dr: 0.972 }); } go(); },
    foil(x, y, n, gold) { [x, y] = P(x, y); const c = gold ? GOLD : ["#8a3be0", "#3a1669", "#d59bff", "#1c0f33", "#b267ff", "#e0b95c"]; for (let i = 0; i < n; i++) { const a = R() * 6.283, v = (4 + R() * 15) * dpr; parts.push({ k: "foil", x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 4 * dpr, r: (4 + R() * 13) * dpr, l: 1.300, d: 0.011 + R() * 0.008, c: pick(c), a: R() * 6, va: (R() - 0.5) * 0.4, dr: 0.965 }); } go(); },
    flecks(x, y, n, gold) { [x, y] = P(x, y); for (let i = 0; i < n; i++) parts.push({ k: "foil", x, y, vx: (R() - 0.3) * 5 * dpr, vy: -(1 + R() * 5) * dpr, r: (1 + R() * 2.500) * dpr, l: 1, d: 0.018 + R() * 0.02, c: pick(gold ? GOLD : ["#d59bff", "#f3dcff", "#8a3be0", "#e0b95c"]), a: R() * 6, va: (R() - 0.5) * 0.6, dr: 0.97 }); go(); },
    ring(x, y, c, w = 10) { [x, y] = P(x, y); rings.push({ x, y, r: 20 * dpr, v: 19 * dpr, l: 1, d: 0.022, c, w: w * dpr }); go(); },
    suck(x, y, c, n) { const [tx, ty] = P(x, y); for (let i = 0; i < n; i++) { const a = R() * 6.283, d = (190 + R() * 240) * dpr; parts.push({ k: "star", x: tx + Math.cos(a) * d, y: ty + Math.sin(a) * d, tx, ty, pull: 0.028 + R() * 0.03, r: (1 + R() * 2.500) * dpr, l: 1, d: 0.006, c: pick(c), a: 0, va: 0, dr: 1, vx: 0, vy: 0 }); } go(); },
    rain(c) { rain = c; go(); }, clear() { rain = null; parts = parts.map((q) => ({ ...q, d: q.d + 0.04 })); },
  };
}
const quake = (el, px, ms) => {
  if (calm()) return;
  const n = Math.max(4, Math.round(ms / 38));
  el.animate(Array.from({ length: n + 1 }, (_, i) => ({ transform: i === n ? "none" : `translate(${(R() - 0.5) * 2 * px * (1 - i / n)}px, ${(R() - 0.5) * 2 * px * (1 - i / n)}px)` })), ms);
};

// ── Sobre en la pantalla de abrir ──
export function mountPack(host, col, { ready, onOpened, rarities }) {
  const edge = Array.from({ length: 41 }, (_, i) => [i * 2.5, SEAM + (R() - 0.5) * 0.9]);   // borde irregular, distinto cada vez
  const poly = (pts) => `polygon(${pts.map(([x, y]) => `${x}% ${y}%`).join(",")})`;
  const art = packArt(col.cover, col.name, col.hue);
  host.innerHTML = `<div class="pack ${ready ? "" : "spent"} ${col.gold ? "oro" : ""}"><div class="glow"></div>
    <div class="lay body">${art}</div><div class="lay rest">${art}</div><div class="leak"></div><div class="lay torn">${art}</div>
    <div class="slit"></div><i class="shine"></i></div>`;
  loadPhotos(host);
  const el = $(".pack", host), body = $(".body", el), rest = $(".rest", el), torn = $(".torn", el), slit = $(".slit", el), leak = $(".leak", el);
  body.style.clipPath = poly([...edge, [100, 100], [0, 100]]);
  let p = 0, busy = false, start = null, raf, rasp, dust;

  function draw() {
    const P = p * 100, cut = [...edge.filter(([x]) => x < P), [P, SEAM]], w = Math.max(0, Math.min(P, 91.5) - 8.5);
    torn.style.clipPath = P > 0 ? poly([[0, 0], [P, 0], ...cut.reverse()]) : "inset(0 0 100% 0)";
    torn.style.transformOrigin = `${P}% ${SEAM}%`;
    torn.style.transform = `rotate(${p * 15}deg) translateY(${-p * 3}%)`;
    rest.style.clipPath = P >= 100 ? "inset(0 0 100% 0)" : poly([[P, 0], [100, 0], ...edge.filter(([x]) => x > P).reverse(), [P, SEAM]]);
    slit.style.width = leak.style.width = `${w}%`; slit.style.opacity = P > 9 ? 1 : 0; leak.style.opacity = Math.min(1, p * 1.300);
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
    if (!ready && col.gold) return toast("No tienes sobres dorados. Están en la tienda y en el Pase Premium.", true); if (!ready) return toast(col.id ? "Sin sobres de colección. Consíguelos con coronas." : `Próximo sobre gratis en ${col.wait()}`, true);
    busy = true; el.classList.add("opening"); el.style.transform = "";
    rasp?.stop(); rasp = null; if (p < 0.9) sound.rip(p); buzz([12, 30, 12, 30, 20]);
    let shards = []; const after = () => (shards.length ? import("./reliquias.js").then((m) => m.gotFrags(shards, onOpened)) : onOpened());   // el fragmento, al final
    const request = (col.gold ? rpc("open_gold") : rpc("open_pack", { p_collection: col.id })).then(async (r) => {
      await Promise.race([Promise.all(r.cards.map((c) => photo(c.photo_path))), wait(8000)]);   // fotos listas antes de girar
      shards = r.frags || []; if (r.crowns) setTimeout(() => toast(`+${r.crowns} coronas por las cartas que ya tienes todas`), 2500); return r;
    });
    request.catch(() => {});
    await glide(1, 340);
    const back = async (e) => { el.classList.remove("opening", "gone"); await glide(0, 300); busy = false; toast(e.message, true); };
    if (calm()) { try { reveal(await request, rarities, after); } catch (e) { back(e); } return; }
    cinema(el, request, rarities, after, back);
  }

  el.addEventListener("pointerdown", (e) => {
    if (busy || !ready) return ready ? undefined : open();
    start = e.clientX; el.setPointerCapture(e.pointerId); cancelAnimationFrame(raf);
    rasp?.stop(); rasp = sound.tear(); last = 0; when = e.timeStamp;
    if (!calm() && !dust) { const c = document.createElement("canvas"); c.className = "dustfx"; $("#overlay").append(c); dust = sparks(c); dust.end = () => { setTimeout(() => c.remove(), 900); dust = null; }; }
  });
  let last = 0, when = 0;
  el.addEventListener("pointermove", (e) => {
    if (busy) return;
    const r = host.getBoundingClientRect();   // el sobre se inclina hacia el dedo
    if (!calm() && ready) el.style.transform = `perspective(900px) rotateY(${((e.clientX - r.left) / r.width - 0.5) * 22}deg) rotateX(${-((e.clientY - r.top) / r.height - 0.5) * 14}deg)`;
    if (start === null) return;
    p = Math.max(0, Math.min(1, (e.clientX - start) / (el.offsetWidth * 0.75))); draw();
    if (Math.abs(p - last) > 0.012) {
      const b = el.getBoundingClientRect(), v = Math.abs(p - last) / Math.max(6, e.timeStamp - when) * 160;
      if (p > last) { rasp?.move(p, v); dust?.flecks(b.left + b.width * p, b.top + b.height * SEAM / 100, (1 + Math.min(4, v * 5)) * (col.gold ? 2 : 1) | 0, col.gold); buzz(5 + Math.round(p * 9)); }
      last = p; when = e.timeStamp;
    }
    if (p >= 0.98) { start = null; dust?.end(); open(); }
  });
  const end = () => { if (!busy) el.style.transform = ""; if (start === null) return; start = null; rasp?.stop(); rasp = null; dust?.end(); p > 0.5 ? open() : glide(0, 260); };
  for (const t of ["pointerup", "pointercancel", "pointerleave"]) el.addEventListener(t, end);
  return { open };
}

// ── Del sobre rasgado a las cartas ──
async function cinema(pack, request, rarities, done, back) {
  const box = pack.getBoundingClientRect(), copy = pack.cloneNode(true), el = document.createElement("div");
  const cx = innerWidth / 2, cy = innerHeight * 0.45;
  const oro = pack.classList.contains("oro"); el.className = `reveal cine ${oro ? "oro" : ""}`; el.setAttribute("role", "dialog"); el.setAttribute("aria-label", "Abriendo sobre");
  el.innerHTML = `<div class="veil"></div><div class="beam"></div><div class="core"></div><canvas></canvas><div class="flash"></div>`;
  copy.style.cssText = `position:absolute;left:${box.left}px;top:${box.top}px;width:${box.width}px;min-width:0;z-index:3;transform:none`;
  $("#toast").className = ""; $(".glow", copy)?.remove();
  el.insertBefore(copy, $("canvas", el)); $("#overlay").append(el); pack.classList.add("gone");
  const fx = sparks($("canvas", el)), torn = $(".torn", copy), dx = cx - (box.left + box.width / 2), dy = cy - (box.top + box.height / 2);
  let fast = false, awake; const skip = new Promise((r) => (awake = r));
  el.onclick = () => { fast = true; awake(); };
  const beatOr = (ms) => (fast ? wait(20) : Promise.race([wait(ms), skip]));

  // 1. La tira sale volando y el sobre va al centro
  torn.style.transition = "none";
  torn.animate([{ transform: torn.style.transform, opacity: 1 }, { transform: `translate(${60}%, -90%) rotate(140deg)`, opacity: 0 }], { duration: 560, easing: "cubic-bezier(.2,.7,.4,1)", fill: "forwards" });
  copy.animate([{ transform: "none" }, { transform: `translate(${dx}px, ${dy}px) scale(1.060)` }], { duration: 480, easing: "cubic-bezier(.3,1.300,.5,1)", fill: "forwards" });
  fx.burst(box.left + box.width / 2, box.top + box.height * 0.085, oro ? GOLD : "#d29bff", oro ? 130 : 60, 0.7); if (oro) sound.reveal(5); sound.whoosh(0.4);
  const drone = sound.drone(); music.fade(0, 0.25); music.ready();
  await beatOr(430);

  // 2. Late mientras llega el resultado
  const at = `translate(${dx}px, ${dy}px)`;
  const rumble = setInterval(() => {
    fx.suck(cx, cy, oro ? GOLD : "#c98bff", oro ? 16 : 9);
    copy.animate(Array.from({ length: 4 }, () => ({ transform: `${at} translate(${(R() - 0.5) * 3}px, ${(R() - 0.5) * 3}px) scale(1.060)` })), { duration: 130, fill: "forwards" });
  }, 130);
  let result;
  try { result = await request; } catch (e) { clearInterval(rumble); drone.stop(); music.fade(1); el.remove(); return back(e); }
  clearInterval(rumble);

  // 3. La luz sube de color hasta la mejor carta que lleva dentro
  const top = Math.max(...result.cards.map((c) => (c.market ? Math.max(5, c.tier) : Math.max(c.tier, c.effect ? 4 : 0))));
  el.classList.add("lit");
  for (let t = 1; t <= top; t++) {
    el.style.setProperty("--c", COLORS[t]); el.style.setProperty("--k", 0.35 + t * 0.13); el.dataset.tier = t;
    drone.rise(t); sound.step(t); buzz(10 + t * 9);
    fx.ring(cx, cy, COLORS[t], 3 + t); fx.suck(cx, cy, t === 7 ? RAINBOW : COLORS[t], 14 + t * 7);
    const q = 1.500 + t * 1.500;
    copy.animate(Array.from({ length: 9 }, (_, i) => ({ transform: `${at} translate(${(R() - 0.5) * q * 2}px, ${(R() - 0.5) * q * 2}px) rotate(${(R() - 0.5) * t * 0.9}deg) scale(${1.060 + t * 0.012 + (i === 1 ? 0.05 : 0)})` })), { duration: 330, fill: "forwards" });
    await beatOr(t === top ? 460 : t >= 3 ? 300 + t * 45 : 240);   // cuanto más sube, más se hace esperar
  }

  // 4. Se encoge y explota
  drone.stop(0.05); sound.suck(fast ? 0.1 : 0.3);
  copy.animate([{ transform: `${at} scale(1.080)`, filter: "brightness(1)" }, { transform: `${at} scale(.5)`, filter: "brightness(3.200)" }], { duration: fast ? 90 : 300, easing: "ease-in", fill: "forwards" });
  await wait(fast ? 90 : 300);
  if (!fast) { el.classList.add("hush"); await wait(110); }   // un instante de silencio antes del golpe
  copy.remove(); el.classList.remove("hush"); el.classList.remove("lit"); el.classList.add("boom");
  sound.boom(top / 4); buzz(top >= 5 ? [90, 40, 200] : [70, 30, 60]);
  fx.foil(cx, cy, oro ? 170 : 85, oro); if (oro) { fx.ring(cx, cy, "#ffd257", 22); setTimeout(() => { fx.foil(cx, cy, 70, true); sound.boom(1); }, 260); } fx.burst(cx, cy, top === 7 ? RAINBOW : COLORS[top], 90 + top * 22, 1.200); fx.ring(cx, cy, "#ffffff", 14); setTimeout(() => fx.ring(cx, cy, COLORS[top], 10), 110);
  el.onclick = null;
  reveal(result, rarities, done, { host: el, fx, fly: !fast });
}

// ── Girar las cartas una a una ──
export function reveal(result, rarities, done, { single = false, title = "Tu sobre", host, fx, fly, anthem = false } = {}) {
  const rank = (c) => (c.market ? Math.max(c.tier, 5) + 0.5 : c.tier), cards = single ? result.cards : [...result.cards].sort((a, b) => rank(a) - rank(b) || !!a.effect - !!b.effect);   // de menos a más
  const name = (t) => rarities.find((r) => r.tier === t).name;
  const el = host || document.createElement("div");
  el.setAttribute("aria-label", "Cartas");
  if (!host) { el.className = "reveal"; el.setAttribute("role", "dialog"); el.innerHTML = `<canvas></canvas><div class="flash"></div>`; }
  el.insertAdjacentHTML("beforeend", `<div class="world"><div class="rays"></div>
    <div class="count" aria-hidden="true">${single ? "" : cards.map(() => "<i></i>").join("")}</div>
    <button class="stage" aria-label="Girar carta">${cards.map((c, i) => `<div class="slot" style="--i:${i};z-index:${10 - i}"><div class="flip"><div class="face bk">${backHTML()}</div><div class="face ft">${cardHTML(c, { full: true })}<i class="glint"></i>${c.is_new ? '<b class="stamp">Nueva</b>' : ""}</div></div></div>`).join("")}</button>
    <div class="info" aria-live="polite"><p class="tip">Toca para girar</p></div></div>${single ? "" : `<button class="skip">Saltar</button>`}`);
  if (!host) $("#overlay").append(el);
  loadPhotos(el);
  $$(".ft", el).forEach((x) => tilt(x, { rotate: 7 }));
  fx ??= sparks($("canvas", el));
  const world = $(".world", el), slots = $$(".slot", el), info = $(".info", el), stage = $(".stage", el);
  let i = 0, up = false, busy = false, side = 1;
  const quick = calm(), mid = () => { const b = stage.getBoundingClientRect(); return [b.left + b.width / 2, b.top + b.height / 2]; };
  const place = () => slots.forEach((s, k) => s.style.setProperty("--i", Math.max(0, k - i)));
  stage.focus({ preventScroll: true });

  // Las cartas salen disparadas en abanico y se juntan en un montón
  if (fly) {
    busy = true; world.animate([{ scale: 1.140 }, { scale: 1 }], { duration: 900, easing: "cubic-bezier(.1,.8,.2,1)" });
    slots.forEach((s, k) => {
      const a = (k - (cards.length - 1) / 2), n = cards.length;
      s.animate([{ transform: "translateY(0) scale(.12) rotate(0deg)", opacity: 0 }, { transform: `translate(${a * 27}%, ${-22 + a * a * 5}%) scale(.62) rotate(${a * 11 + 360}deg)`, opacity: 1, offset: 0.5, easing: "ease-in-out" }, { transform: `translate(${a * 27}%, ${-20 + a * a * 5}%) scale(.62) rotate(${a * 11 + 360}deg)`, opacity: 1, offset: 0.7, easing: "cubic-bezier(.4,0,.3,1.200)" }, { transform: `translateY(${k * -9}px) scale(${1 - k * 0.035}) rotate(360deg)`, opacity: 1 }], { duration: 1250, delay: (n - k) * 45, easing: "cubic-bezier(.15,.8,.3,1)", fill: "backwards" });
      setTimeout(() => sound.slide(k * 0.35 - 0.7), 60 + k * 70);
    });
    setTimeout(() => { sound.thud(); buzz(25); quake(world, 4, 160); }, 1180);
    setTimeout(() => (busy = false), 1420);
  }

  async function flip() {
    const c = cards[i], T = c.market ? Math.max(5, c.tier) : c.tier, s = slots[i], f = $(".flip", s), hot = Math.max(T, c.effect ? 4 : 0), color = c.effect ? FX_COLOR[c.effect] : COLORS[c.tier];
    const many = c.tier === 8 ? BLOOD : c.tier === 7 || ["holo", "negro", "cosmos", "prisma", "arcoiris", "diamante"].includes(c.effect) ? RAINBOW : color;
    busy = true; el.style.setProperty("--c", color); el.dataset.tier = c.tier; info.innerHTML = "";
    if (hot >= 4 && !quick) {
      s.classList.add("charge"); el.classList.add("dark");
      if (T >= 5) {                       // latidos cada vez más rápidos
        for (const gap of [560, 430, 310, 220]) {
          sound.beat(); buzz(35); const [x, y] = mid(); fx.ring(x, y, color, 5); fx.suck(x, y, many, 26);
          s.animate([{ scale: 1 }, { scale: 1.070 }, { scale: 1 }], { duration: gap * 0.8, easing: "ease-out" });
          await wait(gap);
        }
      } else { const [x, y] = mid(); fx.suck(x, y, many, 40); sound.suck(0.6); buzz([15, 60, 25]); await wait(620); }
      s.classList.remove("charge");
    }
    if (T < 5 || quick) sound.snap();
    if (T >= 5 && !quick) {               // giro múltiple acercándose a cámara
      f.style.transition = "none"; s.classList.add("up"); sound.lead(0.85);
      f.animate([{ transform: "rotateY(0deg) scale(1)" }, { transform: "rotateY(620deg) scale(1.220)", offset: 0.72, easing: "cubic-bezier(.3,0,.9,.6)" }, { transform: "rotateY(900deg) scale(1)" }], { duration: 860, easing: "cubic-bezier(.5,0,.6,1)" });
      await wait(850);
    } else { s.classList.add("up"); await wait(quick ? 0 : 210); }

    const [x, y] = mid();
    if (T >= 5 && (!single || anthem) && music.anthem()) sound.boom(0.8); else { sound.reveal(T); if (T >= 5) sound.boom(T / 4); }   // legendaria o mejor: entra el estribillo
    if (T >= 5) {
      el.classList.add("big"); buzz([120, 40, 220]); quake(world, 15, 620);
      fx.ring(x, y, "#ffffff", 16); setTimeout(() => fx.ring(x, y, color, 12), 130); setTimeout(() => fx.ring(x, y, color, 8), 280);
      fx.burst(x, y, many, 240, 1.500); fx.rain(many);
    } else if (hot === 4) { el.classList.add("mid"); quake(world, 7, 320); buzz(60); fx.ring(x, y, color, 11); fx.burst(x, y, many, 130, 1.150); sound.boom(0.2); }
    else { fx.ring(x, y, color, 2 + c.tier * 2); fx.burst(x, y, color, 8 + c.tier * 16, 0.55 + c.tier * 0.1); buzz(14); if (c.tier === 3) quake(world, 3, 180); }
    if (c.effect) sound.effect(c.effect);
    info.innerHTML = `${label(c, name(c.tier))}<h2>${esc(c.name)}</h2><p class="${c.is_new ? "new" : "dup"}">${c.tier === 8 ? "Solo la tenéis los que estuvisteis" : c.is_new ? "Nueva en tu álbum" : `Repetida. Copias: ${c.copies}`}</p>${c.copies > 1 ? seekHTML(c.id) : ""}`;
    $$(".count i", el)[i]?.style.setProperty("background", COLORS[c.tier]);
    stage.setAttribute("aria-label", i < cards.length - 1 ? "Siguiente carta" : "Continuar");
    await wait(quick ? 0 : T >= 5 ? 1100 : 240);
    up = true; busy = false;
  }

  async function next(dx = 0, dy = 0) {
    busy = true; el.classList.remove("big", "mid", "dark"); fx.clear();
    if (single) return finish();
    const s = slots[i], dir = dx || (side = -side) * 40, from = s.style.transform || getComputedStyle(s).transform;
    sound.slide(Math.sign(dir) * 0.6); s.style.transition = "none";
    s.animate([{ transform: from, opacity: 1 }, { transform: `translate(${Math.sign(dir) * 145}%, ${dy ? dy * 1.500 : -30}px) rotate(${Math.sign(dir) * 24}deg)`, opacity: 0 }], { duration: quick ? 1 : 300, easing: "ease-in", fill: "forwards" });
    if (i === cards.length - 1) { await wait(quick ? 0 : 260); return summary(); }
    i++; place();
    info.innerHTML = `<p class="tip">Toca para girar</p>`; stage.setAttribute("aria-label", "Girar carta");
    await wait(quick ? 0 : 200); up = false; busy = false;
  }

  // Tocar gira; una vez girada, se puede tocar o lanzar con el dedo
  let grab = null, dragged = false;
  stage.addEventListener("pointerdown", (e) => { dragged = false; if (up && !busy && !single) { grab = [e.clientX, e.clientY]; stage.setPointerCapture(e.pointerId); slots[i].style.transition = "none"; } });
  stage.addEventListener("pointermove", (e) => {
    if (!grab) return;
    const dx = e.clientX - grab[0], dy = e.clientY - grab[1];
    if (Math.hypot(dx, dy) > 8) dragged = true;
    if (dragged) slots[i].style.transform = `translate(${dx}px, ${dy}px) rotate(${dx * 0.06}deg)`;
  });
  const drop = (e) => {
    if (!grab) return;
    const dx = e.clientX - grab[0], dy = e.clientY - grab[1]; grab = null;
    if (dragged && Math.abs(dx) > 70) return next(dx, dy);
    slots[i].style.transition = ""; slots[i].style.transform = "";
  };
  stage.addEventListener("pointerup", drop); stage.addEventListener("pointercancel", drop);
  stage.onclick = () => { if (dragged) return (dragged = false); if (!busy) up ? next() : flip(); };
  const skip = $(".skip", el);
  // Salta las normales, pero se para en la siguiente buena
  if (skip) skip.onclick = () => {
    if (busy) return;
    const hot = cards.findIndex((c, k) => k > i - (up ? 0 : 1) && (c.tier >= 4 || c.effect || c.market));
    if (hot < 0 || (hot === i && !up)) return hot < 0 ? summary() : flip();
    slots.slice(i, hot).forEach((s) => s.classList.add("out")); fx.clear(); el.classList.remove("big", "mid", "dark");
    i = hot; up = false; place(); sound.slide(-0.5); info.innerHTML = `<p class="tip">Toca para girar</p>`; stage.setAttribute("aria-label", "Girar carta");
  };

  function finish() { music.hush(0.5); music.fade(1, 0.8); el.remove(); done?.(); }
  function summary() {
    const wins = (result.completed || []).map((n) => `¡Colección ${n} completada! +3 sobres de colección`);
    el.className = "reveal sum"; el.style.removeProperty("--c");
    el.innerHTML = `<h1>${esc(title)}</h1><div class="grid five">${cards.map((c, k) => `<figure style="--d:${k * 110}ms">${cardHTML(c)}<figcaption><b>${esc(c.name)}</b><span class="${c.is_new ? "new" : "dup"}">${c.is_new ? "Nueva" : `Tienes ${c.copies}`}</span>${c.copies > 1 ? seekHTML(c.id) : ""}</figcaption></figure>`).join("")}</div>
      ${wins.map((w) => `<p class="win">${esc(w)}</p>`).join("")}<button class="btn big">Continuar</button>`;
    if (!quick) cards.forEach((c, k) => setTimeout(() => { sound.slide(k * 0.3 - 0.6); sound.bell([466.2, 587.3, 698.5, 880, 932.3][k % 5], 0.05, 0.9, 0.05); }, k * 110));
    loadPhotos(el); $(".btn", el).onclick = finish; $(".btn", el).focus({ preventScroll: true });
  }
}
