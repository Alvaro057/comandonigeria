-- V-1.6: pase de batalla y temáticas
alter table public.settings add column if not exists theme jsonb not null default '{"mode": "auto", "days": []}';
grant update (theme) on public.settings to authenticated;
create table public.passes (id uuid primary key default gen_random_uuid(), name text not null check (char_length(name) between 1 and 40), cover_path text, hue int not null default 45, starts_at timestamptz not null, ends_at timestamptz not null, step int not null default 150 check (step between 10 and 10000),
  rewards jsonb not null check (jsonb_array_length(rewards) between 5 and 100), status text not null default 'draft' check (status in ('draft', 'published', 'hidden')), announced boolean not null default false, closed boolean not null default false, created_at timestamptz not null default now(), check (ends_at > starts_at));
create table public.user_passes (user_id uuid not null references public.profiles (id) on delete cascade, pass_id uuid not null references public.passes (id) on delete cascade, points int not null default 0, paid boolean not null default false, claimed text[] not null default '{}', primary key (user_id, pass_id));
create index on public.user_passes (pass_id);
alter table public.passes enable row level security; alter table public.user_passes enable row level security; revoke all on public.passes, public.user_passes from anon, authenticated;
insert into public.accessories (kind, style, name, price, exclusive, created_at) values ('frame', 'perla', 'Aro de nácar', 200, true, '2026-12-01'), ('frame', 'eclipse', 'Eclipse', 200, true, '2026-12-01'), ('back', 'aurora', 'Aurora', 200, true, '2026-12-01'), ('banner', 'aurora', 'Aurora boreal', 200, true, '2026-12-01'),
  ('fx', 'nieve', 'Nevada', 200, true, '2026-12-01'), ('cardframe', 'real', 'Corona real', 200, true, '2026-12-01'), ('title', 'Socio del Comando', 'Socio del Comando', 200, true, '2026-12-01'), ('title', 'Pata negra', 'Pata negra', 200, true, '2026-12-01'), ('title', 'VIP de Nigeria', 'VIP de Nigeria', 200, true, '2026-12-01');

create function private.current_pass() returns public.passes language sql stable security definer set search_path to '' as $$ select * from public.passes where status = 'published' and now() >= starts_at and now() < ends_at order by starts_at desc limit 1; $$;
create function private.pass_add(uid uuid, n int) returns void language plpgsql security definer set search_path to '' as $$
declare p public.passes := private.current_pass(); 
begin
  if p.id is null then return; end if;
  insert into public.user_passes as u (user_id, pass_id, points) values (uid, p.id, n) on conflict (user_id, pass_id) do update set points = u.points + n;
end $$;
create function private.pass_buy(uid uuid) returns void language plpgsql security definer set search_path to '' as $$
declare p public.passes := private.current_pass();
begin
  if p.id is null then raise exception 'NO_PASS'; end if;
  insert into public.user_passes as u (user_id, pass_id, paid) values (uid, p.id, true) on conflict (user_id, pass_id) do update set paid = true;
end $$;
create function private.pass_sale(uid uuid) returns boolean language sql stable security definer set search_path to '' as $$
  select exists (select 1 from private.current_pass() c where c.id is not null and not exists (select 1 from public.user_passes u where u.user_id = uid and u.pass_id = c.id and u.paid)); $$;
-- Entrega lo alcanzado y no recogido. Cada premio queda apuntado como "f3" o "p3" (gratis o de pago, nivel 3)
create function private.pass_collect(uid uuid, pid uuid, only_key text) returns jsonb language plpgsql security definer set search_path to '' as $$
declare p public.passes; u public.user_passes; lvl int; g jsonb; t text; k text; got jsonb := '[]'; a public.accessories; newk text[] := '{}';
begin
  select * into p from public.passes where id = pid; select * into u from public.user_passes where user_id = uid and pass_id = pid for update; if not found then return got; end if;
  for lvl in 1..least(jsonb_array_length(p.rewards), u.points / p.step) loop
    foreach t in array array['f', 'p'] loop
      k := t || lvl; g := p.rewards -> (lvl - 1) -> t;
      continue when g is null or jsonb_typeof(g) <> 'object' or (t = 'p' and not u.paid) or k = any (u.claimed) or (only_key is not null and k <> only_key);
      if g ->> 'k' = 'acc' then
        select * into a from public.accessories where id = (g ->> 'a')::uuid;
        if found then insert into public.user_accessories (user_id, accessory_id) values (uid, a.id) on conflict do nothing; if not found then perform private.give(uid, 'bits', 60); got := got || '{"k": "bits", "n": 60}'::jsonb; else got := got || jsonb_build_object('k', 'acc', 'name', a.name, 'kind', a.kind); end if; end if;
      else perform private.give(uid, g ->> 'k', (g ->> 'n')::int); got := got || g; end if;
      newk := newk || k;
    end loop;
  end loop;
  update public.user_passes set claimed = claimed || newk where user_id = uid and pass_id = pid;
  return got;
