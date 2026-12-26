-- Muro, racha, colecciones completas, vitrina, propuestas, eventos y avisos

create extension if not exists pg_net;
create extension if not exists pg_cron;

alter table public.profiles
  add column streak int not null default 0,
  add column showcase uuid[] not null default '{}' check (cardinality(showcase) <= 3),
  add column feed_seen_at timestamptz not null default now(),
  add column bought_day date,
  add column bought int not null default 0;
update public.profiles set streak = 1 where last_free_day is not null;

-- Una colección con fecha de fin es un evento: su sobre solo existe entre las dos fechas
-- y sus cartas no salen en el general.
alter table public.collections
  add column starts_at timestamptz,
  add column ends_at timestamptz,
  add column announced boolean not null default false,
  add constraint fechas_evento check ((ends_at is null and starts_at is null) or starts_at < ends_at);

create table public.feed (
  id          bigint generated always as identity primary key,
  user_id     uuid not null references public.profiles (id) on delete cascade,
  other_id    uuid references public.profiles (id) on delete cascade,
  kind        text not null check (kind in ('open', 'craft', 'trade', 'complete', 'streak', 'join')),
  cards       uuid[] not null default '{}',
  detail      text,
  created_at  timestamptz not null default now()
);
create index on public.feed (user_id);
create index on public.feed (other_id);
create table public.reactions (
  feed_id  bigint not null references public.feed (id) on delete cascade,
  user_id  uuid not null references public.profiles (id) on delete cascade,
  emoji    text not null check (emoji in ('🔥', '😂', '😮', '💀', '❤️')),
  primary key (feed_id, user_id)
);
create index on public.reactions (user_id);
create table public.rewards (
  user_id  uuid not null references public.profiles (id) on delete cascade,
  key      text not null,
  at       timestamptz not null default now(),
  primary key (user_id, key)
);
create table public.suggestions (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null references public.profiles (id) on delete cascade,
  photo_path  text not null unique,
  name        text not null default '' check (char_length(name) <= 40),
  note        text not null default '' check (char_length(note) <= 300),
  status      text not null default 'pending' check (status in ('pending', 'accepted', 'rejected')),
  created_at  timestamptz not null default now()
);
create index on public.suggestions (user_id);
create table public.push_subs (
  endpoint  text primary key check (char_length(endpoint) < 1000),
  user_id   uuid not null references public.profiles (id) on delete cascade,
  p256dh    text not null check (char_length(p256dh) < 200),
  auth      text not null check (char_length(auth) < 100)
);
create index on public.push_subs (user_id);
create table private.config (key text primary key, value text not null);
insert into private.config values
  ('push_secret', encode(extensions.gen_random_bytes(24), 'hex')),
  ('push_url', 'https://ipaoxyjwkdcayoiufeyz.supabase.co/functions/v1/avisos');

revoke all on public.feed, public.reactions, public.rewards, public.suggestions, public.push_subs from anon, authenticated;
grant select, insert, update, delete on public.feed, public.reactions, public.rewards, public.suggestions, public.push_subs to service_role;
grant select on public.suggestions to authenticated;
alter table public.feed        enable row level security;
alter table public.reactions   enable row level security;
alter table public.rewards     enable row level security;
alter table public.suggestions enable row level security;
alter table public.push_subs   enable row level security;
alter table private.config     enable row level security;
create policy "mis propuestas, admin todas" on public.suggestions for select to authenticated
  using (user_id = (select auth.uid()) or (select private.is_admin()));

-- ───────────── Avisos ─────────────

create function private.push(ids uuid[], title text, body text, path text) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not exists (select 1 from public.push_subs where user_id = any (ids)) then return; end if;
  perform net.http_post(
    url := (select value from private.config where key = 'push_url'),
    headers := jsonb_build_object('Content-Type', 'application/json',
      'x-secret', (select value from private.config where key = 'push_secret')),
    body := jsonb_build_object('users', ids, 'title', title, 'body', body, 'path', path));
exception when others then null;   -- un aviso que falla nunca estropea la jugada
end $$;

