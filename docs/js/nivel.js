// Nivel de jugador: cuánto llevas, qué toca después y de dónde sale la experiencia.
import { rpc } from "./api.js";
import { $, fmt, esc, icon, gift, giftIcon, lvBadge, toast, run, sheet, sound } from "./ui.js";
import { KIND, sample, ready } from "./looks.js";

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
    const s = sheet(`<div class="lvwin">${lvBadge(r.to, "xl")}<h2>${r.to - r.from === 1 ? `Nivel ${r.to}` : `Del nivel ${r.from} al ${r.to}`}</h2><p class="pwin">${["bits", "pack", "special"].filter((k) => r[k]).map((k) => `+${gift(k, r[k])}`).join(" · ").replaceAll(" · ", ", ")}</p>${r.acc.map((a) => `<figure>${sample(a, me)}<figcaption>${KIND[a.kind]} nuevo${a.kind === "title" ? "" : `: ${esc(a.name)}`}</figcaption></figure>`).join("")}${r.acc.length ? `<p class="hint">Póntelo en Perfil, Personalización.</p>` : ""}</div><button class="btn big stick">Continuar</button>`, { onclose: () => nivel(app, me, { head, refresh, route, drawNav }) });
    ready(s); $(".stick", s).onclick = () => s.close();
  }));
}
