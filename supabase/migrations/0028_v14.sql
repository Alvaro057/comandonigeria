-- V-1.4: combates de cartas. Todo se decide en el servidor; el móvil solo enseña lo que ha pasado
alter table public.rarities add column if not exists atk int not null default 20 check (atk between 1 and 999), add column if not exists hp int not null default 60 check (hp between 1 and 9999);
update public.rarities r set atk = v.a, hp = v.h from (values (1, 20, 60), (2, 22, 64), (3, 24, 68), (4, 27, 74), (5, 29, 78), (6, 31, 82), (7, 33, 86), (8, 20, 60), (9, 34, 90)) v(t, a, h) where v.t = r.tier;
alter table public.profiles add column if not exists deck uuid[] not null default '{}';
alter table public.settings add column if not exists fight_limit int not null default 5 check (fight_limit between 0 and 50);
grant update (fight_limit) on public.settings to authenticated;
create table public.fights (id uuid primary key default gen_random_uuid(), user_id uuid not null references public.profiles (id) on delete cascade, rival_id uuid references public.profiles (id) on delete cascade, level int not null default 0, day date not null, status text not null default 'live' check (status in ('live', 'won', 'lost', 'left')),
  state jsonb not null, rival_cards uuid[] not null default '{}', points int not null default 0, created_at timestamptz not null default now(), ended_at timestamptz);
create index on public.fights (user_id, day); create index on public.fights (rival_id);
create table public.fight_weeks (week date not null, user_id uuid not null references public.profiles (id) on delete cascade, points int not null default 0, wins int not null default 0, losses int not null default 0, all_wins int not null default 0, at timestamptz not null default now(), prize int, primary key (week, user_id));
create index on public.fight_weeks (user_id);
create table public.fight_closed (week date primary key);
alter table public.fights enable row level security; alter table public.fight_weeks enable row level security; alter table public.fight_closed enable row level security; revoke all on public.fights, public.fight_weeks, public.fight_closed from anon, authenticated;

create function private.is_high(c public.cards) returns boolean language sql immutable set search_path to '' as $$ select c.tier in (4, 5, 6, 7, 9) or c.market_of is not null $$;
-- 7 cartas distintas y tuyas: 2 altas como mucho (una Magistral como mucho), sin Lealtad
create function private.deck_ok(uid uuid, ids uuid[]) returns boolean language sql stable security definer set search_path to '' as $$
  select cardinality(ids) = 7 and (select count(*) = 7 and count(*) filter (where private.is_high(c)) <= 2 and count(*) filter (where c.tier = 9) <= 1 from public.cards c join public.owned_cards o on o.card_id = c.id and o.user_id = uid where c.id = any (ids) and c.status = 'published' and c.tier <> 8); $$;
create function private.auto_deck(uid uuid) returns uuid[] language sql stable security definer set search_path to '' as $$
  with own as (select c.*, private.is_high(c) as high from public.cards c join public.owned_cards o on o.card_id = c.id and o.user_id = uid where c.status = 'published' and c.tier <> 8),
  hi as (select id from own where high and (tier <> 9 or id = (select id from own where tier = 9 limit 1)) order by tier desc, number limit 2),
  lo as (select id from own where not high order by tier desc, md5(id::text || uid::text) limit 7 - (select count(*) from hi))
  select coalesce(array_agg(id), '{}') from (select id from hi union all select id from lo) x; $$;
create function private.deck_of(uid uuid) returns uuid[] language sql stable security definer set search_path to '' as $$
  select case when private.deck_ok(uid, deck) then deck else private.auto_deck(uid) end from public.profiles where id = uid; $$;
create function private.fighters(ids uuid[]) returns jsonb language sql stable security definer set search_path to '' as $$
  select jsonb_agg(jsonb_build_object('id', c.id, 'type', case when c.market_of is null then c.number % 3 else (c.number - 100000) % 3 end, 'atk', r.atk, 'hp', r.hp, 'max', r.hp) order by array_position(ids, c.id))
  from public.cards c join public.rarities r on r.tier = case when c.market_of is not null then greatest(c.tier, 4) else c.tier end where c.id = any (ids); $$;