create function private.hourly() returns void
language plpgsql security definer set search_path = '' as $$
declare k public.collections;
begin
  perform private.rotate();
  if extract(hour from now() at time zone 'Europe/Madrid') = 13 then
    perform private.push(array(select id from public.profiles where last_free_day is distinct from private.today()),
      'Tu sobre está listo', 'Ábrelo antes de medianoche o lo pierdes.', '#/sobre');
  end if;
  for k in select * from public.collections where active and not announced and ends_at > now() and starts_at <= now()
      and exists (select 1 from public.cards c where c.collection_id = collections.id and c.status = 'published') loop
    update public.collections set announced = true where id = k.id;
    perform private.push(array(select id from public.profiles), 'Empieza ' || k.name,
      'Su sobre solo está disponible durante el evento.', '#/sobre');
  end loop;
end $$;
select cron.schedule('comando-avisos', '2 * * * *', 'select private.hourly()');

create function public.save_push(p_endpoint text, p_p256dh text, p_auth text) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not private.is_member() then raise exception 'NO_MEMBER'; end if;
  -- Solo servicios de avisos conocidos, para que nadie use la función contra otras webs
  if p_endpoint !~ '^https://(fcm\.googleapis\.com|[a-z0-9.-]+\.push\.apple\.com|updates\.push\.services\.mozilla\.com|[a-z0-9.-]+\.notify\.windows\.com)/' then
    raise exception 'BAD_PUSH'; end if;
  insert into public.push_subs values (p_endpoint, auth.uid(), p_p256dh, p_auth)
    on conflict (endpoint) do update set user_id = excluded.user_id, p256dh = excluded.p256dh, auth = excluded.auth;
end $$;
create function public.drop_push(p_endpoint text) returns void
language sql security definer set search_path = '' as $$
  delete from public.push_subs where endpoint = p_endpoint and user_id = auth.uid();
$$;
create function public.push_config() returns json
language sql security definer set search_path = '' as $$
  select json_object_agg(key, value) from private.config;
$$;
create function public.set_vapid(p_public text, p_private text) returns void
language sql security definer set search_path = '' as $$
  insert into private.config values ('vapid_public', p_public), ('vapid_private', p_private) on conflict do nothing;
$$;

-- ───────────── Rotación de sobres de colección ─────────────
-- Solo hay un sobre de colección disponible cada vez. Al cumplirse el plazo pasa
-- a la siguiente (por fecha de creación). Los eventos van aparte, con sus fechas.
alter table public.settings
  add column rotation_days int not null default 3 check (rotation_days between 1 and 30),
  add column current_collection uuid references public.collections (id) on delete set null,
  add column rotates_at timestamptz;

create function private.rotating() returns setof public.collections
language sql stable security definer set search_path = '' as $$
  select k.* from public.collections k where k.active and k.ends_at is null
    and exists (select 1 from public.cards c where c.collection_id = k.id and c.status = 'published');
$$;
create function private.current_pack() returns uuid
language sql stable security definer set search_path = '' as $$
  select r.id from private.rotating() r left join public.settings s on s.current_collection = r.id
  order by (s.id is null), r.created_at desc limit 1;
$$;
create function private.rotate() returns void
language plpgsql security definer set search_path = '' as $$
declare s public.settings; cur uuid := private.current_pack(); nxt public.collections;
begin
  select * into s from public.settings for update;
  if s.rotates_at > now() and s.current_collection is not distinct from cur then return; end if;
  if s.rotates_at is null or s.current_collection is distinct from cur then   -- primera vez, o la actual ya no vale
    update public.settings set current_collection = cur, rotates_at = now() + make_interval(days => rotation_days) where id;
    return;
  end if;
  select r.* into nxt from private.rotating() r, public.collections c where c.id = cur
    order by (r.created_at <= c.created_at), r.created_at limit 1;
  update public.settings set current_collection = nxt.id, rotates_at = now() + make_interval(days => rotation_days) where id;
  if nxt.id <> cur then
    perform private.push(array(select id from public.profiles), 'Nuevo sobre: ' || nxt.name,
      'Disponible durante ' || s.rotation_days || case when s.rotation_days = 1 then ' día.' else ' días.' end, '#/sobre');
  end if;
end $$;

-- ───────────── Cartas que tocan en cada sobre ─────────────

create function private.pool(p_collection uuid) returns setof public.cards
language sql stable security definer set search_path = '' as $$
  select c.* from public.cards c join public.collections k on k.id = c.collection_id and k.active
  where c.status = 'published' and case when p_collection is null then k.ends_at is null
    else k.id = p_collection and case when k.ends_at is null then k.id = private.current_pack()
      else now() between k.starts_at and k.ends_at end end;
$$;

