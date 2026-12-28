// Lo de la semana: objetivo de grupo y misiones largas.
import { rpc } from "./api.js";
import { $, $$, esc, fmt, ava, gift, loadPhotos } from "./ui.js";
export default async function weekly(app, me, { refresh, head, missionRow, bindMissions, until }) {
  const paint = async () => {
    const g = me.group, done = g.total >= g.goal, lvl = g.tiers.filter((t) => g.mine >= t).length, next = g.tiers[lvl], max = g.tiers[2];
    app.innerHTML = `${head("Esta semana")}
      <section class="goal ${done ? "done" : ""}"><h2>Objetivo del grupo</h2><p class="bigno"><b>${fmt(g.total)}</b> de ${fmt(g.goal)} partidas</p><div class="bar"><i style="width:${Math.min(100, (100 * g.total) / g.goal)}%"></i></div>
        <p class="hint">${done ? "¡Conseguido! El premio se reparte el lunes, así que aún puedes subir el tuyo." : "Cuentan las partidas de todos a cualquier minijuego, hasta 15 al día por persona."} Termina en ${until(g.ends)}.</p>
        <div class="tiers"><div class="bar"><i style="width:${Math.min(100, (100 * g.mine) / max)}%"></i></div>${g.tiers.map((t, i) => `<div class="${g.mine >= t ? "ok" : ""}" style="left:${(100 * t) / max}%"><b>${i + 1}</b><span>${t}</span></div>`).join("")}</div>
        <p>Tú llevas <b>${g.mine}</b>. ${next ? `Con ${next} te llevas ${gift("pack", lvl + 1)}` : `Ya tienes el premio máximo: ${gift("pack", 3)}`}${done ? "." : next ? ", si el grupo llega." : ", si el grupo llega."}</p>
        ${g.top.length ? `<h3>Quién aporta</h3><div class="aport">${g.top.map((x) => `<div>${ava(x.who)}<b>${esc(x.who)}</b><span>${fmt(x.n)}</span></div>`).join("")}</div>` : ""}</section>
      <section class="daily"><div class="sec"><h2>Misiones de la semana</h2><span>${me.weekly.filter((m) => m.claimed).length} de ${me.weekly.length}</span></div>${me.weekly.map(missionRow).join("")}</section>`;
    loadPhotos(app); bindMissions(async () => { me = await refresh(); paint(); });
  };
  await paint();
  if (me.group.prize) { me.group.prize = null; rpc("see_group").catch(() => {}); }
}
