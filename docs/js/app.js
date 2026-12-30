import { xmas, theme, greeting, garland, hat, snow, decorate, setTheme } from "./navidad.js";
import { sb, rpc, fresh as news, upload, shrink, login, join, logout, changePassword } from "./api.js";
import { soft, setPhoto, lvBadge, $, $$, esc, fmt, icon, logo, crown, cardHTML, colNames, colHue, avatars, looks, my, gift, giftIcon, tags, titleHTML, ava, label, packArt, setGold, setWanted, loadPhotos, pour, toast, run, sheet, ask, sound, music, autoplay, useFrame } from "./ui.js";
import { flow } from "./premio.js";
import { quieta } from "./quieta.js";
import { lejos } from "./lejos.js";
import { beltSVG, beltTag } from "./cinturon.js";
import { duelArt } from "./iconos.js";
import { mountPack, reveal } from "./pack.js";
import { boxArt, setShows } from "./cofre.js";
import { binder } from "./binder.js";
import { eventCard } from "./evento.js";
import { alerta, KINDS, waiting } from "./alerta.js";
import { VERSION, EDITION } from "./version.js";
import { wearFrames } from "./foil.js";
import { seasonStyles, SEASONS } from "./temporadas.js";
seasonStyles();
import { tilt, needsMotionPermission, askMotion } from "./tilt.js";
import "./pc.js";
import { cuenta } from "./ratos.js"; cuenta();
import { canPush, pushOn, enablePush, disablePush, isApp, isIOS } from "./push.js";

const app = $("#app"), nav = $("#nav");
let me = null, installEvent = null;
let picked = null;            // sobre elegido (null = general)
let ticking, selling, achs = null, lvs = null;

export const rar = (t) => me.rarities.find((r) => r.tier === t);
const swap = (to, from) => { if (from) { Object.keys(to).forEach((k) => delete to[k]); Object.assign(to, from); } };
const nameCls = () => { const l = looks[me.display_name] || {}, n = me.look?.nombre?.s; return `${l.prem ? "pname" : ""} ${n ? `nmx nm-${n}` : ""}`; };
const faces = async () => { const [a, l] = await Promise.all(["avatars", "looks"].map((f) => rpc(f).catch(() => null))); swap(avatars, a); swap(looks, l); };
export const refresh = async () => { [me] = await Promise.all([rpc("my_state"), faces()]); my.look = me.look || {}; setGold(me.general_cover); setWanted(me.wants); setTheme(me.theme); wearFrames(my.look.cardframe?.s); me.collections.sort((a, b) => !!b.base - !!a.base || !!a.secret - !!b.secret);   // la del propio sobre Comando, siempre primero
  setShows(me.relic?.shows);
  const bond = me.collections.find((k) => k.secret); if (bond) { colHue.set(bond.id, 350); useFrame(bond.frame_path); }
  const own = me.collections.filter((k) => !k.base && !k.secret); own.forEach((k, i) => colHue.set(k.id, HUES[(own.length - 1 - i) % HUES.length]));
  me.collections.forEach((k) => colNames.set(k.id, k.name)); setTimeout(() => me && flow(me), 420); return me; };
const level = () => { const l = me.level; return { lv: l.lv, pct: Math.min(100, Math.round((100 * l.at) / l.need)) }; };
const generalLeft = () => (me.free_ready ? 1 : 0) + me.bonus_packs, packsLeft = () => generalLeft() + (me.gold || 0) + me.special_packs + Object.values(me.held || {}).reduce((a, b) => a + b, 0);
const timeLeft = (to = me.reset_at) => {
  const s = Math.max(0, (new Date(to) - Date.now()) / 1000); if (s > 172800) return `${Math.floor(s / 86400)} días`;
  return `${Math.floor(s / 3600)} h ${String(Math.floor((s % 3600) / 60)).padStart(2, "0")} min`;
};
// El general lleva cartas de todo; de los de colección hay uno cada vez, que va rotando, más los eventos en marcha
const packs = () => {
  const full = me.collections.filter((c) => c.cards > 0 && !c.secret && !c.wheel), cols = full.filter((c) => c.open || (me.held?.[c.id] && !c.base)), normal = cols.filter((c) => !c.event), total = full.filter((c) => !c.event).reduce((n, c) => n + c.cards, 0);
  const one = (c) => { const held = me.held?.[c.id] || 0, left = (c.open ? me.special_packs : 0) + held; return { id: c.id, hue: hueOf(c.id), name: c.name, short: c.name, cover: c.cover_path, cards: c.cards, event: c.event, open: c.open, ends: c.open ? c.until : null, held, left, ready: left > 0 }; };
  return [{ id: null, hue: null, name: "Sobre del Comando", short: "General", cover: me.general_cover, cards: total, free: me.free_ready, left: me.bonus_packs, ready: generalLeft() > 0 },
    ...cols.filter((c) => c.event).map(one), ...normal.filter((c) => full.length > 1 || c.cover_path).map(one)];
};
// Los sobres de reliquia van en la misma estantería, a la izquierda del general
const relicPacks = () => { const R = me.relic; if (!R.open) return []; const mk = (k, name, txt, left, price) => ({ id: k, relic: k, hue: k === "mix" ? 42 : 225, name, txt, cover: R.covers?.[k], cards: 1, left, price, ready: left > 0 });
  return [...(R.open > 1 || R.mix ? [mk("mix", "Reliquia al azar", "3 fragmentos al azar de cualquier reliquia", R.mix, R.price)] : []), mk("relic", R.open > 1 ? "Reliquia a elegir" : "Sobre de reliquia", R.open > 1 ? "2 fragmentos de la reliquia que elijas" : "2 fragmentos", R.packs, R.open > 1 ? R.pick : R.price)].reverse(); };
export const seeGold = () => { picked = "oro"; if (location.hash === "#/sobre") route(); else location.hash = "#/sobre"; };
// El dorado, el primero de la estantería. Solo se consigue pagando
const goldPack = () => ({ id: "oro", gold: true, hue: 45, name: "Sobre dorado", cover: "oro", cards: 1, left: me.gold || 0, ready: (me.gold || 0) > 0 });
export const GOLD_IN = `<ul class="goldin"><li>${icon("check")}<span><b>3 cartas nuevas</b> seguras</span></li><li>${icon("check")}<span><b>1 épica o mejor</b> segura</span></li><li>${icon("check")}<span><b>1 carta más</b> al azar</span></li></ul>`;
const relicLeft = () => (me.relic.open ? me.relic.packs + me.relic.mix : 0);
const hours = () => { const h = +me.free_hours; return h === 1 ? "hora" : `${h.toLocaleString("es-ES")} horas`; };
const until = (d) => { const h = Math.max(0, (new Date(d) - Date.now()) / 36e5); return h >= 48 ? `${Math.floor(h / 24)} días` : h >= 1 ? `${Math.floor(h)} h` : `${Math.ceil(h * 60)} min`; };
const ends = (p) => `Termina en ${until(p.ends)}`;
// Cada colección tiene su color, por orden de creación; el general se queda en morado
const HUES = [345, 32, 170, 108, 210, 55, 12];
const hueOf = (id) => colHue.get(id) ?? null;
const tint = (el, p) => el.style.setProperty("--k", p.id ? `hsl(${p.hue} 85% 64%)` : "#b45cff");
// Recompensa diaria y misiones: de aquí salen las coronas
const n1 = (n, a, b) => (n === 1 ? a : `${fmt(n)} ${b}`);
export const MISSION = { open: (n) => `Abre ${n1(n, "un sobre", "sobres")}`, open3: (n) => `Abre ${n1(n, "un sobre", "sobres")}`, play: (n) => `Juega ${n1(n, "una partida", "partidas")} en los juegos del día`, new: (n) => `Consigue ${n1(n, "una carta nueva", "cartas nuevas")}`, earn: (n) => `Gana ${fmt(n)} de polvo jugando`,
  "w:open": (n) => `Abre ${n1(n, "un sobre", "sobres")}`, "w:play": (n) => `Juega ${n1(n, "una partida", "partidas")}`, "w:new": (n) => `Consigue ${n1(n, "una carta nueva", "cartas nuevas")}`, "w:trade": (n) => (n === 1 ? "Completa un intercambio" : `Intercambia con ${n} jugadores distintos`), "w:daily": (n) => `Completa ${n1(n, "una misión diaria", "misiones diarias")}`, "w:group": () => "Alcanza el objetivo del grupo con tu aportación", "w:fight": (n) => `Gana ${n1(n, "un combate", "combates")}` };
export const missionRow = (m) => { const t = MISSION[m.key]?.(m.goal) || m.key; return `<div class="mission ${m.key[1] === ":" ? "wkm" : ""} ${m.claimed ? "ok" : ""}"><div><b>${t}</b><div class="bar" role="progressbar" aria-label="${t}" aria-valuenow="${m.have}" aria-valuemin="0" aria-valuemax="${m.goal}"><i style="width:${(100 * m.have) / m.goal}%"></i></div></div>${m.claimed ? icon("check", "gold") : m.have >= m.goal ? `<button class="btn" data-m="${m.key}" aria-label="Reclamar ${gift(m.kind, m.reward)}">+${m.reward} ${giftIcon(m.kind)}</button>` : `<span>${fmt(m.have)}/${fmt(m.goal)} <em title="${gift(m.kind, m.reward)}">+${m.reward} ${giftIcon(m.kind)}</em></span>`}</div>`; };
export const bindMissions = (paint) => $$("[data-m]").forEach((b) => (b.onclick = () => run(b, async () => { const m = [...me.missions, ...me.weekly].find((x) => x.key === b.dataset.m); await rpc("claim_mission", { p_key: m.key }).catch(async (e) => { await refresh().then(paint).catch(() => {}); throw e; }); await refresh(); sound.reveal(m.key[1] === ":" ? 4 : 2); paint(); toast(`+${gift(m.kind, m.reward)}`); })));
// Semanales: las que se pueden reclamar y las dos más avanzadas; el resto, plegado
let allWeek = false;
const weekList = () => { const ready = (m) => !m.claimed && m.have >= m.goal, open = me.weekly.filter((m) => !m.claimed && m.have < m.goal).sort((a, b) => b.have / b.goal - a.have / a.goal), l = allWeek ? me.weekly : [...me.weekly.filter(ready), ...open.slice(0, 2)], rest = me.weekly.length - (allWeek ? 0 : l.length);
  return `${l.map(missionRow).join("") || `<p class="hint">Todas completadas. Nuevas misiones el lunes.</p>`}${rest > 0 || allWeek ? `<button class="wkall" data-allweek aria-expanded="${allWeek}">${allWeek ? "Mostrar menos" : `Ver las ${me.weekly.length}`}${icon("next")}</button>` : ""}`; };
