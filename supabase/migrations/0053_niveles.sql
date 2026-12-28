-- Nivel de jugador, premios a mitad de colección y más logros
alter table public.profiles add column if not exists level_claimed int not null default 1;
alter table public.accessories add column if not exists level int check (level between 2 and 500);
alter table public.feed drop constraint feed_kind_check;
alter table public.feed add constraint feed_kind_check check (kind = any (array['open', 'craft', 'trade', 'complete', 'streak', 'join', 'game', 'level']));
insert into public.accessories (kind, style, name, price, exclusive, level) values
  ('title', 'Fichaje del Comando', 'Fichaje del Comando', 200, true, 10),
  ('title', 'Veterano del Comando', 'Veterano del Comando', 200, true, 20),
  ('title', 'Hueso duro de roer', 'Hueso duro de roer', 200, true, 30),
  ('title', 'Vicio reconocido', 'Vicio reconocido', 200, true, 40),
  ('title', 'Patrimonio de Nigeria', 'Patrimonio de Nigeria', 200, true, 60),
  ('title', 'Leyenda del Comando', 'Leyenda del Comando', 200, true, 75),
  ('title', 'El Comando soy yo', 'El Comando soy yo', 200, true, 100),
  ('frame', 'acero', 'Aro blindado', 200, true, 25),
  ('frame', 'titan', 'Aro de titanes', 200, true, 50);

-- La experiencia sale de lo que ya has hecho, así que cuenta desde el primer día
create function private.xp_parts(uid uuid) returns jsonb language sql stable security definer set search_path to '' as $$
  select jsonb_build_object('packs', p.packs_opened, 'cards', (select count(*) from public.owned_cards o where o.user_id = uid), 'games', p.games_played, 'missions', (select count(*) from public.claims c where c.user_id = uid),
    'trades', (select count(*) from public.trades t where t.status = 'accepted' and uid in (t.from_user, t.to_user)), 'photos', (select count(*) from public.suggestions s where s.user_id = uid and s.status = 'accepted'), 'medals', (select count(*) from public.rewards r where r.user_id = uid and r.key like 'ach:%'))
  from public.profiles p where p.id = uid; $$;
create function private.xp_rates() returns jsonb language sql immutable set search_path to '' as $$ select '{"packs": 20, "cards": 10, "games": 3, "missions": 15, "trades": 25, "photos": 3, "medals": 20}'::jsonb; $$;
create function private.xp_of(uid uuid) returns int language sql stable security definer set search_path to '' as $$
  select coalesce(sum(e.value::numeric * (private.xp_rates() ->> e.key)::int), 0)::int from jsonb_each_text(private.xp_parts(uid)) e; $$;
-- Del nivel 1 al 2 hacen falta 100, y 15 más por cada nivel siguiente
create function private.xp_at(lv int) returns int language sql immutable set search_path to '' as $$ select 100 * (lv - 1) + 15 * (lv - 1) * (lv - 2) / 2; $$;
create function private.level_of(x int) returns int language sql immutable set search_path to '' as $$ select 1 + floor((-92.5 + sqrt(8556.25 + 30.0 * greatest(x, 0))) / 15 + 0.000001)::int; $$;
-- El nivel que ya has recogido no se pierde nunca, aunque cambies cartas
create function private.level_view(uid uuid) returns jsonb language sql stable security definer set search_path to '' as $$
  select jsonb_build_object('lv', z.lv, 'at', greatest(0, z.x - private.xp_at(z.lv)), 'need', private.xp_at(z.lv + 1) - private.xp_at(z.lv), 'xp', z.x, 'ready', z.lv - z.c)
  from (select x, level_claimed as c, greatest(private.level_of(x), level_claimed) as lv from (select private.xp_of(uid) as x, level_claimed from public.profiles where id = uid) y) z; $$;
create function public.my_level() returns json language sql stable security definer set search_path to '' as $$
  select json_build_object('level', private.level_view(p.id), 'claimed', p.level_claimed, 'parts', private.xp_parts(p.id), 'rates', private.xp_rates(),
    'acc', (select coalesce(json_agg(json_build_object('level', a.level, 'kind', a.kind, 'style', a.style, 'name', a.name, 'c', private.title_look(a)) order by a.level), '[]') from public.accessories a where a.level is not null and a.active))
  from public.profiles p where p.id = auth.uid(); $$;
