// Registro con invitación y gestión de cuentas.
// Se despliega con verify_jwt = false porque quien se registra aún no tiene
// sesión; las acciones de administrador comprueban la sesión aquí dentro.
import { createClient } from "npm:@supabase/supabase-js@2";

const url = Deno.env.get("SUPABASE_URL")!;
const secret = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ??
  JSON.parse(Deno.env.get("SUPABASE_SECRET_KEYS") ?? "{}").default;
const db = createClient(url, secret, { auth: { persistSession: false, autoRefreshToken: false } });

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const reply = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...cors, "Content-Type": "application/json" } });

// Debe coincidir con slug() en docs/js/api.js
const slug = (s: string) =>
  s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]/g, "");

async function join(b: { token?: string; name?: string; password?: string }) {
  const name = String(b.name ?? "").trim();
  const username = slug(name);
  const password = String(b.password ?? "");
  if (username.length < 2 || name.length > 20) return reply({ error: "BAD_NAME" }, 400);
  if (password.length < 8 || password.length > 72) return reply({ error: "BAD_PASSWORD" }, 400);

  const token = String(b.token ?? "");
  const { data: role, error: e1 } = await db.rpc("claim_invite", { p_token: token });
  if (e1) throw e1;
  if (!role) return reply({ error: "BAD_INVITE" }, 403);

  const { data, error } = await db.auth.admin.createUser({
    email: `${username}@jugadores.comando-tcg.app`,
    password,
    email_confirm: true,
  });
  if (error) {
    await db.rpc("release_invite", { p_token: token });
    if (error.code === "email_exists") return reply({ error: "NAME_TAKEN" }, 409);
    if (error.code === "weak_password") return reply({ error: "BAD_PASSWORD" }, 400);
    throw error;
  }
  const { error: e2 } = await db.from("profiles")
    .insert({ id: data.user.id, username, display_name: name, role });
  if (e2) {
    await db.auth.admin.deleteUser(data.user.id);
    await db.rpc("release_invite", { p_token: token });
    throw e2;
  }
  return reply({ ok: true });
}

async function adminId(req: Request) {
  const jwt = (req.headers.get("authorization") ?? "").replace(/^Bearer /i, "");
  const { data } = await db.auth.getUser(jwt);
  if (!data.user) return null;
  const { data: p } = await db.from("profiles").select("role").eq("id", data.user.id).maybeSingle();
  return p?.role === "admin" ? data.user.id : null;
}

function tempPassword() {
  const abc = "abcdefghjkmnpqrstuvwxyz23456789";
  return Array.from(crypto.getRandomValues(new Uint8Array(10)), (n) => abc[n % abc.length]).join("");
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: cors });
  if (req.method !== "POST") return reply({ error: "METHOD" }, 405);
  try {
    const b = await req.json();
    if (b.action === "join") return await join(b);

    const me = await adminId(req);
    if (!me) return reply({ error: "NO_ADMIN" }, 403);
    const { data: target } = await db.from("profiles").select("id").eq("id", b.user).maybeSingle();
    if (!target) return reply({ error: "NO_USER" }, 404);

    if (b.action === "reset_password") {
      const password = tempPassword();
      const { error } = await db.auth.admin.updateUserById(target.id, { password });
      if (error) throw error;
      return reply({ password });
    }
    if (b.action === "remove_member") {
      if (target.id === me) return reply({ error: "SELF" }, 400);
      const { error } = await db.auth.admin.deleteUser(target.id);
      if (error) throw error;
      return reply({ ok: true });
    }
    return reply({ error: "ACTION" }, 400);
  } catch (e) {
    console.error(e);
    return reply({ error: "SERVER" }, 500);
  }
});
