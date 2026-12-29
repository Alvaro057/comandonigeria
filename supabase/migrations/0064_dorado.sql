-- Sobre dorado: solo con dinero o en la parte de pago del pase. 3 cartas nuevas seguras, 1 épica o mejor y 1 al azar
alter table public.profiles add column if not exists gold_packs int not null default 0 check (gold_packs >= 0);
create or replace function private.gold_of(x jsonb) returns int language sql immutable set search_path to '' as $$ select coalesce(sum((e ->> 'n')::int), 0)::int from jsonb_array_elements(coalesce(x, '[]')) e where e ->> 'k' = 'gold' $$;
create or replace function private.gold_left(uid uuid) returns int language sql stable security definer set search_path to '' as $$
  select greatest(0, 3 - coalesce(sum(private.gold_of(o.extra)), 0))::int from public.orders o where o.user_id = uid and o.status in ('pending', 'done') and o.created_at >= private.week_of(private.today())::timestamp at time zone 'Europe/Madrid' $$;
insert into public.products (key, pos, name, cents, extra) values ('dorado1', 9, 'Sobre dorado', 100, '[{"k": "gold", "n": 1}]'), ('dorado3', 10, '3 sobres dorados', 250, '[{"k": "gold", "n": 3}]') on conflict (key) do nothing;

create or replace function public.open_gold() returns json language plpgsql security definer set search_path to '' as $$
declare p public.profiles; c public.cards; roll numeric; want int; best int := 0; drawn uuid[] := '{}'; shiny uuid[] := '{}'; have int; comp int := 0; out_cards jsonb := '[]';
begin
  select * into p from public.profiles where id = auth.uid() for update; if not found then raise exception 'NO_MEMBER'; end if;
  if p.gold_packs < 1 then raise exception 'NO_BONUS'; end if;
  if not exists (select 1 from private.pool(null)) then raise exception 'EMPTY_COLLECTION'; end if;
  for i in 1..5 loop
    if i = 4 then want := case when random() < 0.05 then 5 else 4 end;
    else
      roll := random() * (select sum(weight) from public.rarities);
      select r.tier into want from (select tier, sum(weight) over (order by tier) as upto from public.rarities where weight > 0) r where roll < r.upto order by r.tier limit 1; want := coalesce(want, 1);
    end if;
    c := null;
    if i <= 3 then   -- nueva segura
      select x.* into c from private.pool(null) x where not (x.id = any (drawn)) and not exists (select 1 from public.owned_cards o where o.user_id = p.id and o.card_id = x.id) order by (x.tier > want), abs(x.tier - want), random() limit 1;
      if c.id is null then comp := comp + 40; continue; end if;
    elsif i = 4 then -- épica o mejor, y si puede ser, de las que faltan
      select x.* into c from private.pool(null) x order by (x.tier < 4), (x.tier <> want), (x.id = any (drawn)), exists (select 1 from public.owned_cards o where o.user_id = p.id and o.card_id = x.id), abs(x.tier - want), random() limit 1;
    else
      select x.* into c from private.pool(null) x order by (x.tier > want), abs(x.tier - want), (x.id = any (drawn)), random() limit 1;
    end if;
    drawn := drawn || c.id; best := greatest(best, c.tier); if c.tier >= 4 or c.effect is not null then shiny := shiny || c.id; end if;
    insert into public.owned_cards as o (user_id, card_id) values (p.id, c.id) on conflict (user_id, card_id) do update set times = o.times + 1, copies = o.copies + 1 returning o.copies into have;
    out_cards := out_cards || (private.card_json(c, p.id) || jsonb_build_object('copies', have, 'is_new', have = 1));
  end loop;
  update public.profiles set gold_packs = gold_packs - 1, crowns = crowns + comp, pity = case when best >= 5 then 0 else pity end, packs_opened = packs_opened + 1 where id = p.id;
  perform private.pass_add(p.id, 10);
  insert into public.pack_opens (user_id, collection_id, free, cards) values (p.id, null, false, drawn);
  if cardinality(shiny) > 0 then insert into public.feed (user_id, kind, cards) values (p.id, 'open', shiny); end if;
  return json_build_object('frags', '[]'::jsonb, 'crowns', comp, 'free', false, 'cards', (select jsonb_agg(e order by (e ->> 'tier')::int, e ->> 'effect' nulls first) from jsonb_array_elements(out_cards) e), 'completed', private.award_complete(p.id));
end $$;

