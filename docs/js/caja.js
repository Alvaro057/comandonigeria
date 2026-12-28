// Una caja entera de golpe: cae, revienta, un tajo de luz rasga los cinco sobres y todas las cartas salen a la vez.
import { rpc, photo } from "./api.js";
import { $, $$, esc, cardHTML, backHTML, packArt, colNames, colHue, label, icon, loadPhotos, sound, music, calm, wait } from "./ui.js";
import { sparks } from "./pack.js";
import { FX_COLOR } from "./fx.js";
const COLOR = { 1: "#dfe4ea", 2: "#3ddc7f", 3: "#4a9bff", 4: "#b56bff", 5: "#ffcf57", 6: "#ff3b3b", 7: "#ff7ae0", 9: "#eef3ff" }, R = Math.random, buzz = (p) => navigator.vibrate?.(p);
const rank = (c) => (c.market ? Math.max(c.tier, 5) + 0.5 : c.tier + (c.effect ? 0.2 : 0));
const crate = `<svg viewBox="0 0 200 170" aria-hidden="true"><path d="M10 50L100 78 190 50V130L100 166 10 130Z" fill="#3a1c5e"/><path d="M10 50L100 78V166L10 130Z" fill="#5a2a92"/><path d="M10 72L100 101 190 72M10 108L100 138 190 108" stroke="#e8c46a" stroke-width="5" fill="none"/><path d="M100 78V166" stroke="#e8c46a" stroke-width="7"/><path transform="translate(34 88)skewY(17)scale(.420)" d="M12 62L2 18l27 17L50 2l21 33 27-17-10 44c-25-7-51-7-76 0z" fill="#ffd45c"/><path transform="translate(124 101)skewY(-21)scale(.420)" d="M12 62L2 18l27 17L50 2l21 33 27-17-10 44c-25-7-51-7-76 0z" fill="#e0a83a"/></svg>`;
const lid = `<svg viewBox="0 0 200 170" aria-hidden="true"><path d="M4 42L100 12 196 42 100 74Z" fill="#7a3fc0" stroke="#e8c46a" stroke-width="5" stroke-linejoin="round"/><path d="M4 42L100 74V88L4 56Z" fill="#4a2180"/><path d="M196 42L100 74V88L196 56Z" fill="#331560"/><path d="M52 27L148 58M148 27L52 58" stroke="#e8c46a" stroke-width="5"/></svg>`;

