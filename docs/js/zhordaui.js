// La Horda: la pantalla de quien lleva a los zombis. Arrastrar mueve la vista, tocar pone uno, tocar a uno te mete dentro
import { $, $$ } from "./ui.js";
import { TROPA, PODER, TOPE_E } from "./zhorda.js";
import { zombi } from "./zcuerpo.js";
import { cosaURL } from "./zcosas.js";
const N = { casino: "normal", navidad: "elfo", metro: "viajero", penal: "preso", pinaco: "retratado", hotel: "huesped" };
export function panel(el, S, { cam, vista, M, toque, suena }) {
  const me = S.me; let sel = "normal", p0 = null, zar = 0, antes = ""; el.classList.add("zt-esz");
  const foto = (k) => { try { const kind = { normal: N[M.id], rapido: M.fast, tirador: M.shooter, blindado: M.heavy, capitan: M.heavy, jefe: M.TURN[0] }[k]; if (k === "perro") return cosaURL("carne"); const c = zombi({ kind, face: 1, a: 1.2, wob: 0, bite: 0 }, 2); const b = document.createElement("canvas"); b.width = 80; b.height = 100; const x = b.getContext("2d"), q = 100 / 62; x.filter = "brightness(1.7) saturate(1.2)"; x.drawImage(c, (c.width / 2 - 27) , Math.max(0, c.height - 124), 54, 124, 14, 0, 44 * 1.0, 100); return b.toDataURL(); } catch { return cosaURL("rojo"); } };
  const h = document.createElement("div"); h.className = "zt-hz"; h.innerHTML = `<div data-vuelo style="display:grid;gap:8px"><div class="zt-pods">${Object.entries(PODER).map(([k, [n, c]]) => `<button data-p="${k}">${n}<i>${c}</i><u></u></button>`).join("")}</div><div class="zt-fila">${Object.entries(TROPA).map(([k, [n, c]]) => `<button data-k="${k}"><img alt="" src="${foto(k)}"><b>${n}</b><i>${c}</i></button>`).join("")}</div></div><div class="zt-lleva2" data-den hidden><button data-sal>Salir de este</button><button data-zar>Zarpazo</button></div><div class="zt-ene"><u></u><b></b></div>`; el.append(h);
  const tap = (b, fn) => b.addEventListener("pointerdown", (e) => { e.stopPropagation(); fn(b, e); });
  $$("[data-k]", h).forEach((b) => (b.onclick = () => { sel = b.dataset.k; suena(); antes = ""; hud(); })); $$("[data-p]", h).forEach((b) => tap(b, () => S.poder(b.dataset.p))); tap($("[data-sal]", h), () => S.sal()); tap($("[data-zar]", h), () => (zar = performance.now() + 260));
  function hud() {
    const e = Math.floor(me.ene || 0), z = me.pos && S.foes.find((z) => z.id === me.pos), k = [e, sel, !!me.pos, Object.values(me.cds || {}).map((v) => Math.ceil(v))].join("|"); if (k === antes) return; antes = k;
    $(".zt-ene u", h).style.width = `${(100 * e) / TOPE_E}%`; $(".zt-ene b", h).textContent = `Energía ${e}`; $("[data-vuelo]", h).hidden = !!me.pos; $("[data-vuelo]", h).style.display = me.pos ? "none" : "grid"; $("[data-den]", h).hidden = !me.pos;
    $$("[data-k]", h).forEach((b) => { b.classList.toggle("on", b.dataset.k === sel); b.classList.toggle("no", TROPA[b.dataset.k][1] > e); b.setAttribute("aria-pressed", b.dataset.k === sel); }); $$("[data-p]", h).forEach((b) => { const c = me.cds?.[b.dataset.p] || 0, p = PODER[b.dataset.p]; b.classList.toggle("no", p[1] > e || c > 0); $("u", b).style.setProperty("--h", `${(100 * c) / p[2]}%`); }); if (z) $("[data-zar]", h).textContent = z.kind === M.shooter ? "Lanzar" : z.kind === M.heavy ? "Embestir" : "Zarpazo";
  }
  const mundo = (e) => { const r = el.getBoundingClientRect(), { cw, ch, Z } = vista(); return [cam.x + (e.clientX - r.left - cw / 2) / Z, cam.y + (e.clientY - r.top - ch / 2) / Z]; };
  return {
    hud, golpe: () => zar > performance.now(),
    down(e) { e.preventDefault(); if (!p0) p0 = { id: e.pointerId, x: e.clientX, y: e.clientY, x0: e.clientX, y0: e.clientY, t: performance.now(), lejos: false }; },
    move(e) { if (!p0 || e.pointerId !== p0.id) return; if (Math.hypot(e.clientX - p0.x0, e.clientY - p0.y0) > 12) p0.lejos = true; if (p0.lejos) { const { Z } = vista(); me.x = Math.max(0, Math.min(M.COLS * 32, me.x - (e.clientX - p0.x) / Z)); me.y = Math.max(0, Math.min(M.ROWS * 32, me.y - (e.clientY - p0.y) / Z)); cam.x -= (e.clientX - p0.x) / Z; cam.y -= (e.clientY - p0.y) / Z; } p0.x = e.clientX; p0.y = e.clientY; },
    up(e) { if (!p0 || e.pointerId !== p0.id) return; const q = p0; p0 = null; if (q.lejos || e.type === "pointercancel") return; const [x, y] = mundo(e), z = S.foes.filter((z) => z.kind !== "jefe" && !z.dead && z.st !== "rise" && Math.hypot(z.x - x, z.y - 14 - y) < (toque() ? 30 : 24)).sort((a, b) => Math.hypot(a.x - x, a.y - 14 - y) - Math.hypot(b.x - x, b.y - 14 - y))[0]; if (z) S.entra(z.id); else S.pon([sel, Math.round(x), Math.round(y)]); },
    tecla(e) { const n = /^(?:Digit|Numpad)([1-7])$/.exec(e.code); if (n && !me.pos) { sel = Object.keys(TROPA)[+n[1] - 1]; antes = ""; hud(); return true; } if ((e.code === "KeyQ" || e.code === "KeyE") && me.pos) { S.sal(); return true; } return false; },
  };
}
