// Cambiar polvo por bits: 2 de polvo por 1 bit, 5 cambios al día. El precio y el límite los manda el servidor.
import { rpc } from "./api.js";
import { $, $$, fmt, icon, sheet, run, toast, sound } from "./ui.js";
export async function cambio(me, done) {
  let { times } = await rpc("change_info"), changed = false; $$("#overlay .sheet").forEach((s) => s.close());
  const w = sheet(`<h2>Cambiar polvo por bits</h2><p class="cb-saldo"><span>${icon("dust", "gem")} <b data-d></b></span><span>${icon("bit", "bitc")} <b data-b></b></span></p><div class="cb-list">${[25, 50, 100].map((n) => `<button data-n="${n}"><span>${icon("dust", "gem")} ${fmt(n * 2)}</span>${icon("next")}<b>${icon("bit", "bitc")} ${fmt(n)}</b></button>`).join("")}</div><p class="hint" data-l></p>`, { cls: "buy cambio", onclose: () => changed && done?.() });
  const show = () => { $("[data-d]", w).textContent = fmt(me.dust); $("[data-b]", w).textContent = fmt(me.bits); $$("[data-n]", w).forEach((b) => (b.disabled = !times || b.dataset.n * 2 > me.dust)); $("[data-l]", w).textContent = !times ? "Ya has hecho los 5 cambios de hoy. Mañana tienes otros 5." : me.dust < 50 ? "Necesitas al menos 50 de polvo." : `Te ${times === 1 ? "queda 1 cambio" : `quedan ${times} cambios`} hoy. El cambio no se puede deshacer.`; };
  $$("[data-n]", w).forEach((b) => (b.onclick = () => run(b, async () => { const r = await rpc("dust_to_bits", { p_bits: +b.dataset.n }); me.dust = r.dust; me.bits = r.bits; times = r.times; changed = true; sound.reveal(2); toast(`+${b.dataset.n} bits`); }).then(show))); show();
}