-- 3 sobres extra la primera vez que alguien completa una colección (sin contar secretas)
create function private.award_complete(uid uuid) returns text[]
language plpgsql security definer set search_path = '' as $$
declare k record; won text[] := '{}';
begin
  for k in
    select co.id, co.name from public.collections co join public.cards c on c.collection_id = co.id
      left join public.owned_cards o on o.card_id = c.id and o.user_id = uid
    where co.active and c.status = 'published' and c.tier < 7
    group by co.id, co.name having count(*) >= 10 and count(*) = count(o.card_id)
  loop
    insert into public.rewards (user_id, key) values (uid, 'complete:' || k.id) on conflict do nothing;
    if found then
      update public.profiles set bonus_packs = bonus_packs + 3 where id = uid;
      insert into public.feed (user_id, kind, detail) values (uid, 'complete', k.name);
      won := won || k.name;
    end if;
  end loop;
  return won;
end $$;

create or replace function public.open_pack(p_collection uuid default null) returns json
language plpgsql security definer set search_path = '' as $$
declare
  p public.profiles;
  is_event boolean;
  is_free boolean;
  guaranteed boolean;
  roll numeric;
  want smallint;
  use_tier smallint;
  best smallint := 0;
  c public.cards;
  drawn uuid[] := '{}';
  shiny uuid[] := '{}';
  have int;
  mission int := 0;
  days int;
  streak_pack int := 0;
  out_cards jsonb := '[]';
begin
  select * into p from public.profiles where id = auth.uid() for update;
  if not found then raise exception 'NO_MEMBER'; end if;

  -- El gratis del día vale para el general y para los eventos en marcha
  is_event := exists (select 1 from public.collections where id = p_collection and ends_at is not null);
  is_free := (p_collection is null or is_event) and p.last_free_day is distinct from private.today();
  if not exists (select 1 from private.pool(p_collection)) then raise exception 'EMPTY_COLLECTION'; end if;
  if not is_free and p.bonus_packs < 1 then
    if p_collection is null or is_event then raise exception 'NO_PACKS'; else raise exception 'NO_BONUS'; end if;
  end if;

  guaranteed := p.pity >= 30;
  for i in 1..5 loop
    if i = 5 and guaranteed and best < 5 then
      want := 5;
    else
      roll := random() * (select sum(weight) from public.rarities);
      select r.tier into want from (
        select tier, sum(weight) over (order by tier) as upto from public.rarities where weight > 0) r
      where roll < r.upto order by r.tier limit 1;
      want := coalesce(want, 1);
    end if;
    -- Si no hay cartas de esa rareza, baja a la más cercana por debajo
    select x.tier into use_tier from private.pool(p_collection) x group by x.tier
      order by (x.tier > want), abs(x.tier - want) limit 1;
    select x.* into c from private.pool(p_collection) x where x.tier = use_tier
      order by (x.id = any (drawn)), random() limit 1;

    drawn := drawn || c.id;
    best := greatest(best, c.tier);
    if c.tier >= 4 or c.effect is not null then shiny := shiny || c.id; end if;

    insert into public.owned_cards as o (user_id, card_id) values (p.id, c.id)
      on conflict (user_id, card_id) do update set times = o.times + 1, copies = o.copies + 1
      returning o.copies into have;
    out_cards := out_cards || (private.card_json(c, p.id) || jsonb_build_object('copies', have, 'is_new', have = 1));
  end loop;

  days := p.streak;
  if is_free then
    mission := 10;
    days := case when p.last_free_day = private.today() - 1 then p.streak + 1 else 1 end;
    if days % 7 = 0 then
      streak_pack := 1;
      insert into public.feed (user_id, kind, detail) values (p.id, 'streak', days::text);
    end if;
  end if;

  update public.profiles set
    dust = dust + mission,
    bonus_packs = bonus_packs + streak_pack - case when is_free then 0 else 1 end,
    last_free_day = case when is_free then private.today() else last_free_day end,
    streak = days,
    pity = case when best >= 5 then 0 else pity + 1 end,
    packs_opened = packs_opened + 1
  where id = p.id;
  insert into public.pack_opens (user_id, collection_id, free, cards) values (p.id, p_collection, is_free, drawn);
  if cardinality(shiny) > 0 then insert into public.feed (user_id, kind, cards) values (p.id, 'open', shiny); end if;

  return json_build_object(
    'cards', (select jsonb_agg(e order by (e ->> 'tier')::int, e ->> 'effect' nulls first) from jsonb_array_elements(out_cards) e),
    'mission', mission, 'free', is_free, 'streak', days, 'streak_pack', streak_pack,
    'completed', private.award_complete(p.id));
