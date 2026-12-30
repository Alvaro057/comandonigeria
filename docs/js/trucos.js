// Pisa Alpargatas: las reglas raras del Reto del día y las jugarretas del Duelo. Son las mismas; en el reto duran toda la canción
// [nombre, qué hace, lo que ve quien la recibe]
export const TRUCOS = {
  apagon: ["A oscuras", "Solo se ven las notas cuando ya las tienes encima", "¡Te ha apagado la luz!"],
  prisa: ["Con prisa", "Las notas caen casi el doble de rápido", "¡Te mete prisa!"],
  reves: ["Al revés", "Los carriles van cruzados: la izquierda pisa a la derecha", "¡Te ha cruzado los pies!"],
  tomate: ["Tomatazo", "Tomates estampados en la pista", "¡Tomatazo!"],
  temblor: ["Terremoto", "La pista se mueve de lado a lado", "¡Terremoto!"],
  fantasma: ["Notas fantasma", "Las notas se borran justo antes de llegar", "¡Notas fantasma!"],
  bocabajo: ["Boca abajo", "Las notas suben en vez de bajar"],
  perfecto: ["Todo o nada", "Solo puntúan las perfectas, a 150 cada una"],
};
export const TIRA = ["apagon", "prisa", "reves", "tomate", "temblor", "fantasma"], DURA = 7, CARGA = 18;
const D = { apagon: "M20 14.500A8.500 8.500 0 0 1 9.500 4 8.500 8.500 0 1 0 20 14.500z", prisa: "M3 5l8 7-8 7zM12 5l9 7-9 7z", reves: "M7 3l-5 5 5 5v-3.500h12v-3H7zM17 11l5 5-5 5v-3.500H5v-3h12z", tomate: "M12 7c5-3 9 0 9 5.500S17 21 12 21 3 18 3 12.500 7 4 12 7zM12 7l-1-5 2.500.500L13 6l4-1.500-2.500 3.500h-5L7 4.500z", temblor: "M1 12h4l2.500-8 4 16 4-12 2.500 6 1-2h4", fantasma: "M12 2c5 0 8 3.500 8 8.500V22l-2.700-2.200L14.700 22 12 19.800 9.300 22l-2.600-2.200L4 22V10.500C4 5.500 7 2 12 2zM9 8.500a1.700 2.200 0 1 0 .01 0zM15 8.500a1.700 2.200 0 1 0 .01 0z", bocabajo: "M12 2l7 8h-4.500v5h-5v-5H5zM4 19h16v3H4z", perfecto: "M12 2a10 10 0 1 1 0 20 10 10 0 0 1 0-20zm0 4a6 6 0 1 0 0 12 6 6 0 0 0 0-12zm0 3.500a2.500 2.500 0 1 1 0 5 2.500 2.500 0 0 1 0-5z" };
export const dib = (k) => `<svg class="tdib" viewBox="0 0 24 24" aria-hidden="true"><path d="${D[k]}" ${k === "temblor" ? 'fill="none" stroke="currentColor" stroke-width="2.600" stroke-linejoin="round" stroke-linecap="round"' : 'fill="currentColor" fill-rule="evenodd"'}/></svg>`;
// Los tomates: dónde caen y cómo chorrean. s va de 0 (lejos) a 1 (en la alpargata)
export const tomates = () => [0, 1, 2].map((i) => ({ x: 60 + i * 120 + (Math.random() - 0.5) * 50, s: [0.66, 0.5, 0.78][i] + (Math.random() - 0.5) * 0.1, r: 46 + Math.random() * 16, a: Math.random() * 6, d: i * 0.18 }));
export function pintaTomate(g, x, y, r, a, edad, op) {
  const k = Math.min(1, edad / 0.12), z = r * (0.4 + 0.6 * k) * (1 + 0.25 * Math.max(0, 1 - Math.abs(edad - 0.12) * 8)); g.save(); g.translate(x, y); g.globalAlpha = op;
  g.fillStyle = "#b3161c"; for (let i = 0; i < 3; i++) { const l = z * (0.5 + Math.min(1.6, edad * (0.35 + i * 0.12))); g.beginPath(); g.roundRect((i - 1) * z * 0.5 - z * 0.09, 0, z * 0.18, l, z * 0.09); g.fill(); }
  g.beginPath(); for (let i = 0; i <= 40; i++) { const q = (i / 40) * 6.283, w = z * (0.78 + 0.16 * Math.sin(q * 5 + a) + 0.13 * Math.sin(q * 9 + a * 2)); g[i ? "lineTo" : "moveTo"](Math.cos(q) * w, Math.sin(q) * w * 0.72); } g.closePath(); g.fillStyle = "#d8232a"; g.fill(); g.lineWidth = 2; g.strokeStyle = "#7a0c12"; g.stroke();
  g.fillStyle = "#ff5a4a"; g.beginPath(); g.ellipse(-z * 0.18, -z * 0.14, z * 0.34, z * 0.2, -0.4, 0, 7); g.fill(); g.fillStyle = "#ffe08a"; for (let i = 0; i < 9; i++) { const q = i * 2.4 + a, w = z * 0.16 * Math.sqrt(i + 1); g.beginPath(); g.ellipse(Math.cos(q) * w, Math.sin(q) * w * 0.7, 3.2, 2, q, 0, 7); g.fill(); }
  g.restore();
}
// Lo que está pasando en la pista en cada momento. fijos: toda la canción; lanza(k): durante unos segundos
export function efectos(fijos = []) {
  const F = new Set(fijos), on = new Map(); let toms = null;
  return { F, on, es: (k, t) => F.has(k) || (on.get(k) || -1) > t, hay: (t) => [...on].filter(([, z]) => z > t),
    // Cuánto pesa un efecto: entra y sale suave
    peso(k, t) { if (F.has(k)) return 1; const z = on.get(k); if (!z || z <= t) return 0; const a = this.desde.get(k); return Math.max(0, Math.min(1, (t - a) * 3, (z - t) * 2.5)); }, desde: new Map(),
    mete(k, t) { if (!on.has(k) || on.get(k) <= t) this.desde.set(k, t); on.set(k, Math.max(on.get(k) || 0, t) + DURA); if (on.get(k) - t > DURA * 2) on.set(k, t + DURA * 2); if (k === "tomate") toms = { t, l: tomates() }; },
    limpia(t, s) { for (const [k, z] of on) if (z > t) on.set(k, z - s); }, get toms() { return toms; } };
}
export const chip = (k) => `<span class="regla">${dib(k)}<span><b>${TRUCOS[k][0]}</b><small>${TRUCOS[k][1]}</small></span></span>`;