const dailyCard = () => {
  const d = me.daily, done = me.missions.filter((m) => m.claimed).length;
  return `<section class="daily"><div class="sec"><h2>Recompensa diaria</h2>${me.streak > 1 ? `<span>Racha: ${me.streak} días</span>` : ""}</div>
    <ol class="week">${d.rewards.map((n, i) => { const got = i + 1 < d.day || (i + 1 === d.day && !d.ready); return `<li class="${got ? "got" : ""} ${i + 1 === d.day && d.ready ? "now" : ""}" aria-label="Día ${i + 1}: ${n ? `${n} coronas` : "un sobre de colección"}${got ? ", reclamado" : ""}">${icon(got ? "check" : n ? "crown2" : "pack", got ? "gold" : "coin")}<b>${n || "Sobre"}</b></li>`; }).join("")}</ol>
    ${d.ready ? `<button class="btn big" data-daily>Reclamar ${d.rewards[d.day - 1] ? `${d.rewards[d.day - 1]} coronas` : "sobre de colección"}</button>` : `<p class="hint">Reclamada. Vuelve mañana para mantener tu racha.</p>`}
    <div class="sec"><h2>Misiones diarias</h2><span>${done} de ${me.missions.length}</span></div>
    ${me.missions.map(missionRow).join("")}
    <div class="wks"><div class="sec"><h2>Misiones semanales</h2><span>${me.weekly.filter((m) => m.claimed).length} de ${me.weekly.length}</span></div>${weekList()}</div></section>`;
};
function bindDaily(again) {
  const paint = () => { const y = scrollY; again(); loadPhotos(app); scrollTo(0, y); };
  $("[data-daily]")?.addEventListener("click", (e) => run(e.currentTarget, async () => { const r = await rpc("claim_daily"); await refresh(); sound.reveal(r.special ? 4 : 2); paint(); toast(r.special ? "¡Racha de 7 días! +1 sobre de colección" : `+${r.crowns} coronas`); }));
  $("[data-allweek]")?.addEventListener("click", () => { allWeek = !allWeek; paint(); });
  bindMissions(paint);
}
// Polvo para el general, coronas para los de colección y evento
function buy(btn, special) {
  const [price, have, left, coin] = special ? [me.special_price, me.crowns, me.special_left, "coronas"] : [me.pack_price, me.dust, me.buys_left, "de polvo"];
  if (left < 1) return toast(`Límite diario alcanzado: ${me.buy_limit} ${special ? "sobres de colección" : "sobres del Comando"}`, true);
  if (have < price) return import("./tienda.js").then((m) => m.short(me, special ? "crowns" : "dust", price - have));
  ask(special ? "¿Comprar un sobre de colección?" : "¿Comprar un sobre del Comando?", `Precio: ${fmt(price)} ${coin}. Saldo: ${fmt(have)}. Compras restantes hoy: ${left}.`, "Comprar")
    .then((yes) => yes && run(btn, async () => { await rpc("buy_pack", { p_special: special }); await refresh(); toast(special ? "+1 sobre de colección" : "+1 sobre del Comando"); route(); }));
}
const spare = (cards) => cards.reduce((n, c) => n + (c.owned ? (c.copies - 1) * rar(c.tier).dust_value * (c.market ? 5 : 1) : 0), 0);

// ── Piezas comunes ──
const pills = () => `<div class="pills"><a href="#/taller" class="pill" data-coin="dust" aria-label="${fmt(me.dust)} de polvo">${icon("dust", "gem")}<b>${fmt(me.dust)}</b></a><a href="#/misiones" class="pill" data-coin="crowns" aria-label="${fmt(me.crowns)} coronas">${icon("crown2", "coin")}<b>${fmt(me.crowns)}</b></a><a href="#/tienda/adornos" class="pill" data-coin="bits" aria-label="${fmt(me.bits)} bits">${icon("bit", "bitc")}<b>${fmt(me.bits)}</b></a></div>`;
// Las cinco secciones del menú. Dentro de Álbum y Grupo hay pestañas.
const SECTION = {
  "Mis cartas": ["Álbum", "mias"], "Colección": ["Álbum", "coleccion"], "Taller": ["Álbum", "taller"], "Reliquias": ["Álbum", "reliquias"], "Muro": ["Grupo", "muro"], "Grupo": ["Grupo", "grupo"], "Intercambiar": ["Grupo", "intercambiar"],
  "Abrir sobre": ["Sobres"], "Perfil": ["Perfil"], "Tienda": ["Tienda"],
};
const TABS = { "Álbum": [["mias", "Mis cartas"], ["coleccion", "Colecciones"], ["reliquias", "Reliquias"], ["taller", "Taller"]], "Grupo": [["muro", "Muro"], ["grupo", "Jugadores"], ["intercambiar", "Intercambio"]] };
const badge = (r) => (r === "intercambiar" ? me.trades_in + me.trades_news : r === "muro" ? me.feed_new : r === "coleccion" && fresh() ? "Estreno" : r === "mias" ? me.new_cards : 0), fresh = () => me.collections.some((k) => k.fresh);
const head = (title, back) => {
  const [name, tab] = (!back && SECTION[title]) || [];
  if (!name) return `<header class="top"><a class="ib" href="${back || "#/"}" aria-label="Volver">${icon("back")}</a><h1>${esc(title)}</h1><span class="ib"></span></header>`;
  return `<header class="root"><h1>${name}</h1>${pills()}</header>${TABS[name] ? `<nav class="seg" aria-label="${name}">${TABS[name].map(([r, l]) => `<a href="#/${r}" ${r === tab ? 'aria-current="page"' : ""}>${l}${badge(r) && r !== tab ? `<em class="${r === "coleccion" ? "red" : ""}">${typeof badge(r) === "string" ? badge(r) : Math.min(99, badge(r))}</em>` : ""}</a>`).join("")}</nav>` : ""}`;
};

const PLACE = { coches: "", chapas: "", torreverso: "", taller: "mias", reliquias: "mias", combates: "", tatami: "", ztarders: "", pisa: "", musica: "", pase: "", coleccion: "mias", version: "", vestuario: "", misiones: "", perfil: "", grupo: "muro", intercambiar: "muro", proponer: "muro", panel: "", logros: "", nivel: "", sugerencias: "", aviso: "", evento: "", juegos: "", novedades: "" };
function drawNav(route) {
  const here = PLACE[route] ?? route, news = me.trades_in + me.trades_news + me.feed_new, prize = me.daily.ready || claims() || me.pass?.ready || me.ach_ready || me.news_new || me.events?.some((e) => e.ready);
  const items = [["", "home", "Inicio"], ["mias", "cards", "Álbum"], ["sobre", "pack", "Abrir sobre"], [me.trades_in + me.trades_news ? "intercambiar" : "muro", "people", "Grupo"], ["tienda", "shop", "Tienda"]];
  nav.innerHTML = items.map(([r, i, l]) => `<a href="#/${r}" class="${r === "sobre" ? "mid" : ""}" ${(PLACE[r] ?? r) === here ? 'aria-current="page"' : ""} ${r === "sobre" ? `aria-label="${l}"` : ""}>${icon(i)}${r === "sobre" ? (packsLeft() + relicLeft() ? `<em>${packsLeft() + relicLeft()}</em>` : "") : `<span>${l}</span>${l === "Grupo" && news ? `<em class="dot">${Math.min(99, news)}</em>` : l === "Álbum" && fresh() ? `<em class="dot red">Estreno</em>` : l === "Álbum" && me.new_cards ? `<em class="dot">${Math.min(99, me.new_cards)}</em>` : l === "Tienda" && (me.orders_new || me.gift) ? `<em class="dot">${me.orders_new || "!"}</em>` : l === "Inicio" && prize ? `<em class="dot">!</em>` : ""}`}</a>`).join("");
}

// ── Entrar ──
function auth(token) {
  nav.hidden = true;
  app.className = "auth";
  app.innerHTML = `${logo("h1")}<form class="box">
    <h2>${token ? "Únete al Comando" : "Entra"}</h2>
    <label>Nombre<input name="name" autocomplete="username" autocapitalize="words" maxlength="20" required></label>
    <label>Contraseña<input name="pass" type="password" autocomplete="${token ? "new-password" : "current-password"}" minlength="${token ? 8 : 1}" maxlength="72" required></label>
    ${token ? `<p class="hint">Mínimo 8 caracteres. Guárdala: la necesitarás al instalar la app.</p>` : ""}
    <button class="btn big">${token ? "Crear mi cuenta" : "Entrar"}</button></form>
    <p class="hint">${token ? `¿Ya tienes cuenta? <a href="#/">Entra aquí</a>` : "Solo se entra con invitación. Si has olvidado la contraseña, el administrador puede darte una nueva."}</p>`;
  $("form").onsubmit = (e) => {
    e.preventDefault();
    const f = e.target;
    run($("button", f), async () => {
      token ? await join(token, f.name.value, f.pass.value) : await login(f.name.value, f.pass.value);
      await refresh();
      if (token) history.replaceState(null, "", "#/");
      route();
    });
  };
}

