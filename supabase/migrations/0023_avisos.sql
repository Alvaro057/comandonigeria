-- Avisos del admin: mensajes y avisos interactivos con un pequeño premio
create table public.alerts (
  id uuid primary key default gen_random_uuid(), kind text not null check (kind in ('mensaje', 'regalo', 'rasca', 'pregunta', 'encuesta')),
  title text not null check (char_length(title) between 1 and 60), body text not null default '' check (char_length(body) <= 300),
  options jsonb not null default '[]', answer int, coin text check (coin in ('dust', 'crowns', 'pack', 'special')), amount int not null default 0 check (amount between 0 and 1000),
  max_winners int check (max_winners between 1 and 500), to_users uuid[], ends_at timestamptz not null, gone boolean not null default false, created_at timestamptz not null default now());
create table public.alert_hits (alert_id uuid not null references public.alerts (id) on delete cascade, user_id uuid not null references public.profiles (id) on delete cascade,
  choice int, amount int not null default 0, created_at timestamptz not null default now(), primary key (alert_id, user_id));
create index on public.alert_hits (user_id);
create index on public.alerts (ends_at);
alter table public.alerts enable row level security; alter table public.alert_hits enable row level security;
revoke all on public.alerts, public.alert_hits from anon, authenticated;   -- todo pasa por las funciones

-- Los que cada uno tiene pendientes. La respuesta correcta nunca sale de aquí
create function private.my_alerts(uid uuid) returns json language sql stable security definer set search_path to '' as $$
  select coalesce(json_agg(json_build_object('id', a.id, 'kind', a.kind, 'title', a.title, 'body', a.body, 'options', a.options, 'coin', a.coin, 'amount', a.amount,
    'left', a.max_winners - w.n, 'ends_at', a.ends_at) order by a.created_at), '[]')
  from public.alerts a cross join lateral (select count(*) as n from public.alert_hits h where h.alert_id = a.id and h.amount > 0) w
  where not a.gone and a.ends_at > now() and (a.to_users is null or uid = any (a.to_users)) and (a.max_winners is null or w.n < a.max_winners)
    and not exists (select 1 from public.alert_hits h where h.alert_id = a.id and h.user_id = uid);
$$;
create function public.answer_alert(p_id uuid, p_choice int) returns json language plpgsql security definer set search_path to '' as $$
declare uid uuid := auth.uid(); a public.alerts; won int := 0; used int;
begin
  perform 1 from public.profiles where id = uid for update;
  if not found then raise exception 'NO_MEMBER'; end if;
  select * into a from public.alerts where id = p_id for update;   -- de uno en uno, para que «los primeros» sean los primeros
  if not found or a.gone or a.ends_at <= now() or (a.to_users is not null and uid <> all (a.to_users)) then raise exception 'ALERT_GONE'; end if;
  if exists (select 1 from public.alert_hits where alert_id = a.id and user_id = uid) then raise exception 'ALERT_USED'; end if;
  if a.kind in ('pregunta', 'encuesta') and (p_choice is null or p_choice not between 0 and jsonb_array_length(a.options) - 1) then raise exception 'BAD_ALERT'; end if;
  select count(*) into used from public.alert_hits where alert_id = a.id and amount > 0;
  if a.coin is not null and a.kind <> 'mensaje' and (a.max_winners is null or used < a.max_winners) and (a.kind <> 'pregunta' or p_choice = a.answer) then
    -- En el rasca el premio es al azar: casi siempre una parte y a veces entero
    won := case when a.kind = 'rasca' then greatest(1, ceil(a.amount * (array[0.2, 0.2, 0.3, 0.3, 0.5, 0.5, 0.7, 1])[1 + floor(random() * 8)::int])::int) else a.amount end;
    update public.profiles set dust = dust + case when a.coin = 'dust' then won else 0 end, crowns = crowns + case when a.coin = 'crowns' then won else 0 end,
      bonus_packs = bonus_packs + case when a.coin = 'pack' then won else 0 end, special_packs = special_packs + case when a.coin = 'special' then won else 0 end where id = uid;
  end if;
  insert into public.alert_hits (alert_id, user_id, choice, amount) values (a.id, uid, case when a.kind in ('pregunta', 'encuesta') then p_choice end, won);
  return json_build_object('coin', a.coin, 'amount', won, 'late', a.coin is not null and won = 0 and a.max_winners is not null and used >= a.max_winners,
    'answer', case when a.kind = 'pregunta' then a.answer end,
    'votes', case when a.kind = 'encuesta' then (select json_agg((select count(*) from public.alert_hits h where h.alert_id = a.id and h.choice = i) order by i) from generate_series(0, jsonb_array_length(a.options) - 1) i) end);
end $$;

