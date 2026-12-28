// Nivel de jugador: cuánto llevas, qué toca después y de dónde sale la experiencia.
import { rpc } from "./api.js";
import { $, fmt, esc, icon, gift, giftIcon, lvBadge, run, sound } from "./ui.js";
import { KIND, sample, ready } from "./looks.js";
import { splash } from "./tienda.js";

const FROM = { packs: ["pack", "Sobres abiertos"], cards: ["cards", "Cartas distintas"], games: ["game", "Partidas"], missions: ["check", "Misiones reclamadas"], trades: ["swap", "Intercambios"], medals: ["target", "Logros reclamados"], photos: ["camera", "Fotos aprobadas"] };
const coins = (l) => (l % 10 === 0 ? ["special"] : l % 5 === 0 ? ["pack"] : []);

export async function nivel(app, me, { head, refresh, route, drawNav }) {
  app.innerHTML = `${head("Nivel", "#/perfil")}<div class="load"></div>`;
  const d = await rpc("my_level"), v = d.level, stops = [];
  for (let l = d.claimed + 1; l <= 500 && stops.length < 6; l++) { const acc = d.acc.filter((a) => a.level === l); if (l % 5 === 0 || acc.length) stops.push([l, acc]); }
  app.innerHTML = `${head("Nivel", "#/perfil")}<section class="lvhero">${lvBadge(v.lv, "xl")}<div class="bar" role="progressbar" aria-label="Progreso al nivel ${v.lv + 1}" aria-valuenow="${v.at}" aria-valuemin="0" aria-valuemax="${v.need}"><i style="width:${Math.min(100, (100 * v.at) / v.need)}%"></i></div><p>Te faltan ${fmt(Math.max(1, v.need - v.at))} de experiencia para el nivel ${v.lv + 1}</p>
    ${v.ready ? `<button class="btn big" data-up>${v.ready === 1 ? "Reclamar premio de nivel" : `Reclamar ${v.ready} niveles`}</button>` : ""}</section>
    <h2>Próximos premios</h2><p class="hint">Cada nivel da ${gift("bits", 10)}. Estos traen algo más:</p>
    <div class="lvroad">${stops.map(([l, acc]) => `<article class="${l <= v.lv ? "on" : ""}">${lvBadge(l)}<div>${coins(l).map((k) => `<p class="lvp">${giftIcon(k)}${gift(k, 1).replace(/^./, (c) => c.toUpperCase())}</p>`).join("")}${acc.map((a) => `<p class="lvp">${KIND[a.kind]}: <b>${esc(a.name)}</b></p>`).join("")}</div>${acc[0] && acc[0].kind !== "title" ? sample(acc[0], me) : ""}</article>`).join("")}</div>
    <h2>De dónde sale</h2><dl class="lvfrom">${Object.entries(FROM).map(([k, [i, t]]) => `<div><dt>${icon(i)}${t}<small>${d.rates[k]} de experiencia</small></dt><dd><b>${fmt(d.parts[k] * d.rates[k])}</b><small>${fmt(d.parts[k])}</small></dd></div>`).join("")}</dl>`;
  ready(app);
  $("[data-up]")?.addEventListener("click", (e) => run(e.currentTarget, async () => {
    const r = await rpc("claim_levels"); await refresh(); sound.reveal(r.special ? 5 : 4); drawNav("nivel");
    const t = [["bits", "Bits"], ["pack", "Sobres del Comando"], ["special", "Sobres de colección"]].filter(([k]) => r[k]).map(([k, name]) => ({ art: `<div class="spico">${giftIcon(k)}</div>`, n: `+${r[k]}`, name: r[k] === 1 ? name.replace("Sobres", "Sobre") : name })), a = r.acc.slice(-1).map((x) => ({ art: sample(x, me), n: "", name: x.kind === "title" ? "Título nuevo" : esc(x.name) }));
    splash({ hue: "pass", title: `¡Nivel ${r.to}!`, art: lvBadge(r.to, "xl"), tiles: [...t, ...a].slice(0, 4), text: r.acc.length ? `${r.acc.length === 1 ? "Un adorno nuevo" : `${r.acc.length} adornos nuevos`}. Póntelo en Perfil, Personalización.` : "", go: "¡Genial!", skip: "" }, (w) => { w.close(); setTimeout(() => nivel(app, me, { head, refresh, route, drawNav }), 200); });
  }));
}
