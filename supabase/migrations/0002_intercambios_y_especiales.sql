-- Sobre general + temáticos, repetidas que se guardan, intercambios y efectos

alter table public.cards add column effect text
  check (effect in ('holo', 'fuego', 'hielo', 'galaxia', 'oro', 'glitch'));

-- "times" = veces que te ha salido; "copies" = las que tienes ahora mismo
alter table public.owned_cards add column copies int not null default 1 check (copies > 0);

create table public.settings (
  id             boolean primary key default true check (id),
  general_cover  text
);
grant select, update on public.settings to authenticated;
grant select, insert, update, delete on public.settings to service_role;
alter table public.settings enable row level security;
create policy "miembros ven ajustes" on public.settings for select to authenticated using ((select private.is_member()));
create policy "admin cambia ajustes" on public.settings for update to authenticated
  using ((select private.is_admin())) with check ((select private.is_admin()));

-- El diseño que ya había pasa a ser el del sobre general
insert into public.settings (general_cover)
  select (select cover_path from public.collections where cover_path is not null order by created_at limit 1);
update public.collections set cover_path = null
  where cover_path = (select general_cover from public.settings);

create or replace function private.can_see_file(path text) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
      select 1 from public.cards c join public.owned_cards o on o.card_id = c.id
      where (c.photo_path = path or c.thumb_path = path)
        and c.status = 'published' and o.user_id = (select auth.uid()))
    or (private.is_member() and (
      exists (select 1 from public.collections k where k.cover_path = path and k.active)
      or exists (select 1 from public.settings s where s.general_cover = path)));
$$;

create table public.trades (
  id           uuid primary key default gen_random_uuid(),
  from_user    uuid not null references public.profiles (id) on delete cascade,
  to_user      uuid not null references public.profiles (id) on delete cascade,
  give         uuid[] not null,
  want         uuid[] not null,
  status       text not null default 'pending'
               check (status in ('pending', 'accepted', 'declined', 'cancelled', 'expired')),
  seen         boolean not null default false,   -- ¿ha visto la respuesta quien lo propuso?
  created_at   timestamptz not null default now(),
  resolved_at  timestamptz,
  check (from_user <> to_user)
);
create index on public.trades (from_user, status);
create index on public.trades (to_user, status);
revoke all on public.trades from anon, authenticated;
grant select on public.trades to authenticated;
grant select, insert, update, delete on public.trades to service_role;
alter table public.trades enable row level security;
create policy "ver mis intercambios" on public.trades for select to authenticated
  using ((select auth.uid()) in (from_user, to_user));

-- ───────────── Estado y álbum ─────────────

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
    'reset_at', ((private.today() + 1)::timestamp at time zone 'Europe/Madrid'),
    'general_cover', (select general_cover from public.settings),
    'trades_in', (select count(*) from public.trades where to_user = p.id and status = 'pending'),
    'trades_news', (select count(*) from public.trades where from_user = p.id and status in ('accepted', 'declined', 'expired') and not seen),
    'pending_withdrawals', case when p.role = 'admin' then
      (select count(*) from public.cards where status = 'withdrawn' and withdrawn_by is not null) else 0 end,
    'rarities', (select json_agg(r order by r.tier) from public.rarities r),
    'collections', (select coalesce(json_agg(x order by x.created_at desc), '[]') from (
      select k.id, k.name, k.cover_path, k.created_at,
        (select count(*) from public.cards c where c.collection_id = k.id and c.status = 'published') as cards
      from public.collections k where k.active) x));
end $$;

-- Una carta tal y como la puede ver quien pregunta: la foto, solo si la tiene
create function private.card_json(c public.cards, viewer uuid) returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object('id', c.id, 'number', c.number, 'collection_id', c.collection_id,
      'tier', c.tier, 'effect', c.effect, 'name', c.name, 'owned', o.card_id is not null,
      'copies', coalesce(o.copies, 0), 'times', coalesce(o.times, 0),
      'photo_path', case when o.card_id is not null then c.photo_path end,
      'thumb_path', case when o.card_id is not null then c.thumb_path end)
  from (select 1) x
  left join public.owned_cards o on o.card_id = c.id and o.user_id = viewer;
$$;

create function public.album() returns json
language sql stable security definer set search_path = '' as $$
  select coalesce(json_agg(case when j ->> 'owned' = 'true' then j else j || '{"name": null}' end
                           order by (j ->> 'number')::int), '[]')
  from (
    select private.card_json(c, auth.uid()) as j, c.tier
    from public.cards c join public.collections k on k.id = c.collection_id and k.active
    where c.status = 'published' and private.is_member()) t
  where j ->> 'owned' = 'true' or tier < 7;
$$;

-- ───────────── Sobres ─────────────
-- Sin colección = sobre general, con cartas de todas las colecciones activas.
-- El gratis del día es siempre el general; los temáticos gastan un sobre extra.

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
  have int;
  mission int := 0;
  out_cards jsonb := '[]';