create function private.blow(a jsonb, b jsonb, boost boolean) returns int language sql volatile set search_path to '' as $$
  select round((a ->> 'atk')::int * (0.9 + random() * 0.2) * case when ((b ->> 'type')::int - (a ->> 'type')::int + 3) % 3 = 1 then 1.5 else 1 end * case when boost then 2 else 1 end)::int; $$;

-- Lo que ve quien juega: del rival, solo las cartas que ya han salido
create function private.fight_view(f public.fights) returns jsonb language sql stable security definer set search_path to '' as $$
  with s as (select f.state as s)
  select jsonb_build_object('id', f.id, 'status', f.status, 'points', f.points, 'level', f.level, 'rival', coalesce((select display_name from public.profiles where id = f.rival_id), (array['Bot novato', 'Bot veterano', 'Bot jefazo'])[f.level]),
    'a', s -> 'a', 'b', s -> 'b', 'shout', s -> 'sm', 'rshout', s -> 'sr', 'turn', s -> 'turn', 'bits', s -> 'bits',
    'me', (select jsonb_agg(x || (private.card_json(c, f.user_id) - 'at' - 'times') order by o) from jsonb_array_elements(s -> 'me') with ordinality t(x, o) join public.cards c on c.id = (x ->> 'id')::uuid),
    'ri', (select jsonb_agg(case when (s -> 'seen') @> to_jsonb(o - 1) or f.status <> 'live' then x || (private.card_json(c, f.user_id) - 'at' - 'times') || case when c.tier < 7 then jsonb_build_object('photo_path', split_part(c.photo_path, '#', 1), 'thumb_path', split_part(c.thumb_path, '#', 1), 'show', true) when (select count(*) from public.owned_cards w where w.user_id = f.user_id and w.card_id = c.id) = 0 then '{"name": "???"}'::jsonb else '{"show": true}'::jsonb end
      else jsonb_build_object('hidden', true) end order by o) from jsonb_array_elements(s -> 'ri') with ordinality t(x, o) join public.cards c on c.id = (x ->> 'id')::uuid)) from s; $$;

create function public.save_deck(p_cards uuid[]) returns void language plpgsql security definer set search_path to '' as $$
begin
  if not private.deck_ok(auth.uid(), p_cards) then raise exception 'BAD_DECK'; end if;
  update public.profiles set deck = p_cards where id = auth.uid();
end $$;
create function public.fight_home() returns json language sql stable security definer set search_path to '' as $$
  select case when private.is_member() then json_build_object('deck', private.deck_of(p.id), 'own', private.deck_ok(p.id, p.deck), 'ready', private.deck_ok(p.id, private.deck_of(p.id)),
    'left', (select fight_limit from public.settings) - (select count(*) from public.fights f where f.user_id = p.id and f.day = private.today() and f.rival_id is not null), 'limit', (select fight_limit from public.settings),
    'live', (select id from public.fights f where f.user_id = p.id and f.status = 'live' and f.created_at > now() - interval '30 minutes' order by created_at desc limit 1),
    'people', (select coalesce(json_agg(json_build_object('id', q.id, 'who', q.display_name, 'left', 2 - (select count(*) from public.fights f where f.user_id = p.id and f.rival_id = q.id and f.day = private.today()), 'cards', (select count(*) from public.owned_cards o join public.cards c on c.id = o.card_id and c.tier < 8 where o.user_id = q.id)) order by q.display_name), '[]') from public.profiles q where q.id <> p.id and private.deck_ok(q.id, private.deck_of(q.id))),
    'rank', (select coalesce(json_agg(json_build_object('who', q.display_name, 'me', q.id = p.id, 'points', w.points, 'wins', w.wins, 'losses', w.losses) order by w.points desc, w.wins desc, w.at), '[]') from public.fight_weeks w join public.profiles q on q.id = w.user_id where w.week = private.week_of(private.today()) and w.points > 0),
    'end', ((private.week_of(private.today()) + 7)::timestamp at time zone 'Europe/Madrid'),
    'last', (select coalesce(json_agg(x), '[]') from (select case when f.user_id = p.id then r.display_name else u.display_name end as who, f.user_id = p.id as mine, (f.status = 'won') = (f.user_id = p.id) as won, f.ended_at as at from public.fights f join public.profiles u on u.id = f.user_id join public.profiles r on r.id = f.rival_id where p.id in (f.user_id, f.rival_id) and f.status in ('won', 'lost') order by f.ended_at desc limit 6) x)) end
  from public.profiles p where p.id = auth.uid(); $$;