// ── Inicio ──
// Iconos a los lados: lo que se puede recoger, con su aviso
const claims = () => me.missions.concat(me.weekly).filter((m) => !m.claimed && m.have >= m.goal).length;
function sides() {
  const b = (href, i, l, n, x = "") => `<a class="sb ${n ? "hot" : ""}" href="${href}" ${x}><i>${icon(i)}</i><span>${l}</span>${n ? `<em>${typeof n === "number" ? Math.min(99, n) : "!"}</em>` : ""}</a>`, R = me.relic, ev = (me.events || [])[0], n = claims();
  return [[b("#/misiones", "scroll", "Misiones", me.daily.ready ? "!" : n), b("#/logros", "trophy", "Logros", me.ach_ready), b("#/nivel", "crown2", "Nivel", me.level.ready)].join(""),
    [me.pass && b("#/pase", "ticket", "Pase", me.pass.ready), ev && b(`#/evento/${ev.id}`, "wheel", "Ruleta", ev.ready && "!"), R.open ? b("#/reliquias", "relic", "Reliquias", R.chests + R.packs + R.mix) : b("#/novedades", "news", "Novedades", me.news_new)].filter(Boolean).join("")];
}
// Tu carta en el centro: la primera de tu vitrina o, si no hay, la mejor que tengas
const fav = { html: "", id: null };
async function favorite() {
  const own = (await rpc("album")).filter((c) => c.owned && c.tier !== 8), c = me.showcase.map((id) => own.find((x) => x.id === id)).find(Boolean) || own.sort((a, b) => b.tier - a.tier || !!b.market - !!a.market || a.number - b.number)[0], el = $("[data-fav]"); if (!el) return;
  fav.html = c ? `<button class="stg-card t${c.tier}" aria-label="Ver ${esc(c.name)}">${cardHTML({ ...c, fresh: false }, { full: true })}</button><p>${esc(c.name)}</p>` : `<a class="stg-card none" href="#/sobre">${packArt(me.general_cover, "Sobre del Comando")}</a>`;
  el.innerHTML = fav.html; loadPhotos(el); $$("img[data-photo]", el).forEach((i) => setPhoto(i).catch(() => {})); const b = $("button", el); if (b) b.onclick = () => detail(c);
}
// Lo siguiente que hacer, por orden: solo se enseña una cosa y el resto queda plegado. «side» ya tiene su botón arriba
let unfolded = false;
function todo() {
  const n = claims(), w = me.wants || {}, R = me.relic, d = me.daily, ev = (me.events || [])[0], relics = R.chests + R.packs + R.mix, few = (k, one, many) => (k === 1 ? one : many.replace("#", fmt(k))), admin = me.role === "admin";
  return [
    ...(me.alerts || []).map((a) => [1, `#/aviso/${a.id}`, KINDS[a.kind].icon, esc(a.title), "Aviso para el grupo", "Ver"]),
    [me.orders_in, "#/panel/pedidos", "shop", few(me.orders_in, "Un pedido por entregar", "# pedidos por entregar"), "Confírmalo cuando te hayan pagado", "Ver"],
    [me.trades_in, "#/intercambiar", "swap", few(me.trades_in, "Te proponen un cambio", "Te proponen # cambios"), "Mira qué te ofrecen", "Ver"],
    [d.ready, "", "crown2", "Tu premio de hoy", `${d.rewards[d.day - 1] ? `${d.rewards[d.day - 1]} coronas` : "Un sobre de colección"}${me.streak > 1 ? `. Racha de ${me.streak} días` : ""}`, "Reclamar", 0, "data-daily"],
    [n, "#/misiones", "scroll", few(n, "Misión completada", "# misiones completadas"), "Recoge tu recompensa", "Recoger", 1],
    [me.pass?.ready, "#/pase", "ticket", few(me.pass?.ready, "Premio del pase", "# premios del pase"), "Listo para recoger", "Recoger", 1],
    [w.in, "#/intercambiar", "swap", few(w.in, "Un amigo busca una repetida tuya", "Buscan # de tus repetidas"), "Cámbiala por una que te falte", "Ver"],
    [w.out, "#/intercambiar", "eye", few(w.out, "Alguien tiene una que buscas", "Hay # de las que buscas"), "La tiene repetida: pídesela", "Ver"],
    [ev?.ready, `#/evento/${ev?.id}`, "wheel", "Tienes una tirada", "La ruleta te espera", "Tirar", 1],
    [me.tatami?.on && me.tatami.exam, "#/tatami", "swords", "Tienes un examen pendiente", "Vence al examinador y sube de cinturón", "Ir"],
    [me.tatami?.on && me.tatami.ready > 0, "#/tatami", "swords", "Premio de cinturón", "Te lo has ganado en El Tatami", "Recoger"],
    [me.level.ready, "#/nivel", "crown2", few(me.level.ready, "Premio de nivel", "# premios de nivel"), "Por subir de nivel", "Recoger", 1],
    [me.ach_ready, "#/logros", "trophy", few(me.ach_ready, "Logro conseguido", "# logros conseguidos"), "Recoge tu recompensa", "Recoger", 1],
    [me.mid_ready.length, "#/coleccion", "book", few(me.mid_ready.length, "Premio de colección", "# premios de colección"), "Por avanzar en tu álbum", "Recoger", 0, "data-mid"],
    [relics, "#/reliquias", "relic", few(relics, "Un sobre o cofre de reliquias", "# sobres y cofres de reliquias"), "Sin abrir", "Abrir", 1],
    [me.gift, "#/tienda", "gift", "Regalo de la tienda", "Uno gratis al día", "Recoger"],
    [me.trades_news, "#/intercambiar", "swap", "Han respondido a tu cambio", "Mira qué ha pasado", "Ver"],
    [me.orders_new, "#/tienda", "shop", "Tu pedido se ha actualizado", "", "Ver"],
    [me.photos_new, "#/proponer", "camera", few(me.photos_new, "Han revisado una foto tuya", "Han revisado # fotos tuyas"), "", "Ver"],
    [me.group.prize, "#/misiones", "target", "Objetivo del grupo completado", me.group.prize ? `+${gift("pack", me.group.prize)}` : "", "Ver"],
    [admin && me.suggestions_in, "#/panel/fotos", "camera", few(me.suggestions_in, "Una foto propuesta por revisar", "# fotos propuestas por revisar"), "", "Revisar"],
    [me.wishes_in, "#/sugerencias", "bulb", few(me.wishes_in, "Una sugerencia nueva", "# sugerencias nuevas"), "En el buzón", "Ver"],
    [me.bdays?.length, "#/muro", "cake", `Hoy es el cumple de ${esc(new Intl.ListFormat("es").format(me.bdays || []))}`, "Felicítale", "Ver"],
    [me.news_new, "#/novedades", "news", few(me.news_new, "Una novedad", "# novedades"), "", "Ver"],
  ].filter((x) => x[0]).map(([, href, ic, title, sub, go, side, attr = ""]) => ({ href, ic, title, sub, go, side, attr }));
}
function home() {
  const { lv, pct } = level(), k = packs()[0], n = packsLeft(), row = (href, i, txt, x = "") => `<a href="${href}" ${x}>${icon(i)}<span>${txt}</span>${icon("next")}</a>`, all = todo(), one = all[0] || { href: "#/juegos", ic: "play", title: "Lo tienes todo al día", sub: "Juega una partida y gana polvo", go: "Jugar", attr: "" }, rest = all.slice(1).filter((x) => !x.side), tag = one.href ? "a" : "div";
  app.innerHTML = `<header class="who"><a href="#/perfil" aria-label="Tu perfil">${ava(me.display_name, "md")}</a><a class="nm" href="#/nivel"><b class="${nameCls()}">${esc(me.display_name)}${beltTag(me.display_name)}</b><span>Nivel ${lv}</span><div class="bar" role="progressbar" aria-label="Progreso de nivel" aria-valuenow="${pct}" aria-valuemin="0" aria-valuemax="100"><i style="width:${pct}%"></i></div></a>${pills()}</header>
  <section class="lobby"><div class="stg-bg" aria-hidden="true"><i></i></div><h1 class="brand" aria-label="Comando Nigeria TCG">${crown()}<span>COMANDO <b>NIGERIA</b></span></h1>
    <nav class="sbar" aria-label="Premios">${sides()[0]}</nav><div class="stg-mid" data-fav>${fav.html || ""}</div><nav class="sbar" aria-label="Más">${sides()[1]}</nav>
    <a class="playbig ${n ? "" : "off"}" href="#/sobre"><span class="pk">${packArt(k.cover, k.name)}</span><span><b>${n ? "Abrir sobre" : "Conseguir sobres"}</b><small>${me.free_ready ? "Tienes uno gratis" : n ? `${n === 1 ? "1 disponible" : `${n} disponibles`}` : `Gratis en <span data-time>${timeLeft()}</span>`}</small></span></a>${me.tatami?.on ? `<a class="playbig fight" href="#/tatami"><span class="pk">${beltSVG(me.tatami.belt)}</span><span><b>Combatir</b><small>El Tatami</small></span></a>` : ""}</section>
  ${me.surprise ? `<div data-g28></div>` : ""}
  <section class="nextup"><${tag} class="nx" ${one.href ? `href="${one.href}" ${one.attr}` : ""}><i>${icon(one.ic)}</i><div><b>${one.title}</b>${one.sub ? `<p>${one.sub}</p>` : ""}</div>${one.href ? `<span class="btn">${one.go}</span>` : `<button class="btn" ${one.attr}>${one.go}</button>`}</${tag}>
    ${rest.length ? `<button class="nxall" data-more aria-expanded="${unfolded}">${unfolded ? "Mostrar menos" : rest.length === 1 ? "Ver 1 aviso más" : `Ver ${rest.length} avisos más`}${icon("next")}</button><div class="notes" ${unfolded ? "" : "hidden"}>${rest.map((x) => row(x.href || "#/misiones", x.ic, x.title, x.attr === "data-mid" ? x.attr : "")).join("")}</div>` : ""}</section>
  <section class="play1"><div class="sec"><h2>Jugar</h2><a class="link" href="#/juegos">Ver todos</a></div><div class="posters">${me.tatami && !me.tatami.on ? `<a class="poster" href="#/tatami" data-po="tatami"><b>El Tatami<small>En pruebas</small></b></a>` : ""}<a class="poster day" href="#/juegos/hoy" data-po="dia"><b>Juegos del día</b></a>${me.tatami?.on ? "" : `<a class="poster" href="#/combates">${duelArt()}<b>Combates</b></a>`}<a class="poster" href="#/coches" data-po="coches"><b>Carreras de noche</b></a><a class="poster" href="#/chapas" data-po="chapas"><b>Fútbol Chapa</b></a><a class="poster" href="#/ztarders" data-po="ztarders"><b>Ztarders</b></a><a class="poster" href="#/torreverso" data-po="defensa"><b>Torreverso</b></a><a class="poster" href="#/juegos/fusion" data-po="fusion"><b>Fusión</b></a><a class="poster" href="#/juegos/asedio" data-po="asedio"><b>Asedio</b></a><a class="poster" href="#/pisa" data-po="pisa"><b>Pisa Alpargatas</b></a></div></section>
  ${(me.events || []).slice(1).map(eventCard).join("")}
  <div class="notes plain">${row("#/musica", "music", "Mi música")}${me.news_new ? "" : row("#/novedades", "news", "Novedades")}${me.role === "admin" ? row("#/panel", "shield", "Panel de administrador") : ""}</div>`;
  $("[data-mid]")?.addEventListener("click", () => { albumCol = me.mid_ready[0]; albumKeep = true; });
  $("[data-more]")?.addEventListener("click", () => { unfolded = !unfolded; const y = scrollY; home(); loadPhotos(app); scrollTo(0, y); });
  favorite().catch(() => {}); bindDaily(home); drawNav(""); flow(me);
  if (me.surprise) import("./regalo.js").then((g) => { const h = $("[data-g28]"); if (!h) return; g.setCover(me.general_cover); h.innerHTML = g.giftBanner(); loadPhotos(h); if (!h.firstElementChild) return h.remove(); $("[data-gift28]", h).onclick = () => g.play(me.surprise, () => home()); }).catch(() => {});
  offerPush();
  import("./arcade.js").then((m) => m.homeCard()).catch(() => {});
}

// Invita una sola vez a activar los avisos, cuando de verdad pueden funcionar
async function offerPush() {
  let no; try { no = localStorage.getItem("noPush"); } catch {}
  if (no || !me.vapid || !canPush() || Notification.permission !== "default" || (isIOS() && !isApp())) return;
  $(".play1").insertAdjacentHTML("beforebegin", `<div class="offer">${icon("bell")}<div><h3>Activa las notificaciones</h3><p>Recibe avisos de sobres, duelos e intercambios.</p><div class="row"><button class="btn line" data-no>Ahora no</button><button class="btn" data-yes>Activar</button></div></div></div>`);
  const bye = () => { try { localStorage.setItem("noPush", "1"); } catch {} $(".offer")?.remove(); };
  $(".offer [data-no]").onclick = bye;
  $(".offer [data-yes]").onclick = (e) => run(e.target, async () => { const ok = await enablePush(me.vapid); bye(); toast(ok ? "Avisos activados" : "No has dado permiso para los avisos", !ok); });
}

function codeSheet() {
  const s = sheet(`<h2>Canjear código</h2><form><label>Código<input name="code" autocapitalize="characters" autocomplete="off" maxlength="20" required></label><button class="btn big">Canjear</button></form>`);
  $("input", s).focus();
  $("form", s).onsubmit = (e) => {
    e.preventDefault();
    run($("form button", s), async () => {
      const r = await rpc("redeem_code", { p_code: e.target.code.value });
      await refresh(); s.close(); route();
      toast(`Recompensa: ${[r.packs && `${r.packs} ${r.packs === 1 ? "sobre general" : "sobres generales"}`, r.special && `${r.special} ${r.special === 1 ? "sobre" : "sobres"} de colección`, r.crowns && `${fmt(r.crowns)} coronas`, r.dust && `${fmt(r.dust)} de polvo`, r.lucky && "una legendaria asegurada en tu próximo sobre"].filter(Boolean).join(", ")}`);
    });
  };
}