create function public.claim_levels() returns json language plpgsql security definer set search_path to '' as $$
declare uid uuid := auth.uid(); c int; lv int; l int; bits int := 0; packs int := 0; spec int := 0; got jsonb := '[]'; a public.accessories;
begin
  select level_claimed into c from public.profiles where id = uid for update; if not found then raise exception 'NO_MEMBER'; end if;
  lv := (private.level_view(uid) ->> 'lv')::int; if lv <= c then raise exception 'NOT_DONE'; end if;
  for l in c + 1..lv loop
    bits := bits + 10; if l % 10 = 0 then spec := spec + 1; insert into public.feed (user_id, kind, detail) values (uid, 'level', l::text); elsif l % 5 = 0 then packs := packs + 1; end if;
  end loop;
  perform private.give(uid, 'bits', bits); perform private.give(uid, 'pack', packs); perform private.give(uid, 'special', spec);
  for a in select * from public.accessories x where x.level > c and x.level <= lv and x.active order by x.level loop
    insert into public.user_accessories (user_id, accessory_id) values (uid, a.id) on conflict do nothing; got := got || jsonb_build_object('kind', a.kind, 'style', a.style, 'name', a.name, 'c', private.title_look(a));
  end loop;
  update public.profiles set level_claimed = lv where id = uid;
  return json_build_object('from', c, 'to', lv, 'bits', bits, 'pack', packs, 'special', spec, 'acc', got);
end $$;

-- Premios al 25, 50 y 75 % de cada colección de 8 cartas o más
create function private.mids(uid uuid) returns table (col uuid, step int) language sql stable security definer set search_path to '' as $$
  with k as (select c.collection_id as col, count(*) as total, count(o.card_id) as have from public.cards c join public.collections co on co.id = c.collection_id and co.active and (co.starts_at is null or co.starts_at <= now())
      left join public.owned_cards o on o.card_id = c.id and o.user_id = uid where c.status = 'published' and c.tier < 7 and c.market_of is null group by 1 having count(*) >= 8)
  select k.col, s.step from k, (values (25), (50), (75)) s(step) where k.have * 100 >= k.total * s.step and not exists (select 1 from public.rewards r where r.user_id = uid and r.key = 'mid:' || k.col || ':' || s.step); $$;
create function public.claim_mids(p_col uuid default null) returns json language plpgsql security definer set search_path to '' as $$
declare uid uuid := auth.uid(); m record; bits int := 0; packs int := 0; n int := 0;
begin
  perform 1 from public.profiles where id = uid for update; if not found then raise exception 'NO_MEMBER'; end if;
  for m in select * from private.mids(uid) x where p_col is null or x.col = p_col loop
    insert into public.rewards (user_id, key) values (uid, 'mid:' || m.col || ':' || m.step) on conflict do nothing;
    if found then n := n + 1; if m.step = 75 then packs := packs + 1; else bits := bits + case m.step when 25 then 10 else 20 end; end if; end if;
  end loop;
  if n = 0 then raise exception 'NOT_DONE'; end if;
  perform private.give(uid, 'bits', bits); perform private.give(uid, 'pack', packs);
  return json_build_object('n', n, 'bits', bits, 'pack', packs);
end $$;