do $do$ declare f text; g text; begin
  f := replace(pg_get_functiondef('private.give(uuid, text, integer)'::regprocedure), chr(13), '');
  g := replace(replace(f, '''chest'', ''relic'') then', '''chest'', ''relic'', ''gold'') then'), 'relic_packs = relic_packs + case when k = ''relic'' then amount else 0 end', 'relic_packs = relic_packs + case when k = ''relic'' then amount else 0 end, gold_packs = gold_packs + case when k = ''gold'' then amount else 0 end'); if g = f or g not like '%gold_packs + case%' then raise exception 'give'; end if; execute g;

  f := replace(pg_get_functiondef('private.gift_say(text, integer)'::regprocedure), chr(13), '');
  g := replace(f, 'when ''chest'' then', 'when ''gold'' then case n when 1 then ''sobre dorado'' else ''sobres dorados'' end when ''chest'' then'); if g = f then raise exception 'gift_say'; end if; execute g;

  f := replace(pg_get_functiondef('private.state_more(uuid)'::regprocedure), chr(13), '');
  g := replace(f, '''promo_hours'', s.promo_hours,', '''promo_hours'', s.promo_hours, ''gold'', p.gold_packs,'); if g = f then raise exception 'state'; end if; execute g;

  f := replace(pg_get_functiondef('public.request_product(text)'::regprocedure), chr(13), '');
  g := replace(f, '  if (select count(*) from public.orders where user_id = me.id and status = ''pending'') >= 3', '  if private.gold_of(p.extra) > 0 and p.dust + p.crowns = 0 and private.gold_of(p.extra) > private.gold_left(me.id) then raise exception ''GOLD_LIMIT''; end if;' || chr(10) || '  if (select count(*) from public.orders where user_id = me.id and status = ''pending'') >= 3'); if g = f then raise exception 'request'; end if; execute g;

  -- Los dorados van aparte: quien tenga abierta la versión anterior no los ve mal puestos entre las monedas
  f := replace(pg_get_functiondef('public.shop()'::regprocedure), chr(13), '');
  g := replace(f, 'from public.products q where q.active and (not q.pass or private.pass_sale(p.id))),', 'from public.products q where q.active and (q.pass or q.dust + q.crowns > 0) and (not q.pass or private.pass_sale(p.id))), ''golds'', (select coalesce(json_agg(json_build_object(''key'', q.key, ''name'', q.name, ''cents'', q.cents, ''n'', private.gold_of(q.extra)) order by q.pos), ''[]'') from public.products q where q.active and not q.pass and q.dust + q.crowns = 0), ''gold_left'', private.gold_left(p.id),'); if g = f then raise exception 'shop'; end if; execute g;

  f := replace(pg_get_functiondef('public.save_products(jsonb)'::regprocedure), chr(13), '');
  g := replace(f, 'name = case when p.pass then p.name', 'name = case when p.pass or p.dust + p.crowns = 0 then p.name'); if g = f then raise exception 'save_products'; end if; execute g;

  -- En el pase, solo en la parte de pago
  f := replace(pg_get_functiondef('public.save_pass(jsonb)'::regprocedure), chr(13), '');
  g := replace(f, '''chest'', ''relic'') and (e.value', '''chest'', ''relic'', ''gold'') and (e.value'); if g = f then raise exception 'save_pass 1'; end if; f := g;
  g := replace(f, '  if pid is null then', '  if exists (select 1 from jsonb_array_elements(p_pass -> ''rewards'') r where (r -> ''f'')::text like ''%"gold"%'') then raise exception ''GOLD_PAID''; end if;' || chr(10) || '  if pid is null then'); if g = f then raise exception 'save_pass 2'; end if; execute g;
end $do$;
-- Tres en la temporada en marcha: nivel 1, 15 y 30 de la parte de pago
update public.passes q set rewards = (select jsonb_agg(case when o in (1, jsonb_array_length(q.rewards) / 2, jsonb_array_length(q.rewards)) and jsonb_typeof(x -> 'p') = 'object' then jsonb_set(x, '{p,plus}', coalesce(x -> 'p' -> 'plus', '[]') || '[{"k": "gold", "n": 1}]') else x end order by o) from jsonb_array_elements(q.rewards) with ordinality e(x, o)) where q.status = 'published' and q.ends_at > now() and q.rewards::text not like '%"gold"%';
revoke all on function private.gold_of(jsonb), private.gold_left(uuid), public.open_gold() from public, anon, authenticated; grant execute on function public.open_gold() to authenticated;
notify pgrst, 'reload schema';
