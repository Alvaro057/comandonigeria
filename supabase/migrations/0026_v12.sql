-- V-1.2: bits, tienda, vestuario, pedidos, objetivo de grupo y misiones semanales
alter table public.profiles add column if not exists bits int not null default 0 check (bits >= 0), add column if not exists look jsonb not null default '{}', add column if not exists play_day date, add column if not exists plays_today int not null default 0,
  add column if not exists bits_today int not null default 0, add column if not exists box_day date, add column if not exists box_general int not null default 0, add column if not exists box_mixed int not null default 0;
alter table public.settings add column if not exists bits_game int not null default 5 check (bits_game between 0 and 100), add column if not exists bits_day int not null default 60 check (bits_day between 0 and 1000),
  add column if not exists box_limit int not null default 1 check (box_limit between 0 and 20), add column if not exists acc_days int not null default 2 check (acc_days between 1 and 30),
  add column if not exists group_goal int not null default 500 check (group_goal between 10 and 100000), add column if not exists group_tiers int[] not null default '{20,50,90}' check (cardinality(group_tiers) = 3);
grant update (bits_game, bits_day, box_limit, acc_days) on public.settings to authenticated;

-- Dar cualquier cosa del juego
create function private.give(uid uuid, k text, amount int) returns void language plpgsql security definer set search_path to '' as $$
begin
  if amount <= 0 then return; end if;
  if k not in ('dust', 'crowns', 'bits', 'pack', 'special') then raise exception 'BAD_KIND'; end if;
  update public.profiles set dust = dust + case when k = 'dust' then amount else 0 end, crowns = crowns + case when k = 'crowns' then amount else 0 end, bits = bits + case when k = 'bits' then amount else 0 end,
    bonus_packs = bonus_packs + case when k = 'pack' then amount else 0 end, special_packs = special_packs + case when k = 'special' then amount else 0 end where id = uid;
end $$;

-- ── Objetivo de grupo ──
create table public.group_weeks (week date primary key, goal int not null, closed boolean not null default false, total int);
create table public.group_plays (week date not null, user_id uuid not null references public.profiles (id) on delete cascade, plays int not null default 0, prize int, seen boolean not null default false, primary key (week, user_id));
create index on public.group_plays (user_id);
alter table public.group_weeks enable row level security; alter table public.group_plays enable row level security; revoke all on public.group_weeks, public.group_plays from anon, authenticated;

-- Cada partida válida, sea del juego que sea, pasa por aquí: bits con tope diario y aportación al grupo (15 al día como mucho)
create function private.count_play(uid uuid) returns int language plpgsql security definer set search_path to '' as $$
declare p public.profiles; s public.settings; wk date := private.week_of(private.today()); g int; t int; goal_now int;
begin
  select * into s from public.settings; select * into p from public.profiles where id = uid for update;
  if p.play_day is distinct from private.today() then p.plays_today := 0; p.bits_today := 0; end if;
  g := greatest(0, least(s.bits_game, s.bits_day - p.bits_today));
  update public.profiles set play_day = private.today(), plays_today = p.plays_today + 1, bits_today = p.bits_today + g, bits = bits + g where id = uid;
  if p.plays_today < 15 then
    insert into public.group_weeks (week, goal) values (wk, s.group_goal) on conflict do nothing;
    select goal into goal_now from public.group_weeks where week = wk for update;
    insert into public.group_plays as x (week, user_id, plays) values (wk, uid, 1) on conflict (week, user_id) do update set plays = x.plays + 1;
    select sum(plays) into t from public.group_plays where week = wk;
    if t = goal_now then perform private.push(array(select user_id from public.group_plays where week = wk), '¡Objetivo del grupo conseguido!', 'Entre todos habéis hecho ' || t || ' partidas. El premio llega el lunes, y aún puedes subir el tuyo.', '#/misiones'); end if;
  end if;
  return g;
