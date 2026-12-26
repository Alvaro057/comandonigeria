// Brillo que se mueve al inclinar la carta: con el dedo, con el ratón,
// con el giroscopio del móvil o, si no hay nada de eso, con un vaivén suave.
import { calm } from "./ui.js";

let gyro = null, base = null, listening = false;
function onOrient(e) {
  if (e.beta === null || e.gamma === null) return;
  base ??= [e.beta, e.gamma];
  base[0] += (e.beta - base[0]) * 0.01; base[1] += (e.gamma - base[1]) * 0.01;   // se recentra poco a poco
  const c = (v) => Math.max(-1, Math.min(1, v / 22));
  gyro = [c(e.gamma - base[1]), c(e.beta - base[0]), performance.now()];
}
export const needsMotionPermission = () => typeof DeviceOrientationEvent !== "undefined" && !!DeviceOrientationEvent.requestPermission;
export async function askMotion() {
  const ok = !needsMotionPermission() || (await DeviceOrientationEvent.requestPermission()) === "granted";
  if (ok) listen();
  return ok;
}
function listen() { if (!listening) { listening = true; addEventListener("deviceorientation", onOrient); } }

export function tilt(host, { rotate = 13 } = {}) {
  const card = host.querySelector(".card"); if (!card) return;
  const one = (v) => Math.max(-1, Math.min(1, v));
  const set = (X, Y) => {
    const x = one(X), y = one(Y);
    card.style.setProperty("--x", x.toFixed(3)); card.style.setProperty("--y", y.toFixed(3));
    card.style.setProperty("--m", Math.min(1, Math.hypot(x, y)).toFixed(3));
  };
  if (calm()) return set(0.3, -0.3);
  if (!needsMotionPermission()) listen();
  let to = null, x = 0, y = 0, t0 = performance.now();
  // Ratón: la carta mira al cursor. Dedo: se agarra y gira con él, aunque se salga de la carta.
  const slot = host.closest(".slot");
  let grab = null;
  const aim = (e) => { const r = host.getBoundingClientRect(); return [((e.clientX - r.left) / r.width - 0.5) * 2, ((e.clientY - r.top) / r.height - 0.5) * 2]; };
  host.addEventListener("pointerdown", (e) => {
    if (e.pointerType === "mouse" || slot) return;
    grab = { id: e.pointerId, px: e.clientX, py: e.clientY, x, y }; to = [x, y];
    try { host.setPointerCapture(e.pointerId); } catch {}
  });
  host.addEventListener("pointermove", (e) => {
    if (!grab) return void (to = aim(e));
    if (e.pointerId !== grab.id) return;
    const lim = (v) => Math.max(-2.2, Math.min(2.2, v)), w = host.offsetWidth * 0.42;
    to = [lim(grab.x + (e.clientX - grab.px) / w), lim(grab.y + (e.clientY - grab.py) / w)];
  });
  for (const n of ["pointerleave", "pointerup", "pointercancel"]) host.addEventListener(n, () => { if (n === "pointerleave" && grab) return; to = grab = null; });
  // Que ni la hoja se deslice ni iOS intente arrastrar la foto
  if (!slot) for (const n of ["touchstart", "touchmove"]) host.addEventListener(n, (e) => { e.stopPropagation(); if (e.cancelable) e.preventDefault(); }, { passive: false });
  (function loop(now) {
    if (!host.isConnected) return;
    requestAnimationFrame(loop);
    if (slot && !slot.classList.contains("up")) return;
    const s = (now - t0) / 1000, g = gyro && now - gyro[2] < 600 ? gyro : null;
    const [tx, ty] = to || (g ? [g[0], g[1]] : [Math.sin(s * 0.9) * 0.55, Math.cos(s * 0.65) * 0.45]);
    const k = grab ? 0.32 : 0.11; x += (tx - x) * k; y += (ty - y) * k;
    set(x, y);
    if (rotate) card.style.transform = `rotateY(${(x * rotate).toFixed(2)}deg) rotateX(${(-y * rotate).toFixed(2)}deg)`;
  })(t0);
}