end $$;

create or replace function public.craft_card(p_card uuid) returns json
language plpgsql security definer set search_path = '' as $$
declare p public.profiles; c public.cards; cost int;
begin
  select * into p from public.profiles where id = auth.uid() for update;
  if not found then raise exception 'NO_MEMBER'; end if;
  select x.* into c from public.cards x join public.collections k on k.id = x.collection_id
    where x.id = p_card and x.status = 'published' and k.active and (k.starts_at is null or k.starts_at <= now());
  if not found then raise exception 'NO_CARD'; end if;
  if exists (select 1 from public.owned_cards where user_id = p.id and card_id = c.id) then
    raise exception 'ALREADY_OWNED'; end if;
  select craft_cost into cost from public.rarities where tier = c.tier;
  if cost is null then raise exception 'NOT_CRAFTABLE'; end if;
  if p.dust < cost then raise exception 'NO_DUST'; end if;
  update public.profiles set dust = dust - cost where id = p.id;
  insert into public.owned_cards (user_id, card_id) values (p.id, c.id);
  if c.tier >= 4 then insert into public.feed (user_id, kind, cards) values (p.id, 'craft', array[c.id]); end if;
  return private.card_json(c, p.id) || jsonb_build_object('copies', 1, 'is_new', true, 'completed', private.award_complete(p.id));
end $$;

-- ───────────── Estado y álbum ─────────────

create or replace function private.can_see_file(path text) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
      select 1 from public.cards c join public.owned_cards o on o.card_id = c.id
      where (c.photo_path = path or c.thumb_path = path)
        and c.status = 'published' and o.user_id = (select auth.uid()))
    or (private.is_member() and (
      exists (select 1 from public.collections k where k.cover_path = path and k.active
              and (k.starts_at is null or k.starts_at <= now()))
      or exists (select 1 from public.settings s where s.general_cover = path)
      -- Cartas en la vitrina de alguien que todavía las tiene
      or exists (select 1 from public.cards c join public.profiles p on c.id = any (p.showcase)
                 join public.owned_cards o on o.card_id = c.id and o.user_id = p.id
                 where (c.photo_path = path or c.thumb_path = path) and c.status = 'published')));
$$;

create or replace function public.my_state() returns json
language plpgsql stable security definer set search_path = '' as $$
declare p public.profiles;
begin
  select * into p from public.profiles where id = auth.uid();
  if not found then raise exception 'NO_MEMBER'; end if;
  return json_build_object(
    'id', p.id, 'username', p.username, 'display_name', p.display_name, 'role', p.role,
    'dust', p.dust, 'bonus_packs', p.bonus_packs, 'pity', p.pity, 'packs_opened', p.packs_opened,
    'free_ready', p.last_free_day is distinct from private.today(),
    'streak', case when p.last_free_day >= private.today() - 1 then p.streak else 0 end,
    'showcase', p.showcase,
    'pack_price', 250, 'buys_left', 3 - case when p.bought_day = private.today() then p.bought else 0 end,
    'reset_at', ((private.today() + 1)::timestamp at time zone 'Europe/Madrid'),
    'general_cover', (select general_cover from public.settings),
    'vapid', (select value from private.config where key = 'vapid_public'),
    'feed_new', (select count(*) from public.feed f where f.created_at > p.feed_seen_at and f.user_id <> p.id),
    'trades_in', (select count(*) from public.trades where to_user = p.id and status = 'pending'),
    'trades_news', (select count(*) from public.trades where from_user = p.id and status in ('accepted', 'declined', 'expired') and not seen),
    'suggestions_in', case when p.role = 'admin' then (select count(*) from public.suggestions where status = 'pending') else 0 end,
    'rarities', (select json_agg(r order by r.tier) from public.rarities r),
    'collections', (select coalesce(json_agg(x order by x.created_at desc), '[]') from (
      select k.id, k.name, k.cover_path, k.created_at, k.ends_at is not null as event,
        case when k.ends_at is null then k.id = private.current_pack() else k.ends_at > now() end as open,
        coalesce(k.ends_at, case when (select count(*) from private.rotating()) > 1 then
          (select rotates_at from public.settings where current_collection = k.id) end) as until,
        (select count(*) from public.cards c where c.collection_id = k.id and c.status = 'published') as cards
      from public.collections k where k.active and (k.starts_at is null or k.starts_at <= now())) x));