end $$;
create function private.close_group() returns void language plpgsql security definer set search_path to '' as $$
declare w public.group_weeks; s public.settings; t int; x record;
begin
  select * into s from public.settings;
  for w in select * from public.group_weeks where not closed and week < private.week_of(private.today()) order by week for update loop
    select coalesce(sum(plays), 0) into t from public.group_plays where week = w.week;
    update public.group_weeks set closed = true, total = t where week = w.week;
    if t >= w.goal then
      for x in select user_id, case when plays >= s.group_tiers[3] then 3 when plays >= s.group_tiers[2] then 2 else 1 end as n from public.group_plays where week = w.week and plays >= s.group_tiers[1] loop
        perform private.give(x.user_id, 'pack', x.n); update public.group_plays set prize = x.n where week = w.week and user_id = x.user_id;
        perform private.push(array[x.user_id], 'Premio del objetivo de grupo', '+' || x.n || case when x.n = 1 then ' sobre' else ' sobres' end || ' del Comando por tus partidas de la semana.', '#/sobre');
      end loop;
    end if;
    -- El siguiente se ajusta a lo que de verdad jugáis
    update public.settings set group_goal = greatest(100, least(5000, (round((w.goal + t) / 2.0 * 1.05 / 10) * 10)::int)) where id;
  end loop;
end $$;
create function private.group_state(uid uuid) returns json language sql stable security definer set search_path to '' as $$
  with w as (select private.week_of(private.today()) as wk), g as (select coalesce((select goal from public.group_weeks, w where week = w.wk), s.group_goal) as goal, s.group_tiers as tiers from public.settings s)
  select json_build_object('goal', g.goal, 'tiers', g.tiers, 'total', (select coalesce(sum(plays), 0) from public.group_plays, w where week = w.wk), 'mine', coalesce((select plays from public.group_plays, w where week = w.wk and user_id = uid), 0),
    'ends', ((w.wk + 7)::timestamp at time zone 'Europe/Madrid'), 'prize', (select sum(prize) from public.group_plays where user_id = uid and prize is not null and not seen),
    'top', (select coalesce(json_agg(json_build_object('who', p.display_name, 'n', x.plays) order by x.plays desc, p.display_name), '[]') from public.group_plays x join public.profiles p on p.id = x.user_id, w where x.week = w.wk)) from g, w;
$$;
create function public.see_group() returns void language sql security definer set search_path to '' as $$ update public.group_plays set seen = true where user_id = auth.uid() and prize is not null and not seen; $$;
-- Lo jugado hoy (lunes) ya cuenta
insert into public.group_weeks (week, goal) select private.week_of(private.today()), group_goal from public.settings;
insert into public.group_plays (week, user_id, plays) select private.week_of(private.today()), user_id, least(15, count(*)) from public.game_runs where day = private.today() and score > 0 group by user_id;
update public.profiles p set play_day = private.today(), plays_today = x.n from (select user_id, count(*)::int n from public.game_runs where day = private.today() and score > 0 group by 1) x where x.user_id = p.id;

-- ── Misiones, diarias y semanales, con metas y premios ajustables ──
create table public.missions (key text primary key, weekly boolean not null, pos int not null, goal int not null check (goal between 1 and 100000), kind text not null check (kind in ('dust', 'crowns', 'bits', 'pack', 'special')), n int not null check (n between 1 and 10000), active boolean not null default true);
alter table public.missions enable row level security; revoke all on public.missions from anon, authenticated;
insert into public.missions (key, weekly, pos, goal, kind, n) values ('open', false, 1, 2, 'crowns', 15), ('play', false, 2, 3, 'crowns', 15), ('new', false, 3, 1, 'crowns', 20), ('earn', false, 3, 30, 'crowns', 20), ('open3', false, 3, 3, 'crowns', 20),
  ('w:open', true, 1, 20, 'pack', 2), ('w:play', true, 2, 40, 'crowns', 60), ('w:new', true, 3, 10, 'special', 1), ('w:trade', true, 4, 2, 'crowns', 40), ('w:daily', true, 5, 12, 'special', 1), ('w:group', true, 7, 1, 'crowns', 60);
create or replace function private.missions(uid uuid) returns json language sql stable security definer set search_path to '' as $$
  with d as (select private.today() as t, private.today()::timestamp at time zone 'Europe/Madrid' as t0, (private.today() - date '2026-12-26') % 3 as r),
  opened as (select count(*) as n from public.pack_opens, d where user_id = uid and opened_at >= d.t0),
  m(key, have) as (
    select 'open', (select n from opened)
    union all select 'play', (select count(*) from public.game_runs, d where user_id = uid and day = d.t and daily and score > 0)
    union all select 'new', (select count(*) from public.owned_cards, d where user_id = uid and first_at >= d.t0) from d where r = 0
    union all select 'earn', (select coalesce(sum(dust), 0) from public.game_runs, d where user_id = uid and day = d.t) from d where r = 1
    union all select 'open3', (select n from opened) from d where r = 2)
  select coalesce(json_agg(json_build_object('key', k.key, 'goal', k.goal, 'have', least(m.have, k.goal), 'reward', k.n, 'kind', k.kind,
    'claimed', exists (select 1 from public.claims c, d where c.user_id = uid and c.day = d.t and c.key = k.key)) order by k.pos), '[]') from m join public.missions k on k.key = m.key and k.active and not k.weekly;