begin
  select * into p from public.profiles where id = auth.uid() for update;
  if not found then raise exception 'NO_MEMBER'; end if;

  is_free := p_collection is null and p.last_free_day is distinct from private.today();
  if not is_free and p.bonus_packs < 1 then
    if p_collection is null then raise exception 'NO_PACKS'; else raise exception 'NO_BONUS'; end if;
  end if;

  if not exists (select 1 from public.cards x join public.collections k on k.id = x.collection_id and k.active
                 where x.status = 'published' and (p_collection is null or k.id = p_collection)) then
    raise exception 'EMPTY_COLLECTION';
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
    select x.tier into use_tier
      from public.cards x join public.collections k on k.id = x.collection_id and k.active
      where x.status = 'published' and (p_collection is null or k.id = p_collection)
      group by x.tier
      order by (x.tier > want), abs(x.tier - want) limit 1;

    select x.* into c
      from public.cards x join public.collections k on k.id = x.collection_id and k.active
      where x.status = 'published' and x.tier = use_tier and (p_collection is null or k.id = p_collection)
      order by (x.id = any (drawn)), random() limit 1;

    drawn := drawn || c.id;
    best := greatest(best, c.tier);

    insert into public.owned_cards as o (user_id, card_id) values (p.id, c.id)
      on conflict (user_id, card_id) do update set times = o.times + 1, copies = o.copies + 1
      returning o.copies into have;

    out_cards := out_cards || (private.card_json(c, p.id) || jsonb_build_object('copies', have, 'is_new', have = 1));
  end loop;

  if is_free then mission := 10; end if;

  update public.profiles set
    dust = dust + mission,
    bonus_packs = bonus_packs - case when is_free then 0 else 1 end,
    last_free_day = case when is_free then private.today() else last_free_day end,
    pity = case when best >= 5 then 0 else pity + 1 end,
    packs_opened = packs_opened + 1
  where id = p.id;

  insert into public.pack_opens (user_id, collection_id, free, cards) values (p.id, p_collection, is_free, drawn);

  return json_build_object(
    'cards', (select jsonb_agg(e order by (e ->> 'tier')::int, e ->> 'effect' nulls first) from jsonb_array_elements(out_cards) e),
    'mission', mission, 'free', is_free);
end $$;

create or replace function public.craft_card(p_card uuid) returns json
language plpgsql security definer set search_path = '' as $$
declare p public.profiles; c public.cards; cost int;
begin
  select * into p from public.profiles where id = auth.uid() for update;
  if not found then raise exception 'NO_MEMBER'; end if;
  select x.* into c from public.cards x join public.collections k on k.id = x.collection_id
    where x.id = p_card and x.status = 'published' and k.active;
  if not found then raise exception 'NO_CARD'; end if;
  if exists (select 1 from public.owned_cards where user_id = p.id and card_id = c.id) then
    raise exception 'ALREADY_OWNED'; end if;
  select craft_cost into cost from public.rarities where tier = c.tier;
  if cost is null then raise exception 'NOT_CRAFTABLE'; end if;
  if p.dust < cost then raise exception 'NO_DUST'; end if;
  update public.profiles set dust = dust - cost where id = p.id;
  insert into public.owned_cards (user_id, card_id) values (p.id, c.id);
  return private.card_json(c, p.id) || '{"copies": 1, "is_new": true}';
end $$;

-- Repetidas a polvo: las de una carta, o todas si no se indica. Siempre queda una.
create function public.recycle(p_card uuid default null) returns int
language plpgsql security definer set search_path = '' as $$
declare uid uuid := auth.uid(); gain int;
begin
  perform 1 from public.profiles where id = uid for update;
  if not found then raise exception 'NO_MEMBER'; end if;
  select coalesce(sum((o.copies - 1) * r.dust_value), 0) into gain
    from public.owned_cards o join public.cards c on c.id = o.card_id join public.rarities r on r.tier = c.tier
    where o.user_id = uid and o.copies > 1 and c.status = 'published' and (p_card is null or c.id = p_card);
  update public.owned_cards o set copies = 1 from public.cards c
    where c.id = o.card_id and o.user_id = uid and o.copies > 1 and c.status = 'published'
      and (p_card is null or c.id = p_card);
  update public.profiles set dust = dust + gain where id = uid;
  return gain;
end $$;

-- ───────────── Intercambios ─────────────

create function public.trade_people() returns json
language sql stable security definer set search_path = '' as $$
  select coalesce(json_agg(x order by x.display_name), '[]') from (
    select p.id, p.display_name,
      (select count(*) from public.owned_cards o join public.cards c on c.id = o.card_id and c.status = 'published'
        where o.user_id = p.id) as cards,
      (select count(*) from public.owned_cards o join public.cards c on c.id = o.card_id and c.status = 'published'
        where o.user_id = p.id and not exists (
          select 1 from public.owned_cards m where m.user_id = auth.uid() and m.card_id = o.card_id)) as missing_me
    from public.profiles p where p.id <> auth.uid() and private.is_member()) x;
$$;