// ── Abrir sobre ──
function packScreen(from = 0) {
  const all = [goldPack(), ...relicPacks(), ...packs().filter((p, i, a) => p.cards || a.every((x) => !x.cards))], k = all.find((p) => p.id === picked) || (me.gold > 0 && all[0]) || all.find((p) => !p.id) || all[0], at = all.indexOf(k);
  if (!k.cards) {
    app.innerHTML = `${head("Abrir sobre")}<div class="empty">${crown()}<h2>Aún no hay cartas</h2><p>${me.role === "admin" ? "Sube y publica las primeras fotos para que se puedan abrir sobres." : "El administrador todavía no ha publicado fotos. Tu sobre gratis sigue esperándote."}</p>${me.role === "admin" ? `<a class="btn" href="#/panel">Subir fotos</a>` : ""}</div>`;
    return;
  }
  const n = k.ready, free = k.free, left = me.pity_max - me.pity, artOf = (o) => (o.relic ? boxArt(o.relic, o.cover) : packArt(o.cover, o.name, o.hue)), hopOn = () => $$(".peek").forEach((b) => { tint(b, all[at + +b.dataset.go]); b.onclick = () => { picked = all[at + +b.dataset.go].id; packScreen(+b.dataset.go); $(".packname h2").focus({ preventScroll: true }); }; }), slideIn = () => { if (from && !matchMedia("(prefers-reduced-motion: reduce)").matches) $(".packhost").animate([{ transform: `translateX(${from * 62}%) scale(.62)`, opacity: 0.4 }, { transform: "none", opacity: 1 }], { duration: 380, easing: "cubic-bezier(.2,.8,.3,1)" }); };
  app.classList.add("packing");
  const peeks = () => [-1, 1].map((d) => { const o = all[at + d]; return o ? `<button class="peek ${d < 0 ? "l" : "r"}" data-go="${d}" aria-label="Ver ${esc(o.name)}">${artOf(o)}${icon("next")}</button>` : ""; }).join("");
  if (k.relic) {
    app.innerHTML = `${head("Abrir sobre")}
      <div class="packname"><h2 tabindex="-1">${esc(k.name)}</h2><p>${k.txt}</p></div>
      <div class="shelf">${peeks()}<div class="packhost"><div class="pack ${n ? "" : "spent"}"><div class="glow"></div><div class="lay">${boxArt(k.relic, k.cover)}</div><i class="shine"></i></div></div></div>
      <p class="tip">${n ? "Toca para abrir" : "Consíguelo con coronas"}</p>
      <button class="btn big" data-open ${n ? "" : "disabled"}>${icon("relic")} ${n ? `Abrir sobre (${k.left})` : "Sin sobres"}</button>
      <div class="row">${k.relic === "mix" && me.relic.open < 2 ? "" : `<button class="btn line" data-buy>${icon("crown2", "coin")} Comprar (${fmt(k.price)})</button>`}<a class="btn line" href="#/reliquias">${icon("relic")} Mis reliquias</a></div>
      <p class="hint mid">Con los fragmentos se forjan las cartas Magistrales.</p>`;
    tint(app, k); hopOn(); loadPhotos($(".shelf")); slideIn();
    const rel = import("./reliquias.js"), open = () => rel.then((m) => m.openPack(k.relic, me, { refresh, route }, $("[data-open]")));
    $("[data-open]").onclick = open; if (n) $(".packhost .pack").onclick = open;
    if ($("[data-buy]")) $("[data-buy]").onclick = (e) => { const b = e.currentTarget; rel.then((m) => m.buyRelic(me, k.relic, b, async () => { await refresh(); route(); }, { refresh, route })); };
    return;
  }
  if (k.gold) {
    app.innerHTML = `${head("Abrir sobre")}<div class="packname"><h2 tabindex="-1">Sobre dorado</h2><p>5 cartas de cualquier colección</p></div>
      <div class="shelf gold">${peeks()}<div class="packhost"></div></div><p class="tip">${n ? "Desliza para abrir" : "En la tienda y en el Pase Premium"}</p>
      ${n ? `<button class="btn big" data-open>${icon("pack")} Abrir sobre (${k.left})</button>` : `<a class="btn big" href="#/tienda/ofertas">Conseguir en la tienda</a>`}${GOLD_IN}<button class="link center" data-odds>Ver probabilidades</button>`;
    tint(app, k); hopOn(); loadPhotos($(".shelf")); const pack = mountPack($(".packhost"), k, { ready: n, rarities: me.rarities, onOpened: async () => { await run(null, refresh); if (!me.gold) picked = undefined; route(); } }); slideIn();
    $("[data-open]")?.addEventListener("click", () => pack.open()); $("[data-odds]").onclick = goldOdds; return;
  }
  app.innerHTML = `${head("Abrir sobre")}
    <div class="packname"><h2 tabindex="-1">${esc(k.name)}</h2>${k.ends ? `<em class="ends">${ends(k)}</em>` : ""}<p>${`${k.id ? me.col_cards : me.pack_cards} cartas ${k.id ? "de esta colección" : "de cualquier colección"}`}</p></div>
    <div class="shelf">${peeks()}<div class="packhost"></div></div>
    <p class="tip">${n ? "Desliza para abrir" : k.id ? (k.open ? "Consíguelo con coronas" : "Fuera de rotación") : `Sobre gratis cada ${hours()}`}</p>
    <button class="btn big" data-open ${n ? "" : "disabled"}>${icon("pack")} ${free ? "Abrir gratis" : n ? `Abrir sobre (${k.left})` : k.id ? "Sin sobres" : `<span>Gratis en <span data-time>${timeLeft()}</span></span>`}</button>
    ${k.held ? `<p class="hint mid">${k.open ? `${k.held} ${k.held === 1 ? "es" : "son"} de tus cajas: ${k.held === 1 ? "vale" : "valen"} aunque el sobre rote` : "Sobre reservado: no caduca"}</p>` : ""}<div class="row">${k.id && !k.open ? "" : `<button class="btn line" data-buy>${icon(k.id ? "crown2" : "dust", k.id ? "coin" : "gem")} Comprar (${fmt(k.id ? me.special_price : me.pack_price)})</button>`}<button class="btn line" data-code>${icon("ticket")} Canjear código</button></div>
    ${n && !k.id ? `<p class="hint mid">${free ? `Uno gratis cada ${hours()}` : `Otro gratis en <span data-time>${timeLeft()}</span>`}</p>` : ""}
    ${k.id ? `<section class="inside" hidden></section>` : ""}
    <button class="link center" data-odds>Ver probabilidades</button>`;
  tint(app, k);
  hopOn();
  loadPhotos($(".shelf"));
  const pack = mountPack($(".packhost"), { ...k, wait: () => timeLeft() }, { ready: n, rarities: me.rarities, onOpened: async () => { await run(null, refresh); route(); } });
  slideIn();
  if (k.id) inside($(".inside"), k).catch(() => {});
  $("[data-open]").onclick = () => pack.open();
  if ($("[data-buy]")) $("[data-buy]").onclick = (e) => buy(e.currentTarget, !!k.id);
  $("[data-code]").onclick = codeSheet;
  $("[data-odds]").onclick = () => sheet(`<h2>Probabilidades por carta</h2><table class="odds">${me.rarities.filter((r) => +r.weight).map((r) => `<tr><td class="rar t${r.tier}">${esc(r.name)}</td><td>${Number(r.weight).toLocaleString("es-ES")} %</td></tr>`).join("")}</table>${!k.id ? `<p>El ${Number(me.base_pct).toLocaleString("es-ES")} % de las cartas de este sobre son de El Comando, si hay de la rareza que toca.</p>` : ""}${me.market_pct > 0 ? `<p>Además, cada carta tiene un ${Number(me.market_pct).toLocaleString("es-ES")} % de salir en su versión del Mercado Negro.</p>` : ""}<p>${left > 0 ? `Legendaria o superior garantizada en ${left} ${left === 1 ? "sobre" : "sobres"} como máximo.` : "Legendaria o superior garantizada en tu próximo sobre."}</p><p class="hint">Si en la colección no hay cartas de la rareza que toca, sale una de la más cercana.</p>`);
}

// Lo que trae el dorado, con sus probabilidades de verdad
export const goldOdds = () => sheet(`<h2>Qué trae el sobre dorado</h2><h3>3 cartas nuevas y 1 al azar</h3><p class="hint">Cada una sigue las probabilidades de siempre. Las 3 primeras son siempre cartas que no tienes: si de esa rareza ya las tienes todas, sale la más cercana.</p><table class="odds">${me.rarities.filter((r) => +r.weight).map((r) => `<tr><td class="rar t${r.tier}">${esc(r.name)}</td><td>${Number(r.weight).toLocaleString("es-ES")} %</td></tr>`).join("")}</table><h3>1 épica o mejor</h3><table class="odds"><tr><td class="rar t4">Épica</td><td>95 %</td></tr><tr><td class="rar t5">Legendaria</td><td>5 %</td></tr></table><p class="hint">Si puede ser, una que te falte. Si ya no te quedan cartas nuevas, cada una que no pueda salir se cambia por 40 coronas.</p>`);

// Qué puede tocar en un sobre de colección: las tuyas a la vista y las que faltan en silueta
async function inside(el, k) {
  const list = (await rpc("album")).filter((c) => c.collection_id === k.id && !c.market).sort((a, b) => b.tier - a.tier || a.number - b.number), got = list.filter((c) => c.owned).length;
  if (!list.length || !el.isConnected) return;
  el.innerHTML = `<div class="sec"><h2>Contenido del sobre</h2><a class="link" href="#/coleccion">Ver álbum</a></div><div class="prog"><span>Colección: <b>${got}</b> de ${list.length}</span><div class="bar"><i style="width:${(100 * got) / list.length}%"></i></div></div>
    <div class="strip" tabindex="0" role="list" aria-label="Cartas de ${esc(k.name)}">${list.map((c) => `<div role="listitem" aria-label="${c.owned ? esc(c.name) : "Te falta"}, ${esc(rar(c.tier).name)}">${cardHTML(c)}</div>`).join("")}</div>`;
  $("a", el).onclick = () => { albumCol = k.id; albumKeep = true; filter = 0; };
  el.hidden = false; loadPhotos(el);
}

