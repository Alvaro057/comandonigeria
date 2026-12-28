// Ataques de los combates: cada palo pega a su manera, y al caer la carta se hace pedazos.
import { sound, calm, wait } from "./ui.js";
import { sparks } from "./pack.js";
const mid = (el) => { const b = el.getBoundingClientRect(); return { x: b.left + b.width / 2, y: b.top + b.height / 2, w: b.width, h: b.height }; }, R = Math.random;
const PAL = [["#ff5fa8", "#ffd24a", "#35d6ff", "#8aff80", "#fff"], ["#4dc3ff", "#e6fbff", "#a88bff", "#fff"], ["#ff9a3c", "#ffe45c", "#ff3b1f", "#fff"]];
const YELL = [["¡FIESTÓN!", "¡TEMAZO!", "¡OTRA RONDA!"], ["¡POSADO!", "¡FLASH!", "¡DIVINO!"], ["¡CAOS!", "¡LA QUE HA LIADO!", "¡A LO LOCO!"]];

export function stage(el) {
  const fx = sparks(el.querySelector(".afx")), put = (html, css, frames, opt) => { const d = document.createElement("div"); d.className = "hitfx"; d.style.cssText = css; d.innerHTML = html; el.append(d); const a = d.animate(frames, { fill: "both", ...opt }); a.onfinish = () => d.remove(); return d; };
  const shake = (k) => el.animate(Array.from({ length: 9 }, (_, i) => ({ transform: i === 8 ? "none" : `translate(${(R() - 0.5) * k * (1 - i / 9)}px, ${(R() - 0.5) * k * (1 - i / 9)}px) rotate(${(R() - 0.5) * k * 0.05}deg)` })), { duration: 420 });
  const flash = (c, o = 0.8, ms = 260) => put("", `inset:0;background:${c}`, [{ opacity: o }, { opacity: 0 }], { duration: ms, easing: "ease-out" });
  const number = (p, n, cls) => { const d = document.createElement("b"); d.className = `dmg ${cls}`; d.textContent = `-${n}`; d.style.left = `${p.x}px`; d.style.top = `${p.y}px`; el.append(d); setTimeout(() => d.remove(), 1100); };
  const word = (t, c, ms = 760) => put(`<b style="--c:${c}">${t}</b>`, "inset:0;display:grid;place-items:center", [{ transform: "scale(3.4) rotate(-14deg)", opacity: 0 }, { transform: "scale(1) rotate(-7deg)", opacity: 1, offset: 0.22 }, { transform: "scale(1.06) rotate(-7deg)", opacity: 1, offset: 0.75 }, { transform: "scale(1.5) rotate(-4deg)", opacity: 0 }], { duration: ms });
  // Rayo quebrado entre dos puntos
  const bolt = (a, b, c, w) => { let d = `M${a.x} ${a.y}`; for (let i = 1; i < 9; i++) d += `L${(a.x + ((b.x - a.x) * i) / 9 + (R() - 0.5) * 60).toFixed(0)} ${(a.y + ((b.y - a.y) * i) / 9 + (R() - 0.5) * 26).toFixed(0)}`; return put(`<svg width="100%" height="100%"><path d="${d}L${b.x} ${b.y}" fill="none" stroke="${c}" stroke-width="${w * 3}" opacity=".45" stroke-linejoin="round"/><path d="${d}L${b.x} ${b.y}" fill="none" stroke="#fff" stroke-width="${w}" stroke-linejoin="round"/></svg>`, "inset:0", [{ opacity: 1 }, { opacity: 0.2, offset: 0.3 }, { opacity: 1, offset: 0.45 }, { opacity: 0 }], { duration: 300 }); };
  const rocket = (a, b, c, i) => put(`<svg viewBox="0 0 24 24" width="34"><path d="M12 1l3 7.300 7.900.6-6 5.100 1.900 7.700L12 17.500l-6.800 4.200 1.900-7.700-6-5.100 7.900-.6z" fill="${c}" stroke="#fff" stroke-width="1"/></svg>`, `left:${a.x - 17}px;top:${a.y - 17}px`, [{ transform: "scale(.4)" }, { transform: `translate(${(b.x - a.x) / 2 + (i - 1) * 110}px, ${(b.y - a.y) / 2}px) scale(1.7) rotate(${200 + i * 90}deg)`, offset: 0.5 }, { transform: `translate(${b.x - a.x + (i - 1) * 24}px, ${b.y - a.y}px) scale(1) rotate(${520 + i * 90}deg)` }], { duration: 330, delay: i * 70, easing: "cubic-bezier(.5,0,.9,.6)" });

  // Un golpe entero. Se resuelve cuando ya ha impactado
  async function hit(A, B, { type, dmg, good, shout, up }) {
    const a = mid(A), b = mid(B), pal = PAL[type], dir = up ? -1 : 1, still = calm(), big = shout || good;
    if (still) { sound.thud(); number(b, dmg, big ? "big" : ""); return; }
    A.style.zIndex = 5;
    if (shout) { el.classList.add("dark"); sound.sweep(140, 1100, 0.42, 0.24, "sawtooth"); word(["¡AAAAH!", ...YELL[type]][(R() * 4) | 0], pal[0], 900); for (let i = 0; i < 3; i++) setTimeout(() => fx.ring(a.x, a.y, pal[i], 9), i * 120); fx.suck?.(a.x, a.y, pal, 40); A.animate([{ transform: "none" }, { transform: "scale(1.22)", filter: "brightness(1.5)", offset: 0.6 }, { transform: "scale(1.16)", filter: "brightness(1.2)" }], { duration: 460, fill: "forwards", easing: "ease-out" }); await wait(470); }
    A.getAnimations().forEach((x) => x.cancel());
    A.animate([{ transform: "none" }, { transform: `translateY(${-dir * 26}px) scale(${big ? 1.12 : 1.05}) rotate(${-dir * 7}deg)`, offset: 0.34, easing: "cubic-bezier(.6,0,1,.5)" }, { transform: `translate(${(b.x - a.x) * 0.5}px, ${(b.y - a.y) * 0.62}px) scale(${shout ? 1.4 : 1.2}) rotate(${dir * 9}deg)`, offset: 0.62, easing: "ease-out" }, { transform: "none" }], { duration: 620 });
    sound.whoosh();
    if (type === 0) { [0, 1, 2].slice(0, big ? 3 : 2).forEach((i) => rocket(a, b, pal[i], i)); sound.sweep(400, 1500, 0.3, 0.09, "triangle"); }
    if (type === 1) { put(`<svg viewBox="0 0 24 24" width="92"><path d="M4 9l4-5h8l4 5-8 11z" fill="#8fe0ff" stroke="#fff"/><path d="M4 9h16M9 9l3 11 3-11M8 4l1 5 3-5 3 5 1-5" fill="none" stroke="#fff" stroke-width=".7"/></svg>`, `left:${a.x - 46}px;top:${a.y - 46}px`, [{ transform: "scale(0) rotate(-180deg)" }, { transform: "scale(1.3) rotate(0)", offset: 0.6 }, { transform: "scale(.2) rotate(90deg)", opacity: 0 }], { duration: 460 }); sound.bell(1568, 0, 0.6, 0.12); }
    if (type === 2) { el.classList.add("dark"); }
    await wait(type === 1 ? 330 : 370); if (!el.isConnected) return;
    if (type === 1) { const L = Math.hypot(b.x - a.x, b.y - a.y), g = Math.atan2(b.y - a.y, b.x - a.x); put("", `left:${a.x}px;top:${a.y - 13}px;width:${L}px;height:26px;border-radius:13px;transform-origin:0 50%;background:linear-gradient(#4dc3ff00,#7fd8ff,#fff,#7fd8ff,#4dc3ff00);box-shadow:0 0 34px #4dc3ff`, [{ transform: `rotate(${g}rad) scale(0, 1)` }, { transform: `rotate(${g}rad) scale(1, 1.5)`, offset: 0.35 }, { transform: `rotate(${g}rad) scale(1, 0)`, opacity: 0.4 }], { duration: 340 }); sound.sweep(2400, 300, 0.3, 0.16, "sawtooth"); for (let i = 0; i < (big ? 5 : 3); i++) setTimeout(() => put("", `left:${b.x + (R() - 0.5) * 190 - 26}px;top:${b.y + (R() - 0.5) * 170 - 26}px;width:52px;height:52px;border-radius:50%;background:radial-gradient(#fff,#cfeeff88 35%,transparent 70%)`, [{ transform: "scale(.3)", opacity: 1 }, { transform: "scale(2.6)", opacity: 0 }], { duration: 260 }), i * 55); }
    if (type === 2) { for (let i = 0; i < (big ? 5 : 3); i++) setTimeout(() => bolt({ x: b.x + (R() - 0.5) * 220, y: -10 }, { x: b.x + (R() - 0.5) * 50, y: b.y }, pal[i % 3], big ? 4 : 3), i * 55); sound.effect("rayo"); }
    // Impacto
    sound.thud(); if (big) sound.boom(shout ? 1 : 0.4); navigator.vibrate?.(shout ? [60, 30, 80] : good ? 45 : 20);
    flash(shout ? "#fff" : pal[0], shout ? 0.95 : good ? 0.55 : 0.28, shout ? 380 : 220); shake(shout ? 46 : good ? 26 : 13);
    fx.burst(b.x, b.y, pal, shout ? 130 : good ? 80 : 40, shout ? 1.6 : 1.1); fx.ring(b.x, b.y, pal[0], shout ? 16 : 8); if (big) setTimeout(() => fx.ring(b.x, b.y, "#fff", 6), 90); if (type === 0) fx.foil(b.x, b.y, big ? 40 : 18);
    number(b, dmg, shout ? "huge2" : good ? "big" : ""); if (good && !shout) word("¡Duele el doble!".replace("el doble", "más"), pal[0], 620);
    B.animate([{ transform: "none", filter: "brightness(3) saturate(0)" }, { transform: `translateY(${dir * (big ? 34 : 18)}px) rotate(${dir * (big ? 13 : 7)}deg)`, filter: "brightness(1.8)", offset: 0.25 }, { transform: `translateX(-12px) rotate(-4deg)`, offset: 0.5 }, { transform: "translateX(8px) rotate(2deg)", offset: 0.75 }, { transform: "none", filter: "none" }], { duration: 460 });
    await wait(big ? 520 : 400); el.classList.remove("dark"); A.style.zIndex = "";
  }
  // La carta caída estalla en trozos
  function shatter(B) {
    const c = B.querySelector(".card"); if (!c) return; const b = mid(B); sound.sweep(500, 50, 0.5, 0.26, "sawtooth"); sound.noise(0.5, 5200, 0.4, { to: 700, type: "highpass" }); if (calm()) return B.classList.add("dead");
    const pts = [[0, 0], [45, 0], [100, 0], [0, 38], [52, 46], [100, 34], [0, 72], [44, 80], [100, 68], [0, 100], [58, 100], [100, 100]], cut = [[0, 1, 4, 3], [1, 2, 5, 4], [3, 4, 7, 6], [4, 5, 8, 7], [6, 7, 10, 9], [7, 8, 11, 10]], r = c.getBoundingClientRect();
    cut.forEach((q, i) => { const d = c.cloneNode(true), cx = q.reduce((n, k) => n + pts[k][0], 0) / 4 - 50, cy = q.reduce((n, k) => n + pts[k][1], 0) / 4 - 50; c.querySelectorAll("canvas").forEach((v, k) => { const w = d.querySelectorAll("canvas")[k]; w.width = v.width; w.height = v.height; v.width && w.getContext("2d").drawImage(v, 0, 0); }); d.style.cssText = `position:fixed;z-index:7;pointer-events:none;left:${r.left}px;top:${r.top}px;width:${r.width}px;clip-path:polygon(${q.map((k) => `${pts[k][0]}% ${pts[k][1]}%`).join(",")})`; el.append(d); d.animate([{ transform: "none", opacity: 1 }, { transform: `translate(${cx * 0.25}px, ${cy * 0.2}px)`, offset: 0.2 }, { transform: `translate(${cx * 4 + (R() - 0.5) * 40}px, ${cy * 2.4 + 190}px) rotate(${(R() - 0.5) * 420}deg) scale(.7)`, opacity: 0 }], { duration: 950, easing: "cubic-bezier(.3,0,.8,.6)", fill: "forwards" }).onfinish = () => d.remove(); });
    fx.burst(b.x, b.y, ["#fff", "#ffb347", "#ff3b1f"], 90, 1.3); B.classList.add("dead", "gone"); navigator.vibrate?.([30, 40, 90]);
  }
  return { fx, hit, shatter, word, flash };
}
