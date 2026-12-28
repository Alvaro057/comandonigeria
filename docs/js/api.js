// Conexión con Supabase. La clave "publishable" es pública por diseño:
// los permisos los imponen las reglas de la base de datos.
const URL_ = "https://ipaoxyjwkdcayoiufeyz.supabase.co";
const KEY = "sb_publishable_xxOVm-GUMagtvrlkLC_Aug_aNXVOx_e";
export const sb = window.supabase.createClient(URL_, KEY, { auth: { detectSessionInUrl: false } });

const MSG = {
  NO_MEMBER: "Tu cuenta ya no está en el grupo. Pide otra invitación.",
  NO_PACKS: "No te quedan sobres generales. Espera al próximo gratis o compra uno.",
  BUY_LIMIT: "Ya has comprado hoy todos los sobres de ese tipo que se puede. Mañana puedes comprar más.",
  CLAIMED: "Ya la has recogido hoy.",
  BAD_WISH: "Escribe entre 5 y 300 letras.",
  MANY_WISHES: "Ya has mandado 5 sugerencias hoy. Mañana, más.",
  NO_WISH: "Esa sugerencia ya no admite cambios.",
  BAD_PRICE: "Algún precio no vale. Pon números enteros a partir de 1.",
  BAD_ODDS: "Esas probabilidades no valen. Entre todas no pueden pasar de 100.",
  BAD_ALERT: "Revisa el aviso: falta algo o algún número se pasa del máximo.",
  ALERT_GONE: "Ese aviso ya ha terminado.",
  ALERT_USED: "Ese aviso ya lo has abierto.",
  BAD_EVENT: "Revisa el evento: necesita nombre, fechas en orden y premios con números válidos.",
  EVENT_EMPTY: "Antes de ponerla en marcha, publica al menos una carta con probabilidad.",
  EVENT_WAIT: "Todavía no puedes volver a tirar.",
  NO_EVENT: "Este evento ya ha terminado.",
  NO_PASS: "Ahora mismo no hay ningún pase en marcha, o ya lo tienes pedido.", PASS_OVERLAP: "Ya hay otro pase publicado en esas fechas.", BAD_DATES: "Tiene que terminar después de empezar.", BAD_REWARD: "Hay un premio sin elegir o con una cantidad rara.",
  NO_SONG: "Esa canción ya no está.", SONG_LOCKED: "Todavía no tienes esa canción.",
  BAD_DECK: "Ese mazo no vale: 5 cartas distintas y 2 altas como mucho.", FEW_CARDS: "Todavía no tienes cartas suficientes para un mazo.", FIGHT_LIMIT: "Ya has gastado los retos de hoy. Mañana tienes más.", FIGHT_SAME: "A esa persona ya la has retado dos veces hoy.", NO_DUEL: "Ese combate ya no está en marcha.", DUEL_BUSY: "Ya tienes un combate en marcha.", RIVAL_BUSY: "Ahora mismo está en otro combate.", BAD_MOVE: "Ahora no puedes hacer eso.",
  NO_RELIC: "Esa reliquia ya no está disponible.", HAVE_FRAG: "Ese fragmento ya lo tienes.", FEW_FRAGS: "Todavía no te llegan los fragmentos.",
  NO_BITS: "No te llegan los bits. Se ganan jugando a los minijuegos.", HAVE_IT: "Ese accesorio ya es tuyo.", BOX_LIMIT: "Ya has comprado esa caja hoy. Mañana puedes comprar otra.", NO_MIX: "Ahora mismo solo hay un sobre de colección. Vuelve cuando haya dos.",
  MANY_ORDERS: "Ya tienes 3 pedidos esperando. Espera a que te los entreguen o cancela alguno.", ORDER_DONE: "Ese pedido ya estaba resuelto.", NO_PRODUCT: "Eso ya no está en la tienda.", BAD_GOAL: "Revisa las metas: cada una tiene que ser mayor que la anterior.",
  NOT_DONE: "Todavía no está conseguido.",
  NO_CROWNS: "Te faltan coronas. Se ganan con las misiones y la recompensa diaria.",
  NO_DUST_PACK: "Te falta polvo para comprar un sobre.",
  BAD_SHOWCASE: "Solo puedes enseñar cartas que tengas.",
  BAD_PUSH: "Este navegador no permite los avisos.",
  TOO_MANY_PHOTOS: "Tienes demasiadas fotos pendientes. Espera a que las revisen.",
  TOO_MANY_IDEAS: "Ya tienes 3 colecciones pendientes de revisar.",
  BAD_PHOTO: "Esa foto no se ha podido guardar. Vuelve a probar.",
  BAD_SCORE: "Esa puntuación no cuadra con lo que ha durado la partida, así que no cuenta.",
  BAD_RUN: "Esta partida ha caducado y no se ha guardado.",
  NO_BONUS: "No te quedan sobres de colección. Se compran con coronas.",
  NO_TRADE: "Ese intercambio ya no está pendiente.",
  TRADE_GONE: "Alguno de los dos ya no tiene una de esas cartas.",
  TOO_MANY: "Tienes 10 propuestas sin responder. Cancela alguna antes.",
  BAD_TRADE: "Elige de 1 a 3 cartas distintas por cada lado.",
  NO_USER: "Esa persona ya no está en el grupo.",
  EMPTY_COLLECTION: "Este sobre no está disponible ahora mismo.",
  NO_CARD: "Esa carta ya no está disponible.",
  ALREADY_OWNED: "Ya tienes esa carta.",
  BOND_OWNED: "En Lazos de Sangre solo entran cartas nuevas: esa ya la tiene alguien o ya sale en los sobres.",
  BOND_ONLY: "La rareza Lealtad es solo para Lazos de Sangre.",
  BOND_EMPTY: "Marca al menos a una persona. Si quieres quitarla del todo, retírala.",
  NOT_CRAFTABLE: "Esa carta no se puede fabricar.",
  NO_DUST: "Te falta polvo para fabricarla.",
  BAD_CODE: "Ese código no existe o ha caducado.",
  CODE_USED: "Ya has canjeado ese código.",
  NO_ADMIN: "Solo el administrador puede hacer eso.",
  BAD_NAME: "Ese nombre no vale: usa entre 2 y 20 letras o números.",
  BAD_PASSWORD: "La contraseña debe tener al menos 8 caracteres. Prueba con una menos fácil.",
  BAD_INVITE: "La invitación ya se ha usado o ha caducado. Pide otra al administrador.",
  NAME_TAKEN: "Ese nombre ya está cogido. Prueba con otro.",
  SELF: "No puedes quitarte a ti mismo.",
  "Invalid login credentials": "El nombre o la contraseña no coinciden.",
};
export class AppError extends Error {
  constructor(code) {
    const offline = /fetch|network|load failed/i.test(code);
    super(MSG[code] || (offline ? "Sin conexión. Comprueba internet y vuelve a probar." : "Algo ha fallado. Vuelve a probar en un momento."));
    this.code = code;
    if (!MSG[code]) console.error(code);
  }
}
const ok = ({ data, error }) => { if (error) throw new AppError(error.message); return data; };