export async function openBox({ kind, covers, me, refresh, route }) {
  const req = rpc("open_box", { p_kind: kind }); req.catch(() => {});
  const el = document.createElement("div"); el.className = "reveal boxed"; el.setAttribute("role", "dialog"); el.setAttribute("aria-modal", "true"); el.setAttribute("aria-label", "Abriendo la caja");
  el.innerHTML = `<div class="bxrays"></div><div class="bxcrate"><div class="bxin">${crate}</div><div class="bxlid">${lid}</div></div><div class="bxpacks"></div><div class="bxslash"></div><canvas></canvas><div class="flash"></div>`;
  $("#overlay").append(el); const fx = sparks($("canvas", el)), still = calm(), cx = innerWidth / 2, cy = innerHeight * 0.46; let fast = still, wake; const skip = new Promise((r) => (wake = r)), beat = (ms) => (fast ? wait(still ? 0 : 15) : Promise.race([wait(ms), skip]));
  el.onclick = () => { fast = true; wake(); }; const box = $(".bxcrate", el), top = $(".bxlid", el); music.fade(0, 0.25);
  // 1. Cae y rebota
  if (!still) box.animate([{ transform: "translateY(-120vh) rotate(-16deg)", easing: "cubic-bezier(.6,0,.9,.5)" }, { transform: "translateY(0) scale(1.16, .8)", offset: 0.5 }, { transform: "translateY(-34px) scale(.95, 1.08) rotate(3deg)", offset: 0.68 }, { transform: "translateY(0) scale(1.05, .94)", offset: 0.86 }, { transform: "none" }], { duration: 900 });
  await beat(450); sound.boom(0.4); sound.thud(); buzz(60); fx.burst(cx, cy + 90, ["#e8c46a", "#b45cff", "#fff"], 60, 0.9); const drone = sound.drone();
  let r; const shake = still ? 0 : setInterval(() => { box.animate(Array.from({ length: 4 }, () => ({ transform: `translate(${(R() - 0.5) * 9}px, ${(R() - 0.5) * 7}px) rotate(${(R() - 0.5) * 5}deg)` })), { duration: 150 }); fx.suck(cx, cy, "#ffd45c", 10); }, 150);
  await beat(420); for (let i = 1; i < 5 && !fast; i++) { drone.rise(i); sound.step(i); buzz(12 + i * 6); await beat(190); }
  try { r = await req; } catch (e) { clearInterval(shake); drone.stop(); music.fade(1); el.remove(); throw e; }
  clearInterval(shake); drone.stop(0.05); const cards = r.packs.flatMap((p) => p.cards), best = Math.max(...cards.map((c) => (c.market ? Math.max(5, c.tier) : c.tier))), ready = Promise.race([Promise.all(cards.map((c) => photo(c.thumb_path))), wait(7000)]);
  // 2. Revienta la tapa y saltan los cinco sobres
  sound.boom(0.9); sound.whoosh(); buzz([80, 30, 120]); fx.ring(cx, cy, "#ffd45c", 14); fx.burst(cx, cy, ["#ffd45c", "#fff", "#b45cff"], 130, 1.4); fx.foil(cx, cy, 50); el.classList.add("open");
  const art = covers || r.packs.map((p) => { const k = me.collections.find((x) => x.id === p.id); return [k?.cover_path, colNames.get(p.id) || "Colección", colHue.get(p.id) ?? null]; });
  $(".bxpacks", el).innerHTML = art.map(([c, n, h], i) => `<div style="--n:${i - 2}"><div class="hb">${packArt(c, n, h)}</div><div class="ht">${packArt(c, n, h)}</div></div>`).join(""); loadPhotos(el);
  if (!still) { top.animate([{ transform: "none" }, { transform: "translate(120px, -110vh) rotate(540deg)" }], { duration: 750, easing: "cubic-bezier(.2,.6,.6,1)", fill: "forwards" }); box.animate([{ opacity: 1, transform: "none" }, { opacity: 0, transform: "translateY(160px) scale(.7)" }], { duration: 460, delay: 240, fill: "forwards" }); $$(".bxpacks > div", el).forEach((p, i) => { p.animate([{ transform: "translateY(90px) scale(.2)", opacity: 0 }, { transform: `translate(${(i - 2) * 46}%, -46%) scale(1.1) rotate(${(i - 2) * 16 + 360}deg)`, opacity: 1, offset: 0.55 }, { transform: `translate(${(i - 2) * 58}%, ${Math.abs(i - 2) * 7}%) rotate(${(i - 2) * 9 + 360}deg)`, opacity: 1 }], { duration: 850, delay: i * 45, fill: "both", easing: "cubic-bezier(.2,.9,.3,1)" }); setTimeout(() => sound.slide(i * 0.35 - 0.7), 80 + i * 60); }); } else box.remove();
  await beat(1150);
  // 3. Un solo tajo los rasga a la vez
  if (!fast) { sound.suck(0.3); await beat(280); }
  el.classList.add("cut"); sound.rip(0.5); sound.sweep(2600, 260, 0.25, 0.2, "sawtooth"); buzz([20, 20, 140]);
  if (!still) { $(".bxslash", el).animate([{ transform: "translateX(-110%) rotate(-7deg)", opacity: 1 }, { transform: "translateX(110%) rotate(-7deg)", opacity: 1 }], { duration: 260, easing: "ease-in" }); $$(".ht", el).forEach((t, i) => t.animate([{ transform: "none", opacity: 1 }, { transform: `translate(${(i - 2) * 40 + 30}px, -190px) rotate(${90 + i * 30}deg)`, opacity: 0 }], { duration: 620, delay: 110 + i * 26, fill: "forwards", easing: "ease-out" })); setTimeout(() => art.forEach((_, i) => fx.burst(cx + (i - 2) * innerWidth * 0.17, cy - 90, ["#fff", COLOR[Math.min(best, 7)] || "#fff"], 34, 0.9)), 150); }
  await Promise.all([beat(520), ready]); sound.boom(best / 5); fx.ring(cx, cy, "#fff", 15); fx.ring(cx, cy, COLOR[best] || "#fff", 10); fx.burst(cx, cy, ["#fff", COLOR[best] || "#ffd45c", "#b45cff"], 160, 1.5); $(".bxpacks", el).remove(); $(".bxslash", el).remove();
  // 4. Todas las cartas a la mesa, boca abajo, y se giran en ola: las mejores al final
  const list = [...cards].sort((a, b) => rank(a) - rank(b)), news = list.filter((c) => c.is_new).length, world = document.createElement("div"); world.className = "bxtable";
  world.innerHTML = `<div class="bxgrid" style="--cols:${list.length > 20 ? 5 : 4}">${list.map((c, i) => `<button data-i="${i}" aria-label="Carta ${i + 1}"><div class="bxf"><div class="bxb">${backHTML()}</div><div class="bxc">${cardHTML(c)}${c.is_new ? `<em class="nw">Nueva</em>` : ""}</div></div></button>`).join("")}</div><div class="bxend"><p><b>${list.length} cartas</b>, ${news ? `${news} ${news === 1 ? "nueva" : "nuevas"}` : "sin novedades"}</p><button class="btn big">Continuar</button></div>`;
  el.append(world); loadPhotos(world); const cell = $$(".bxgrid button", world), spot = (b) => { const q = b.getBoundingClientRect(); return [q.left + q.width / 2, q.top + q.height / 2]; };
  if (!still) cell.forEach((b) => { const [x, y] = spot(b); b.animate([{ transform: `translate(${cx - x}px, ${cy - y}px) scale(.2) rotate(${(R() - 0.5) * 500}deg)`, opacity: 0 }, { transform: "none", opacity: 1 }], { duration: 620, delay: R() * 160, easing: "cubic-bezier(.2,1.1,.4,1)", fill: "backwards" }); });
  await beat(820); let tone = 0;
  for (const [i, c] of list.entries()) {
    const b = cell[i], T = c.market ? Math.max(5, c.tier) : c.tier, col = c.market ? "#7dffd8" : FX_COLOR[c.effect] || COLOR[c.tier], hot = T >= 4 || c.effect;
    if (T >= 5 && !fast) { b.classList.add("wait"); sound.beat(); buzz(40); const [x, y] = spot(b); fx.suck(x, y, col, 30); await beat(520); b.classList.remove("wait"); }
    b.classList.add("up"); b.style.setProperty("--c", col); if (!fast || T >= 5) { const [x, y] = spot(b); fx.burst(x, y, [col, "#fff"], hot ? 50 : 8, hot ? 1 : 0.5); if (hot) fx.ring(x, y, col, 6); }
    if (!fast) { T >= 4 ? sound.reveal(Math.min(5, T)) : sound.tone([523, 587, 698, 784, 880][tone++ % 5], 0, 0.18, 0.09); sound.snap(); }
    if (T >= 5 && !fast) { sound.boom(T / 5); buzz([90, 30, 160]); const big = document.createElement("div"); big.className = "bxbig"; big.innerHTML = `${cardHTML(c, { full: true })}${label(c, me.rarities.find((q) => q.tier === c.tier).name)}<h2>${esc(c.name)}</h2>`; el.append(big); loadPhotos(big); fx.burst(cx, cy, [col, "#fff"], 130, 1.4); fx.ring(cx, cy, col, 14); await beat(1500); big.classList.add("bye"); setTimeout(() => big.remove(), 260); }
    await beat(hot ? 260 : 85);
  }
  if (fast) sound.reveal(Math.min(5, best)); el.onclick = null; el.classList.add("done"); music.fade(1); await refresh().catch(() => {});
  cell.forEach((b) => (b.onclick = () => { const c = list[+b.dataset.i], big = document.createElement("div"); big.className = "bxbig"; big.innerHTML = `${cardHTML(c, { full: true })}${label(c, me.rarities.find((q) => q.tier === c.tier).name)}<h2>${esc(c.name)}</h2><p class="hint">${c.is_new ? "Nueva en tu álbum" : `Repetida. Copias: ${c.copies}`}</p>`; el.append(big); loadPhotos(big); sound.reveal(Math.min(5, c.tier)); big.onclick = () => big.remove(); }));
  const out = $(".bxend .btn", el); out.onclick = async () => { el.remove(); if (r.frags?.length) (await import("./reliquias.js")).gotFrags(r.frags, route); else route(); }; out.focus({ preventScroll: true });
}
