-- Dos monedas, sobre gratis cada 5 horas, recompensa diaria y misiones
--   Polvo:   sale de los juegos y de las repetidas. Compra sobres generales y fabrica cartas.
--   Coronas: salen de la recompensa diaria y las misiones. Compran sobres de colección y de evento.
-- Muchos sobres, pero lo bueno cuesta. El general trae 3 cartas y el de colección 5.
-- Simulado con 77 cartas y unos 3 gratis al día: primera legendaria en unas 2 semanas, mítica en
-- 3 o 4 meses, el 80 % del álbum en un mes, el 95 % en tres y medio y completo en unos nueve meses.

update public.rarities r set weight = v.w, dust_value = v.d, craft_cost = v.c
from (values (1, 72, 2, 120), (2, 20, 5, 300), (3, 6, 12, 750), (4, 1.6, 50, 2400), (5, 0.33, 200, 8000), (6, 0.06, 400, 20000), (7, 0.01, 800, null)) v(t, w, d, c)
where r.tier = v.t;

create table public.claims (
  user_id uuid not null references public.profiles (id) on delete cascade,
  day     date not null,
  key     text not null,
  primary key (user_id, day, key)
);
alter table public.claims enable row level security;
revoke all on public.claims from anon, authenticated;
grant select, insert, update, delete on public.claims to service_role;

alter table public.profiles
  add column crowns int not null default 0 check (crowns >= 0),
  add column special_packs int not null default 0 check (special_packs >= 0),
  add column free_at timestamptz not null default now(),
  add column free_told boolean not null default true,
  add column bought_special int not null default 0;
alter table public.codes
  add column crowns int not null default 0 check (crowns between 0 and 10000),
  add column special int not null default 0 check (special between 0 and 20),
  add column lucky boolean not null default false,   -- asegura una legendaria o mejor en el próximo sobre
  drop constraint if exists codes_check,
  add constraint codes_check check (packs + dust + crowns + special > 0 or lucky);

create or replace function public.open_pack(p_collection uuid default null) returns json
language plpgsql security definer set search_path = '' as $$
declare
  p public.profiles;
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
  n int;
  out_cards jsonb := '[]';
begin
  select * into p from public.profiles where id = auth.uid() for update;
  if not found then raise exception 'NO_MEMBER'; end if;

  -- El gratis (uno cada 5 horas, no se acumula) es solo para el general
  is_free := p_collection is null and p.free_at <= now();
  if not exists (select 1 from private.pool(p_collection)) then raise exception 'EMPTY_COLLECTION'; end if;
  if p_collection is null and not is_free and p.bonus_packs < 1 then raise exception 'NO_PACKS'; end if;
  if p_collection is not null and p.special_packs < 1 then raise exception 'NO_BONUS'; end if;
  n := case when p_collection is null then 3 else 5 end;

  guaranteed := p.pity >= 80;
  for i in 1..n loop
    if i = n and guaranteed and best < 5 then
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

  update public.profiles set
    bonus_packs = bonus_packs - case when p_collection is null and not is_free then 1 else 0 end,
    special_packs = special_packs - case when p_collection is null then 0 else 1 end,
    free_at = case when is_free then now() + interval '5 hours' else free_at end,
    free_told = case when is_free then false else free_told end,
    pity = case when best >= 5 then 0 else pity + 1 end,
    packs_opened = packs_opened + 1
  where id = p.id;
  insert into public.pack_opens (user_id, collection_id, free, cards) values (p.id, p_collection, is_free, drawn);
  if cardinality(shiny) > 0 then insert into public.feed (user_id, kind, cards) values (p.id, 'open', shiny); end if;

  return json_build_object(
    'cards', (select jsonb_agg(e order by (e ->> 'tier')::int, e ->> 'effect' nulls first) from jsonb_array_elements(out_cards) e),
    'free', is_free,
    'completed', private.award_complete(p.id));
end $$;

create or replace function private.award_complete(uid uuid) returns text[]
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
      update public.profiles set special_packs = special_packs + 3 where id = uid;
      insert into public.feed (user_id, kind, detail) values (uid, 'complete', k.name);
      won := won || k.name;
    end if;
  end loop;
  return won;
end $$;

-- La recompensa va subiendo; el séptimo día seguido es un sobre de colección
create function private.daily(p public.profiles) returns json
language sql stable set search_path = '' as $$
  select json_build_object('ready', p.last_free_day is distinct from private.today(), 'day', d,
    'rewards', json_build_array(10, 10, 10, 15, 15, 15, 0))
  from (select case when p.last_free_day = private.today() then (p.streak - 1) % 7 + 1
                    when p.last_free_day = private.today() - 1 then p.streak % 7 + 1 else 1 end as d) x;
$$;