$$;
create function private.weekly(uid uuid) returns json language sql stable security definer set search_path to '' as $$
  with d as (select private.week_of(private.today()) as wk, private.week_of(private.today())::timestamp at time zone 'Europe/Madrid' as t0),
  g as (select (private.group_state(uid)) as j),
  m(key, have, goal) as (
    select 'w:open', (select count(*) from public.pack_opens, d where user_id = uid and opened_at >= d.t0), null::int
    union all select 'w:play', coalesce((select plays from public.group_plays, d where week = d.wk and user_id = uid), 0), null
    union all select 'w:new', (select count(*) from public.owned_cards, d where user_id = uid and first_at >= d.t0), null
    union all select 'w:trade', (select count(distinct case when from_user = uid then to_user else from_user end) from public.trades, d where status = 'accepted' and resolved_at >= d.t0 and uid in (from_user, to_user)), null
    union all select 'w:daily', (select count(*) from public.claims c, d where c.user_id = uid and c.day >= d.wk and c.key not like 'w:%'), null
    union all select 'w:group', (select case when (j ->> 'mine')::int >= (j -> 'tiers' ->> 0)::int then (j ->> 'total')::int else least((j ->> 'total')::int, (j ->> 'goal')::int - 1) end from g), (select (j ->> 'goal')::int from g))
  select coalesce(json_agg(json_build_object('key', k.key, 'goal', coalesce(m.goal, k.goal), 'have', least(m.have, coalesce(m.goal, k.goal)), 'reward', k.n, 'kind', k.kind,
    'claimed', exists (select 1 from public.claims c, d where c.user_id = uid and c.day = d.wk and c.key = k.key)) order by k.pos), '[]') from m join public.missions k on k.key = m.key and k.active and k.weekly;
$$;
create or replace function public.claim_mission(p_key text) returns integer language plpgsql security definer set search_path to '' as $$
declare uid uuid := auth.uid(); m json; wk boolean := p_key like 'w:%';
begin
  perform 1 from public.profiles where id = uid for update;
  if not found then raise exception 'NO_MEMBER'; end if;
  select x into m from json_array_elements(case when wk then private.weekly(uid) else private.missions(uid) end) x where x ->> 'key' = p_key;
  if m is null or (m ->> 'have')::int < (m ->> 'goal')::int then raise exception 'NOT_DONE'; end if;
  insert into public.claims values (uid, case when wk then private.week_of(private.today()) else private.today() end, p_key) on conflict do nothing;
  if not found then raise exception 'CLAIMED'; end if;
  perform private.give(uid, m ->> 'kind', (m ->> 'reward')::int);
  return (m ->> 'reward')::int;
end $$;
create function public.admin_missions() returns json language plpgsql stable security definer set search_path to '' as $$
begin
  if not private.is_admin() then raise exception 'NO_ADMIN'; end if;
  return json_build_object('list', (select json_agg(m order by m.weekly, m.pos, m.key) from public.missions m), 'group', private.group_state(auth.uid()), 'next', (select group_goal from public.settings));
end $$;
create function public.save_missions(p_list jsonb, p_goal int, p_tiers int[]) returns void language plpgsql security definer set search_path to '' as $$
begin
  if not private.is_admin() then raise exception 'NO_ADMIN'; end if;
  if p_goal not between 10 and 100000 or cardinality(p_tiers) <> 3 or p_tiers[1] < 1 or p_tiers[2] <= p_tiers[1] or p_tiers[3] <= p_tiers[2] then raise exception 'BAD_GOAL'; end if;
  update public.missions m set goal = coalesce((x ->> 'goal')::int, m.goal), kind = x ->> 'kind', n = (x ->> 'n')::int, active = (x ->> 'active')::boolean from jsonb_array_elements(p_list) x where x ->> 'key' = m.key;
  update public.settings set group_goal = p_goal, group_tiers = p_tiers where id;
  insert into public.group_weeks (week, goal) values (private.week_of(private.today()), p_goal) on conflict (week) do update set goal = excluded.goal;