create function public.start_fight(p_rival uuid, p_level int) returns jsonb language plpgsql security definer set search_path to '' as $$
declare uid uuid := auth.uid(); mine uuid[]; theirs uuid[]; f public.fights; n int;
begin
  perform 1 from public.profiles where id = uid for update; if not found then raise exception 'NO_MEMBER'; end if;
  update public.fights set status = 'left', state = '{}', rival_cards = '{}', ended_at = now() where user_id = uid and status = 'live';
  mine := private.deck_of(uid); if not private.deck_ok(uid, mine) then raise exception 'FEW_CARDS'; end if;
  if p_rival is not null then
    if p_rival = uid then raise exception 'NO_USER'; end if;
    if (select count(*) from public.fights where user_id = uid and day = private.today() and rival_id is not null) >= (select fight_limit from public.settings) then raise exception 'FIGHT_LIMIT'; end if;
    if (select count(*) from public.fights where user_id = uid and day = private.today() and rival_id = p_rival) >= 2 then raise exception 'FIGHT_SAME'; end if;
    theirs := private.deck_of(p_rival); if not private.deck_ok(p_rival, theirs) then raise exception 'NO_USER'; end if;
  else
    if p_level not between 1 and 3 then raise exception 'NO_USER'; end if;
    n := p_level - 1;   -- altas del bot: 0, 1 o 2. Usa cartas que ya tienes, y si no llegan, otras normales
    select array_agg(id) into theirs from (
      (select c.id from public.cards c join public.owned_cards o on o.card_id = c.id and o.user_id = uid where c.status = 'published' and private.is_high(c) and c.tier < 8 order by random() limit n)
      union all (select c.id from public.cards c left join public.owned_cards o on o.card_id = c.id and o.user_id = uid where c.status = 'published' and not private.is_high(c) and c.tier < 4 order by (o.card_id is null), case p_level when 3 then -c.tier when 2 then -c.tier + random() * 2.5 else 0 end, random() limit 7)) x;
    theirs := theirs[1:7];
  end if;
  insert into public.fights (user_id, rival_id, level, day, rival_cards, state) values (uid, p_rival, case when p_rival is null then p_level else 0 end, private.today(), theirs,
    jsonb_build_object('me', private.fighters(mine), 'ri', private.fighters(theirs), 'a', 0, 'b', 0, 'sm', true, 'sr', true, 'turn', 0, 'seen', '[0]'::jsonb)) returning * into f;
  -- El rival saca una al azar
  n := floor(random() * jsonb_array_length(f.state -> 'ri'))::int; f.state := f.state || jsonb_build_object('b', n, 'seen', jsonb_build_array(n));
  update public.fights set state = f.state where id = f.id;
  return private.fight_view(f);
end $$;
create function public.see_fight(p_id uuid) returns jsonb language plpgsql stable security definer set search_path to '' as $$
declare f public.fights;
begin
  select * into f from public.fights where id = p_id and user_id = auth.uid() and status = 'live'; if not found then raise exception 'NO_FIGHT'; end if;
  return private.fight_view(f);
end $$;