// ── Álbum ──
let albumKeep = false, album = [], filter = 0, albumCol = null, page = {}, asList = false;
try { asList = localStorage.getItem("lista") === "1"; } catch {}
async function albumScreen() {
  app.innerHTML = `${head("Colección")}<div class="load"></div>`;
  album = (await rpc("album")).sort((a, b) => (a.no || "z").localeCompare(b.no || "z") || a.number - b.number);
  // Cartas sueltas (la ruleta, o una colección de una sola carta): se guardan en El Comando
  const base = me.collections.find((k) => k.base), many = (k) => album.filter((x) => x.collection_id === k.id && !x.market).length, loose = new Set(base && many(base) ? me.collections.filter((k) => !k.base && !k.secret && many(k) && (k.wheel || many(k) === 1)).map((k) => k.id) : []);
  album.forEach((c) => (c.loose = loose.has(c.collection_id))); if (loose.has(albumCol)) albumCol = base.id;
  const cols = me.collections.filter((c) => !loose.has(c.id) && album.some((x) => x.collection_id === c.id));
  if (!cols.some((c) => c.id === albumCol)) albumCol = (cols.find((k) => k.fresh) || (me.collections.some((k) => loose.has(k.id) && k.fresh) && base) || cols[0])?.id; albumKeep = false;
  const open = (id) => { const c = album.find((x) => x.id === id); c.owned ? detail(c) : craftSheet(c); };
  const col0 = () => albumCol === base?.id;
  const paint = () => {
    const all = album.filter((c) => c.collection_id === albumCol && !c.market), extra = col0() ? album.filter((c) => c.loose && !c.market) : [], dark = album.filter((c) => (c.collection_id === albumCol || (col0() && c.loose)) && c.market), col = cols.find((c) => c.id === albumCol);
    const got = all.filter((c) => c.owned).length, bn = dark.filter((c) => c.owned).length;
    app.innerHTML = `${head("Colección")}${!all.length ? `<div class="empty">${crown()}<h2>El álbum está vacío</h2><p>Las cartas aparecerán aquí cuando se publiquen.</p></div>` : `
      ${cols.length > 1 ? `<div class="colpick"><button class="ib" data-step="-1" aria-label="Colección anterior">${icon("back")}</button><label><span class="vh">Colección</span><select data-c>${cols.map((c) => { const mine = album.filter((x) => x.collection_id === c.id && !x.market); return `<option value="${c.id}" ${c.id === albumCol ? "selected" : ""}>${c.fresh ? "Estreno: " : ""}${esc(c.name)} (${mine.filter((x) => x.owned).length}/${mine.length})</option>`; }).join("")}</select></label><button class="ib" data-step="1" aria-label="Colección siguiente">${icon("next")}</button></div>` : ""}
      <div class="prog"><div class="ptop"><span><b>${got}</b> de ${all.length}${extra.some((c) => c.owned) ? ` y ${extra.filter((c) => c.owned).length} ${extra.filter((c) => c.owned).length === 1 ? "suelta" : "sueltas"}` : ""}</span>${dark.length ? `<button class="mnbtn" data-mn>Mercado Negro <b>${bn}</b> de ${dark.length}</button>` : ""}<button class="ib" data-view aria-label="${asList ? "Ver como archivador" : "Ver como lista"}">${icon(asList ? "book" : "list")}</button></div><div class="bar"><i style="width:${(100 * got) / all.length}%"></i></div>${midRow(all)}</div>
      ${asList ? listView([...all, ...extra], dark) : `<div class="bhost"></div>`}`}`;
    if (!all.length) return;
    loadPhotos(app);
    const book = asList ? null : binder($(".bhost"), { col, hue: colHue.get(col.id), cards: [...all, ...extra], market: dark, start: page[albumCol] ?? 0, onOpen: open, onPage: (i) => (page[albumCol] = i) });
    $("[data-mids]")?.addEventListener("click", (e) => run(e.currentTarget, async () => { const g = await rpc("claim_mids", { p_col: null }); await refresh(); sound.reveal(4); toast(`+${[g.bits && gift("bits", g.bits), g.pack && gift("pack", g.pack)].filter(Boolean).join(" y ")}`); paint(); }));
    $("[data-mn]")?.addEventListener("click", () => { if (book) return book.go(book.market); filter = 9; paint(); });
    $("[data-view]").onclick = () => { asList = !asList; filter = 0; try { localStorage.setItem("lista", asList ? "1" : "0"); } catch {} paint(); };
    $$("[data-f]").forEach((b) => (b.onclick = () => { filter = +b.dataset.f; paint(); }));
    const go = (id) => { albumCol = id; filter = 0; paint(); };
    if ($("[data-c]")) $("[data-c]").onchange = (e) => go(e.target.value);
    $$("[data-step]").forEach((b) => (b.onclick = () => go(cols[(cols.findIndex((c) => c.id === albumCol) + +b.dataset.step + cols.length) % cols.length].id)));
    $$(".grid [data-id]").forEach((b) => (b.onclick = () => open(b.dataset.id)));
    me.collections.filter((x) => x.fresh && (x.id === albumCol || (col0() && loose.has(x.id)))).forEach((k) => { k.fresh = 0; drawNav(shownName); rpc("see_collection", { p_id: k.id }).catch(() => {}); });   // ya la ha mirado: fuera el aviso rojo
  };
  paint();
}
// Premios al 25, 50, 75 y 100 % de una colección (las de 8 cartas o más; las secretas no cuentan)
function midRow(all) {
  const base = all.filter((c) => c.tier < 7), have = base.filter((c) => c.owned).length, done = me.mids[albumCol] || [], n = me.mid_ready.length; if (base.length < 8) return "";
  return `<ol class="mids">${[[25, "bits", 10], [50, "bits", 20], [75, "pack", 1], [100, "special", 3]].map(([p, k, q]) => { const hit = have * 100 >= base.length * p, got = done.includes(p) || (p === 100 && hit); return `<li class="${got ? "ok" : hit ? "hit" : ""}" aria-label="${p} %: ${gift(k, q)}${got ? ", recogido" : ""}"><b>${p} %</b><span>${got ? icon("check", "gold") : `+${q} ${giftIcon(k)}`}</span></li>`; }).join("")}</ol>${n ? `<button class="btn" data-mids>${me.mid_ready.includes(albumCol) && n === 1 ? "Reclamar premio" : `Reclamar los ${n} premios de tus colecciones`}</button>` : ""}`;
}
function listView(all, dark) {
  const list = filter === 9 ? dark : all.filter((c) => !filter || c.tier === filter);
  return `<div class="chips" role="group" aria-label="Rareza"><button data-f="0" aria-pressed="${!filter}">Todas</button>${me.rarities.filter((r) => all.some((c) => c.tier === r.tier)).map((r) => `<button data-f="${r.tier}" class="t${r.tier}" aria-pressed="${filter === r.tier}">${esc(r.name)}</button>`).join("")}${dark.length ? `<button data-f="9" aria-pressed="${filter === 9}">Mercado Negro</button>` : ""}</div>
      <div class="grid">${list.map((c) => `<button class="cell" data-id="${c.id}" aria-label="${c.owned ? esc(c.name) : c.loose ? "Te falta una carta suelta" : `Te falta la número ${c.no || c.number}`}, ${esc(rar(c.tier).name)}">${cardHTML(c)}${c.copies > 1 ? `<em class="x2">×${c.copies}</em>` : ""}${tags(c)}<span>${c.owned ? esc(c.name) : c.loose ? "Suelta" : `N.º ${c.no || c.number}`}</span></button>`).join("")}</div>`;
}

// «Nuevo» se va al abrir esa carta, y solo esa
function opened(c) { if (!c.fresh) return; c.fresh = false; if (c.tier !== 8) me.new_cards = Math.max(0, me.new_cards - 1); $$(`[data-id="${c.id}"] .nw`).forEach((x) => x.remove()); counts(); rpc("see_card", { p_card: c.id }).catch(() => {}); }
const counts = () => { const t = $('.seg [href="#/mias"] em'), b = $("[data-seen]"); if (t) me.new_cards ? (t.textContent = Math.min(99, me.new_cards)) : t.remove(); if (b && !me.new_cards) b.remove(); drawNav(shownName); };
async function detail(c) { opened(c); (await import("./inspect.js")).inspect(c, me, { spare: spare([c]), done: async () => { await refresh(); route(); } }); }

// ── Mis cartas: todo lo que tienes, de cualquier colección ──
const mf = { col: "", tier: "", sort: "new", rep: false };
async function mine() {
  app.innerHTML = `${head("Mis cartas")}<div class="load"></div>`;
  album = await rpc("album"); const own = album.filter((c) => c.owned);
  if (!own.length) return (app.innerHTML = `${head("Mis cartas")}<div class="empty">${crown()}<h2>Sin cartas</h2><p>Abre tu primer sobre para empezar tu colección.</p><a class="btn" href="#/sobre">Abrir un sobre</a></div>`);
  const cols = me.collections.filter((k) => own.some((c) => c.collection_id === k.id)), opt = (v, n, on) => `<option value="${v}" ${on ? "selected" : ""}>${esc(n)}</option>`;
  app.innerHTML = `${head("Mis cartas")}<div class="filters"><label><span class="vh">Colección</span><select data-k="col">${opt("", "Todas las colecciones")}${cols.map((k) => opt(k.id, k.name, k.id === mf.col)).join("")}</select></label><label><span class="vh">Rareza</span><select data-k="tier">${opt("", "Todas las rarezas")}${me.rarities.filter((r) => own.some((c) => c.tier === r.tier && !c.market)).map((r) => opt(r.tier, r.name, String(r.tier) === mf.tier)).join("")}${own.some((c) => c.market) ? opt("m", "Mercado Negro", mf.tier === "m") : ""}</select></label><label><span class="vh">Orden</span><select data-k="sort">${[["new", "Más recientes"], ["tier", "Por rareza"], ["col", "Por colección"], ["name", "Por nombre"]].map(([v, n]) => opt(v, n, v === mf.sort)).join("")}</select></label><button data-rep aria-pressed="${mf.rep}">Repetidas</button></div><p class="hint mtally" aria-live="polite"></p>${me.new_cards ? `<button class="link" data-seen>Marcar todas como vistas</button>` : ""}<div class="grid mine"></div>`;
  const paint = () => {
    const by = { new: (a, b) => (b.at || "").localeCompare(a.at || ""), tier: (a, b) => b.tier - a.tier || !!b.market - !!a.market, col: (a, b) => (colNames.get(a.collection_id) || "").localeCompare(colNames.get(b.collection_id) || "") || (a.no || "").localeCompare(b.no || ""), name: (a, b) => a.name.localeCompare(b.name) }[mf.sort];
    const list = own.filter((c) => (!mf.col || c.collection_id === mf.col) && (!mf.tier || (mf.tier === "m" ? c.market : String(c.tier) === mf.tier && !c.market)) && (!mf.rep || c.copies > 1)).sort(by), extra = list.reduce((n, c) => n + c.copies - 1, 0);
    $(".mtally").textContent = list.length ? `${fmt(list.length)} ${list.length === 1 ? "carta" : "cartas"}${extra ? ` y ${fmt(extra)} ${extra === 1 ? "repetida" : "repetidas"}` : ""}` : "";
    if (!list.length) $(".mine").innerHTML = `<p class="hint wide">Sin resultados.</p>`;
    else pour($(".mine"), list, (c) => `<button class="cell" data-id="${c.id}" aria-label="${esc(c.name)}, ${esc(rar(c.tier).name)}">${cardHTML(c)}${c.copies > 1 ? `<em class="x2">×${c.copies}</em>` : ""}${tags(c)}<span>${esc(c.name)}</span></button>`, (id) => detail(own.find((c) => c.id === id)));
  };
  $$("[data-k]").forEach((x) => (x.onchange = () => { mf[x.dataset.k] = x.value; paint(); }));
  $("[data-seen]")?.addEventListener("click", (e) => run(e.currentTarget, async () => { await rpc("see_all_cards"); own.forEach((c) => (c.fresh = false)); me.new_cards = 0; $$(".mine .nw").forEach((x) => x.remove()); counts(); }));
  $("[data-rep]").onclick = (e) => { mf.rep = !mf.rep; e.currentTarget.setAttribute("aria-pressed", mf.rep); paint(); };
  paint();
}