create function public.claim_daily() returns json
language plpgsql security definer set search_path = '' as $$
declare p public.profiles; days int; d int; gain int;
begin
  select * into p from public.profiles where id = auth.uid() for update;
  if not found then raise exception 'NO_MEMBER'; end if;
  if p.last_free_day = private.today() then raise exception 'CLAIMED'; end if;
  days := case when p.last_free_day = private.today() - 1 then p.streak + 1 else 1 end;
  d := (days - 1) % 7 + 1;
  gain := (array[10, 10, 10, 15, 15, 15, 0])[d];
  update public.profiles set streak = days, last_free_day = private.today(), crowns = crowns + gain,
    special_packs = special_packs + case when d = 7 then 1 else 0 end where id = p.id;
  if d = 7 then insert into public.feed (user_id, kind, detail) values (p.id, 'streak', days::text); end if;
  return json_build_object('crowns', gain, 'special', case when d = 7 then 1 else 0 end, 'streak', days);
end $$;

-- Tres misiones al día; la tercera va cambiando. El avance sale de lo que ya se guarda, no del móvil.
create function private.missions(uid uuid) returns json
language sql stable security definer set search_path = '' as $$
  with d as (select private.today() as t, private.today()::timestamp at time zone 'Europe/Madrid' as t0,
                    (private.today() - date '2026-12-26') % 3 as r),
  opened as (select count(*) as n from public.pack_opens, d where user_id = uid and opened_at >= d.t0),
  m(pos, key, goal, have) as (
    select 1, 'open', 2, (select n from opened)
    union all select 2, 'play', 3, (select count(*) from public.game_runs, d where user_id = uid and day = d.t and daily and score > 0)
    union all select 3, 'new', 1, (select count(*) from public.owned_cards, d where user_id = uid and first_at >= d.t0) from d where r = 0
    union all select 3, 'earn', 30, (select coalesce(sum(dust), 0) from public.game_runs, d where user_id = uid and day = d.t) from d where r = 1
    union all select 3, 'open3', 3, (select n from opened) from d where r = 2)
  select json_agg(json_build_object('key', key, 'goal', goal, 'have', least(have, goal), 'reward', 10,
    'claimed', exists (select 1 from public.claims c, d where c.user_id = uid and c.day = d.t and c.key = m.key)) order by pos) from m;
$$;

create function public.claim_mission(p_key text) returns int
language plpgsql security definer set search_path = '' as $$
declare uid uuid := auth.uid(); m json;
begin
  perform 1 from public.profiles where id = uid for update;
  if not found then raise exception 'NO_MEMBER'; end if;
  select x into m from json_array_elements(private.missions(uid)) x where x ->> 'key' = p_key;
  if m is null or (m ->> 'have')::int < (m ->> 'goal')::int then raise exception 'NOT_DONE'; end if;
  insert into public.claims values (uid, private.today(), p_key) on conflict do nothing;
  if not found then raise exception 'CLAIMED'; end if;
  update public.profiles set crowns = crowns + 10 where id = uid;
  return 10;
end $$;