end $$;

-- ── Sobres guardados de una colección concreta (cajas y premios): valen aunque ya haya rotado ──
create table public.user_packs (user_id uuid not null references public.profiles (id) on delete cascade, collection_id uuid not null references public.collections (id) on delete cascade, qty int not null default 0 check (qty >= 0), primary key (user_id, collection_id));
create index on public.user_packs (collection_id);
alter table public.user_packs enable row level security; revoke all on public.user_packs from anon, authenticated;

-- ── Accesorios ──
create table public.accessories (id uuid primary key default gen_random_uuid(), kind text not null check (kind in ('frame', 'back', 'title', 'fx', 'banner', 'cardframe', 'song')), style text not null check (char_length(style) between 1 and 60), name text not null check (char_length(name) between 1 and 40),
  price int not null default 100 check (price between 60 and 200), image_path text, active boolean not null default true, exclusive boolean not null default false, created_at timestamptz not null default now());
create table public.user_accessories (user_id uuid not null references public.profiles (id) on delete cascade, accessory_id uuid not null references public.accessories (id) on delete cascade, at timestamptz not null default now(), primary key (user_id, accessory_id));
create index on public.user_accessories (accessory_id);
alter table public.accessories enable row level security; alter table public.user_accessories enable row level security;
revoke all on public.accessories, public.user_accessories from anon, authenticated;
grant select, insert, update on public.accessories to authenticated;
create policy "admin ve accesorios" on public.accessories for select to authenticated using ((select private.is_admin()));
create policy "admin crea accesorios" on public.accessories for insert to authenticated with check ((select private.is_admin()));
create policy "admin cambia accesorios" on public.accessories for update to authenticated using ((select private.is_admin())) with check ((select private.is_admin()));
insert into public.accessories (kind, style, name, price, created_at) select k, s, n, p, '2026-12-01' from (values
  ('frame', 'oro', 'Aro de oro', 100), ('frame', 'neon', 'Neón', 80), ('frame', 'llamas', 'En llamas', 140), ('frame', 'arcoiris', 'Arcoíris', 180), ('frame', 'laurel', 'Laurel', 120), ('frame', 'nigeria', 'Bandera', 60),
  ('back', 'oro', 'Lingote', 180), ('back', 'neon', 'Neón', 120), ('back', 'nigeria', 'Orgullo nigeriano', 80), ('back', 'galaxia', 'Galaxia', 160), ('back', 'naipe', 'Naipe', 100), ('back', 'carbono', 'Carbono', 140),
  ('title', 'Presidente de Nigeria', 'Presidente de Nigeria', 200), ('title', 'Cuñado legendario', 'Cuñado legendario', 100), ('title', 'Manco oficial', 'Manco oficial', 60), ('title', 'Ministro de Repetidas', 'Ministro de Repetidas', 80), ('title', 'Rey del polvo', 'Rey del polvo', 80), ('title', 'Siempre llega tarde', 'Siempre llega tarde', 60),
  ('title', 'Abre y llora', 'Abre y llora', 60), ('title', 'El que nunca paga', 'El que nunca paga', 80), ('title', 'Suerte sospechosa', 'Suerte sospechosa', 100), ('title', 'Cara de común', 'Cara de común', 60), ('title', 'Jefe de la timba', 'Jefe de la timba', 120), ('title', 'Mítico en su casa', 'Mítico en su casa', 100),
  ('fx', 'destellos', 'Destellos', 100), ('fx', 'fuego', 'Brasas', 160), ('fx', 'corazones', 'Corazones', 80), ('fx', 'burbujas', 'Burbujas', 80), ('fx', 'billetes', 'Lluvia de billetes', 200),
  ('banner', 'atardecer', 'Atardecer', 80), ('banner', 'neon', 'Ciudad de neón', 120), ('banner', 'selva', 'Selva', 100), ('banner', 'terciopelo', 'Terciopelo rojo', 140), ('banner', 'cosmos', 'Cosmos', 160), ('banner', 'oro', 'Cámara acorazada', 200),
  ('cardframe', 'fino', 'Línea fina', 120), ('cardframe', 'deco', 'Art déco', 180), ('cardframe', 'gotico', 'Gótico', 200), ('cardframe', 'circuito', 'Circuito', 160)) v(k, s, n, p);