function craftSheet(c) {
  const r = rar(c.tier), wheel = me.collections.find((k) => k.id === c.collection_id)?.wheel, can = r.craft_cost !== null && !c.market && !wheel, short = r.craft_cost - me.dust;
  const s = sheet(`<div class="tilt">${cardHTML(c)}</div><p class="rar t${c.tier}">${esc(r.name)}</p>${c.market ? `<p class="fxn mn">Mercado Negro</p>` : ""}<h2>Carta ${c.no || c.number} sin conseguir</h2>${colNames.has(c.collection_id) ? `<p class="meta">${esc(colNames.get(c.collection_id))}</p>` : ""}${can ? `<p class="meta">${short > 0 ? `Polvo insuficiente: necesitas ${fmt(short)} más.` : `Polvo disponible: ${fmt(me.dust)}`}</p><button class="btn big" ${short > 0 ? "disabled" : ""}>${icon("dust")} Fabricar por ${fmt(r.craft_cost)}</button>` : c.tier === 8 ? `<p class="meta">Esta la tienen los que estuvieron ese día. No se compra, no se fabrica y no se cambia: hay que estar en la próxima.</p>` : wheel ? `<p class="meta">Exclusiva de la ruleta de su evento. También por intercambio.</p>` : `<p class="meta">No se puede fabricar. Disponible en sobres e intercambios.</p>`}`, { cls: "detail" });
  if (c.tier < 8 && me.wants) {
    const on = me.wants.mine.includes(c.id); s.insertAdjacentHTML("beforeend", `<button class="btn line" data-want aria-pressed="${on}">${icon(on ? "check" : "eye")} ${on ? "La estás buscando: quitar" : "Buscar esta carta"}</button>`);
    $("[data-want]", s).onclick = (e) => run(e.currentTarget, async () => { await (await import("./busco.js")).want(me, c.id, !on); s.close(); toast(on ? "Ya no la buscas" : me.wants.out ? "Apuntada. Mira quién la tiene en Intercambio" : "Apuntada. Te avisaremos si a alguien se le repite"); });
  }
  const b = $(".btn.big", s);
  if (b) b.onclick = () => run(b, async () => {
    const card = await rpc("craft_card", { p_card: c.id });
    await refresh(); s.close();
    reveal({ cards: [card], mission: 0 }, me.rarities, route, { single: true });
  });
}

// ── Taller ──
async function forge() {
  app.innerHTML = `${head("Taller")}<div class="load"></div>`;
  album = await rpc("album");
  const extra = spare(album);
  const wheel = new Set(me.collections.filter((k) => k.wheel).map((k) => k.id)), miss = album.filter((c) => !c.owned && !c.market && !wheel.has(c.collection_id) && rar(c.tier).craft_cost !== null).sort((a, b) => a.tier - b.tier || a.number - b.number);
  app.innerHTML = `${head("Taller")}<div class="dustbox">${icon("dust", "gem")}<b>${fmt(me.dust)}</b><span>de polvo</span></div>
    ${extra ? `<button class="btn big" data-all>${icon("dust")} Convertir repetidas: +${fmt(extra)}</button>` : ""}<p class="lead">${extra ? "Conservas siempre una copia de cada carta. Las repetidas también sirven para intercambiar." : "Convierte cartas repetidas en polvo y fabrica las que te faltan. No tienes repetidas."}</p>
    ${miss.length ? me.rarities.filter((r) => miss.some((c) => c.tier === r.tier)).map((r) => `<section><div class="sec"><h2 class="rar t${r.tier}">${esc(r.name)}</h2><span>${icon("dust")} ${fmt(r.craft_cost)}</span></div><div class="grid ${me.dust < r.craft_cost ? "poor" : ""}" data-t="${r.tier}"></div></section>`).join("") : `<div class="empty">${crown()}<h2>${album.length ? "Colección completa" : "Nada que fabricar"}</h2><p>${album.length ? "Tienes todas las cartas que se pueden fabricar." : "Las cartas aparecerán aquí cuando se publiquen."}</p></div>`}`;
  $("[data-all]")?.addEventListener("click", async (e) => {
    const b = e.currentTarget;
    if (await ask("¿Convertir todas las repetidas?", `Recibirás ${fmt(extra)} de polvo y conservarás una copia de cada carta.`, "Convertir")) run(b, async () => { const g = await rpc("recycle", { p_card: null }); await refresh(); toast(`+${fmt(g)} de polvo`); route(); });
  });
  $$(".grid[data-t]").forEach((g) => pour(g, miss.filter((c) => c.tier === +g.dataset.t), (c) => `<button class="cell" data-id="${c.id}" aria-label="Fabricar la ${c.no || c.number} de ${esc(colNames.get(c.collection_id) || "")}">${cardHTML(c)}<span>${esc(colNames.get(c.collection_id) || "")} ${c.no || ""}</span></button>`, (id) => craftSheet(album.find((x) => x.id === id)), 30));
}

// ── Perfil ──
async function profile() {
  app.innerHTML = `${head("Perfil")}<div class="load"></div>`;
  album = await rpc("album");
  const bonds = album.filter((c) => c.tier === 8 && c.owned).length, base = album.filter((c) => !c.market && c.tier < 8), got = base.filter((c) => c.owned), black = album.filter((c) => c.market && c.owned).length, best = Math.max(0, ...got.map((c) => c.tier));
  app.innerHTML = `${head("Perfil")}<div class="pf ${me.look.banner ? "bn" : ""}" data-look><label class="avpick" aria-label="Cambiar foto de perfil">${ava(me.display_name, "lg")}<i>${icon("camera")}</i><input type="file" accept="image/*"></label><h2 class="${nameCls()}">${esc(me.display_name)}</h2>${looks[me.display_name]?.prem ? `<a class="premchip" href="#/pase">${icon("ticket")} Pase Premium</a>` : ""}${titleHTML(me.look.title)}${me.tatami ? `<a class="pbelt" href="#/tatami">${beltSVG(me.tatami.belt)}<span>Tu cinturón</span></a>` : ""}<a class="lvlink" href="#/nivel">${lvBadge(level().lv)}<span>Nivel ${level().lv}${me.role === "admin" ? ", administrador" : ""}</span><span class="bar"><i style="width:${level().pct}%"></i></span></a></div>
    <dl class="ptiles"><div>${icon("pack")}<dd>${fmt(me.packs_opened)}</dd><dt>Sobres</dt></div><div>${icon("cards")}<dd>${got.length}<small>/${base.length}</small></dd><dt>Cartas</dt></div><div>${icon("dust")}<dd class="rar t${best}">${best ? esc(rar(best).name) : "Ninguna"}</dd><dt>Mejor rareza</dt></div><div>${icon("check")}<dd>${me.streak}</dd><dt>${me.streak === 1 ? "Día seguido" : "Días seguidos"}</dt></div></dl>
    <section class="pshowc"><div class="sec"><h2>Tu vitrina</h2><a class="link" href="#/grupo">Cambiar</a></div><div class="show">${[0, 1, 2].map((k) => { const c = got.concat(album.filter((x) => x.market && x.owned)).find((x) => x.id === me.showcase[k]); return c ? `<button data-sc="${c.id}" aria-label="${esc(c.name)}">${cardHTML(c)}</button>` : `<a class="hole" href="#/grupo" aria-label="Elegir carta">${icon("plus")}</a>`; }).join("")}</div></section>
    ${black ? `<p class="hint mid">${black} ${black === 1 ? "carta" : "cartas"} del Mercado Negro</p>` : ""}${bonds ? `<p class="hint mid"><a class="rar t8" href="#/coleccion" data-bond>${bonds} ${bonds === 1 ? "carta" : "cartas"} de Lealtad</a></p>` : ""}
    <nav class="pgrid" aria-label="Jugador">${[["vestuario", "hanger", "Personalizar"], ["nivel", "crown2", "Nivel", me.level.ready], ["logros", "trophy", "Logros", me.ach_ready], ["proponer", "camera", "Proponer"], ["sugerencias", "bulb", "Sugerencias", me.wishes_in], me.role === "admin" ? ["panel", "shield", "Panel", me.suggestions_in + me.orders_in] : ["novedades", "news", "Novedades"]].map(([h, i, l, n]) => `<a class="sb ${n ? "hot" : ""}" href="#/${h}"><i>${icon(i)}</i><span>${l}</span>${n ? `<em>${Math.min(99, n)}</em>` : ""}</a>`).join("")}</nav>
      <h2 class="cap">Ajustes</h2><div class="menu">
      ${isApp() ? "" : `<button data-i>${icon("plus")}Instalar en el móvil${icon("next")}</button>`}
      <label>${icon("sound")}Efectos de sonido<input type="checkbox" role="switch" data-sfx ${sound.on ? "checked" : ""}></label>
      <label>${icon("music")}Música<input type="checkbox" role="switch" data-mus ${music.on ? "checked" : ""}></label>
      <label data-menul ${music.on ? "" : "hidden"}>${icon("music")}Música en los menús<input type="checkbox" role="switch" data-menus ${music.menus ? "checked" : ""}></label>
      <label class="vol" ${music.on ? "" : "hidden"}><span>Volumen de la música</span><input type="range" data-vol min="0" max="100" step="1" value="${Math.round(music.volume * 100)}"><output>${Math.round(music.volume * 100)} %</output></label>
      <label>${icon("dust")}Reducir efectos<input type="checkbox" role="switch" data-soft ${document.documentElement.classList.contains("suave") ? "checked" : ""}></label>
      <label>${icon("bell")}Avisos en el móvil<input type="checkbox" role="switch" data-push></label>
      ${needsMotionPermission() ? `<button data-gyro>${icon("cards")}Brillo al mover el móvil${icon("next")}</button>` : ""}
      <button data-cum>${icon("cake")}Mi cumpleaños<span class="hint" data-cumv></span>${me.birthday ? "" : icon("next")}</button>
      <button data-p>${icon("user")}Cambiar contraseña${icon("next")}</button>
      <button data-o>${icon("back")}Cerrar sesión</button></div><a class="ver" href="#/version">Versión ${VERSION}</a>`;
  import("./looks.js").then((m) => m.dress($("[data-look]"), me.look)); $$("[data-sc]").forEach((b) => (b.onclick = () => detail(album.find((c) => c.id === b.dataset.sc))));
  if (bonds) $("[data-bond]").onclick = () => { albumKeep = true; albumCol = me.collections.find((k) => k.secret).id; };
  $(".avpick input").onchange = (e) => e.target.files[0] && run(null, async () => {
    let bmp; try { bmp = await createImageBitmap(e.target.files[0]); } catch { return toast("Esa foto no se ha podido leer. Prueba en JPG o PNG.", true); }
    const c = document.createElement("canvas"), n = Math.min(bmp.width, bmp.height); c.width = c.height = 320;
    c.getContext("2d").drawImage(bmp, (bmp.width - n) / 2, (bmp.height - n) * 0.35, n, n, 0, 0, 320, 320); bmp.close();
    toast("Subiendo foto"); const path = `avatares/${me.id}/${crypto.randomUUID()}.jpg`;
    await upload(path, await shrink(c, 0.82)); await rpc("set_avatar", { p_path: path }); await refresh(); route(); toast("Foto de perfil cambiada");
  });
  const bell = $("[data-push]"); pushOn().then((v) => (bell.checked = v));
  bell.onchange = async () => {
    const want = bell.checked; bell.checked = !want;
    if (want && (!canPush() || !me.vapid)) return isIOS() && !isApp() ? (toast("En iPhone, instala primero la app y actívalos desde el icono.", true), install()) : toast("Este navegador no permite avisos.", true);
    await run(null, async () => { if (want) { bell.checked = await enablePush(me.vapid); toast(bell.checked ? "Avisos activados" : "Permite las notificaciones en los ajustes del móvil", !bell.checked); } else { await disablePush(); bell.checked = false; } });
  };
  $("[data-gyro]")?.addEventListener("click", async () => toast((await askMotion().catch(() => false)) ? "Listo. Abre una carta y mueve el móvil" : "No has dado permiso"));
  $("[data-mus]").onchange = (e) => { music.on = e.target.checked; $(".vol").hidden = $("[data-menul]").hidden = !e.target.checked; };
  $("[data-menus]").onchange = (e) => { music.menus = e.target.checked; toast(e.target.checked ? "Música en toda la app" : "La música solo sonará en los juegos"); };
  $("[data-vol]").oninput = (e) => { music.volume = e.target.value / 100; $(".vol output").textContent = `${e.target.value} %`; };
  $("[data-soft]").onchange = (e) => soft(e.target.checked);
  $("[data-sfx]").onchange = (e) => { sound.on = e.target.checked; if (sound.on) sound.reveal(3); };
  import("./cumple.js").then((c) => { const b = $("[data-cum]"); if (!b) return; if (me.birthday) { $("[data-cumv]").textContent = c.nice(me.birthday); b.onclick = () => toast("Si está mal, pídele al administrador que lo cambie"); } else b.onclick = () => c.askDate(me, async (ok) => { if (ok) { await refresh(); route(true); setTimeout(tellNews, 400); } }); });
  $("[data-i]")?.addEventListener("click", install);
  $("[data-o]").onclick = async () => { await disablePush().catch(() => {}); await logout(); dispatchEvent(new Event("salir")); music.stop(); me = null; location.hash = "#/"; route(); };
  $("[data-p]").onclick = () => {
    const s = sheet(`<h2>Cambiar contraseña</h2><form><input hidden autocomplete="username" value="${esc(me.username)}"><label>Contraseña nueva<input name="pass" type="password" autocomplete="new-password" minlength="8" maxlength="72" required></label><p class="hint">Mínimo 8 caracteres.</p><button class="btn big">Cambiar contraseña</button></form>`);
    $("form", s).onsubmit = (e) => { e.preventDefault(); run($("form button", s), async () => { await changePassword(e.target.pass.value); s.close(); toast("Contraseña cambiada"); }); };
  };
}
async function install() {
  if (installEvent) { installEvent.prompt(); installEvent = null; return; }
  sheet(`<h2>Instalar en el móvil</h2>${isIOS() ? `<ol><li>Abre esta página en Safari.</li><li>Toca Compartir ${icon("share")}.</li><li>Elige «Añadir a pantalla de inicio».</li></ol><p class="hint">La primera vez que abras el icono tendrás que entrar con tu nombre y contraseña.</p>` : `<ol><li>Abre esta página en Chrome desde el móvil.</li><li>Toca el menú de tres puntos.</li><li>Elige «Añadir a pantalla de inicio» o «Instalar aplicación».</li></ol>`}`);
}
addEventListener("beforeinstallprompt", (e) => { e.preventDefault(); installEvent = e; });