create or replace function public.my_state() returns json
language plpgsql stable security definer set search_path = '' as $$
declare p public.profiles;
begin
  select * into p from public.profiles where id = auth.uid();
  if not found then raise exception 'NO_MEMBER'; end if;
  return json_build_object(
    'id', p.id, 'username', p.username, 'display_name', p.display_name, 'role', p.role,
    'dust', p.dust, 'bonus_packs', p.bonus_packs, 'pity', p.pity, 'packs_opened', p.packs_opened,
    'crowns', p.crowns, 'special_packs', p.special_packs, 'free_ready', p.free_at <= now(),
    'streak', case when p.last_free_day >= private.today() - 1 then p.streak else 0 end,
    'showcase', p.showcase,
    'pack_price', 100, 'special_price', 80, 'pity_max', 80, 'daily', private.daily(p), 'missions', private.missions(p.id), 'special_left', 5 - case when p.bought_day = private.today() then p.bought_special else 0 end, 'buys_left', 5 - case when p.bought_day = private.today() then p.bought else 0 end,
    'reset_at', p.free_at,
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

create or replace function public.resolve_suggestion(p_id uuid, p_accept boolean) returns text
language plpgsql security definer set search_path = '' as $$
declare s public.suggestions;
begin
  if not private.is_admin() then raise exception 'NO_ADMIN'; end if;
  update public.suggestions set status = case when p_accept then 'accepted' else 'rejected' end
    where id = p_id and status = 'pending' returning * into s;
  if not found then return null; end if;
  if p_accept then
    update public.profiles set special_packs = special_packs + 1 where id = s.user_id;
    perform private.push(array[s.user_id], 'Tu foto ya es una carta', 'Has ganado un sobre de colección.', '#/sobre');
  end if;
  return s.photo_path;
end $$;

drop function public.buy_pack();
create function public.buy_pack(p_special boolean default false) returns void
language plpgsql security definer set search_path = '' as $$
declare p public.profiles; n int; s int;
begin
  select * into p from public.profiles where id = auth.uid() for update;
  if not found then raise exception 'NO_MEMBER'; end if;
  n := case when p.bought_day = private.today() then p.bought else 0 end;
  s := case when p.bought_day = private.today() then p.bought_special else 0 end;
  if p_special then
    if s >= 5 then raise exception 'BUY_LIMIT'; end if;
    if p.crowns < 80 then raise exception 'NO_CROWNS'; end if;
    update public.profiles set crowns = crowns - 80, special_packs = special_packs + 1,
      bought_day = private.today(), bought = n, bought_special = s + 1 where id = p.id;
  else
    if n >= 5 then raise exception 'BUY_LIMIT'; end if;
    if p.dust < 100 then raise exception 'NO_DUST_PACK'; end if;
    update public.profiles set dust = dust - 100, bonus_packs = bonus_packs + 1,
      bought_day = private.today(), bought = n + 1, bought_special = s where id = p.id;
  end if;
end $$;

create or replace function private.hourly() returns void
language plpgsql security definer set search_path = '' as $$
declare k public.collections; ready uuid[];
begin
  perform private.rotate();
  -- Un aviso por sobre, y nunca de madrugada
  if extract(hour from now() at time zone 'Europe/Madrid') between 10 and 22 then
    with listos as (update public.profiles set free_told = true where not free_told and free_at <= now() returning id)
      select array_agg(id) into ready from listos;
    if ready is not null then perform private.push(ready, 'Tu sobre está listo', 'Ya puedes abrir otro gratis.', '#/sobre'); end if;
  end if;
  for k in select * from public.collections where active and not announced and ends_at > now() and starts_at <= now()
      and exists (select 1 from public.cards c where c.collection_id = collections.id and c.status = 'published') loop
    update public.collections set announced = true where id = k.id;
    perform private.push(array(select id from public.profiles), 'Empieza ' || k.name,
      'Su sobre solo está disponible durante el evento.', '#/sobre');
  end loop;
end $$;

create or replace function public.redeem_code(p_code text) returns json
language plpgsql security definer set search_path = '' as $$
declare k public.codes; uid uuid := auth.uid();
begin
  if not private.is_member() then raise exception 'NO_MEMBER'; end if;
  select * into k from public.codes where code = upper(trim(p_code)) and expires_at > now();
  if not found then raise exception 'BAD_CODE'; end if;
  insert into public.code_uses (code, user_id) values (k.code, uid) on conflict do nothing;
  if not found then raise exception 'CODE_USED'; end if;
  update public.profiles set dust = dust + k.dust, bonus_packs = bonus_packs + k.packs,
    crowns = crowns + k.crowns, special_packs = special_packs + k.special,
    pity = case when k.lucky then greatest(pity, 80) else pity end where id = uid;
  return json_build_object('packs', k.packs, 'dust', k.dust, 'crowns', k.crowns, 'special', k.special, 'lucky', k.lucky);
end $$;

drop function public.admin_members();
create function public.admin_members()
returns table (id uuid, username text, display_name text, role text, dust int, bonus_packs int, crowns int, special_packs int,
               packs_opened int, cards bigint, last_free_day date)
language plpgsql stable security definer set search_path = '' as $$
begin
  if not private.is_admin() then raise exception 'NO_ADMIN'; end if;
  return query select p.id, p.username, p.display_name, p.role, p.dust, p.bonus_packs, p.crowns, p.special_packs, p.packs_opened,
    (select count(*) from public.owned_cards o where o.user_id = p.id), p.last_free_day
    from public.profiles p order by p.created_at;
end $$;

drop function public.admin_give_packs(uuid, int);
create function public.admin_give_packs(p_user uuid, p_packs int, p_special boolean default false) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not private.is_admin() then raise exception 'NO_ADMIN'; end if;
  if p_packs not between 1 and 20 then raise exception 'BAD_AMOUNT'; end if;
  update public.profiles set bonus_packs = bonus_packs + case when p_special then 0 else p_packs end,
    special_packs = special_packs + case when p_special then p_packs else 0 end where id = p_user;
end $$;

revoke all on function private.daily(public.profiles), private.missions(uuid) from public;
revoke all on function public.claim_daily(), public.claim_mission(text), public.buy_pack(boolean), public.admin_members(), public.admin_give_packs(uuid, int, boolean) from public, anon, authenticated;
grant execute on function public.claim_daily(), public.claim_mission(text), public.buy_pack(boolean), public.admin_members(), public.admin_give_packs(uuid, int, boolean) to authenticated;
