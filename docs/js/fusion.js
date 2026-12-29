// Fusión: sueltas bolas con las fotos de tus cartas y dos de la misma rareza se juntan en una de la siguiente.
// La física va aparte del dibujo (pit), y con la misma semilla las bolas salen en el mismo orden para todos.
import { sound } from "./ui.js";
import { photo } from "./api.js";

export const RAD = [0, 15, 20, 27, 35, 44, 55, 67, 80, 94, 108], TOP = 10, L = 22, RT = 338, FLOOR = 614, LINE = 176, DROP = 128;
const PTS = [0, 0, 2, 4, 8, 14, 22, 34, 50, 75, 120], ODDS = [0.26, 0.24, 0.2, 0.17, 0.13], FIRST = 3;   // desde FIRST, las bolas llevan foto: común, poco común…
const COL = ["", "#46e0a0", "#f0c968", "#b4bcc8", "#3fd07a", "#3f93ff", "#b05cff", "#ffb02e", "#ff4560", "#4fe9ff", "#ffe08a"], NAME = ["", "Bit", "Corona", "Común", "Poco común", "Rara", "Épica", "Legendaria", "Mítica", "Secreta", "Comando"];
// Números al azar repetibles
const dice = (txt) => { let h = 2166136261; for (const c of txt) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return () => { h = (h + 0x6d2b79f5) | 0; let x = Math.imul(h ^ (h >>> 15), 1 | h); x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x; return ((x ^ (x >>> 14)) >>> 0) / 4294967296; }; };

export function pit(rnd, on = {}) {
  let B = [], t = 0, chain = 0, last = -99, danger = 0;
  const roll = () => { let r = rnd(), i = 0; while (i < ODDS.length - 1 && (r -= ODDS[i]) > 0) i++; return i + 1; };
  const put = (lv, x, y, age = 0) => { const r = RAD[lv], b = { lv, r, m: r * r, x, y, px: x, py: y, a: 0, age, pop: age ? 1 : 0, hit: false }; B.push(b); return b; };
  const SUB = 4, G = 0.36 / (SUB * SUB);
  const step = () => {
    t++; const dead = new Set(), born = [];
    for (const b of B) { b.age++; b.pop = Math.max(0, b.pop - 0.07); }
    for (let s = 0; s < SUB; s++) {
      for (const b of B) {
        let vx = (b.x - b.px) * 0.9965, vy = (b.y - b.py) * 0.9985; const v = Math.hypot(vx, vy), mx = 4.200; if (v > mx) { vx *= mx / v; vy *= mx / v; }
        b.px = b.x; b.py = b.y; b.x += vx; b.y += vy + G;
      }
      for (let it = 0; it < 4; it++) {
        for (let i = 0; i < B.length; i++) for (let j = i + 1; j < B.length; j++) {
          const p = B[i], q = B[j], dx = q.x - p.x, dy = q.y - p.y, R = p.r + q.r; if (dx > R || dx < -R || dy > R || dy < -R) continue;
          const d2 = dx * dx + dy * dy; if (d2 >= R * R) continue; if (dead.has(p) || dead.has(q)) continue;
          if (p.lv === q.lv && p.age > 3 && q.age > 3) { dead.add(p); dead.add(q); born.push([p, q]); continue; }
          const d = Math.sqrt(d2) || 0.01, nx = dx / d, ny = dy / d, o = (R - d) * 0.8, w = q.m / (p.m + q.m); p.x -= nx * o * w; p.y -= ny * o * w; q.x += nx * o * (1 - w); q.y += ny * o * (1 - w);
          if (!p.hit || !q.hit) { p.hit = q.hit = true; on.knock?.(p, q); }
          // Roce: se frenan una a otra a lo largo del contacto
          const tx = -ny, ty = nx, sl = ((q.x - q.px) - (p.x - p.px)) * tx + ((q.y - q.py) - (p.y - p.py)) * ty, f = sl * 0.03; p.px -= tx * f * w; p.py -= ty * f * w; q.px += tx * f * (1 - w); q.py += ty * f * (1 - w);
        }
        for (const b of B) {
          if (b.x < L + b.r) { b.x = L + b.r; if (b.px > b.x) b.px = b.x; } else if (b.x > RT - b.r) { b.x = RT - b.r; if (b.px < b.x) b.px = b.x; }
          if (b.y > FLOOR - b.r) { b.y = FLOOR - b.r; b.py = b.y; b.px += (b.x - b.px) * 0.02; if (!b.hit) { b.hit = true; on.knock?.(b); } }
        }
      }
      for (const b of B) b.a += (b.x - b.px) / b.r;
    }
    if (dead.size) {
      B = B.filter((b) => !dead.has(b));
      for (const [p, q] of born) {
        chain = t - last < 48 ? chain + 1 : 1; last = t; const x = (p.x + q.x) / 2, y = (p.y + q.y) / 2, mul = 1 + Math.min(4, chain - 1) * 0.25;
        if (p.lv === TOP) { const gone = B.filter((b) => b.lv <= 5); B = B.filter((b) => b.lv > 5); on.merge?.({ lv: TOP + 1, x, y, pts: Math.round(400 * mul), chain, gone }); continue; }
        const lv = p.lv + 1, b = put(lv, Math.max(L + RAD[lv], Math.min(RT - RAD[lv], x)), Math.min(FLOOR - RAD[lv], y), 1); b.hit = true; b.a = (p.a + q.a) / 2;
        for (const o of B) if (o !== b) { const dx = o.x - b.x, dy = o.y - b.y, d = Math.hypot(dx, dy) || 1, gap = d - o.r - b.r; if (gap < 14) { const f = 0.55 * (b.m / (b.m + o.m)); o.px -= (dx / d) * f; o.py -= (dy / d) * f; } }
        on.merge?.({ lv, x: b.x, y: b.y, pts: Math.round(PTS[lv] * mul), chain });
      }
    }
    // Si algo ya asentado pasa de la raya dos segundos y medio seguidos, se acaba
    const over = B.some((b) => b.age > 70 && b.y - b.r < LINE); danger = over ? danger + 1 : Math.max(0, danger - 3); return danger < 150;
  };
  return { roll, put, step, get balls() { return B; }, get danger() { return danger / 150; }, get chain() { return t - last < 48 ? chain : 0; } };
}

