// Vista de una carta: se gira con el dedo, brilla, suena y se puede descargar con su marco.
import { rpc, photo } from "./api.js";
import { $, esc, fmt, icon, crown, cardHTML, backHTML, colNames, ava, label, loadPhotos, toast, run, sheet, sound, calm, wait } from "./ui.js";
import { sparks } from "./pack.js";
import { FX_COLOR } from "./fx.js";

const day = (d) => new Date(d).toLocaleDateString("es-ES", { day: "numeric", month: "long", year: "numeric" });

// Giro libre: arrastrar de lado da la vuelta, soltar la deja en la cara más cercana y tocar la voltea
export function spin(host, { intro = 0, onFlip } = {}) {
  const box = $(".flip3", host), front = $(".card", box); let yaw = intro, goal = 0, pitch = 0, gp = 0, vel = 0, grab = null, face = 0, t0 = performance.now();
  const one = (v) => Math.max(-1, Math.min(1, v));
  const flip = () => { goal += 180; };
  host.addEventListener("pointerdown", (e) => { grab = { id: e.pointerId, x: e.clientX, y: e.clientY, yaw, pitch, at: e.timeStamp, far: 0, lx: e.clientX, lt: e.timeStamp }; vel = 0; try { host.setPointerCapture(e.pointerId); } catch {} });
  host.addEventListener("pointermove", (e) => {
    if (!grab || e.pointerId !== grab.id) return; const dx = e.clientX - grab.x, dy = e.clientY - grab.y; grab.far = Math.max(grab.far, Math.hypot(dx, dy));
    goal = grab.yaw + dx * 0.62; gp = Math.max(-24, Math.min(24, grab.pitch - dy * 0.22)); const dt = Math.max(1, e.timeStamp - grab.lt); vel = ((e.clientX - grab.lx) / dt) * 90; grab.lx = e.clientX; grab.lt = e.timeStamp;
  });
  const up = (e) => { if (!grab || e.pointerId !== grab.id) return; const tap = grab.far < 8 && e.timeStamp - grab.at < 400 && e.type === "pointerup"; const start = Math.round(grab.yaw / 180) * 180; grab = null; gp = 0; tap ? (goal = start, flip()) : (goal = Math.round((goal + Math.max(-150, Math.min(150, vel))) / 180) * 180); };
  host.addEventListener("pointerup", up); host.addEventListener("pointercancel", up);
  for (const n of ["touchstart", "touchmove"]) host.addEventListener(n, (e) => { e.stopPropagation(); if (e.cancelable) e.preventDefault(); }, { passive: false });
  host.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); flip(); } });
  (function loop(now) {
    if (!host.isConnected) return; requestAnimationFrame(loop);
    const s = (now - t0) / 1000, still = calm(), idle = grab || still ? 0 : 1, k = grab ? 0.35 : still ? 1 : 0.1;
    yaw += (goal - yaw) * k; pitch += (gp - pitch) * k;
    const a = yaw + idle * Math.sin(s * 0.9) * 7, b = pitch + idle * Math.cos(s * 0.65) * 4, near = Math.round(a / 180), off = a - near * 180;
    box.style.transform = `rotateX(${b.toFixed(2)}deg) rotateY(${a.toFixed(2)}deg)`;
    for (const c of box.children) { c.style.setProperty("--x", one(off / 22).toFixed(3)); c.style.setProperty("--y", one(-b / 18).toFixed(3)); c.style.setProperty("--m", Math.min(1, Math.hypot(off / 26, b / 22)).toFixed(3)); }
    const f = ((near % 2) + 2) % 2; if (f !== face) { face = f; onFlip?.(f); }
  })(t0);
  return { flip };
}