create function public.send_alert(p_data jsonb) returns uuid language plpgsql security definer set search_path to '' as $$
declare k text := p_data ->> 'kind'; t text := btrim(p_data ->> 'title'); b text := btrim(coalesce(p_data ->> 'body', '')); o jsonb := coalesce(p_data -> 'options', '[]'); c text := nullif(p_data ->> 'coin', '');
  n int := coalesce((p_data ->> 'amount')::int, 0); who uuid[]; r uuid; hours numeric := (p_data ->> 'hours')::numeric;
begin
  if not private.is_admin() then raise exception 'NO_ADMIN'; end if;
  if jsonb_typeof(p_data -> 'users') = 'array' then who := array(select p.id from public.profiles p where p.id::text in (select jsonb_array_elements_text(p_data -> 'users'))); end if;
  if k is null or k not in ('mensaje', 'regalo', 'rasca', 'pregunta', 'encuesta') or t is null or char_length(t) not between 1 and 60 or char_length(b) > 300
     or hours is null or hours not between 0.25 and 720 or cardinality(who) = 0
     or (k in ('pregunta', 'encuesta') and (jsonb_typeof(o) <> 'array' or jsonb_array_length(o) not between 2 and 4 or exists (select 1 from jsonb_array_elements_text(o) x where char_length(btrim(x)) not between 1 and 60)))
     or (k = 'pregunta' and ((p_data ->> 'answer') is null or (p_data ->> 'answer')::int not between 0 and jsonb_array_length(o) - 1))
     or (k in ('regalo', 'rasca') and c is null) or (c is not null and c not in ('dust', 'crowns', 'pack', 'special'))
     or (c is not null and n not between 1 and case c when 'dust' then 1000 when 'crowns' then 200 else 5 end)
  then raise exception 'BAD_ALERT'; end if;
  if k = 'mensaje' then c := null; end if;
  insert into public.alerts (kind, title, body, options, answer, coin, amount, max_winners, to_users, ends_at) values (k, t, b, case when k in ('pregunta', 'encuesta') then o else '[]' end,
    case when k = 'pregunta' then (p_data ->> 'answer')::int end, c, case when c is null then 0 else n end, case when c is not null then (p_data ->> 'max')::int end, who, now() + make_interval(secs => (hours * 3600)::double precision)) returning id into r;
  if coalesce((p_data ->> 'push')::boolean, false) then
    perform private.push(array(select id from public.profiles where id <> auth.uid() and (who is null or id = any (who))), t,
      case when b <> '' then left(b, 120) else case k when 'regalo' then 'Tienes un regalo esperando. Tócalo para abrirlo.' when 'rasca' then 'Rasca y descubre tu premio.' when 'pregunta' then 'Acierta y te llevas un premio.' when 'encuesta' then 'Danos tu opinión.' else 'Hay un aviso para ti.' end end, '#/aviso/' || r);
  end if;
  return r;
end $$;
create function public.hide_alert(p_id uuid) returns void language plpgsql security definer set search_path to '' as $$
begin
  if not private.is_admin() then raise exception 'NO_ADMIN'; end if;
  update public.alerts set gone = true where id = p_id;
end $$;
create function public.admin_alerts() returns json language plpgsql stable security definer set search_path to '' as $$
begin
  if not private.is_admin() then raise exception 'NO_ADMIN'; end if;
  return json_build_object(
    'people', (select json_agg(json_build_object('id', p.id, 'name', p.display_name, 'push', exists (select 1 from public.push_subs s where s.user_id = p.id)) order by p.display_name) from public.profiles p),
    'list', (select coalesce(json_agg(to_jsonb(a) || jsonb_build_object(
        'hits', (select coalesce(jsonb_agg(jsonb_build_object('who', p.display_name, 'choice', h.choice, 'amount', h.amount) order by h.created_at), '[]') from public.alert_hits h join public.profiles p on p.id = h.user_id where h.alert_id = a.id),
        'aimed', coalesce(cardinality(a.to_users), (select count(*) from public.profiles))) order by a.created_at desc), '[]')
      from (select * from public.alerts where not gone order by created_at desc limit 20) a));
end $$;
do $$
declare d text := pg_get_functiondef('public.my_state()'::regprocedure); f text;
begin
  f := replace(d, '''bond_new'', ', '''alerts'', private.my_alerts(p.id), ''bond_new'', ');
  if f = d then raise exception 'sin cambios'; end if;
  execute f;
end $$;
revoke all on function private.my_alerts(uuid), public.answer_alert(uuid, int), public.send_alert(jsonb), public.hide_alert(uuid), public.admin_alerts() from public, anon, authenticated;
grant execute on function public.answer_alert(uuid, int), public.send_alert(jsonb), public.hide_alert(uuid), public.admin_alerts() to authenticated;