end $$;

create or replace function public.album() returns json
language sql stable security definer set search_path = '' as $$
  select coalesce(json_agg(case when j ->> 'owned' = 'true' then j else j || '{"name": null}' end
                           order by (j ->> 'number')::int), '[]')
  from (
    select private.card_json(c, auth.uid()) as j, c.tier
    from public.cards c join public.collections k on k.id = c.collection_id and k.active
      and (k.starts_at is null or k.starts_at <= now())
    where c.status = 'published' and private.is_member()) t
  where j ->> 'owned' = 'true' or tier < 7;
$$;

-- ───────────── Muro ─────────────

create function public.get_feed(p_before bigint default null) returns json
language plpgsql security definer set search_path = '' as $$
declare uid uuid := auth.uid(); r json;
begin
  if not private.is_member() then raise exception 'NO_MEMBER'; end if;
  select coalesce(json_agg(x order by x.id desc), '[]') into r from (
    select f.id, f.kind, f.detail, f.created_at as at, f.user_id = uid as mine,
      u.display_name as who, o.display_name as other,
      -- Sin foto si no la tienes; de las secretas, ni el nombre
      (select coalesce(json_agg(j order by (j ->> 'tier')::int desc), '[]') from (
        select case when c.tier = 7 and not (cj ->> 'owned')::boolean then cj || '{"name": "???"}' else cj end as j
        from public.cards c, lateral private.card_json(c, uid) cj
        where c.id = any (f.cards) and c.status = 'published') q) as cards,
      (select json_object_agg(e.emoji, e.n) from (select emoji, count(*) n from public.reactions where feed_id = f.id group by emoji) e) as reactions,
      (select emoji from public.reactions where feed_id = f.id and user_id = uid) as mine_emoji
    from public.feed f join public.profiles u on u.id = f.user_id left join public.profiles o on o.id = f.other_id
    where p_before is null or f.id < p_before
    order by f.id desc limit 30) x;
  if p_before is null then update public.profiles set feed_seen_at = now() where id = uid; end if;
  return r;
end $$;

create function public.react(p_feed bigint, p_emoji text) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not private.is_member() then raise exception 'NO_MEMBER'; end if;
  if p_emoji is null then delete from public.reactions where feed_id = p_feed and user_id = auth.uid();
  else insert into public.reactions values (p_feed, auth.uid(), p_emoji)
    on conflict (feed_id, user_id) do update set emoji = excluded.emoji; end if;
end $$;

create function private.on_join() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.feed (user_id, kind) values (new.id, 'join'); return new;
end $$;
create trigger al_entrar after insert on public.profiles for each row execute function private.on_join();

-- ───────────── Grupo y vitrina ─────────────

create function public.set_showcase(p_cards uuid[]) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if cardinality(p_cards) > 3 or not private.has_all(auth.uid(), p_cards) then raise exception 'BAD_SHOWCASE'; end if;
  update public.profiles set showcase = p_cards where id = auth.uid();
end $$;

create function public.group_members() returns json
language sql stable security definer set search_path = '' as $$
  select coalesce(json_agg(x order by x.cards desc, x.display_name), '[]') from (
    select p.id, p.display_name, p.packs_opened, p.id = auth.uid() as me,
      case when p.last_free_day >= private.today() - 1 then p.streak else 0 end as streak,
      (select count(*) from public.owned_cards o join public.cards c on c.id = o.card_id and c.status = 'published' where o.user_id = p.id) as cards,
      -- Las rutas de foto van siempre: ponerla en la vitrina es enseñarla
      (select coalesce(json_agg(private.card_json(c, auth.uid())
          || jsonb_build_object('owned', true, 'photo_path', c.photo_path, 'thumb_path', c.thumb_path)
          order by array_position(p.showcase, c.id)), '[]')
        from public.cards c join public.owned_cards o on o.card_id = c.id and o.user_id = p.id
        where c.id = any (p.showcase) and c.status = 'published') as showcase
    from public.profiles p where private.is_member()) x;
$$;

-- ───────────── Intercambios: avisos, muro y premios ─────────────