// ── Rutas ──
const screens = { "": () => home(), aviso: (id) => { history.replaceState(null, "", "#/"); home(); if (!(me.alerts || []).some((a) => a.id === id)) return toast("Ese aviso ya no está disponible"); if (!$("#welcome")) setTimeout(() => tellAlerts(id), 250); }, sobre: packScreen, coleccion: albumScreen, tienda: async (arg) => (await import("./tienda.js")).shop(app, me, { refresh, route, head, drawNav, arg }), vestuario: async () => (await import("./tienda.js")).wardrobe(app, me, { refresh, route, head }), misiones: async () => (await import("./misiones.js")).default(app, () => me, { head, dailyCard, bindDaily, until }),
  mias: mine, pase: async () => (await import("./pase.js")).pass(app, me, { refresh, route, head }), musica: async () => (await import("./musica.js")).musica(app, me, { head }), chapas: async () => (await import("./chapas.js")).chapas(app, me, { refresh, route, head }), coches: async () => (await import("./coches.js")).coches(app, me, { refresh, route, head }), torreverso: async (arg) => (await import("./tvhub.js")).tvhub(app, me, { refresh, route, head, arg }), ztarders: async (arg) => (await import("./zhub.js")).zhub(app, me, { refresh, route, head, arg }), pisa: async (arg) => (await import("./pisa.js")).pisa(app, me, { refresh, route, head, arg }), tatami: async (arg) => (await import("./tatami.js")).tatami(app, me, { refresh, route, head, arg }), combates: async (arg) => (me.tatami?.on ? void (location.hash = "#/tatami") : (await import("./combates.js")).fights(app, me, { refresh, route, head, arg })), reliquias: async (arg) => (await import("./reliquias.js")).relics(app, me, { refresh, route, head, arg }), taller: forge, version: async () => (await import("./version.js")).versions(app, { head, admin: me.role === "admin" }), perfil: profile, juegos: async () => (await import("./arcade.js")).arcade(app, me, { refresh, route, head }), nivel: async () => (await import("./nivel.js")).nivel(app, me, { refresh, route, head, drawNav }), logros: async () => (await import("./logros.js")).logros(app, me, { refresh, route, head, drawNav }), evento: async (arg) => (await import("./evento.js")).evento(app, me, { refresh, head, arg, drawNav }), sugerencias: async () => (await import("./buzon.js")).buzon(app, me, { refresh, head, drawNav }), ...Object.fromEntries([["muro", "wall"], ["grupo", "group"], ["proponer", "suggest"], ["novedades", "news"]].map(([r, f]) => [r, async () => (await import("./social.js"))[f](app, me, { refresh, route, head, drawNav })])), intercambiar: async (arg) => (await import("./trade.js")).default(app, me, { refresh, route, head, arg, drawNav }), panel: async (arg) => (await import("./admin.js")).default(app, me, { refresh, route, head, arg }) };
