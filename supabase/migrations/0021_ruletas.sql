-- Eventos con ruleta: cartas nuevas que solo salen ahí, una tirada cada cierto tiempo y premios con su probabilidad.
-- Las cartas viven en una colección "wheel": no entra en sobres, ni en la rotación, ni se puede fabricar.
alter table public.collections add column if not exists wheel boolean not null default false;
alter table public.cards add column if not exists wheel_pct numeric(6,3) not null default 0.2 check (wheel_pct between 0 and 100);   -- % por tirada

create table public.events (
  id uuid primary key default gen_random_uuid(), name text not null check (char_length(name) between 1 and 40),
  theme text not null default 'comando' check (theme in ('comando', 'navidad', 'verano', 'halloween', 'fiesta')),
  collection_id uuid not null references public.collections (id) on delete cascade,
  starts_at timestamptz not null, ends_at timestamptz not null, every_hours numeric(6,2) not null default 8 check (every_hours between 0.25 and 720),
  prizes jsonb not null default '[]', active boolean not null default false, announced boolean not null default false, gone boolean not null default false,
  created_at timestamptz not null default now(), check (starts_at < ends_at));
create table public.event_players (event_id uuid not null references public.events (id) on delete cascade, user_id uuid not null references public.profiles (id) on delete cascade,
  next_at timestamptz not null default now(), spins int not null default 0, primary key (event_id, user_id));