end $$;
create function public.claim_pass(p_key text) returns jsonb language plpgsql security definer set search_path to '' as $$
declare p public.passes := private.current_pass(); r jsonb;
begin
  perform 1 from public.profiles where id = auth.uid() for update; if not found then raise exception 'NO_MEMBER'; end if;
  if p.id is null then raise exception 'NO_PASS'; end if;
  r := private.pass_collect(auth.uid(), p.id, p_key); if jsonb_array_length(r) = 0 then raise exception 'NOT_DONE'; end if;
  return r;
end $$;
create function private.rewards_view(rs jsonb) returns jsonb language sql stable security definer set search_path to '' as $$
  select jsonb_agg((select jsonb_object_agg(t, case when x -> t ->> 'k' = 'acc' then (select (x -> t) || jsonb_build_object('kind', a.kind, 'style', a.style, 'name', a.name, 'image', a.image_path) from public.accessories a where a.id = (x -> t ->> 'a')::uuid) else x -> t end) from unnest(array['f', 'p']) t) order by o) from jsonb_array_elements(rs) with ordinality e(x, o); $$;
create function public.pass_view() returns json language sql stable security definer set search_path to '' as $$
  select case when p.id is not null and private.is_member() then json_build_object('id', p.id, 'name', p.name, 'cover', p.cover_path, 'hue', p.hue, 'ends', p.ends_at, 'step', p.step, 'rewards', private.rewards_view(p.rewards), 'points', coalesce(u.points, 0), 'paid', coalesce(u.paid, false), 'claimed', coalesce(u.claimed, '{}'),
    'sale', (select json_build_object('cents', q.cents, 'active', q.active) from public.products q where q.key = 'pase'), 'asked', exists (select 1 from public.orders o where o.user_id = auth.uid() and o.pass and o.status = 'pending')) end
  from private.current_pass() p left join public.user_passes u on u.pass_id = p.id and u.user_id = auth.uid(); $$;
create function private.pass_state(uid uuid) returns jsonb language sql stable security definer set search_path to '' as $$
  select case when p.id is null then null else jsonb_build_object('id', p.id, 'name', p.name, 'cover', p.cover_path, 'hue', p.hue, 'ends', p.ends_at, 'step', p.step, 'levels', jsonb_array_length(p.rewards), 'points', coalesce(u.points, 0), 'paid', coalesce(u.paid, false),
    'ready', (select count(*) from generate_series(1, least(jsonb_array_length(p.rewards), coalesce(u.points, 0) / p.step)) l, unnest(array['f', 'p']) t where jsonb_typeof(p.rewards -> (l - 1) -> t) = 'object' and (t = 'f' or u.paid) and not (t || l) = any (u.claimed))) end
  from private.current_pass() p left join public.user_passes u on u.pass_id = p.id and u.user_id = uid; $$;
-- Al terminar, lo que se haya quedado sin recoger se entrega solo
create function private.run_passes() returns void language plpgsql security definer set search_path to '' as $$
declare p public.passes; u record; n int;
begin
  for p in select * from public.passes where status = 'published' and not announced and starts_at <= now() and ends_at > now() for update loop
    update public.passes set announced = true where id = p.id;
    insert into public.news (title, body) values ('Pase nuevo', 'pase|' || replace(p.name, '|', ' ') || '|Juega, abre sobres y haz misiones para subir de nivel y llevarte premios.');
    perform private.push(array(select id from public.profiles), 'Empieza el ' || p.name, 'Sube de nivel jugando y llévate premios.', '#/pase');
  end loop;
  for p in select * from public.passes where status = 'published' and not closed and ends_at <= now() for update loop
    update public.passes set closed = true where id = p.id;
    for u in select user_id from public.user_passes where pass_id = p.id loop
      n := jsonb_array_length(private.pass_collect(u.user_id, p.id, null));
      if n > 0 then perform private.push(array[u.user_id], 'Se acabó el ' || p.name, 'Te hemos dado ' || n || case when n = 1 then ' premio que te faltaba' else ' premios que te faltaban' end || ' por recoger.', '#/'); end if;
    end loop;
  end loop;
end $$;
create function public.admin_passes() returns json language plpgsql stable security definer set search_path to '' as $$
begin
  if not private.is_admin() then raise exception 'NO_ADMIN'; end if;
  return json_build_object('passes', (select coalesce(json_agg(x order by x.starts_at desc), '[]') from (select p.*, (select count(*) from public.user_passes u where u.pass_id = p.id and u.points > 0) as people, (select count(*) from public.user_passes u where u.pass_id = p.id and u.paid) as buyers from public.passes p) x),
    'accessories', (select coalesce(json_agg(json_build_object('id', a.id, 'kind', a.kind, 'name', a.name, 'style', a.style, 'exclusive', a.exclusive) order by a.exclusive desc, a.kind, a.name), '[]') from public.accessories a));
