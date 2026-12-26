-- Precios que el admin cambia desde el panel
alter table public.settings
  add column if not exists pack_price int not null default 100 check (pack_price between 1 and 100000),
  add column if not exists special_price int not null default 60 check (special_price between 1 and 100000),
  add column if not exists buy_limit int not null default 5 check (buy_limit between 0 and 50);

create or replace function public.buy_pack(p_special boolean default false) returns void language plpgsql security definer set search_path to '' as $$
declare p public.profiles; k public.settings; n int; s int;
begin
  select * into p from public.profiles where id = auth.uid() for update;
  if not found then raise exception 'NO_MEMBER'; end if;
  select * into k from public.settings;
  n := case when p.bought_day = private.today() then p.bought else 0 end;
  s := case when p.bought_day = private.today() then p.bought_special else 0 end;
  if p_special then
    if s >= k.buy_limit then raise exception 'BUY_LIMIT'; end if;
    if p.crowns < k.special_price then raise exception 'NO_CROWNS'; end if;
    update public.profiles set crowns = crowns - k.special_price, special_packs = special_packs + 1,
      bought_day = private.today(), bought = n, bought_special = s + 1 where id = p.id;
  else
    if n >= k.buy_limit then raise exception 'BUY_LIMIT'; end if;
    if p.dust < k.pack_price then raise exception 'NO_DUST_PACK'; end if;
    update public.profiles set dust = dust - k.pack_price, bonus_packs = bonus_packs + 1,
      bought_day = private.today(), bought = n + 1, bought_special = s where id = p.id;
  end if;
end $$;

-- p_cards: [{"tier": 1, "craft": 60, "dust": 2}, …]; craft null = no se puede fabricar
create function public.set_prices(p_pack int, p_special int, p_limit int, p_cards jsonb) returns void language plpgsql security definer set search_path to '' as $$
begin
  if not private.is_admin() then raise exception 'NO_ADMIN'; end if;
  if p_pack not between 1 and 100000 or p_special not between 1 and 100000 or p_limit not between 0 and 50
     or p_pack is null or p_special is null or p_limit is null
     or exists (select 1 from jsonb_to_recordset(p_cards) x(tier int, craft int, dust int)
       where x.tier not between 1 and 7 or x.dust is null or x.dust not between 0 and 100000 or x.craft not between 1 and 1000000)
  then raise exception 'BAD_PRICE'; end if;
  update public.settings set pack_price = p_pack, special_price = p_special, buy_limit = p_limit where id;
  update public.rarities r set craft_cost = x.craft, dust_value = x.dust from jsonb_to_recordset(p_cards) x(tier int, craft int, dust int) where r.tier = x.tier;
end $$;

-- ── Logros ── Cada uno tiene niveles. El premio se recoge a mano y queda apuntado en rewards como "ach:clave:nivel".
create function private.achievements(uid uuid) returns table (pos int, key text, goals int[], prizes int[], coin text, hidden boolean, have int)
language sql stable security definer set search_path to '' as $$
  with mine as (select c.*, o.copies from public.owned_cards o join public.cards c on c.id = o.card_id and c.status = 'published' where o.user_id = uid),
  p as (select * from public.profiles where id = uid)
  select a.pos, a.key, a.goals, a.prizes, a.coin, a.hidden, coalesce(a.have, 0)::int from (values
    (1, 'open', array[10, 50, 150, 400], array[20, 40, 80, 150], 'crowns', false, (select packs_opened from p)::bigint),
    (2, 'cards', array[20, 45, 75, 110], array[50, 100, 200, 400], 'dust', false, (select count(*) from mine where market_of is null and tier < 8)),
    (3, 'epic', array[1, 5, 10], array[10, 30, 60], 'crowns', false, (select count(*) from mine where market_of is null and tier = 4)),
    (4, 'legend', array[1, 3, 6], array[30, 60, 100], 'crowns', false, (select count(*) from mine where market_of is null and tier = 5)),
    (5, 'myth', array[1, 3], array[60, 120], 'crowns', false, (select count(*) from mine where market_of is null and tier in (6, 7))),
    (6, 'market', array[1, 5, 15], array[20, 50, 100], 'crowns', false, (select count(*) from mine where market_of is not null)),
    (7, 'complete', array[1, 3, 6], array[60, 120, 200], 'crowns', false, (select count(*) from public.rewards r where r.user_id = uid and r.key like 'complete:%')),
    (8, 'streak', array[3, 7, 30], array[15, 40, 150], 'crowns', false, (select streak from p)),
    (9, 'play', array[15, 60, 200], array[40, 120, 300], 'dust', false, (select count(*) from public.game_runs g where g.user_id = uid and g.daily and g.score > 0)),
    (10, 'win', array[1, 5, 20], array[20, 50, 120], 'crowns', false, (select count(*) from public.game_wins g where g.user_id = uid)),
    (11, 'trade', array[1, 5, 15], array[15, 40, 80], 'crowns', false, (select count(*) from public.trades t where t.status = 'accepted' and uid in (t.from_user, t.to_user))),
    (12, 'photo', array[1, 5, 15], array[20, 50, 100], 'crowns', false, (select count(*) from public.suggestions s where s.user_id = uid and s.status = 'accepted')),
    (13, 'react', array[10, 50], array[20, 60], 'dust', false, (select count(*) from public.reactions r where r.user_id = uid)),
    (14, 'face', array[1], array[25], 'dust', false, (select count(*) from p where avatar is not null)),
    (15, 'show', array[3], array[25], 'dust', false, (select cardinality(showcase) from p)),
    (16, 'owl', array[1], array[25], 'crowns', true, (select count(*) from public.pack_opens o where o.user_id = uid and extract(hour from o.opened_at at time zone 'Europe/Madrid') between 4 and 5)),
    (17, 'again', array[5], array[25], 'crowns', true, (select max(copies) from mine)),
    (18, 'double', array[1], array[50], 'crowns', true, (select count(*) from public.pack_opens o where o.user_id = uid and (select count(*) from unnest(o.cards) x join public.cards c on c.id = x and c.tier between 4 and 7) >= 2)),
    -- Lazos de Sangre: ni se menciona a quien no la tiene
    (19, 'bond', array[1, 3, 10], array[50, 100, 300], 'crowns', true, (select count(*) from mine where tier = 8))
  ) a(pos, key, goals, prizes, coin, hidden, have) where a.key <> 'bond' or a.have > 0;