create table public.event_wins (id bigint generated always as identity primary key, event_id uuid not null references public.events (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade, card_id uuid not null references public.cards (id) on delete cascade, created_at timestamptz not null default now());
create index on public.events (collection_id);
create index on public.event_players (user_id);
create index on public.event_wins (event_id);
create index on public.event_wins (user_id);
create index on public.event_wins (card_id);
alter table public.events enable row level security; alter table public.event_players enable row level security; alter table public.event_wins enable row level security;
revoke all on public.events, public.event_players, public.event_wins from anon, authenticated;   -- todo pasa por las funciones

create function private.event_cards(e public.events) returns setof public.cards language sql stable security definer set search_path to '' as $$
  select c.* from public.cards c where c.collection_id = e.collection_id and c.status = 'published' and c.market_of is null and c.tier < 8 and c.wheel_pct > 0;
$$;
create function private.my_events(uid uuid) returns json language sql stable security definer set search_path to '' as $$
  select coalesce(json_agg(json_build_object('id', e.id, 'name', e.name, 'theme', e.theme, 'ends_at', e.ends_at, 'every', e.every_hours,
    'ready', coalesce(p.next_at, now()) <= now(), 'next_at', p.next_at) order by e.ends_at), '[]')
  from public.events e left join public.event_players p on p.event_id = e.id and p.user_id = uid
  where e.active and not e.gone and now() >= e.starts_at and now() < e.ends_at;
$$;
create function private.tell_events() returns void language plpgsql security definer set search_path to '' as $$
declare e public.events; t text;
begin
  for e in select * from public.events x where x.active and not x.gone and not x.announced and now() >= x.starts_at and now() < x.ends_at for update loop
    update public.events set announced = true where id = e.id;
    t := 'Una tirada gratis cada ' || case when e.every_hours = 1 then 'hora' when e.every_hours < 1 then round(e.every_hours * 60) || ' minutos' else replace(trim_scale(e.every_hours)::text, '.', ',') || ' horas' end;
    insert into public.news (title, body) values (e.name, 'ruleta|' || replace(e.name, '|', ' ') || '|' || t || '. Hay cartas que solo salen aquí, y tocan muy poco.');
    perform private.push(array(select id from public.profiles), 'Empieza ' || e.name, t || '. Hay cartas que solo salen aquí.', '#/evento/' || e.id);
  end loop;
end $$;

create function public.save_event(p_id uuid, p_data jsonb) returns uuid language plpgsql security definer set search_path to '' as $$
declare e public.events; k uuid; total numeric; n text := btrim(p_data ->> 'name'); on_ boolean := coalesce((p_data ->> 'active')::boolean, false); pr jsonb := coalesce(p_data -> 'prizes', '[]');
begin
  if not private.is_admin() then raise exception 'NO_ADMIN'; end if;
  if n is null or char_length(n) not between 1 and 40 or (p_data ->> 'starts_at')::timestamptz >= (p_data ->> 'ends_at')::timestamptz
     or (p_data ->> 'every_hours')::numeric not between 0.25 and 720 or jsonb_typeof(pr) <> 'array' or jsonb_array_length(pr) > 10
     or exists (select 1 from jsonb_to_recordset(pr) x(kind text, n int, pct numeric) where x.kind is null or x.kind not in ('dust', 'crowns', 'pack', 'special')
       or x.n is null or x.n not between 1 and case when x.kind in ('pack', 'special') then 20 else 100000 end or x.pct is null or x.pct not between 0 and 100)
  then raise exception 'BAD_EVENT'; end if;
  if p_id is null then
    insert into public.collections (name, wheel, active, starts_at) values (n, true, false, (p_data ->> 'starts_at')::timestamptz) returning id into k;
    insert into public.events (name, collection_id, starts_at, ends_at) values (n, k, (p_data ->> 'starts_at')::timestamptz, (p_data ->> 'ends_at')::timestamptz) returning * into e;
  else
    select * into e from public.events where id = p_id and not gone for update;
    if not found then raise exception 'NO_EVENT'; end if;
  end if;
  update public.cards c set wheel_pct = x.value::numeric from jsonb_each_text(coalesce(p_data -> 'cards', '{}')) x where c.id::text = x.key and c.collection_id = e.collection_id and c.market_of is null;
  select coalesce(sum(wheel_pct), 0) + coalesce((select sum(x.pct) from jsonb_to_recordset(pr) x(pct numeric)), 0) into total from private.event_cards(e);
  if total > 100 then raise exception 'BAD_ODDS'; end if;
  if on_ and not exists (select 1 from private.event_cards(e)) then raise exception 'EVENT_EMPTY'; end if;
  update public.events set name = n, theme = p_data ->> 'theme', starts_at = (p_data ->> 'starts_at')::timestamptz, ends_at = (p_data ->> 'ends_at')::timestamptz,
    every_hours = (p_data ->> 'every_hours')::numeric, prizes = pr, active = on_ where id = e.id;
  -- Su página del álbum aparece cuando empieza y se queda para siempre
  update public.collections set name = n, active = active or on_, starts_at = (p_data ->> 'starts_at')::timestamptz where id = e.collection_id and wheel;
  if on_ then perform private.tell_events(); end if;
  return e.id;
end $$;
create function public.hide_event(p_id uuid) returns void language plpgsql security definer set search_path to '' as $$
begin
  if not private.is_admin() then raise exception 'NO_ADMIN'; end if;
  update public.events set gone = true, active = false where id = p_id;
end $$;
create function public.admin_events() returns json language plpgsql stable security definer set search_path to '' as $$
begin
  if not private.is_admin() then raise exception 'NO_ADMIN'; end if;
  return (select coalesce(json_agg(to_jsonb(e) || jsonb_build_object('spins', (select coalesce(sum(p.spins), 0) from public.event_players p where p.event_id = e.id),
    'wins', (select count(*) from public.event_wins w where w.event_id = e.id), 'odds', (select coalesce(jsonb_object_agg(c.id, c.wheel_pct), '{}') from public.cards c where c.collection_id = e.collection_id and c.market_of is null),
    'people', (select count(*) from public.profiles)) order by e.created_at desc), '[]') from public.events e where not e.gone);
end $$;

create function public.event_view(p_event uuid) returns json language plpgsql stable security definer set search_path to '' as $$
declare e public.events; v public.event_players; uid uuid := auth.uid();
begin
  if not private.is_member() then raise exception 'NO_MEMBER'; end if;
  select * into e from public.events where id = p_event and active and not gone and now() >= starts_at and now() < ends_at;
  if not found then raise exception 'NO_EVENT'; end if;
  select * into v from public.event_players where event_id = e.id and user_id = uid;
  return json_build_object('id', e.id, 'name', e.name, 'theme', e.theme, 'ends_at', e.ends_at, 'every', e.every_hours, 'prizes', e.prizes, 'spins', coalesce(v.spins, 0),
    'ready', coalesce(v.next_at, now()) <= now(), 'next_at', v.next_at,
    'cards', (select coalesce(json_agg(j || jsonb_build_object('pct', pct) || case when j ->> 'owned' = 'true' then '{}'::jsonb else '{"name": null}'::jsonb end order by tier desc, num), '[]')
      from (select private.card_json(c, uid) j, c.wheel_pct pct, c.tier, c.number num from private.event_cards(e) c) x),
    'wins', (select coalesce(json_agg(json_build_object('who', p.display_name, 'at', w.created_at, 'tier', c.tier, 'name', c.name) order by w.id desc), '[]')
      from (select * from public.event_wins where event_id = e.id order by id desc limit 12) w join public.profiles p on p.id = w.user_id join public.cards c on c.id = w.card_id));
end $$;

create function public.spin_event(p_event uuid) returns json language plpgsql security definer set search_path to '' as $$
declare p public.profiles; e public.events; v public.event_players; c public.cards; hit public.cards; roll numeric := random() * 100; acc numeric := 0; have int; r jsonb := '{"kind": "none"}'; x record;
begin
  select * into p from public.profiles where id = auth.uid() for update;
  if not found then raise exception 'NO_MEMBER'; end if;
  select * into e from public.events where id = p_event and active and not gone and now() >= starts_at and now() < ends_at;
  if not found then raise exception 'NO_EVENT'; end if;
  insert into public.event_players (event_id, user_id) values (e.id, p.id) on conflict do nothing;
  select * into v from public.event_players where event_id = e.id and user_id = p.id for update;
  if v.next_at > now() then raise exception 'EVENT_WAIT'; end if;
  for c in select * from private.event_cards(e) order by number loop
    acc := acc + c.wheel_pct;
    if roll < acc then hit := c; exit; end if;
  end loop;
  if hit.id is not null then
    insert into public.owned_cards as o (user_id, card_id) values (p.id, hit.id) on conflict (user_id, card_id) do update set times = o.times + 1, copies = o.copies + 1 returning o.copies into have;
    insert into public.event_wins (event_id, user_id, card_id) values (e.id, p.id, hit.id);
    insert into public.feed (user_id, kind, detail, cards) values (p.id, 'open', e.name, array[hit.id]);
    r := jsonb_build_object('kind', 'card', 'card', private.card_json(hit, p.id) || jsonb_build_object('copies', have, 'is_new', have = 1), 'completed', private.award_complete(p.id));
  else
    for x in select t.o - 1 as i, t.j ->> 'kind' as kind, (t.j ->> 'n')::int as n, (t.j ->> 'pct')::numeric as pct from jsonb_array_elements(e.prizes) with ordinality t(j, o) order by t.o loop
      acc := acc + x.pct;
      if roll < acc then
        update public.profiles set dust = dust + case when x.kind = 'dust' then x.n else 0 end, crowns = crowns + case when x.kind = 'crowns' then x.n else 0 end,
          bonus_packs = bonus_packs + case when x.kind = 'pack' then x.n else 0 end, special_packs = special_packs + case when x.kind = 'special' then x.n else 0 end where id = p.id;
        r := jsonb_build_object('kind', x.kind, 'n', x.n, 'i', x.i); exit;
      end if;
    end loop;
  end if;
  update public.event_players set next_at = now() + make_interval(secs => (e.every_hours * 3600)::double precision), spins = spins + 1 where event_id = e.id and user_id = p.id returning * into v;
  return r || jsonb_build_object('next_at', v.next_at);
end $$;

do $$
declare p record; d text; f text;
begin
  for p in select * from (values
    (1, 'private.rotating()', 'and not k.secret', 'and not k.secret and not k.wheel'),
    (2, 'private.pool(uuid)', 'k.active and not k.secret', 'k.active and not k.secret and not k.wheel'),
    (3, 'public.craft_card(uuid)', 'and k.active and (k.starts_at', 'and k.active and not k.wheel and (k.starts_at'),
    (4, 'public.my_state()', 'k.secret, k.frame_path', 'k.secret, k.wheel, k.frame_path'),
    (5, 'public.my_state()', '''bond_new'', ', '''events'', private.my_events(p.id), ''bond_new'', '),
    (6, 'private.news_cards()', 'if new.tier = 8 or', 'if new.tier = 8 or exists (select 1 from public.collections where id = new.collection_id and wheel) or'),
    (7, 'private.sync_market()', 'and new.tier < 8 then', 'and new.tier < 8 and not exists (select 1 from public.collections where id = new.collection_id and wheel) then'),
    (8, 'private.hourly()', 'perform private.rotate();', 'perform private.tell_events(); perform private.rotate();'),
    (9, 'public.admin_export()', '''rarezas'', (', '''eventos'', (select json_agg(e) from public.events e), ''rarezas'', (')
  ) v(i, sig, a, b) order by i loop
    d := pg_get_functiondef(p.sig::regprocedure); f := replace(d, p.a, p.b);
    if f = d then raise exception 'sin cambios: % %', p.i, p.sig; end if;
    execute f;
  end loop;
end $$;
revoke all on function private.event_cards(public.events), private.my_events(uuid), private.tell_events(), public.save_event(uuid, jsonb), public.hide_event(uuid), public.admin_events(), public.event_view(uuid), public.spin_event(uuid) from public, anon, authenticated;
grant execute on function public.save_event(uuid, jsonb), public.hide_event(uuid), public.admin_events(), public.event_view(uuid), public.spin_event(uuid) to authenticated;
