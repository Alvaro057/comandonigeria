// La radio del coche: Comando Nigeria FM, con tus canciones y su cuña. Arranca sola al empezar a conducir
import { app } from "./red.js";
import * as ruido from "./ruido.js";
const $ = (i) => document.getElementById(i), el = new Audio(); el.preload = "auto"; let lista = null, cola = [], cuna = null, url = null, pedido = 0, puesta = false, toca = 0, tipo = "", nombre = "", mal = 0, siguiente = null, dentro = false;
let on = true; try { on = localStorage.getItem("coches-radio") !== "0"; } catch {}
const MUDO = (() => { const b = new Uint8Array(60); [82, 73, 70, 70, 52, 0, 0, 0, 87, 65, 86, 69, 102, 109, 116, 32, 16, 0, 0, 0, 1, 0, 1, 0, 64, 31, 0, 0, 128, 62, 0, 0, 2, 0, 16, 0, 100, 97, 116, 97, 16].forEach((x, i) => (b[i] = x)); return URL.createObjectURL(new Blob([b], { type: "audio/wav" })); })();
const baraja = (l) => { l = [...l]; for (let i = l.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [l[i], l[j]] = [l[j], l[i]]; } return l; };
function letrero(corto) { const e = $("fm"); if (!e) return; e.hidden = !puesta || !lista?.length; e.classList.toggle("no", !on); $("fm-t").textContent = !on ? "Radio apagada" : tipo === "cuna" ? "Comando Nigeria FM" : nombre || "Sintonizando"; if (!corto) { e.classList.add("ab"); clearTimeout(letrero.t); letrero.t = setTimeout(() => e.classList.remove("ab"), 4200); } const b = $("v-rad"); if (b) { b.hidden = !lista?.length; b.querySelector("span").textContent = on ? "Apagar la radio" : "Encender la radio"; } }
async function pon(blob, t, n) { const mio = ++pedido, vieja = url; url = URL.createObjectURL(blob.type ? blob : new Blob([blob], { type: "audio/mpeg" })); tipo = t; nombre = n; el.src = url; if (vieja) setTimeout(() => URL.revokeObjectURL(vieja), 3000); letrero(); if (!dentro) return; try { await el.play(); mal = 0; } catch { if (mio === pedido) mal++; } }
const trae = (s) => app.radio.audio(s.id).catch(() => null);
// Primero la cuña, y luego otra vez cada dos canciones
async function sigue() { if (!on || !lista?.length || mal > 3) return; if (cuna && toca % 3 === 0) { toca++; return pon(cuna, "cuna", ""); } if (!cola.length) { cola = baraja(lista); if (cola.length > 1 && cola[0].n === nombre) cola.push(cola.shift()); } const s = cola.shift(), mio = ++pedido; toca++; const b = siguiente?.id === s.id ? await siguiente.b : await trae(s); if (mio !== pedido || !on) return; if (!b) { mal++; return sigue(); } await pon(b, "tema", s.n); if (cola[0]) siguiente = { id: cola[0].id, b: trae(cola[0]) }; }
el.addEventListener("ended", () => { if (el.src !== MUDO) sigue(); }); el.addEventListener("error", () => { if (el.src !== MUDO && ++mal < 4) sigue(); });
// Hay que llamarla desde un toque: así el móvil deja que suene lo que venga después
export function enciende() { if (!app?.radio || puesta) return; puesta = true; el.src = MUDO; el.play().catch(() => {}); ruido.antena(el); (async () => { lista = await app.radio.canciones().catch(() => []); if (!lista.length) return letrero(true); ruido.radio(on); cuna = await app.radio.cuna().catch(() => null); if (on) sigue(); else letrero(true); })(); }
export function cambia() { on = !on; try { localStorage.setItem("coches-radio", on ? "1" : "0"); } catch {} ruido.radio(on && !!lista?.length); if (on) { mal = 0; url && el.src === url ? (mueve(), letrero()) : sigue(); } else { pedido++; el.pause(); letrero(); } }
export const pasa = () => { if (!on) return cambia(); mal = 0; if (tipo === "cuna" || toca % 3 !== 0) return sigue(); toca++; sigue(); };
// Solo suena conduciendo: en el menú, en la pausa y en los resultados se calla y luego sigue por donde iba
export const jugando = (v) => { if (v === dentro) return; dentro = v; mueve(); };
const mueve = () => { if (!puesta || !on || !url) return; dentro && !document.hidden ? el.play().catch(() => {}) : el.pause(); };
document.addEventListener("visibilitychange", mueve);
$("fm").onclick = pasa; $("v-rad").onclick = cambia;
