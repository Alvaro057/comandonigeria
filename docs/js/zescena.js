// Ztarders: la escena de los menús. El mapa de fondo y los supervivientes de pie delante, con la ropa de cada uno
import { calm } from "./ui.js";
import { MAPAS, PROXIMO } from "./zmapas.js";
import { posa, vestido, paintGun, LUCES } from "./zropa.js";
import { mano, zombi, pega } from "./zcuerpo.js";
const PI2 = Math.PI * 2, COMUN = { casino: "normal", navidad: "elfo", metro: "viajero", penal: "preso", pinaco: "retratado", hotel: "huesped" }, ARMA = ["fusil", "recortada", "subfusil", "barredora"];
const TONO = { casino: "#ff6a2a", navidad: "#6ad8c8", metro: "#5aa8ff", penal: "#ffe0a0", pinaco: "#b98aff", hotel: "#ffb85a" };
// Fondo a toda pantalla: el dibujo del mapa. Al cambiar de mapa, uno se funde con otro
export function fondo(box, k) { if (box.dataset.k === k) return; box.dataset.k = k; const d = document.createElement("div"); d.innerHTML = (MAPAS[k] || PROXIMO).art; for (const o of box.children) { o.classList.add("fuera"); setTimeout(() => o.remove(), 700); } box.append(d); box.closest("[data-tono]")?.style.setProperty("--tono", TONO[k] || "#ff6a4a"); }
// gente(): [{ look, vacio, horda, x (0..1), alto (0..1), a }]. Los huecos son siluetas
export function escena(c, gente, mapa) {
  let raf = 0, last = 0, w = 0, h = 0, d = 1; const g = c.getContext("2d"), quieto = calm(), guns = {}, S = document.createElement("canvas"), sg = S.getContext("2d");
  const chis = Array.from({ length: 26 }, () => ({ x: Math.random(), y: Math.random(), v: 0.02 + Math.random() * 0.05, r: 0.8 + Math.random() * 1.8, p: Math.random() * 7 }));
  const mide = () => { d = Math.min(2, devicePixelRatio || 1); w = c.clientWidth; h = c.clientHeight; if (c.width !== Math.round(w * d) || c.height !== Math.round(h * d)) { c.width = w * d; c.height = h * d; } };
  const figura = (q, o, i, X, Y, k, t) => {
    const a = o.a ?? 1.1, res = quieto ? 0 : Math.sin(t * 1.5 + i * 1.7);
    if (o.horda) { const z = zombi({ kind: COMUN[mapa()] || "normal", face: 2 + i, a, wob: quieto ? 0 : (t * 0.9) % PI2, bite: 0 }, Math.min(4, k * d)); pega(q, z, X, Y, k); return; }
    const L = o.look || {}, st = vestido(L), id = ARMA[i % 4], camo = L.zarma?.s, m = mano(a), arma = () => { q.save(); q.translate(X + m.x * k, Y + (m.y + res * 0.35) * k); q.rotate(m.a); if (Math.cos(a) < 0) q.scale(1, -1); const s = 0.58 * k; q.drawImage((guns[id + camo] ||= paintGun(id, false, camo, 4)), -23 * s, -17 * s, 66 * s, 34 * s); q.restore(); };
    if (a < 0) arma(); q.save(); q.translate(0, res * 0.35 * k); posa(q, st, X, Y - res * 0.35 * k, k, a, "arma", { mv: 0.08, ph: 0.5 + res * 0.08 }); q.restore(); if (a >= 0) arma();
  };
  function pinta(now) {
    if (!c.isConnected) return cancelAnimationFrame(raf); raf = requestAnimationFrame(pinta); if (document.hidden || !c.getClientRects().length || now - last < 48) return; last = now; mide(); if (!w || !h) return; const t = now / 1000, tono = TONO[mapa()] || "#ff6a4a"; g.setTransform(d, 0, 0, d, 0, 0); g.clearRect(0, 0, w, h);
    const l = gente(), par = quieto ? 1 : Math.sin(t * 13) * Math.sin(t * 3.1) > 0.82 ? 0.72 : 1;
    l.forEach((o, i) => { const X = o.x * w, k = (o.alto * h) / 53, Y = o.pie * h; const e = g.createRadialGradient(X, Y - 24 * k, 4, X, Y - 24 * k, 44 * k); e.addColorStop(0, o.horda ? "#ff2a1a" : o.vacio ? "#8a8a90" : tono); e.addColorStop(1, `${o.horda ? "#ff2a1a" : o.vacio ? "#8a8a90" : tono}00`); g.globalAlpha = (o.vacio ? 0.1 : 0.34) * par; g.fillStyle = e; g.fillRect(X - 46 * k, Y - 70 * k, 92 * k, 92 * k); g.globalAlpha = 0.75; g.fillStyle = "#000"; g.beginPath(); g.ellipse(X, Y + 1.5 * k, 17 * k, 4.6 * k, 0, 0, PI2); g.fill(); g.globalAlpha = 1;
      if (o.vacio) { const W = Math.ceil(60 * k * d), H = Math.ceil(66 * k * d); if (S.width !== W || S.height !== H) { S.width = W; S.height = H; } sg.setTransform(d, 0, 0, d, 0, 0); sg.globalCompositeOperation = "source-over"; sg.clearRect(0, 0, W, H); figura(sg, { a: o.a }, i, 30 * k, 60 * k, k, 0); sg.globalCompositeOperation = "source-in"; sg.fillStyle = "#0b0c0f"; sg.fillRect(0, 0, W, H); g.globalAlpha = 0.8; g.drawImage(S, X - 30 * k, Y - 60 * k, W / d, H / d); g.globalAlpha = 1; } else figura(g, o, i, X, Y, k, t); });
    if (!quieto) { g.globalCompositeOperation = "lighter"; for (const p of chis) { p.y -= p.v * 0.05; p.x += Math.sin(t + p.p) * 0.0006; if (p.y < -0.02) { p.y = 1.02; p.x = Math.random(); } g.globalAlpha = 0.25 + Math.sin(t * 3 + p.p) * 0.2; g.fillStyle = tono; g.beginPath(); g.arc(p.x * w, p.y * h, p.r, 0, PI2); g.fill(); } g.globalAlpha = 1; g.globalCompositeOperation = "source-over"; }
  }
  raf = requestAnimationFrame(pinta); return () => cancelAnimationFrame(raf);
}
export const CONSEJOS = ["Tapar ventanas da puntos y tiempo.", "Lo primero, la corriente: sin ella no hay mejoras ni trampas.", "Cada 5 rondas eliges una mejora. Piensa en tu arma antes de escoger.", "Quédate junto al que ha caído para levantarlo.", "Los capitanes llevan corona. Tumbadlos primero: aceleran a los demás.", "Si suena un teléfono, contesta.", "En el agua se anda más despacio. Los zombis también.", "Repartíos las puertas: las paga uno y las usan todos.", "Las balas atraviesan muebles bajos, pero no paredes.", "Hay notas por las salas. Alguna explica más de lo que parece."];