create or replace function public.propose_trade(p_to uuid, p_give uuid[], p_want uuid[]) returns uuid
language plpgsql security definer set search_path = '' as $$
declare uid uuid := auth.uid(); new_id uuid;
begin
  perform 1 from public.profiles where id = uid for update;
  if not found then raise exception 'NO_MEMBER'; end if;
  if p_to = uid or not exists (select 1 from public.profiles where id = p_to) then raise exception 'NO_USER'; end if;
  if coalesce(cardinality(p_give), 0) not between 1 and 3 or coalesce(cardinality(p_want), 0) not between 1 and 3
     or cardinality(p_give) <> (select count(distinct x) from unnest(p_give) x)
     or cardinality(p_want) <> (select count(distinct x) from unnest(p_want) x)
     or p_give && p_want then raise exception 'BAD_TRADE'; end if;
  if not private.has_all(uid, p_give) or not private.has_all(p_to, p_want) then raise exception 'TRADE_GONE'; end if;
  if (select count(*) from public.trades where from_user = uid and status = 'pending') >= 10 then
    raise exception 'TOO_MANY'; end if;
  insert into public.trades (from_user, to_user, give, want) values (uid, p_to, p_give, p_want) returning id into new_id;
  perform private.push(array[p_to], (select display_name from public.profiles where id = uid) || ' te propone un cambio',
    'Mira qué te ofrece.', '#/intercambiar');
  return new_id;
end $$;

create or replace function public.answer_trade(p_trade uuid, p_accept boolean) returns json
language plpgsql security definer set search_path = '' as $$
declare uid uuid := auth.uid(); t public.trades; news uuid[]; me text; won text[];
begin
  select * into t from public.trades where id = p_trade;
  if not found or t.to_user <> uid then raise exception 'NO_TRADE'; end if;
  -- Bloquea a las dos personas siempre en el mismo orden: ni duplicados ni atascos
  perform 1 from public.profiles where id in (t.from_user, t.to_user) order by id for update;
  select * into t from public.trades where id = p_trade for update;
  if t.status <> 'pending' then raise exception 'NO_TRADE'; end if;
  select display_name into me from public.profiles where id = uid;

  if not p_accept then
    update public.trades set status = 'declined', resolved_at = now() where id = t.id;
    perform private.push(array[t.from_user], me || ' ha rechazado tu cambio', 'Prueba con otra oferta.', '#/intercambiar');
    return json_build_object('status', 'declined');
  end if;
  if not private.has_all(t.from_user, t.give) or not private.has_all(t.to_user, t.want) then
    update public.trades set status = 'expired', resolved_at = now() where id = t.id;
    return json_build_object('status', 'expired');
  end if;

  select array_agg(x) into news from unnest(t.give) x
    where not exists (select 1 from public.owned_cards o where o.user_id = uid and o.card_id = x);
  perform private.move_cards(t.from_user, t.to_user, t.give);
  perform private.move_cards(t.to_user, t.from_user, t.want);
  update public.trades set status = 'accepted', resolved_at = now() where id = t.id;
  insert into public.feed (user_id, other_id, kind, cards) values (t.from_user, uid, 'trade', t.give || t.want);
  perform private.award_complete(t.from_user);
  won := private.award_complete(uid);
  perform private.push(array[t.from_user], me || ' ha aceptado tu cambio', 'Ya tienes tus cartas nuevas.', '#/intercambiar');

  return json_build_object('status', 'accepted', 'completed', won, 'cards', (
    select jsonb_agg(private.card_json(c, uid) || jsonb_build_object('is_new', c.id = any (coalesce(news, '{}'))) order by c.tier)
    from public.cards c where c.id = any (t.give)));
end $$;

-- ───────────── Propuestas de fotos ─────────────

create function private.can_suggest(path text) returns boolean
language sql stable security definer set search_path = '' as $$
  select private.is_member() and split_part(path, '/', 2) = auth.uid()::text
    and (select count(*) from storage.objects o where o.bucket_id = 'fotos'
         and o.name like 'propuestas/' || auth.uid()::text || '/%') < 15;
$$;
create policy "fotos: proponer" on storage.objects for insert to authenticated
  with check (bucket_id = 'fotos' and split_part(name, '/', 1) = 'propuestas' and private.can_suggest(name));
create policy "fotos: ver mis propuestas" on storage.objects for select to authenticated
  using (bucket_id = 'fotos' and split_part(name, '/', 1) = 'propuestas' and split_part(name, '/', 2) = (select auth.uid())::text);