// ── Fotos: una carta tuya de cada rareza, distinta en cada partida ──
let OWN = [];
export const setOwn = (l) => (OWN = l.filter((c) => c.tier < 8 && !c.market));
// Una foto tuya de esa rareza, al azar. null si no tienes
export async function face(tier) { const l = OWN.filter((c) => c.tier === tier), c = l[(Math.random() * l.length) | 0]; if (!c) return null; try { const u = await photo(c.thumb_path); if (!u) return null; const i = new Image(); i.src = u; await i.decode(); return i; } catch { return null; } }
const S3 = 2.600;
function base(lv) {   // la bola sin foto, por si no tienes de esa rareza
  const r = RAD[lv] * S3, c = document.createElement("canvas"); c.width = c.height = Math.ceil(r * 2); const g = c.getContext("2d"); g.translate(r, r);
  const k = g.createRadialGradient(-r * 0.3, -r * 0.4, r * 0.1, 0, 0, r); k.addColorStop(0, "#fff"); k.addColorStop(0.25, COL[lv]); k.addColorStop(1, "#12081f"); g.fillStyle = k; g.beginPath(); g.arc(0, 0, r, 0, 7); g.fill(); return c;
}
function dress(lv, img, kit) {
  const c = base(lv), g = c.getContext("2d"), r = c.width / 2, w = r * (lv < 5 ? 0.13 : 0.1);
  if (img) { const iw = img.naturalWidth, ih = img.naturalHeight, s = Math.min(iw, ih), sy = Math.max(0, (ih - s) * 0.3); g.save(); g.beginPath(); g.arc(0, 0, r - w, 0, 7); g.clip(); g.drawImage(img, (iw - s) / 2, sy, s, s, -r, -r, r * 2, r * 2); g.restore(); }
  else if (lv === 1) { g.fillStyle = "#04261a"; g.font = `700 ${r * 1.050}px Outfit, sans-serif`; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText("B", 0, r * 0.06); }
  else kit.crown(g, 0, r * 0.05, (r * 1.150) / 100, lv === TOP ? "#5b1fa0" : lv === 2 ? "#5e3904" : "#ffffffd0", null);
  g.lineWidth = w; g.strokeStyle = COL[lv]; g.beginPath(); g.arc(0, 0, r - w / 2 - 0.5, 0, 7); g.stroke(); g.lineWidth = Math.max(1.500, w * 0.18); g.strokeStyle = "#0a0416"; g.beginPath(); g.arc(0, 0, r - w, 0, 7); g.stroke(); return c;
}
const shine = (g, x, y, r) => { g.fillStyle = "#ffffff30"; g.beginPath(); g.ellipse(x - r * 0.3, y - r * 0.52, r * 0.36, r * 0.17, -0.5, 0, 7); g.fill(); };