-- Escaparate: uno de cada tipo y dos títulos, el mismo para todos, y cambia solo cada acc_days días
create function private.shop_now() returns table (id uuid) language sql stable security definer set search_path to '' as $$
  with t as (select (private.today() - date '2026-12-28') / acc_days as n, date '2026-12-28' + ((private.today() - date '2026-12-28') / acc_days) * acc_days as since from public.settings),
  a as (select x.id, x.kind, row_number() over (partition by x.kind order by md5(x.id::text || t.n)) as r from public.accessories x, t where x.active and not x.exclusive and (x.created_at at time zone 'Europe/Madrid')::date < t.since)
  select a.id from a where r = 1 or (kind = 'title' and r = 2);
$$;

-- ── Pedidos: el pago se hace fuera de la app ──
create table public.products (key text primary key, pos int not null, name text not null, cents int not null check (cents between 0 and 100000), dust int not null default 0, crowns int not null default 0, pass boolean not null default false, active boolean not null default true);
create table public.orders (id uuid primary key default gen_random_uuid(), user_id uuid not null references public.profiles (id) on delete cascade, product text not null, name text not null, cents int not null, dust int not null, crowns int not null, pass boolean not null,
  status text not null default 'pending' check (status in ('pending', 'done', 'rejected', 'cancelled')), created_at timestamptz not null default now(), resolved_at timestamptz, seen boolean not null default false);
create index on public.orders (user_id); create index on public.orders (status, created_at);
alter table public.products enable row level security; alter table public.orders enable row level security; revoke all on public.products, public.orders from anon, authenticated;
insert into public.products (key, pos, name, cents, dust, crowns, pass, active) values ('pase', 0, 'Pase de Nigeria', 200, 0, 0, true, false),
  ('polvo1', 1, '160 de polvo', 50, 160, 0, false, true), ('polvo2', 2, '400 de polvo', 100, 400, 0, false, true), ('polvo3', 3, '600 de polvo', 150, 600, 0, false, true), ('polvo4', 4, '1.000 de polvo', 200, 1000, 0, false, true),
  ('corona1', 5, '120 coronas', 75, 0, 120, false, true), ('corona2', 6, '280 coronas', 150, 0, 280, false, true), ('corona3', 7, '500 coronas', 200, 0, 500, false, true), ('corona4', 8, '1.000 coronas', 350, 0, 1000, false, true);
create function public.request_product(p_key text) returns uuid language plpgsql security definer set search_path to '' as $$
declare p public.products; me public.profiles; o uuid;
begin
  select * into me from public.profiles where id = auth.uid() for update; if not found then raise exception 'NO_MEMBER'; end if;
  select * into p from public.products where key = p_key and active; if not found then raise exception 'NO_PRODUCT'; end if;
  if (select count(*) from public.orders where user_id = me.id and status = 'pending') >= 3 then raise exception 'MANY_ORDERS'; end if;
  insert into public.orders (user_id, product, name, cents, dust, crowns, pass) values (me.id, p.key, p.name, p.cents, p.dust, p.crowns, p.pass) returning id into o;
  perform private.push(array(select id from public.profiles where role = 'admin'), me.display_name || ' ha pedido algo', p.name || ' por ' || replace(to_char(p.cents / 100.0, 'FM990.00'), '.', ',') || ' €', '#/panel/pedidos');
  return o;
end $$;
create function public.cancel_order(p_id uuid) returns void language sql security definer set search_path to '' as $$ update public.orders set status = 'cancelled', resolved_at = now(), seen = true where id = p_id and user_id = auth.uid() and status = 'pending'; $$;
create function public.admin_orders() returns json language plpgsql stable security definer set search_path to '' as $$
begin
  if not private.is_admin() then raise exception 'NO_ADMIN'; end if;
  return json_build_object('orders', (select coalesce(json_agg(x), '[]') from (select o.*, p.display_name as who from public.orders o join public.profiles p on p.id = o.user_id where o.status <> 'cancelled' order by (o.status = 'pending') desc, coalesce(o.resolved_at, o.created_at) desc limit 60) x),
    'products', (select json_agg(q order by q.pos) from public.products q));