create or replace function private.achievements(uid uuid) returns table (pos integer, key text, goals integer[], prizes integer[], coin text, hidden boolean, have integer) language sql stable security definer set search_path to '' as $$

  with mine as (select c.*, o.copies from public.owned_cards o join public.cards c on c.id = o.card_id and c.status = 'published' where o.user_id = uid),
  p as (select * from public.profiles where id = uid),
  po as (select o.*, o.opened_at at time zone 'Europe/Madrid' as l from public.pack_opens o where o.user_id = uid),
  tr as (select case when from_user = uid then to_user else from_user end as other from public.trades t where t.status = 'accepted' and uid in (t.from_user, t.to_user)),
  ph as (select count(*) as n from public.suggestions s where s.user_id = uid and s.status = 'accepted'),
  m as (select count(*) as n, count(*) filter (where market_of is not null) as mk, count(*) filter (where market_of is null and tier < 8) as base, count(*) filter (where market_of is null and tier = 4) as t4, count(*) filter (where market_of is null and tier = 5) as t5,
    count(*) filter (where market_of is null and tier in (6, 7)) as t6, count(*) filter (where tier = 8) as t8, count(*) filter (where tier = 9) as t9, count(distinct tier) filter (where market_of is null and tier < 8) as kinds, max(copies) as top from mine),
  sb as (select max(combo) as c, count(*) filter (where diff = 'x' and score > 0) as x from public.song_best where user_id = uid)
  select a.pos, a.key, a.goals, a.prizes, a.coin, a.hidden, coalesce(a.have, 0)::int from (values
    (1, 'open', array[10, 50, 150, 400, 800, 1500, 3000], array[20, 40, 80, 150, 200, 250, 300], 'crowns', false, (select packs_opened from p)::bigint),
    (2, 'cards', array[20, 45, 75, 110, 200, 350, 600, 1000, 2000], array[50, 100, 200, 400, 400, 500, 600, 800, 1200], 'dust', false, (select base from m)),
    (3, 'rainbow', array[4, 5, 6, 7], array[20, 40, 100, 250], 'crowns', false, (select kinds from m)),
    (3, 'epic', array[1, 5, 10, 25, 50, 100], array[10, 30, 60, 80, 120, 200], 'crowns', false, (select t4 from m)),
    (4, 'legend', array[1, 3, 6, 12, 25], array[30, 60, 100, 150, 250], 'crowns', false, (select t5 from m)),
    (5, 'myth', array[1, 3, 6, 12], array[60, 120, 200, 300], 'crowns', false, (select t6 from m)),
    (5, 'forge', array[1, 3, 6], array[100, 150, 250], 'crowns', false, (select t9 from m)),
    (5, 'frag', array[3, 10, 30, 60], array[20, 40, 60, 100], 'bits', false, (select count(*) from public.user_fragments f where f.user_id = uid)),
    (6, 'market', array[1, 5, 15, 40], array[20, 50, 100, 150], 'crowns', false, (select mk from m)),
    (7, 'complete', array[1, 3, 6, 12, 25], array[60, 120, 200, 250, 400], 'crowns', false, (select count(*) from public.rewards r where r.user_id = uid and r.key like 'complete:%')),
    (8, 'streak', array[3, 7, 30, 60, 100, 365], array[15, 40, 150, 200, 300, 1000], 'crowns', false, (select streak from p)),
    (8, 'mission', array[10, 50, 150, 400, 1000], array[20, 40, 60, 80, 120], 'bits', false, (select count(*) from public.claims c where c.user_id = uid)),
    (9, 'play', array[15, 60, 200, 500, 1000, 2500], array[40, 120, 300, 300, 400, 600], 'dust', false, (select games_played from p)),
    (10, 'win', array[1, 5, 20, 50], array[20, 50, 120, 200], 'crowns', false, (select count(*) from public.game_wins g where g.user_id = uid)),
    (10, 'siege', array[150, 500, 1200, 3000, 8000, 15000], array[20, 50, 100, 80, 120, 200], 'crowns', false, (select best from public.game_best b where b.user_id = uid and b.game = 'asedio')),
    (10, 'week', array[1, 4, 12], array[40, 80, 150], 'bits', false, (select count(*) from public.week_wins w where w.user_id = uid)),
    (10, 'fight', array[1, 10, 50, 150], array[15, 40, 80, 120], 'bits', false, (select sum(all_wins) from public.fight_weeks f where f.user_id = uid)),
    (10, 'duel', array[1, 5, 25, 75], array[30, 60, 120, 200], 'crowns', false, (select count(*) from public.duels d where d.status = 'done' and d.b is not null and ((d.a = uid and d.winner = 'a') or (d.b = uid and d.winner = 'b')))),
    (10, 'combo', array[50, 150, 300, 500], array[15, 40, 80, 120], 'bits', false, (select c from sb)),
    (10, 'expert', array[1, 5], array[40, 100], 'bits', false, (select x from sb)),
    (11, 'trade', array[1, 5, 15, 40, 100], array[15, 40, 80, 120, 200], 'crowns', false, (select count(*) from tr)),
    (11, 'friends', array[3, 6, 10], array[20, 40, 80], 'crowns', false, (select count(distinct other) from tr)),
    (12, 'photo', array[1, 5, 15, 50, 150, 400], array[20, 50, 100, 80, 100, 150], 'crowns', false, (select n from ph)),
    (13, 'spin', array[10, 50, 150], array[15, 30, 60], 'bits', false, (select sum(spins) from public.event_players e where e.user_id = uid)),
    (13, 'style', array[1, 8, 20, 50], array[30, 60, 120, 250], 'dust', false, (select count(*) from public.user_accessories u where u.user_id = uid)),
    (13, 'react', array[10, 50, 150, 400], array[20, 60, 80, 120], 'dust', false, (select count(*) from public.reactions r where r.user_id = uid)),
    (14, 'face', array[1], array[25], 'dust', false, (select count(*) from p where avatar is not null)),
    (15, 'show', array[3], array[25], 'dust', false, (select cardinality(showcase) from p)),
    (16, 'owl', array[1], array[25], 'crowns', true, (select count(*) from po where extract(hour from l) between 4 and 5)),
    (17, 'again', array[5], array[25], 'crowns', true, (select top from m)),
    (18, 'double', array[1], array[50], 'crowns', true, (select count(*) from po where (select count(*) from unnest(po.cards) x join public.cards c on c.id = x and c.tier between 4 and 7) >= 2)),
    (20, 'binge', array[12], array[25], 'crowns', true, (select max(n) from (select count(*) as n from po group by l::date) z)),
    (20, 'early', array[1], array[20], 'crowns', true, (select count(*) from po where extract(hour from l) = 7 and extract(isodow from l) >= 6)),
    (20, 'nye', array[1], array[30], 'crowns', true, (select count(*) from po where extract(month from l) = 1 and extract(day from l) = 1)),
    (20, 'broke', array[1], array[40], 'dust', true, (select count(*) from p where dust = 0 and packs_opened >= 5)),
    (19, 'bond', array[1, 3, 10], array[50, 100, 300], 'crowns', true, (select t8 from m))
  ) a(pos, key, goals, prizes, coin, hidden, have) where a.key <> 'bond' or a.have > 0;