let turn = 0;
// Celebra las colecciones recién completadas en cuanto no haya nada delante
async function party() {
  if (!me?.done?.length || $("#overlay").children.length || $("#story, #welcome, #alerta, #party")) return;
  const list = me.done; me.done = []; (await import("./party.js")).celebrate(list, colHue); rpc("see_done").catch(() => {});
}
// Entrada de cada pantalla: desliza desde el lado de su pestaña, con las piezas algo escalonadas
const ORDER = ["", "mias", "sobre", "muro", "tienda"];
let shown = null, shownName = "";
function enter(dir) {
  nav.querySelector("[aria-current] .i")?.animate([{ transform: "scale(.7)" }, { transform: "scale(1.18)", offset: 0.55 }, { transform: "none" }], { duration: 320, easing: "ease-out" });
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  [...app.children].slice(0, 7).forEach((el, i) => el.animate([{ opacity: 0, transform: `translate3d(${dir * 22}px, ${dir ? 0 : 14}px, 0)` }, { opacity: 1, transform: "none" }], { duration: 230, delay: i * 26, easing: "cubic-bezier(.2,.8,.3,1)", fill: "backwards" }));
}
export async function route(quiet) {
  const [, r = "", arg] = location.hash.split("/"), mine = ++turn;
  clearInterval(ticking);
  if (r === "invitacion" && !me) return auth(arg);
  if (!me) return auth();
  if (r === "invitacion") return (location.hash = "#/");
  if (r === "panel" && me.role !== "admin") return (location.hash = "#/");
  const name = r in screens ? r : "", key = name + (arg || ""), moved = shown !== null && shown !== key, dir = Math.sign(ORDER.indexOf(PLACE[name] ?? name) - ORDER.indexOf(PLACE[shownName] ?? shownName));
  shown = key; shownName = name; document.documentElement.classList.toggle("quiet", !!name && name !== "sobre");
  if (!$("#overlay > .play")) music.zone({ tienda: "tienda", vestuario: "tienda", combates: "duelo", tatami: "duelo" }[name] || "menu", theme()?.key || "");
  app.className = `s-${name || "inicio"}`; nav.hidden = false; drawNav(name); const y = quiet === true ? scrollY : 0; if (!y) scrollTo(0, 0);
  try { await screens[name](arg); }
  catch (e) {
    if (mine !== turn) return;
    if (e.code === "NO_MEMBER") { await logout(); me = null; toast(e.message, true); return auth(); }
    app.innerHTML = `${head("Comando")}<div class="empty"><h2>No se ha podido cargar</h2><p>${esc(e.code ? e.message : "Algo ha fallado.")}</p><button class="btn">Reintentar</button></div>`;
    $(".empty .btn").onclick = route; console.error(e);
  }
  if (mine !== turn) return;
  loadPhotos(app); if (y) scrollTo(0, y); if (me) flow(me);
  if (moved) enter(dir);
  party(); clearTimeout(selling); if (me && !name) selling = setTimeout(() => import("./oferta.js").then((m) => m.offer(me, async () => { await refresh(); route(true); })).catch(() => {}), 4000);
  if (me && achs !== null && me.ach_ready > achs && name !== "logros") toast("¡Logro completado! Reclámalo en tu perfil"); achs = me ? me.ach_ready : null;
  if (me && lvs !== null && me.level.lv > lvs && name !== "nivel") levelUp(); lvs = me ? me.level.lv : null;
  ticking = setInterval(() => {
    $$("[data-time]").forEach((x) => (x.textContent = timeLeft())); $$("[data-left]:not([data-left=''])").forEach((x) => (x.textContent = timeLeft(x.dataset.left)));
    if (me && !me.free_ready && new Date(me.reset_at) < Date.now() && !$("#overlay").children.length) boot();
  }, 20000);
}
// Subir de nivel se celebra a lo grande, si no hay nada delante
async function levelUp() {
  const lv = me.level.lv; if ($("#overlay").children.length || $("body > [role=dialog]")) return toast(`¡Subes al nivel ${lv}! Reclama tu premio en Nivel`);
  const { splash } = await import("./tienda.js"); splash({ hue: "pass", title: "¡Subes de nivel!", art: lvBadge(lv, "xl"), text: "Tienes un premio esperando.", go: "Recoger", skip: "Luego" }, (w) => { w.close(); setTimeout(() => (location.hash = "#/nivel"), 220); }); sound.reveal(5);
}
async function boot() {
  const { data: { session } } = await sb.auth.getSession();
  if (session) {
    try { await refresh(); }
    catch (e) {
      if (e.code === "NO_MEMBER") { await logout(); toast(e.message, true); }
      else if (!me) {
        app.className = "auth"; app.innerHTML = `${logo("h1")}<div class="empty"><h2>Sin conexión</h2><p>${esc(e.message)}</p><button class="btn">Reintentar</button></div>`;
        $(".btn").onclick = boot; return;
      }
    }
  }
  await route();
  if (me) { welcome(); setTimeout(warm, 900); }
}
// Portada al abrir la app. El toque en Entrar es también el que permite que empiece la música.
function welcome() {
  try { if (sessionStorage.getItem("dentro")) return tellNews(); } catch {}
  const all = packs(), fan = [all[1], all[0], all[2]], n = packsLeft(), el = document.createElement("div");
  el.id = "welcome"; el.setAttribute("role", "dialog"); el.setAttribute("aria-label", "Bienvenida");
  el.innerHTML = `${logo("h1")}<div class="wfan ${fan[2] ? "" : "duo"}">${fan.map((p, i) => (p ? `<div class="w${i}">${packArt(p.cover, p.name, p.hue)}</div>` : "")).join("")}</div>
    <div class="wtxt"><p>${esc(greeting())}</p><h2>${esc(me.display_name)}</h2><p>${me.free_ready ? "Sobre gratis disponible" : n ? `${n === 1 ? "1 sobre disponible" : `${n} sobres disponibles`}` : `Próximo sobre gratis en ${timeLeft()}`}</p></div><button class="btn big">Entrar</button>`;
  if (theme()) { el.insertAdjacentHTML("afterbegin", garland()); if (xmas()) $(".logo", el).insertAdjacentHTML("beforeend", hat("on-logo")); snow(el, 60); }
  document.body.append(el); loadPhotos(el);
  const b = $(".btn", el); el.tabIndex = -1; el.focus({ preventScroll: true });
  b.onclick = () => {
    try { sessionStorage.setItem("dentro", "1"); } catch {}
    sound.reveal(3); el.classList.add("bye"); setTimeout(() => el.remove(), 480); setTimeout(tellNews, 300);
  };
}
// Lo nuevo desde la última vez, en tarjetas
// Una compra aceptada: se agradece en cuanto se pueda, sin cortar nada
let thanking = false;
async function bought(next) {
  if (thanking || !me || $("#overlay").children.length || $("body > [role=dialog]") || /panel|proponer|nuevo/.test(location.hash)) return false; thanking = true;
  try { const [m, l] = await Promise.all([import("./tienda.js"), rpc("thanks")]); me.bought = 0; if (!l.length) return false; await refresh(); m.thanks(l, me, next); return true; } catch { return false; } finally { thanking = false; }
}
async function tellNews() {
  if (me?.bday_new && !$("#overlay").children.length) return (await import("./cumple.js")).party(me, () => { route(true); setTimeout(tellNews, 400); });
  if (me?.bought && (await bought(() => { route(true); setTimeout(tellNews, 420); }))) return;
  if (me?.surprise && !$("#overlay").children.length && !/panel/.test(location.hash)) { const g = await import("./regalo.js"); g.setCover(me.general_cover); if (g.announce(me.surprise, () => { /^#?\/?$/.test(location.hash) && home(); setTimeout(tellNews, 400); })) return; }
  // Una sola vez por versión: qué ha cambiado
  let ver = EDITION; try { ver = localStorage.getItem("version"); } catch {}
  if (me && ver !== EDITION && !$("#overlay").children.length) { try { localStorage.setItem("version", EDITION); } catch {} if ((me.packs_opened || ver) && (await import("./version.js")).whatsNew(sheet, () => setTimeout(tellNews, 350), ver, me.role === "admin")) return; }
  if (me?.bond_new && !$("#overlay").children.length && !$("#lazos")) {
    const { unveil } = await import("./bond.js");
    return unveil(me, async () => { await refresh(); albumKeep = true; albumCol = me.collections.find((k) => k.secret)?.id ?? albumCol; page[albumCol] = 1; if (location.hash === "#/coleccion") route(); else location.hash = "#/coleccion"; }).catch(console.error);
  }
  if (!me || $("#story") || $("#overlay").children.length) return;
  if (!me.birthday && !/panel/.test(location.hash)) { const c = await import("./cumple.js"); if (c.pending(me)) return c.askDate(me, async (ok) => { if (ok) { await refresh().catch(() => {}); route(true); } setTimeout(tellNews, 400); }); }
  if (!me.news_new) return tellAlerts();
  const { story } = await import("./story.js");
  await story(async () => { await refresh(); if (!$("#overlay").children.length && !/panel|novedades/.test(location.hash)) route(); setTimeout(tellAlerts, 420); }, me.general_cover).catch(console.error);
}
// Avisos del admin que aún no ha abierto. Con id, ese en concreto (viene de tocarlo o de la notificación)
function tellAlerts(id) {
  if (!me || $("#alerta") || $("#story") || $("#welcome") || $("#overlay").children.length || /panel/.test(location.hash)) return;
  alerta(id ? me.alerts.filter((a) => a.id === id) : waiting(me), { done: async (used) => { if (!used) return; await run(null, refresh); if (!$("#overlay").children.length) route(); } });
}
// Datos nuevos de lo que se está viendo: se repinta sin mover nada, salvo que haya algo abierto o a medio escribir
let again; news.on = () => { clearTimeout(again); again = setTimeout(() => { if (!me || $("#overlay").children.length || /panel|proponer|nuevo|mazo/.test(location.hash) || (shownName === "muro" && scrollY > 300) || document.activeElement?.matches("input, textarea, select")) return; route(true); }, 60); };
// Mientras la app está a la vista: dice que estás y mira si alguien te reta
let calling = null;
async function ping() {
  if (!me || document.hidden) return; let p; try { p = await rpc("duel_ping"); } catch { return; } if (p.bought && !p.ask) bought(() => route(true));
  const box = $("#duelask"), Z = !!p.zt, V = !Z && !!p.vs, T = !Z && !V && !!p.tat, a = p.zt || p.vs || p.tat || p.ask; if (!a || $("#overlay > .play") || $("#welcome")) { if (!a) calling = null; return box?.remove(); }
  if (box?.dataset.id === a.id || calling === a.id) return; box?.remove();
  const COC = Z && /^co:/.test(a.map || ""), CHA = COC && /^co:chapa/.test(a.map), TVE = Z && /^tv:/.test(a.map || ""), what = COC ? (/^co:pisa/.test(a.map) ? "Pisa Alpargatas con su canción, en equipo" : /huida/.test(a.map) ? "Huid juntos de la policía por Madrid" : CHA ? "Un partido de chapas con tus cartas" : "Una carrera con muy mala leche") : TVE ? "Defended el reloj juntos" : Z ? "Sobrevivid juntos en el casino" : V ? `${a.modo === "duelo" ? "Duelo en " : ""}Pisa Alpargatas: «${esc(a.song)}» en ${{ e: "fácil", n: "normal", h: "difícil", x: "experto" }[a.diff]}${a.modo === "duelo" ? "" : `, ${a.n} jugadores`}` : T ? `El Tatami ${beltSVG(a.belt, "tag")}` : "Te ha desafiado a un combate";
  document.body.insertAdjacentHTML("beforeend", `<div id="duelask" data-id="${a.id}" role="alertdialog" aria-label="Te retan">${ava(a.who)}<div><b>${Z ? `${esc(a.who)} te invita a ${CHA ? "Fútbol Chapa" : /^co:pisa/.test(a.map || "") ? "Pisa Alpargatas" : COC ? "Carreras de noche" : TVE ? "Torreverso" : "Ztarders"}` : T || V ? `¡${esc(a.who)} te reta!` : `Duelo contra ${esc(a.who)}`}</b><span>${what}</span></div><div class="row"><button class="btn line" data-no>Rechazar</button><button class="btn" data-si>Aceptar</button></div></div>`);
  const el = $("#duelask"), ctx = { refresh, route, head }; loadPhotos(el); sound.reveal(3); navigator.vibrate?.([60, 60, 60]);
  $("[data-no]", el).onclick = () => { calling = a.id; el.remove(); (Z ? rpc("zt_responder", { p_room: a.id, p_ok: false }) : rpc(V ? "vs_answer" : T ? "tat_answer" : "duel_answer", { p_id: a.id, p_ok: false })).catch(() => {}); };
  $("[data-si]", el).onclick = (e) => run(e.currentTarget, async () => { calling = a.id; try { await (await import(Z ? "./zsala.js" : V ? "./versus.js" : T ? "./tatami.js" : "./combates.js")).accept(a.id, me, ctx); $$("#overlay > .sheet").forEach((s) => s.close()); } finally { el.remove(); } });
}
setInterval(ping, 7000);
// Con la app ya en marcha, se adelanta el trabajo de las pestañas
const warm = () => { if (!me) return; ["tienda", "social", "inspect", "trade", "arcade", "pase"].forEach((m) => import(`./${m}.js`).catch(() => {})); rpc("album").catch(() => {}); rpc("shop").catch(() => {}); ping(); if (me.role === "admin") setTimeout(() => import("./pisa.js").then((m) => m.prepareAll()).catch(console.error), 9000); };
decorate();
autoplay(() => !!me);
document.addEventListener("click", (e) => { const b = e.target.closest?.("[data-cambio]"); if (b && me) run(b, async () => (await import("./cambio.js")).cambio(me, () => refresh().then(() => route(true)).catch(() => {}))); });
let tocado = false; addEventListener("pointerdown", () => (tocado = true), { once: true, capture: true });
lejos(); quieta(); document.addEventListener("touchstart", () => {}, { passive: true });   // sin esto iOS no aplica :active
addEventListener("hashchange", () => { music.hush(0.3); music.fade(1); $$("#overlay .sheet").forEach((s) => s.close()); $$("#overlay .reveal, #overlay .play").forEach((s) => s.remove()); route(); });
document.addEventListener("visibilitychange", () => { if (!document.hidden && me && !$("#overlay").children.length && !/panel/.test(location.hash)) refresh().then(() => { /^#?\/?$/.test(location.hash) && route(); !$("#welcome") && (me.bond_new || me.bought || me.alerts?.length) && !me.news_new && tellNews(); }).catch(() => {}); });
app.innerHTML = `<div class="load full"></div>`;
boot();
if ("serviceWorker" in navigator) {
  // Versión nueva con la app abierta: se ofrece actualizar, sin cortar lo que esté haciendo
  const had = !!navigator.serviceWorker.controller;
  navigator.serviceWorker.register("sw.js").then((reg) => document.addEventListener("visibilitychange", () => !document.hidden && reg.update().catch(() => {}))).catch(() => {});
  navigator.serviceWorker.addEventListener("controllerchange", async () => {
    if (!had || $("#fresh")) return;
    // Recién abierta y sin tocar nada todavía: se pone la versión nueva sin preguntar
    if (!tocado && performance.now() < 15000 && !$(".arena, .play") && !document.activeElement?.matches("input, textarea, select")) return location.reload();
    // Si no trae nada para esta persona, no se la molesta: se pone sola cuando deje la app en segundo plano
    const v = await import(`./version.js?t=${Date.now()}`).catch(() => null);
    if (me && v?.pending && !v.pending(EDITION, me.role === "admin").length) return document.addEventListener("visibilitychange", () => document.hidden && !$("#overlay").children.length && !$(".arena, .play, #alerta, #story, #party") && !document.activeElement?.matches("input, textarea, select") && location.reload());
    document.body.insertAdjacentHTML("beforeend", `<div id="fresh" role="status">${icon("news")}<div><b>Actualización disponible</b><span>Reinicia la app para instalarla</span></div><button class="btn">Actualizar</button></div>`);
    $("#fresh .btn").onclick = () => location.reload();
  });
}