end $$;
create function public.resolve_order(p_id uuid, p_ok boolean) returns void language plpgsql security definer set search_path to '' as $$
declare o public.orders;
begin
  if not private.is_admin() then raise exception 'NO_ADMIN'; end if;
  update public.orders set status = case when p_ok then 'done' else 'rejected' end, resolved_at = now() where id = p_id and status = 'pending' returning * into o;
  if not found then raise exception 'ORDER_DONE'; end if;
  if p_ok then perform private.give(o.user_id, 'dust', o.dust); perform private.give(o.user_id, 'crowns', o.crowns); end if;
  perform private.push(array[o.user_id], case when p_ok then 'Pedido entregado' else 'Pedido rechazado' end, o.name || case when p_ok then ' ya es tuyo.' else '. Habla con el administrador si no lo esperabas.' end, '#/tienda');
end $$;
create function public.save_products(p_list jsonb) returns void language plpgsql security definer set search_path to '' as $$
begin
  if not private.is_admin() then raise exception 'NO_ADMIN'; end if;
  update public.products p set cents = (x ->> 'cents')::int, active = (x ->> 'active')::boolean, dust = case when p.dust > 0 then greatest(1, (x ->> 'n')::int) else 0 end, crowns = case when p.crowns > 0 then greatest(1, (x ->> 'n')::int) else 0 end,
    name = case when p.pass then p.name else replace(to_char((x ->> 'n')::int, 'FM999G999'), ',', '.') || case when p.dust > 0 then ' de polvo' else ' coronas' end end from jsonb_array_elements(p_list) x where x ->> 'key' = p.key;
end $$;

-- ── Tienda ──
create function public.shop() returns json language plpgsql security definer set search_path to '' as $$
declare p public.profiles; s public.settings; r json;
begin
  select * into p from public.profiles where id = auth.uid(); if not found then raise exception 'NO_MEMBER'; end if;
  select * into s from public.settings;
  r := json_build_object('box', json_build_object('general', round(s.pack_price * 4.5), 'mixed', round(s.special_price * 4.5), 'general_left', s.box_limit - case when p.box_day = private.today() then p.box_general else 0 end, 'mixed_left', s.box_limit - case when p.box_day = private.today() then p.box_mixed else 0 end,
      'cols', (select coalesce(json_agg(x), '[]') from private.current_packs() x)),
    'items', (select coalesce(json_agg(json_build_object('id', a.id, 'kind', a.kind, 'style', a.style, 'name', a.name, 'price', a.price, 'image', a.image_path, 'mine', exists (select 1 from public.user_accessories u where u.user_id = p.id and u.accessory_id = a.id)) order by a.kind, a.price), '[]') from public.accessories a where a.id in (select x.id from private.shop_now() x)),
    'until', ((date '2026-12-28' + ((private.today() - date '2026-12-28') / s.acc_days + 1) * s.acc_days)::timestamp at time zone 'Europe/Madrid'),
    'products', (select coalesce(json_agg(json_build_object('key', q.key, 'name', q.name, 'cents', q.cents, 'dust', q.dust, 'crowns', q.crowns, 'pass', q.pass) order by q.pos), '[]') from public.products q where q.active),
    'orders', (select coalesce(json_agg(x order by x.created_at desc), '[]') from (select o.id, o.name, o.cents, o.status, o.created_at, not o.seen and o.status <> 'pending' as fresh from public.orders o where o.user_id = p.id and o.status <> 'cancelled' order by o.created_at desc limit 8) x));
  update public.orders set seen = true where user_id = p.id and status <> 'pending' and not seen;
  return r;