export function inspect(c, me, { spare = 0, done }) {
  const r = me.rarities.find((x) => x.tier === c.tier), high = c.tier >= 4, col = colNames.get(c.collection_id) || "";
  const s = sheet(`<canvas class="ifx" aria-hidden="true"></canvas><div class="tilt spin3" tabindex="0" role="button" aria-label="${esc(c.name)}. Toca para darle la vuelta"><div class="flip3">${cardHTML(c, { full: true })}${backHTML(me.look?.back)}</div></div><p class="hint spinhint">Arrastra para girarla o tócala para ver el reverso</p>
    ${label(c, r.name)}<h2>${esc(c.name)}</h2>
    <dl class="ficha">${c.no ? `<div><dt>Número</dt><dd>${c.no}</dd></div>` : ""}<div><dt>Colección</dt><dd>${esc(col)}</dd></div><div><dt>Tienes</dt><dd>${c.tier === 8 ? "Una, de por vida" : c.copies === 1 ? "Una" : fmt(c.copies)}</dd></div><div data-x="added"><dt>Añadida</dt><dd>…</dd></div><div data-x="author"><dt>Foto de</dt><dd>…</dd></div></dl>
    ${c.tier === 8 ? `<p class="with"></p>` : ""}<div class="row"><button class="btn line" data-dl>${icon("share")} Descargar</button>${c.copies > 1 && c.tier < 8 ? `<a class="btn line" href="#/intercambiar/nuevo">${icon("swap")} Cambiar</a>` : ""}</div>
    ${spare ? `<button class="btn line" data-r>${icon("dust")} Convertir ${c.copies === 2 ? "la repetida" : "las repetidas"} en ${fmt(spare)} de polvo</button>` : ""}`, { cls: `detail insp t${c.tier}` });
  const host = $(".spin3", s), still = calm();
  spin(host, { intro: still ? 0 : high ? -360 : -90, onFlip: () => sound.slide(0.2) });
  // Cuanto más rara, más ruido al enseñarla
  sound.reveal(c.tier === 8 ? 5 : Math.min(5, c.tier));
  if (c.tier >= 5 && !still) { const cv = $(".ifx", s), fx = sparks(cv), color = c.market ? "#7dffd8" : FX_COLOR[c.effect] || getComputedStyle($(".card", s)).getPropertyValue("--c").trim() || "#ffcf4d"; wait(480).then(() => { if (!s.isConnected) return; const b = host.getBoundingClientRect(), x = b.left + b.width / 2, y = b.top + b.height / 2; fx.ring(x, y, color, 7); fx.burst(x, y, [color, "#fff"], c.tier >= 6 ? 90 : 55, 0.9); }); }
  rpc("card_info", { p_card: c.id }).then((i) => { if (!s.isConnected) return; $('[data-x="added"] dd', s).textContent = day(i.added); const a = $('[data-x="author"]', s); i.author ? ($("dd", a).innerHTML = `<span class="who1">${ava(i.author)}${esc(i.author)}</span>`) : ($("dd", a).textContent = "El Comando"); loadPhotos(s); }).catch(() => { $('[data-x="added"]', s)?.remove(); $('[data-x="author"]', s)?.remove(); });
  if (c.tier === 8) rpc("bond_people", { p_card: c.id }).then((l) => { const p = $(".with", s); if (p) p.innerHTML = `<span>Estuvisteis</span>${l.map((x) => `<span class="who1">${ava(x.name)}${esc(x.name)}</span>`).join("")}`; loadPhotos(s); }).catch(() => {});
  $("[data-dl]", s).onclick = (e) => run(e.currentTarget, () => save(c, r.name, s));
  $("[data-r]", s)?.addEventListener("click", (e) => run(e.currentTarget, async () => { const g = await rpc("recycle", { p_card: c.id }); s.close(); toast(`+${fmt(g)} de polvo`); await done(); }));
}