export function fusion(k, kit, seed) {
  const { W, R, clamp, lerp, crown } = kit, rnd = dice(seed || `${Date.now()}${R()}`), IMG = []; for (let l = 1; l <= TOP; l++) IMG[l] = dress(l, null, kit);
  for (let l = FIRST; l < TOP; l++) face(l - FIRST + 1).then((i) => i && (IMG[l] = dress(l, i, kit)));
  let x = W / 2, to = x, cur, next, wait = 0, aim = false, dead = 0, best = 0, dir = 0, rings = [], t = 0, quiet = 0, drops = 0;
  const P = pit(rnd, {
    knock: (p) => { if (t - quiet > 5) { quiet = t; sound.noise(0.05, 260 + 900 / p.r * 8, 0.07); } },
    merge: (m) => {
      const c = COL[Math.min(TOP, m.lv)], big = m.lv >= 7; rings.push({ x: m.x, y: m.y, r: RAD[Math.min(TOP, m.lv)], l: 1, c });
      k.add(m.pts, m.x, m.y - 10, m.lv > TOP ? "¡Comando total!" : m.chain > 1 ? `Cadena de ${m.chain}  +${m.pts}` : m.lv > best && m.lv > 6 ? `¡${NAME[m.lv]}!` : undefined); best = Math.max(best, m.lv);
      k.burst(m.x, m.y, c, big ? 20 + m.lv * 4 : 8 + m.lv * 2, RAD[Math.min(TOP, m.lv)] * 0.5); for (const b of m.gone || []) k.burst(b.x, b.y, COL[b.lv], 8, b.r * 0.5);
      sound.tone(kit.note(Math.min(16, m.lv + m.chain - 1)), 0, 0.35 + m.lv * 0.05, 0.12); if (m.chain > 1) sound.tone(kit.note(Math.min(18, m.lv + m.chain + 1)), 0.06, 0.4, 0.08);
      if (big) { k.shake(m.lv); sound.boom(0.35 + (m.lv - 7) * 0.2); } if (m.lv >= 9) { k.flash(c); sound.reveal(m.lv > 9 ? 6 : 5); } k.buzz(big ? [20, 20, 40] : 10);
    },
  });
  cur = P.roll(); next = P.roll();
  const lim = (v) => clamp(v, L + RAD[cur] + 1, RT - RAD[cur] - 1);
  const drop = () => { if (wait || dead) return; x = lim(to); P.put(cur, x + (R() - 0.5) * 0.4, DROP); drops++; sound.tone(180, 0, 0.09, 0.05); k.buzz(6); cur = next; next = P.roll(); wait = 34; to = lim(to); };
  const ball = (g, lv, px, py, a = 0, z = 1) => { const r = RAD[lv] * z; g.save(); g.translate(px, py); g.rotate(a); g.drawImage(IMG[lv], -r, -r, r * 2, r * 2); g.restore(); if (r > 12) shine(g, px, py, r); };
  return {
    hover: true, debug: () => ({ P, cur, next, wait, dead, drops, x }), drop,
    tap(a, b) { if (b < 70) return; aim = true; to = lim(a); }, move(a) { to = lim(a); }, release() { if (aim) { aim = false; drop(); } }, space: drop,
    arrows(code, on) { const d = { ArrowLeft: -1, ArrowRight: 1 }[code]; if (d) dir = on ? d : dir === d ? 0 : dir; else if (code === "ArrowDown" && on) drop(); },
    update() {
      t++; if (dir) to = lim(to + dir * 4.500); x = lerp(x, lim(to), 0.45); if (wait) wait--; for (const r of rings) r.l -= 0.045; rings = rings.filter((r) => r.l > 0);
      if (dead) { dead++; if (dead % 5 === 0 && P.balls.length) { const b = P.balls.splice(P.balls.reduce((m, q, i, l) => (q.y < l[m].y ? i : m), 0), 1)[0]; k.burst(b.x, b.y, COL[b.lv], 12, b.r * 0.6); sound.tone(120 + b.y / 4, 0, 0.1, 0.06); } if (dead === 110) k.over(); return; }
      if (!P.step()) { dead = 1; aim = false; k.shake(14); k.flash("#ff4560"); sound.sweep(300, 50, 0.9, 0.3, "sawtooth"); sound.boom(1); k.buzz([80, 40, 160]); }
    },
    draw(g) {
      // Bote
      const hot = P.danger, k1 = g.createLinearGradient(0, LINE, 0, FLOOR); k1.addColorStop(0, "#0d071bb0"); k1.addColorStop(1, "#1c0e36e0"); g.fillStyle = k1; g.beginPath(); g.roundRect(L - 6, LINE - 30, RT - L + 12, FLOOR - LINE + 36, [0, 0, 20, 20]); g.fill();
      g.strokeStyle = hot > 0.02 ? "#ff4560" : "#8f5fd6"; g.lineWidth = 5; g.lineCap = "round"; g.beginPath(); g.moveTo(L - 3, LINE - 30); g.lineTo(L - 3, FLOOR - 14); g.quadraticCurveTo(L - 3, FLOOR + 3, L + 14, FLOOR + 3); g.lineTo(RT - 14, FLOOR + 3); g.quadraticCurveTo(RT + 3, FLOOR + 3, RT + 3, FLOOR - 14); g.lineTo(RT + 3, LINE - 30); g.stroke();
      g.strokeStyle = hot > 0.02 ? `rgba(255,69,96,${0.6 + Math.sin(t / 4) * 0.4})` : "#ffffff40"; g.lineWidth = hot > 0.02 ? 3 : 2; g.setLineDash([7, 8]); g.beginPath(); g.moveTo(L + 4, LINE); g.lineTo(RT - 4, LINE); g.stroke(); g.setLineDash([]);
      // Guía y bola que toca
      if (!dead) {
        if (!wait) { g.strokeStyle = "#ffffff2e"; g.lineWidth = 2; g.setLineDash([2, 9]); g.beginPath(); g.moveTo(x, DROP + RAD[cur] + 4); g.lineTo(x, FLOOR - 6); g.stroke(); g.setLineDash([]); }
        const z = wait ? 1 - wait / 34 : 1; if (z > 0.05) ball(g, cur, x, DROP, 0, z);
      }
      for (const b of P.balls) ball(g, b.lv, b.x, b.y, b.a, 1 + Math.sin(b.pop * Math.PI) * 0.13);
      for (const r of rings) { g.globalAlpha = r.l; g.strokeStyle = r.c; g.lineWidth = 5 * r.l; g.beginPath(); g.arc(r.x, r.y, r.r * (1.750 - r.l * 0.7), 0, 7); g.stroke(); } g.globalAlpha = 1;
      // Siguiente
      g.fillStyle = "#0a0416a0"; g.beginPath(); g.roundRect(12, 14, 68, 74, 16); g.fill(); g.fillStyle = "#cdbfe6"; g.font = "500 13px Outfit, sans-serif"; g.textAlign = "center"; g.fillText("Siguiente", 46, 31); ball(g, next, 46, 60, 0, Math.min(1, 21 / RAD[next]));
      if (!drops && !dead) k.hint(g, "Arrastra y suelta", 330);
    },
  };
}