end $$;
create function public.buy_box(p_kind text) returns json language plpgsql security definer set search_path to '' as $$
declare p public.profiles; s public.settings; a int; b int; cols uuid[]; k uuid; cost int; got uuid[] := '{}';
begin
  select * into p from public.profiles where id = auth.uid() for update; if not found then raise exception 'NO_MEMBER'; end if;
  select * into s from public.settings;
  a := case when p.box_day = private.today() then p.box_general else 0 end; b := case when p.box_day = private.today() then p.box_mixed else 0 end;
  if p_kind = 'general' then
    cost := round(s.pack_price * 4.5);
    if a >= s.box_limit then raise exception 'BOX_LIMIT'; end if; if p.dust < cost then raise exception 'NO_DUST_PACK'; end if;
    update public.profiles set dust = dust - cost, bonus_packs = bonus_packs + 5, box_day = private.today(), box_general = a + 1, box_mixed = b where id = p.id;
    return '[]';
  elsif p_kind = 'mixed' then
    cost := round(s.special_price * 4.5); select array_agg(x order by random()) into cols from private.current_packs() x;
    if coalesce(cardinality(cols), 0) < 2 then raise exception 'NO_MIX'; end if;
    if b >= s.box_limit then raise exception 'BOX_LIMIT'; end if; if p.crowns < cost then raise exception 'NO_CROWNS'; end if;
    update public.profiles set crowns = crowns - cost, box_day = private.today(), box_general = a, box_mixed = b + 1 where id = p.id;
    for i in 1..5 loop
      k := case when i <= 2 then cols[i] else cols[1 + floor(random() * cardinality(cols))::int] end; got := got || k;
      insert into public.user_packs as u (user_id, collection_id, qty) values (p.id, k, 1) on conflict (user_id, collection_id) do update set qty = u.qty + 1;
    end loop;
    return (select json_agg(json_build_object('id', x.id, 'n', x.n) order by x.n desc) from (select g as id, count(*) as n from unnest(got) g group by g) x);
  end if;
  raise exception 'NO_PRODUCT';
end $$;
create function public.buy_accessory(p_id uuid) returns void language plpgsql security definer set search_path to '' as $$
declare p public.profiles; a public.accessories;
begin
  select * into p from public.profiles where id = auth.uid() for update; if not found then raise exception 'NO_MEMBER'; end if;
  select * into a from public.accessories where id = p_id and id in (select x.id from private.shop_now() x); if not found then raise exception 'NO_PRODUCT'; end if;
  if exists (select 1 from public.user_accessories where user_id = p.id and accessory_id = a.id) then raise exception 'HAVE_IT'; end if;
  if p.bits < a.price then raise exception 'NO_BITS'; end if;
  update public.profiles set bits = bits - a.price where id = p.id;
  insert into public.user_accessories (user_id, accessory_id) values (p.id, a.id);
end $$;
create function public.wardrobe() returns json language sql stable security definer set search_path to '' as $$
  select coalesce(json_agg(json_build_object('id', a.id, 'kind', a.kind, 'style', a.style, 'name', a.name, 'image', a.image_path) order by a.kind, u.at), '[]') from public.user_accessories u join public.accessories a on a.id = u.accessory_id where u.user_id = auth.uid();
$$;
create function public.equip(p_kind text, p_id uuid) returns void language plpgsql security definer set search_path to '' as $$
declare a public.accessories;
begin
  if not private.is_member() then raise exception 'NO_MEMBER'; end if;
  if p_kind not in ('frame', 'back', 'title', 'fx', 'banner', 'cardframe') then raise exception 'BAD_KIND'; end if;
  if p_id is null then update public.profiles set look = look - p_kind where id = auth.uid(); return; end if;
  select x.* into a from public.accessories x join public.user_accessories u on u.accessory_id = x.id and u.user_id = auth.uid() where x.id = p_id and x.kind = p_kind;
  if not found then raise exception 'NO_PRODUCT'; end if;
  update public.profiles set look = look || jsonb_build_object(p_kind, jsonb_build_object('id', a.id, 's', a.style, 'p', a.image_path)) where id = auth.uid();
end $$;
create function public.looks() returns json language sql stable security definer set search_path to '' as $$
  select coalesce(json_object_agg(display_name, look - 'back' - 'cardframe'), '{}') from public.profiles where look <> '{}' and private.is_member();
$$;

-- my_state ya no admite más campos (tope de 100 argumentos): lo nuevo va aquí y se le suma
create function private.state_more(uid uuid) returns jsonb language sql stable security definer set search_path to '' as $$
  select jsonb_build_object('bits', p.bits, 'bits_today', case when p.play_day = private.today() then p.bits_today else 0 end, 'bits_day', (select bits_day from public.settings), 'look', p.look, 'weekly', private.weekly(p.id), 'group', private.group_state(p.id),
    'held', (select coalesce(json_object_agg(u.collection_id, u.qty), '{}') from public.user_packs u where u.user_id = p.id and u.qty > 0),
    'orders_in', case when p.role = 'admin' then (select count(*) from public.orders where status = 'pending') else 0 end, 'orders_new', (select count(*) from public.orders o where o.user_id = p.id and o.status in ('done', 'rejected') and not o.seen))
  from public.profiles p where p.id = uid;