create function public.suggest_photo(p_path text, p_name text, p_note text) returns void
language plpgsql security definer set search_path = '' as $$
declare uid uuid := auth.uid();
begin
  if not private.is_member() then raise exception 'NO_MEMBER'; end if;
  if p_path not like 'propuestas/' || uid::text || '/%' then raise exception 'BAD_PHOTO'; end if;
  if (select count(*) from public.suggestions where user_id = uid and status = 'pending') >= 10 then
    raise exception 'TOO_MANY_PHOTOS'; end if;
  insert into public.suggestions (user_id, photo_path, name, note) values (uid, p_path, trim(p_name), trim(p_note));
  perform private.push(array(select id from public.profiles where role = 'admin' and id <> uid),
    (select display_name from public.profiles where id = uid) || ' propone una foto', 'Revísala en el panel.', '#/panel');
end $$;

create function public.resolve_suggestion(p_id uuid, p_accept boolean) returns text
language plpgsql security definer set search_path = '' as $$
declare s public.suggestions;
begin
  if not private.is_admin() then raise exception 'NO_ADMIN'; end if;
  update public.suggestions set status = case when p_accept then 'accepted' else 'rejected' end
    where id = p_id and status = 'pending' returning * into s;
  if not found then return null; end if;
  if p_accept then
    update public.profiles set bonus_packs = bonus_packs + 1 where id = s.user_id;
    perform private.push(array[s.user_id], 'Tu foto ya es una carta', 'Has ganado un sobre extra.', '#/sobre');
  end if;
  return s.photo_path;
end $$;

-- ───────────── Comprar sobres con polvo ─────────────
-- 250 de polvo y 3 al día: un sobre entero de repetidas devuelve unos 97,
-- así que nadie puede abrir sin fin a base de reciclar.
create function public.buy_pack() returns void
language plpgsql security definer set search_path = '' as $$
declare p public.profiles; n int;
begin
  select * into p from public.profiles where id = auth.uid() for update;
  if not found then raise exception 'NO_MEMBER'; end if;
  n := case when p.bought_day = private.today() then p.bought else 0 end;
  if n >= 3 then raise exception 'BUY_LIMIT'; end if;
  if p.dust < 250 then raise exception 'NO_DUST_PACK'; end if;
  update public.profiles set dust = dust - 250, bonus_packs = bonus_packs + 1,
    bought_day = private.today(), bought = n + 1 where id = p.id;
end $$;

-- ───────────── Copia de seguridad ─────────────

create function public.admin_export() returns json
language plpgsql stable security definer set search_path = '' as $$
begin
  if not private.is_admin() then raise exception 'NO_ADMIN'; end if;
  return json_build_object('fecha', now(),
    'colecciones', (select json_agg(k) from public.collections k),
    'cartas', (select json_agg(c order by c.number) from public.cards c),
    'personas', (select json_agg(p) from public.profiles p),
    'albumes', (select json_agg(o) from public.owned_cards o),
    'sobres', (select json_agg(s) from public.pack_opens s),
    'intercambios', (select json_agg(t) from public.trades t),
    'muro', (select json_agg(f) from public.feed f),
    'rarezas', (select json_agg(r) from public.rarities r),
    'ajustes', (select json_agg(s) from public.settings s));
end $$;

revoke all on function private.push(uuid[], text, text, text), private.hourly(), private.pool(uuid),
  private.award_complete(uuid), private.on_join(), private.can_suggest(text), private.rotating(), private.current_pack(), private.rotate() from public;
grant execute on function private.can_suggest(text) to authenticated;
revoke all on function public.buy_pack() from public, anon, authenticated;
grant execute on function public.buy_pack() to authenticated;
revoke all on function public.save_push(text, text, text), public.drop_push(text), public.push_config(),
  public.set_vapid(text, text), public.get_feed(bigint), public.react(bigint, text), public.set_showcase(uuid[]),
  public.group_members(), public.suggest_photo(text, text, text), public.resolve_suggestion(uuid, boolean),
  public.admin_export() from public, anon, authenticated;
grant execute on function public.save_push(text, text, text), public.drop_push(text), public.get_feed(bigint),
  public.react(bigint, text), public.set_showcase(uuid[]), public.group_members(), public.suggest_photo(text, text, text),
  public.resolve_suggestion(uuid, boolean), public.admin_export() to authenticated;
grant execute on function public.push_config(), public.set_vapid(text, text) to service_role;