const load = async (u) => { const i = new Image(); i.src = u; await i.decode(); return i; };
// La carta en una imagen: foto, brillo quieto de su efecto, marco y placa
export async function render(c, live) {
  const W = 900, H = 1200, cv = document.createElement("canvas"), g = cv.getContext("2d"); cv.width = W; cv.height = H;
  const u = await photo(c.photo_path); if (!u) throw new Error("foto"); const img = await load(u), x = W * 0.06, y = H * 0.045, w = W - 2 * x, h = H - 2 * y;
  const round = (a, b, m, n, r) => { g.beginPath(); g.roundRect ? g.roundRect(a, b, m, n, r) : g.rect(a, b, m, n); };
  round(0, 0, W, H, 72); g.save(); g.clip(); g.fillStyle = "#0b0b0d"; g.fillRect(0, 0, W, H);
  g.save(); round(x, y, w, h, 34); g.clip(); const k = Math.max(w / img.naturalWidth, h / img.naturalHeight); g.drawImage(img, x + (w - img.naturalWidth * k) / 2, y + (h - img.naturalHeight * k) / 2, img.naturalWidth * k, img.naturalHeight * k);
  if (c.market) { g.globalCompositeOperation = "difference"; g.fillStyle = "#fff"; g.fillRect(x, y, w, h); }
  const drawn = live && $("canvas.fx", live); if (drawn?.width) { g.globalCompositeOperation = "screen"; g.drawImage(drawn, x, y, w, h); }
  if (!drawn && (c.effect || c.market || c.tier >= 5)) {   // irisado suave en diagonal
    const tint = FX_COLOR[c.effect] || (c.market ? "#7dffd8" : c.tier === 6 ? "#ff8a7a" : "#ffe08a"), a = g.createLinearGradient(x, y, x + w, y + h);
    (["holo", "prisma", "arcoiris", "inversa", "cosmos"].includes(c.effect) || c.tier === 7 ? ["#ff4fc3", "#ffe45c", "#58ffa8", "#35d6ff", "#8a5cff", "#ff4fc3"] : ["#0000", tint, "#0000", "#ffffff", "#0000", tint]).forEach((q, i, l) => a.addColorStop(i / (l.length - 1), q));
    g.globalCompositeOperation = "overlay"; g.globalAlpha = 0.42; g.fillStyle = a; g.fillRect(x, y, w, h); g.globalAlpha = 1;
  }
  g.restore();
  const css = getComputedStyle(document.documentElement).getPropertyValue(`--frame-${c.tier}`).trim(), src = css.replace(/^url\((['"]?)([\s\S]*)\1\)$/, "$2").replace(/\\"/g, '"'), fr = document.createElement("canvas"), q = fr.getContext("2d"); fr.width = W; fr.height = H;
  if (src) { q.drawImage(await load(src), 0, 0, W, H); if (c.market) { q.globalCompositeOperation = "source-atop"; q.fillStyle = "#101815b0"; q.fillRect(0, 0, W, H); } g.drawImage(fr, 0, 0); }
  const n = colNames.get(c.collection_id); if (n) { await document.fonts?.load("40px Marcellus").catch(() => {}); g.font = "40px Marcellus, serif"; const t = Math.min(560, g.measureText(n).width) + 90, py = H - 128, px = (W - t) / 2, hex = (d) => { g.beginPath(); [[30 - d, 0 + d], [t - 30 + d, 0 + d], [t - d * 1.6, 38], [t - 30 + d, 76 - d], [30 - d, 76 - d], [d * 1.6, 38]].forEach(([a, b], i) => g[i ? "lineTo" : "moveTo"](px + a, py + b)); g.closePath(); }; const gold = g.createLinearGradient(px, 0, px + t, 0); ["#8a6420", "#ffe9a8", "#c9973a", "#ffe9a8", "#8a6420"].forEach((v, i) => gold.addColorStop(i / 4, v)); hex(0); g.fillStyle = gold; g.fill(); hex(5); g.fillStyle = "#130b21"; g.fill(); g.fillStyle = "#fff6dd"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(n, W / 2, py + 40, 560); }
  g.restore(); return cv;
}
async function save(c, rarity, s) {
  let cv; try { cv = await render(c, $(".flip3 .card", s)); } catch { return toast("No se ha podido preparar la carta. Prueba otra vez.", true); }
  const b = await new Promise((r) => cv.toBlob(r, "image/png")), name = `${c.name.normalize("NFD").replace(/[^\w ]+/g, "").trim() || "carta"}.png`, file = new File([b], name, { type: "image/png" });
  if (/iPhone|iPad|Android/i.test(navigator.userAgent) && navigator.canShare?.({ files: [file] })) { try { return void (await navigator.share({ files: [file] })); } catch (e) { if (e.name === "AbortError") return; } }
  const a = document.createElement("a"); a.href = URL.createObjectURL(b); a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); toast("Carta descargada");
}
