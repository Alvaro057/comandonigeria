// Manda avisos al móvil (Web Push). Solo la llama la base de datos, con un
// secreto que se genera y se guarda allí (private.config).
import { createClient } from "npm:@supabase/supabase-js@2";
import webpush from "npm:web-push@3.6.7";

const secret = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ??
  JSON.parse(Deno.env.get("SUPABASE_SECRET_KEYS") ?? "{}").default;
const db = createClient(Deno.env.get("SUPABASE_URL")!, secret, { auth: { persistSession: false } });
const conf = async () => (await db.rpc("push_config")).data as Record<string, string>;

Deno.serve(async (req) => {
  let c = await conf();
  if (!c?.push_secret || req.headers.get("x-secret") !== c.push_secret) return new Response(null, { status: 403 });
  if (!c.vapid_private) {                    // la primera vez crea las claves
    const k = webpush.generateVAPIDKeys();
    await db.rpc("set_vapid", { p_public: k.publicKey, p_private: k.privateKey });
    c = await conf();
  }
  const b = await req.json();
  if (!b.users?.length) return Response.json({ ready: true });

  const { data: subs } = await db.from("push_subs").select("*").in("user_id", b.users);
  const payload = JSON.stringify({ title: b.title, body: b.body, path: b.path });
  const vapidDetails = { subject: "https://alvaro057.github.io/comandonigeria/", publicKey: c.vapid_public, privateKey: c.vapid_private };
  const sent = await Promise.all((subs ?? []).map(async (s) => {
    try {
      const r = webpush.generateRequestDetails({ endpoint: s.endpoint, keys: { p256dh: s.p256dh, auth: s.auth } }, payload, { vapidDetails, TTL: 43200 });
      const res = await fetch(r.endpoint, { method: "POST", headers: r.headers as HeadersInit, body: r.body, redirect: "manual", signal: AbortSignal.timeout(10000) });
      if (res.status === 404 || res.status === 410) await db.from("push_subs").delete().eq("endpoint", s.endpoint);
      return res.status;
    } catch (e) { console.error(String(e)); return 0; }
  }));
  console.log("avisos", JSON.stringify(sent));
  return Response.json({ sent });
});