$$;
do $$
declare p record; d text; f text;
begin
  d := replace(pg_get_functiondef('public.my_state()'::regprocedure), chr(13), '');
  f := replace(replace(d, 'return json_build_object(', 'return (json_build_object('), '<= now())) x));', '<= now())) x))::jsonb || private.state_more(p.id))::json;');
  if length(f) - length(d) <> 43 then raise exception 'my_state %', length(f) - length(d); end if;
  execute f;
  for p in select * from (values
    (1, 'public.finish_game(uuid,integer)', 'gain := greatest(1, least(5 + floor(p_score * g.rate / 4)::int, 120 - earned));', 'gain := case when p_score > 0 then greatest(0, least(5 + floor(p_score * g.rate / 4)::int, 120 - earned)) else 0 end;'),
    (13, 'public.finish_game(uuid,integer)', 'case when p_score > 0 and gain > 0 then 1 else 0 end where id = uid;', 'case when p_score > 0 then 1 else 0 end where id = uid;' || chr(10) || '  if p_score > 0 and now() - r.started_at > interval ''8 seconds'' then nb := private.count_play(uid); end if;'),
    (2, 'public.finish_game(uuid,integer)', 'gain int := 0;', 'gain int := 0; nb int := 0;'),
    (4, 'public.finish_game(uuid,integer)', '''dust'', gain,', '''dust'', gain, ''bits'', nb, ''bits_today'', (select bits_today from public.profiles where id = uid), ''bits_day'', (select bits_day from public.settings),'),
    (5, 'public.open_pack(uuid)', 'n int; home uuid;', 'n int; held boolean; home uuid;'),
    (6, 'public.open_pack(uuid)', 'if p_collection is not null and p.special_packs < 1 then', 'held := exists (select 1 from public.user_packs u where u.user_id = p.id and u.collection_id = p_collection and u.qty > 0);' || chr(10) || '  if p_collection is not null and not held and p.special_packs < 1 then'),
    (7, 'public.open_pack(uuid)', 'special_packs = special_packs - case when p_collection is null then 0 else 1 end', 'special_packs = special_packs - case when p_collection is null or held then 0 else 1 end'),
    (8, 'public.open_pack(uuid)', 'insert into public.pack_opens (', 'if held then update public.user_packs set qty = qty - 1 where user_id = p.id and collection_id = p_collection; end if;' || chr(10) || '  insert into public.pack_opens ('),
    (9, 'private.pool(uuid)', 'k.id in (select private.current_packs())', '(k.id in (select private.current_packs()) or exists (select 1 from public.user_packs u where u.user_id = auth.uid() and u.collection_id = k.id and u.qty > 0))'),
    (11, 'private.hourly()', 'perform private.close_week();', 'perform private.close_week(); perform private.close_group();'),
    (12, 'public.admin_export()', '''eventos'',', '''accesorios'', (select json_agg(a) from public.accessories a), ''accesorios_de'', (select json_agg(a) from public.user_accessories a), ''pedidos'', (select json_agg(o) from public.orders o), ''sobres_guardados'', (select json_agg(u) from public.user_packs u), ''eventos'',')
  ) v(i, sig, a, b) order by i loop
    d := replace(pg_get_functiondef(p.sig::regprocedure), chr(13), ''); f := replace(d, p.a, p.b);
    if f = d then raise exception 'sin cambios: % %', p.i, p.sig; end if;
    execute f;
  end loop;
end $$;
revoke all on function private.give(uuid, text, int), private.count_play(uuid), private.close_group(), private.group_state(uuid), private.weekly(uuid), private.shop_now(), private.state_more(uuid), public.see_group(), public.admin_missions(), public.save_missions(jsonb, int, int[]), public.request_product(text), public.cancel_order(uuid), public.admin_orders(), public.resolve_order(uuid, boolean), public.save_products(jsonb),
  public.shop(), public.buy_box(text), public.buy_accessory(uuid), public.wardrobe(), public.equip(text, uuid), public.looks() from public, anon, authenticated;
grant execute on function public.see_group(), public.admin_missions(), public.save_missions(jsonb, int, int[]), public.request_product(text), public.cancel_order(uuid), public.admin_orders(), public.resolve_order(uuid, boolean), public.save_products(jsonb),
  public.shop(), public.buy_box(text), public.buy_accessory(uuid), public.wardrobe(), public.equip(text, uuid), public.looks() to authenticated;