create function public.fight_move(p_fight uuid, p_action text, p_card int) returns jsonb language plpgsql security definer set search_path to '' as $$
declare f public.fights; s jsonb; a int; b int; x jsonb; y jsonb; dm int := 0; dr int := 0; boost boolean := false; rboost boolean := false; ev jsonb; nxt int; alive int; ralive int; smart numeric; won boolean; pts int := 0; wk date := private.week_of(private.today()); me text; res jsonb;
begin
  perform 1 from public.profiles where id = auth.uid() for update;
  select * into f from public.fights where id = p_fight and user_id = auth.uid() and status = 'live' and created_at > now() - interval '40 minutes' for update; if not found then raise exception 'NO_FIGHT'; end if;
  s := f.state; a := (s ->> 'a')::int; b := (s ->> 'b')::int; x := s -> 'me' -> a;
  if p_action in ('swap', 'pick') and (p_card is null or p_card not between 0 and 6 or p_card = a or (s -> 'me' -> p_card ->> 'hp')::int <= 0) then raise exception 'BAD_MOVE'; end if;
  if (x ->> 'hp')::int <= 0 then   -- la mía ha caído: toca sacar otra, sin recibir golpe
    if p_action <> 'pick' then raise exception 'BAD_MOVE'; end if;
    f.state := s || jsonb_build_object('a', p_card); update public.fights set state = f.state where id = f.id;
    return private.fight_view(f) || '{"ev": {"kind": "pick"}}';
  end if;
  smart := case when f.rival_id is not null then 0.7 else (array[0.15, 0.5, 0.85])[f.level] end;
  if p_action = 'swap' then a := p_card; x := s -> 'me' -> a;
  elsif p_action = 'shout' then if not (s ->> 'sm')::boolean then raise exception 'BAD_MOVE'; end if; boost := true; s := s || '{"sm": false}';
  elsif p_action <> 'hit' then raise exception 'BAD_MOVE'; end if;
  y := s -> 'ri' -> b;
  if p_action <> 'swap' then dm := private.blow(x, y, boost); end if;
  if (s ->> 'sr')::boolean and random() < smart * (case when (y ->> 'hp')::int < (y ->> 'max')::int * 0.6 then 0.45 else 0.08 end) then rboost := true; s := s || '{"sr": false}'; end if;
  dr := private.blow(y, x, rboost);
  x := x || jsonb_build_object('hp', greatest(0, (x ->> 'hp')::int - dr)); y := y || jsonb_build_object('hp', greatest(0, (y ->> 'hp')::int - dm));
  s := jsonb_set(jsonb_set(s, array['me', a::text], x), array['ri', b::text], y) || jsonb_build_object('a', a, 'turn', (s ->> 'turn')::int + 1);
  ev := jsonb_build_object('kind', p_action, 'dm', dm, 'dr', dr, 'boost', boost, 'rboost', rboost, 'ko', (x ->> 'hp')::int = 0, 'rko', (y ->> 'hp')::int = 0, 'from', b,
    'good', ((y ->> 'type')::int - (x ->> 'type')::int + 3) % 3 = 1, 'bad', ((x ->> 'type')::int - (y ->> 'type')::int + 3) % 3 = 1);
  select count(*) into alive from jsonb_array_elements(s -> 'me') e where (e ->> 'hp')::int > 0; select count(*) into ralive from jsonb_array_elements(s -> 'ri') e where (e ->> 'hp')::int > 0;
  if ralive > 0 and (y ->> 'hp')::int = 0 then   -- el rival saca otra: a veces, la que mejor le viene
    select o - 1 into nxt from jsonb_array_elements(s -> 'ri') with ordinality t(e, o) where (e ->> 'hp')::int > 0
      order by case when random() < smart and (x ->> 'hp')::int > 0 then case ((x ->> 'type')::int - (e ->> 'type')::int + 3) % 3 when 1 then 0 when 0 then 1 else 2 end else 1 end, random() limit 1;
    s := s || jsonb_build_object('b', nxt, 'seen', (s -> 'seen') || to_jsonb(nxt));
  end if;
  if ralive = 0 or alive = 0 then
    won := ralive = 0; f.status := case when won then 'won' else 'lost' end;
    if (s ->> 'turn')::int >= 5 then s := s || jsonb_build_object('bits', private.count_play(f.user_id)); end if;
    if f.rival_id is not null then
      pts := case when won then 3 else 1 end; f.points := pts;
      insert into public.fight_weeks as w (week, user_id, points, wins, losses, all_wins) values (wk, f.user_id, pts, won::int, (not won)::int, won::int) on conflict (week, user_id) do update set points = w.points + pts, wins = w.wins + won::int, losses = w.losses + (not won)::int, all_wins = w.all_wins + won::int, at = now();
      if not won then insert into public.fight_weeks as w (week, user_id, points) values (wk, f.rival_id, 1) on conflict (week, user_id) do update set points = w.points + 1; end if;
      select display_name into me from public.profiles where id = f.user_id;
      perform private.push(array[f.rival_id], case when won then me || ' ha ganado a tu mazo' else 'Tu mazo ha frenado a ' || me end, case when won then 'Devuélvesela en Combates.' else 'Te llevas 1 punto sin mover un dedo.' end, '#/combates');
    elsif won then
      insert into public.fight_weeks as w (week, user_id, all_wins) values (wk, f.user_id, 1) on conflict (week, user_id) do update set all_wins = w.all_wins + 1;
    end if;
    f.state := s; res := private.fight_view(f) || jsonb_build_object('ev', ev);
    update public.fights set status = f.status, points = f.points, ended_at = now(), state = '{}', rival_cards = '{}' where id = f.id;
    return res;
  end if;
  f.state := s; update public.fights set state = s where id = f.id;
  return private.fight_view(f) || jsonb_build_object('ev', ev);