$$;
create function private.ach_ready(uid uuid) returns int language sql stable security definer set search_path to '' as $$
  select count(*)::int from private.achievements(uid) a, generate_subscripts(a.goals, 1) i
  where a.have >= a.goals[i] and not exists (select 1 from public.rewards r where r.user_id = uid and r.key = 'ach:' || a.key || ':' || i);
$$;
create function public.achievements() returns json language sql stable security definer set search_path to '' as $$
  select coalesce(json_agg(case when a.hidden and a.have < a.goals[1] and a.done = 0 then json_build_object('hidden', true)
    else json_build_object('key', a.key, 'goals', a.goals, 'prizes', a.prizes, 'coin', a.coin, 'have', a.have, 'done', a.done, 'secret', a.hidden) end order by a.pos), '[]')
  from (select x.*, (select count(*) from public.rewards r where r.user_id = auth.uid() and r.key like 'ach:' || x.key || ':%') as done from private.achievements(auth.uid()) x) a
  where private.is_member();
$$;
-- Recoge todo lo conseguido, o solo un logro
create function public.claim_achievements(p_key text) returns json language plpgsql security definer set search_path to '' as $$
declare uid uuid := auth.uid(); a record; i int; c int := 0; d int := 0; n int := 0;
begin
  perform 1 from public.profiles where id = uid for update;
  if not found then raise exception 'NO_MEMBER'; end if;
  for a in select * from private.achievements(uid) x where p_key is null or x.key = p_key loop
    for i in 1..cardinality(a.goals) loop
      exit when a.have < a.goals[i];
      insert into public.rewards (user_id, key) values (uid, 'ach:' || a.key || ':' || i) on conflict do nothing;
      if found then n := n + 1; if a.coin = 'crowns' then c := c + a.prizes[i]; else d := d + a.prizes[i]; end if; end if;
    end loop;
  end loop;
  if n = 0 then raise exception 'NOT_DONE'; end if;
  update public.profiles set crowns = crowns + c, dust = dust + d where id = uid;
  return json_build_object('n', n, 'crowns', c, 'dust', d);
end $$;

do $$
declare p record; d text; f text;
begin
  for p in select * from (values
    (1, 'public.my_state()', '''pack_price'', 100, ''special_price'', 60', '''ach_ready'', private.ach_ready(p.id), ''buy_limit'', (select buy_limit from public.settings), ''pack_price'', (select pack_price from public.settings), ''special_price'', (select special_price from public.settings)'),
    (2, 'public.my_state()', '''special_left'', 5 - case', '''special_left'', (select buy_limit from public.settings) - case'),
    (3, 'public.my_state()', '''buys_left'', 5 - case', '''buys_left'', (select buy_limit from public.settings) - case'),
    (4, 'public.group_members()', 'p.packs_opened, p.id = auth.uid() as me,', 'p.packs_opened, p.id = auth.uid() as me, (select count(*) from public.rewards r where r.user_id = p.id and r.key like ''ach:%'' and r.key not like ''ach:bond:%'') as medals,')
  ) v(i, sig, a, b) order by i loop
    d := pg_get_functiondef(p.sig::regprocedure); f := replace(d, p.a, p.b);
    if f = d then raise exception 'sin cambios: % %', p.i, p.sig; end if;
    execute f;
  end loop;
end $$;
revoke all on function private.achievements(uuid), private.ach_ready(uuid) from public;
revoke all on function public.set_prices(int, int, int, jsonb), public.achievements(), public.claim_achievements(text), public.buy_pack(boolean) from public, anon, authenticated;
grant execute on function public.set_prices(int, int, int, jsonb), public.achievements(), public.claim_achievements(text), public.buy_pack(boolean) to authenticated;