// Lo que ya se ha pedido se enseña al momento y se vuelve a pedir por detrás; si ha cambiado, la pantalla se repinta.
// Cualquier acción que cambie algo vacía la memoria, para no enseñar nunca datos viejos.
const READ = new Set(["album", "shop", "wardrobe", "pass_view", "songs_home", "group_members", "get_feed", "achievements", "relics", "my_trades", "trade_people", "get_news", "wishes", "games_state"]), QUIET = /^(my_state|avatars|looks|see_|duel_ping|duel_state|card_info|bond_people|admin_|game_|trade_view)/, kept = new Map();
export const fresh = { on: null };
export const forget = () => kept.clear();
async function ask(fn, args) { return ok(await sb.rpc(fn, args)); }
export async function rpc(fn, args) {
  if (!READ.has(fn)) { try { return await ask(fn, args); } finally { if (!QUIET.test(fn)) forget(); } }
  const k = fn + JSON.stringify(args || 0), old = kept.get(k);
  if (!old) { const d = await ask(fn, args); kept.set(k, JSON.stringify(d)); return d; }
  ask(fn, args).then((d) => { const t = JSON.stringify(d); if (kept.get(k) === old && t !== old) { kept.set(k, t); fresh.on?.(fn); } }).catch(() => {});
  return JSON.parse(old);
}
export const table = async (query) => { try { return ok(await query); } finally { forget(); } };