$$;
create or replace function public.claim_achievements(p_key text default null) returns json language plpgsql security definer set search_path to '' as $$
declare uid uuid := auth.uid(); a record; i int; c int := 0; d int := 0; b int := 0; n int := 0;
begin
  perform 1 from public.profiles where id = uid for update;
  if not found then raise exception 'NO_MEMBER'; end if;
  for a in select * from private.achievements(uid) x where p_key is null or x.key = p_key loop
    for i in 1..cardinality(a.goals) loop
      exit when a.have < a.goals[i];
      insert into public.rewards (user_id, key) values (uid, 'ach:' || a.key || ':' || i) on conflict do nothing;
      if found then n := n + 1; case a.coin when 'crowns' then c := c + a.prizes[i]; when 'bits' then b := b + a.prizes[i]; else d := d + a.prizes[i]; end case; end if;
    end loop;
  end loop;
  if n = 0 then raise exception 'NOT_DONE'; end if;
  perform private.give(uid, 'crowns', c); perform private.give(uid, 'dust', d); perform private.give(uid, 'bits', b);
  return json_build_object('n', n, 'crowns', c, 'dust', d, 'bits', b);
end $$;

do $$ declare d text; n text;
begin
  d := replace(pg_get_functiondef('private.state_more(uuid)'::regprocedure), chr(13), '');
  n := replace(d, $q$'theme', s.theme,$q$, $q$'theme', s.theme, 'level', private.level_view(p.id), 'mids', (select coalesce(jsonb_object_agg(z.c, z.s), '{}') from (select split_part(r.key, ':', 2) as c, jsonb_agg(split_part(r.key, ':', 3)::int) as s from public.rewards r where r.user_id = p.id and r.key like 'mid:%' group by 1) z), 'mid_ready', (select coalesce(jsonb_agg(m.col), '[]') from private.mids(p.id) m),$q$);
  if n = d then raise exception 'state_more'; end if; execute n;
  d := replace(pg_get_functiondef('public.group_members()'::regprocedure), chr(13), '');
  n := replace(d, 'p.id = auth.uid() as me,', $q$p.id = auth.uid() as me, (private.level_view(p.id) ->> 'lv')::int as lv,$q$); if n = d then raise exception 'group_members'; end if; execute n;
end $$;
revoke all on function private.xp_parts(uuid), private.xp_rates(), private.xp_of(uuid), private.xp_at(int), private.level_of(int), private.level_view(uuid), private.mids(uuid), public.my_level(), public.claim_levels(), public.claim_mids(uuid) from public, anon, authenticated;
grant execute on function public.my_level(), public.claim_levels(), public.claim_mids(uuid) to authenticated;
notify pgrst, 'reload schema';