-- Cartas de otra persona. "theirs" = cuántas tiene; la foto solo si tú también la tienes.
create function public.trade_cards(p_user uuid) returns json
language sql stable security definer set search_path = '' as $$
  select coalesce(json_agg(private.card_json(c, auth.uid()) || jsonb_build_object('theirs', o.copies)
                           order by c.tier desc, c.number), '[]')
  from public.owned_cards o
  join public.cards c on c.id = o.card_id and c.status = 'published'
  join public.collections k on k.id = c.collection_id and k.active
  where o.user_id = p_user and private.is_member();
$$;

create function private.has_all(uid uuid, ids uuid[]) returns boolean
language sql stable security definer set search_path = '' as $$
  select count(*) = cardinality(ids) from public.owned_cards o
  join public.cards c on c.id = o.card_id and c.status = 'published'
  where o.user_id = uid and o.card_id = any (ids);
$$;

create function public.propose_trade(p_to uuid, p_give uuid[], p_want uuid[]) returns uuid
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
  return new_id;
end $$;

create function private.move_cards(src uuid, dst uuid, ids uuid[]) returns void
language plpgsql security definer set search_path = '' as $$
begin
  delete from public.owned_cards where user_id = src and card_id = any (ids) and copies = 1;
  update public.owned_cards set copies = copies - 1
    where user_id = src and card_id = any (ids) and copies > 1;
  insert into public.owned_cards as o (user_id, card_id) select dst, x from unnest(ids) x
    on conflict (user_id, card_id) do update set copies = o.copies + 1, times = o.times + 1;
end $$;

create function public.answer_trade(p_trade uuid, p_accept boolean) returns json
language plpgsql security definer set search_path = '' as $$
declare uid uuid := auth.uid(); t public.trades; news uuid[];
begin
  select * into t from public.trades where id = p_trade;
  if not found or t.to_user <> uid then raise exception 'NO_TRADE'; end if;
  -- Bloquea a las dos personas siempre en el mismo orden: ni duplicados ni atascos
  perform 1 from public.profiles where id in (t.from_user, t.to_user) order by id for update;
  select * into t from public.trades where id = p_trade for update;
  if t.status <> 'pending' then raise exception 'NO_TRADE'; end if;

  if not p_accept then
    update public.trades set status = 'declined', resolved_at = now() where id = t.id;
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

  return json_build_object('status', 'accepted', 'cards', (
    select jsonb_agg(private.card_json(c, uid) || jsonb_build_object('is_new', c.id = any (coalesce(news, '{}'))) order by c.tier)
    from public.cards c where c.id = any (t.give)));
end $$;

create function public.cancel_trade(p_trade uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  update public.trades set status = 'cancelled', resolved_at = now(), seen = true
    where id = p_trade and from_user = auth.uid() and status = 'pending';
  if not found then raise exception 'NO_TRADE'; end if;
end $$;

-- Pendientes y las últimas respuestas. Marca como vistas las respuestas.
create function public.my_trades() returns json
language plpgsql security definer set search_path = '' as $$
declare uid uuid := auth.uid(); r json;
begin
  if not private.is_member() then raise exception 'NO_MEMBER'; end if;
  select coalesce(json_agg(x order by x.pending desc, x.at desc), '[]') into r from (
    select t.id, t.status, t.status = 'pending' as pending, coalesce(t.resolved_at, t.created_at) as at,
      t.from_user = uid as mine, t.from_user = uid and not t.seen and t.status <> 'pending' as fresh,
      (select display_name from public.profiles where id = case when t.from_user = uid then t.to_user else t.from_user end) as who,
      (select coalesce(json_agg(private.card_json(c, uid) order by c.tier desc), '[]') from public.cards c
        where c.id = any (case when t.from_user = uid then t.give else t.want end) and c.status = 'published') as you_give,
      (select coalesce(json_agg(private.card_json(c, uid) order by c.tier desc), '[]') from public.cards c
        where c.id = any (case when t.from_user = uid then t.want else t.give end) and c.status = 'published') as you_get
    from public.trades t where uid in (t.from_user, t.to_user) and t.status <> 'cancelled'
    order by (t.status = 'pending') desc, coalesce(t.resolved_at, t.created_at) desc limit 40) x;
  update public.trades set seen = true where from_user = uid and not seen and status <> 'pending';
  return r;
end $$;

revoke all on function private.card_json(public.cards, uuid), private.has_all(uuid, uuid[]),
  private.move_cards(uuid, uuid, uuid[]) from public;
revoke all on function public.album(), public.recycle(uuid), public.trade_people(), public.trade_cards(uuid),
  public.propose_trade(uuid, uuid[], uuid[]), public.answer_trade(uuid, boolean),
  public.cancel_trade(uuid), public.my_trades() from public, anon, authenticated;
grant execute on function public.album(), public.recycle(uuid), public.trade_people(), public.trade_cards(uuid),
  public.propose_trade(uuid, uuid[], uuid[]), public.answer_trade(uuid, boolean),
  public.cancel_trade(uuid), public.my_trades() to authenticated;
revoke execute on function public.my_album() from authenticated;  -- sustituida por album()