end $$;
create function public.leave_fight(p_id uuid) returns void language sql security definer set search_path to '' as $$ update public.fights set status = 'left', state = '{}', rival_cards = '{}', ended_at = now() where id = p_id and user_id = auth.uid() and status = 'live'; $$;
create function private.close_fights() returns void language plpgsql security definer set search_path to '' as $$
declare wk date := private.week_of(private.today()) - 7; x record; k int := 0;
begin
  insert into public.fight_closed values (wk) on conflict do nothing; if not found then return; end if;
  if (select count(*) from public.fight_weeks where week = wk and points > 0) < 2 then return; end if;
  for x in select user_id from public.fight_weeks where week = wk and points > 0 order by points desc, wins desc, at limit 3 loop
    k := k + 1; perform private.give(x.user_id, case when k = 3 then 'pack' else 'special' end, case when k = 1 then 2 else 1 end); update public.fight_weeks set prize = k where week = wk and user_id = x.user_id;
    perform private.push(array[x.user_id], case k when 1 then '¡Has ganado la semana de combates!' else 'Podio en combates: ' || k || '.º' end, case k when 1 then 'Te llevas 2 sobres de colección.' when 2 then 'Te llevas un sobre de colección.' else 'Te llevas un sobre del Comando.' end, '#/sobre');
  end loop;
end $$;
insert into public.fight_closed values (private.week_of(private.today()) - 7);
insert into public.missions (key, weekly, pos, goal, kind, n) values ('w:fight', true, 6, 5, 'crowns', 50) on conflict do nothing;
create function public.save_stats(p_list jsonb) returns void language plpgsql security definer set search_path to '' as $$
begin
  if not private.is_admin() then raise exception 'NO_ADMIN'; end if;
  update public.rarities r set atk = (x ->> 'atk')::int, hp = (x ->> 'hp')::int from jsonb_array_elements(p_list) x where (x ->> 'tier')::int = r.tier;
end $$;
do $$
declare p record; d text; f text;
begin
  for p in select * from (values
    (1, 'private.weekly(uuid)', 'union all select ''w:group'',', 'union all select ''w:fight'', coalesce((select all_wins from public.fight_weeks, d where week = d.wk and user_id = uid), 0), null' || chr(10) || '    union all select ''w:group'','),
    (2, 'private.hourly()', 'perform private.close_group();', 'perform private.close_group(); perform private.close_fights();'),
    (3, 'private.can_see_file(text)', 'or (c.tier < 7 and exists (select 1 from public.feed f', 'or (c.tier < 7 and exists (select 1 from public.fights g where g.user_id = (select auth.uid()) and g.status = ''live'' and c.id = any (g.rival_cards)))' || chr(10) || '        or (c.tier < 7 and exists (select 1 from public.feed f')
  ) v(i, sig, a, b) order by i loop
    d := replace(pg_get_functiondef(p.sig::regprocedure), chr(13), ''); f := replace(d, p.a, p.b);
    if f = d then raise exception 'sin cambios: % %', p.i, p.sig; end if;
    execute f;
  end loop;
end $$;
revoke all on function private.is_high(public.cards), private.deck_ok(uuid, uuid[]), private.auto_deck(uuid), private.deck_of(uuid), private.fighters(uuid[]), private.blow(jsonb, jsonb, boolean), private.fight_view(public.fights), private.close_fights(), public.save_deck(uuid[]), public.fight_home(), public.start_fight(uuid, int), public.see_fight(uuid), public.fight_move(uuid, text, int), public.leave_fight(uuid), public.save_stats(jsonb) from public, anon, authenticated;
grant execute on function public.save_deck(uuid[]), public.fight_home(), public.start_fight(uuid, int), public.see_fight(uuid), public.fight_move(uuid, text, int), public.leave_fight(uuid), public.save_stats(jsonb) to authenticated;