end $$;
create function public.save_pass(p_pass jsonb) returns uuid language plpgsql security definer set search_path to '' as $$
declare pid uuid := (p_pass ->> 'id')::uuid; a timestamptz := (p_pass ->> 'starts_at')::timestamptz; b timestamptz := (p_pass ->> 'ends_at')::timestamptz; st text := p_pass ->> 'status';
begin
  if not private.is_admin() then raise exception 'NO_ADMIN'; end if;
  if b <= a then raise exception 'BAD_DATES'; end if;
  if st = 'published' and exists (select 1 from public.passes x where x.status = 'published' and x.id is distinct from pid and x.starts_at < b and x.ends_at > a) then raise exception 'PASS_OVERLAP'; end if;
  if exists (select 1 from jsonb_array_elements(p_pass -> 'rewards') r, jsonb_each(r) e where jsonb_typeof(e.value) = 'object' and not (case when e.value ->> 'k' = 'acc' then exists (select 1 from public.accessories z where z.id = (e.value ->> 'a')::uuid) else e.value ->> 'k' in ('dust', 'crowns', 'bits', 'pack', 'special', 'chest', 'relic') and (e.value ->> 'n')::int between 1 and 5000 end)) then raise exception 'BAD_REWARD'; end if;
  if pid is null then
    insert into public.passes (name, cover_path, hue, starts_at, ends_at, step, rewards, status) values (p_pass ->> 'name', p_pass ->> 'cover', (p_pass ->> 'hue')::int, a, b, (p_pass ->> 'step')::int, p_pass -> 'rewards', st) returning id into pid;
  else
    update public.passes set name = p_pass ->> 'name', cover_path = coalesce(p_pass ->> 'cover', cover_path), hue = (p_pass ->> 'hue')::int, starts_at = a, ends_at = b, step = (p_pass ->> 'step')::int, rewards = p_pass -> 'rewards', status = st where id = pid;
    if not found then raise exception 'NO_PASS'; end if;
  end if;
  if st = 'published' then perform private.run_passes(); end if;
  return pid;
end $$;

do $$
declare p record; d text; f text;
begin
  for p in select * from (values
    (1, 'private.count_play(uuid)', 'if p.plays_today < 15 then', 'if p.plays_today < 15 then' || chr(10) || '    perform private.pass_add(uid, 10);'),
    (2, 'public.open_pack(uuid)', 'insert into public.pack_opens (', 'perform private.pass_add(p.id, 10);' || chr(10) || '  insert into public.pack_opens ('),
    (3, 'public.claim_mission(text)', 'perform private.give(uid, m ->> ''kind'', (m ->> ''reward'')::int);', 'perform private.give(uid, m ->> ''kind'', (m ->> ''reward'')::int); perform private.pass_add(uid, case when wk then 60 else 20 end);'),
    (4, 'public.resolve_order(uuid,boolean)', 'if p_ok then perform private.give(', 'if p_ok and o.pass then perform private.pass_buy(o.user_id); end if;' || chr(10) || '  if p_ok then perform private.give('),
    (5, 'public.request_product(text)', 'raise exception ''NO_PRODUCT''; end if;', 'raise exception ''NO_PRODUCT''; end if;' || chr(10) || '  if p.pass and (not private.pass_sale(me.id) or exists (select 1 from public.orders where user_id = me.id and pass and status = ''pending'')) then raise exception ''NO_PASS''; end if;'),
    (6, 'public.shop()', 'from public.products q where q.active)', 'from public.products q where q.active and (not q.pass or private.pass_sale(p.id)))'),
    (7, 'private.state_more(uuid)', '''relic'', jsonb_build_object(', '''theme'', s.theme, ''pass'', private.pass_state(p.id), ''relic'', jsonb_build_object('),
    (8, 'private.hourly()', 'perform private.close_fights();', 'perform private.close_fights(); perform private.run_passes();'),
    (9, 'private.can_see_file(text)', 'or exists (select 1 from public.songs so where so.cover_path = path)', 'or exists (select 1 from public.songs so where so.cover_path = path) or exists (select 1 from public.passes pa where pa.cover_path = path and pa.status = ''published'')'),
    (10, 'public.admin_export()', '''accesorios'',', '''pases'', (select json_agg(x) from public.passes x), ''pases_de'', (select json_agg(x) from public.user_passes x), ''accesorios'',')
  ) v(i, sig, a, b) order by i loop
    d := replace(pg_get_functiondef(p.sig::regprocedure), chr(13), ''); f := replace(d, p.a, p.b);
    if f = d then raise exception 'sin cambios: % %', p.i, p.sig; end if;
    execute f;
  end loop;
end $$;
update public.products set active = true where key = 'pase';
revoke all on function private.current_pass(), private.pass_add(uuid, int), private.pass_buy(uuid), private.pass_sale(uuid), private.pass_collect(uuid, uuid, text), private.rewards_view(jsonb), private.pass_state(uuid), private.run_passes(), public.claim_pass(text), public.pass_view(), public.admin_passes(), public.save_pass(jsonb) from public, anon, authenticated;
grant execute on function public.claim_pass(text), public.pass_view(), public.admin_passes(), public.save_pass(jsonb) to authenticated;
