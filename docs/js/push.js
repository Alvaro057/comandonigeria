// Avisos en el móvil
import { rpc } from "./api.js";

export const isApp = () => matchMedia("(display-mode: standalone)").matches || !!navigator.standalone;
export const isIOS = () => /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.maxTouchPoints > 1 && /mac/i.test(navigator.userAgent));
export const canPush = () => "serviceWorker" in navigator && "PushManager" in window && "Notification" in window;

const current = async () => { const r = await navigator.serviceWorker.getRegistration(); return r ? r.pushManager.getSubscription() : null; };
export const pushOn = async () => canPush() && Notification.permission === "granted" && !!(await current());

export async function enablePush(vapid) {
  if ((await Notification.requestPermission()) !== "granted") return false;
  const reg = await navigator.serviceWorker.ready;
  const key = Uint8Array.from(atob(vapid.replace(/-/g, "+").replace(/_/g, "/")), (c) => c.charCodeAt(0));
  const s = (await reg.pushManager.getSubscription()) || (await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: key }));
  const j = s.toJSON();
  await rpc("save_push", { p_endpoint: j.endpoint, p_p256dh: j.keys.p256dh, p_auth: j.keys.auth });
  return true;
}
export async function disablePush() {
  const s = canPush() && (await current());
  if (!s) return;
  await rpc("drop_push", { p_endpoint: s.endpoint }).catch(() => {});
  await s.unsubscribe();
}