async function access(body) {
  const { data: { session } } = await sb.auth.getSession();
  let res;
  try {
    res = await fetch(`${URL_}/functions/v1/acceso`, {
      method: "POST",
      headers: { "Content-Type": "application/json", apikey: KEY, ...(session && { Authorization: `Bearer ${session.access_token}` }) },
      body: JSON.stringify(body),
    });
  } catch { throw new AppError("network"); }
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new AppError(data.error || "SERVER");
  return data;
}

// Debe coincidir con slug() en supabase/functions/acceso
const slug = (s) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]/g, "");

export const login = async (name, password) => { const d = ok(await sb.auth.signInWithPassword({ email: `${slug(name) || "x"}@jugadores.comando-tcg.app`, password })); await wipe(); return d; };
export async function join(token, name, password) {
  await access({ action: "join", token, name, password });
  await login(name, password);
}
export const logout = async () => { forget(); photos.forEach((p) => p.then((u) => u && URL.revokeObjectURL(u))); photos.clear(); await wipe(); await sb.auth.signOut({ scope: "local" }); };
export const changePassword = async (password) => ok(await sb.auth.updateUser({ password }));
export const resetPassword = (user) => access({ action: "reset_password", user });
export const removeMember = (user) => access({ action: "remove_member", user });

// Las fotos se bajan con tu sesión: no hay enlaces que se puedan copiar y mandar fuera del grupo.
// Se guardan en este dispositivo para no bajarlas cada vez, y se borran al cerrar sesión o al mes.
const BOX = "comando-fotos", MONTH = 30 * 864e5, MOST = 1500;
let puts = 0, era = 0;
export async function pull(bucket, path) {
  const key = `./_guardado/${bucket}/${encodeURIComponent(path.split("#")[0])}`, mine = era; let box = null;
  try { box = await caches.open(BOX); const r = await box.match(key); if (r && Date.now() - r.headers.get("x-dia") < MONTH) return await r.blob(); } catch {}
  const { data, error } = await sb.storage.from(bucket).download(path); if (error || !data) return null;
  if (box && mine === era) box.put(key, new Response(data, { headers: { "content-type": data.type || "application/octet-stream", "x-dia": String(Date.now()) } })).then(async () => { if (++puts % 60 === 1) { const k = await box.keys(); await Promise.all(k.slice(0, Math.max(0, k.length - MOST)).map((q) => box.delete(q))); } }).catch(() => {});
  return data;
}
const wipe = async () => { era++; try { await caches.delete(BOX); } catch {} };
const photos = new Map();
export function photo(path) {
  if (!path) return Promise.resolve(null);
  if (!photos.has(path)) photos.set(path, pull("fotos", path).catch(() => null).then((b) => { if (!b) { photos.delete(path); return null; } return URL.createObjectURL(b); }));
  return photos.get(path);
}
// Foto lista para subir: WebP, que pesa menos de la mitad; donde no se puede crear (iPhone), JPG
export async function shrink(canvas, q = 0.8) {
  const to = (t, k) => new Promise((ok) => canvas.toBlob(ok, t, k)); let b = await to("image/webp", q);
  if (b?.type !== "image/webp") b = await to("image/jpeg", Math.min(0.9, q + 0.06)); if (!b) throw new Error("blob"); return b;
}
export const upload = async (path, blob) =>
  ok(await sb.storage.from("fotos").upload(path, blob, { contentType: blob.type, cacheControl: "300" }));
export const removeFiles = async (paths) => ok(await sb.storage.from("fotos").remove(paths.filter(Boolean)));
