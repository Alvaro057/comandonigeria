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
  const set = (x, y) => {
    card.style.setProperty("--x", x.toFixed(3)); card.style.setProperty("--y", y.toFixed(3));
    card.style.setProperty("--m", Math.min(1, Math.hypot(x, y)).toFixed(3));
  };
  if (calm()) return set(0.3, -0.3);
  if (!needsMotionPermission()) listen();
  let to = null, x = 0, y = 0, t0 = performance.now();
  host.addEventListener("pointermove", (e) => { const r = host.getBoundingClientRect(); to = [((e.clientX - r.left) / r.width - 0.5) * 2, ((e.clientY - r.top) / r.height - 0.5) * 2]; });
  for (const n of ["pointerleave", "pointerup", "pointercancel"]) host.addEventListener(n, () => (to = null));
  const slot = host.closest(".slot");
  (function loop(now) {
    if (!host.isConnected) return;
    requestAnimationFrame(loop);
    if (slot && !slot.classList.contains("up")) return;
    const s = (now - t0) / 1000, g = gyro && now - gyro[2] < 600 ? gyro : null;
    const [tx, ty] = to || (g ? [g[0], g[1]] : [Math.sin(s * 0.9) * 0.55, Math.cos(s * 0.65) * 0.45]);
    x += (tx - x) * 0.11; y += (ty - y) * 0.11;
    set(x, y);
    if (rotate) card.style.transform = `rotateY(${(x * rotate).toFixed(2)}deg) rotateX(${(-y * rotate).toFixed(2)}deg)`;
  })(t0);
}
