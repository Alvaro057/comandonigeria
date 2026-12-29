-- El Tatami: fuego quema planta, planta absorbe agua, agua apaga fuego. Tres trofeos de rarezas distintas: del mismo elemento o uno de cada
create table if not exists private.tatami (id uuid primary key default gen_random_uuid(), a uuid not null references public.profiles on delete cascade, b uuid references public.profiles on delete cascade, level int, day date not null default private.today(), status text not null default 'live', state jsonb not null default '{}', seen uuid[] not null default '{}', ver int not null default 1, deadline timestamptz, winner text, prize jsonb not null default '{}', created_at timestamptz not null default now(), ended_at timestamptz);
create index if not exists tatami_a on private.tatami (a, created_at desc); create index if not exists tatami_b on private.tatami (b, created_at desc);
create table if not exists private.belts (user_id uuid primary key references public.profiles on delete cascade, pts int not null default 0, got int not null default 0, black_at timestamptz, deck uuid[], day date, bot_pts int not null default 0, wins_day int not null default 0, wins int not null default 0, losses int not null default 0, streak int not null default 0);
alter table private.tatami enable row level security; alter table private.belts enable row level security; revoke all on private.tatami, private.belts from public, anon, authenticated;
insert into private.config (key, value) values ('tatami', 'admin') on conflict (key) do nothing;

create or replace function private.tat_open(uid uuid) returns boolean language sql stable security definer set search_path to '' as $$ select coalesce((select c.value = 'on' or (c.value = 'admin' and p.role = 'admin') from private.config c, public.profiles p where c.key = 'tatami' and p.id = uid), false) $$;
create or replace function private.tat_el(c public.cards) returns int language sql immutable set search_path to '' as $$ select ((c.number - case when c.market_of is null then 0 else 100000 end) % 3 + 3) % 3 $$;
create or replace function private.tat_pow(c public.cards) returns int language sql immutable set search_path to '' as $$
  select (array[3, 3, 4, 5, 5, 6, 7, 3, 9])[c.tier] + ((c.number / 3) % 97 * 7 + c.tier) % (array[3, 4, 3, 3, 4, 3, 3, 1, 1])[c.tier] $$;
create or replace function private.tat_belt(p int, black boolean) returns int language sql immutable set search_path to '' as $$ select case when black then 8 else (select count(*)::int - 1 from unnest(array[0, 50, 120, 220, 360, 550, 800, 1100]) x where x <= p) end $$;
create or replace function private.tat_beats(x int, y int) returns boolean language sql immutable set search_path to '' as $$ select (y - x + 3) % 3 = 1 $$;

-- Un mazo de 12: 4 de cada elemento con 4 rarezas distintas y tope de puntos. Si faltan, se prestan
create or replace function private.tat_pick(uid uuid, cap int, bot boolean) returns uuid[] language plpgsql volatile security definer set search_path to '' as $$
declare e int; got uuid[]; res uuid[] := '{}';
begin
  for e in 0..2 loop
    with own as (select c.id, c.tier, private.tat_pow(c) as n, true as mine from public.cards c join public.owned_cards o on o.card_id = c.id and o.user_id = uid where c.status = 'published' and c.tier <> 8 and c.market_of is null and private.tat_el(c) = e),
    lend as (select c.id, c.tier, private.tat_pow(c) as n, false as mine from private.pool(null) c where c.tier <= 4 and private.tat_el(c) = e and (bot or (select count(distinct tier) from own) < 4) and not exists (select 1 from own where own.tier = c.tier)),
    alls as (select * from own where not bot or tier <= 5 union all select * from lend), k as (select distinct on (tier, n) id, tier, n, mine from alls order by tier, n, random())
    select array[w.id, x.id, y.id, z.id] into got from k w join k x on x.tier > w.tier join k y on y.tier > x.tier join k z on z.tier > y.tier where w.n + x.n + y.n + z.n <= cap
      order by w.n + x.n + y.n + z.n desc, (w.mine::int + x.mine::int + y.mine::int + z.mine::int) desc, random() limit 1;
    if got is null then   -- álbum muy corto o sin variedad: lo que haya, empezando por lo bajo
      select array_agg(id) into got from (select c.id from private.pool(null) c left join public.owned_cards o on o.card_id = c.id and o.user_id = uid order by (private.tat_el(c) <> e), (c.id = any (res)), (o.card_id is null), private.tat_pow(c), random() limit 4) q;
    end if;
    res := res || got; got := null;
  end loop;
  return res;
end $$;
create or replace function private.tat_deck_ok(uid uuid, ids uuid[]) returns boolean language sql stable security definer set search_path to '' as $$
  select coalesce(cardinality(ids) = 12 and (select count(*) = 12 and sum(private.tat_pow(c)) <= 60 from public.cards c join public.owned_cards o on o.card_id = c.id and o.user_id = uid where c.id = any (ids) and c.status = 'published' and c.tier <> 8), false) $$;

create or replace function private.tat_side(ids uuid[]) returns jsonb language sql volatile security definer set search_path to '' as $$
  with d as (select id, row_number() over (order by random()) n from unnest(ids) id)
  select jsonb_build_object('hand', (select jsonb_agg(id order by n) from d where n <= 5), 'deck', (select coalesce(jsonb_agg(id order by n), '[]') from d where n > 5), 'won', '[]'::jsonb, 'act', null, 'miss', 0) $$;
-- ¿Hay trío? Devuelve las tres cartas que lo forman
create or replace function private.tat_set(won jsonb) returns jsonb language sql immutable set search_path to '' as $$
  with w as (select e, i, (e ->> 'el')::int el, (e ->> 't')::int t from jsonb_array_elements(won) with ordinality x(e, i))
  select jsonb_build_array(x.e -> 'id', y.e -> 'id', z.e -> 'id') from w x join w y on y.i > x.i and y.t <> x.t join w z on z.i > y.i and z.t <> x.t and z.t <> y.t
  where (x.el = y.el and y.el = z.el) or (x.el <> y.el and y.el <> z.el and x.el <> z.el) limit 1 $$;
create or replace function private.tat_card(cid uuid) returns jsonb language sql stable security definer set search_path to '' as $$ select jsonb_build_object('id', c.id, 'el', private.tat_el(c), 'n', private.tat_pow(c), 't', c.tier) from public.cards c where c.id = cid $$;

-- El bot decide sin saber qué has elegido: solo mira sus cartas y los trofeos de la mesa
create or replace function private.tat_bot_act(s jsonb, smart numeric) returns int language plpgsql volatile security definer set search_path to '' as $$
declare best int; top numeric := -99; v numeric; c jsonb; i int := 0; e int; dang boolean[]; w numeric[]; tot numeric; gain numeric;
begin
  if random() >= smart then return floor(random() * jsonb_array_length(s -> 'b' -> 'hand'))::int; end if;
  select array_agg(exists (select 1 from generate_series(1, 7) t where private.tat_set((s -> 'a' -> 'won') || jsonb_build_object('id', 'x', 'el', q, 't', t)) is not null) order by q) into dang from generate_series(0, 2) q;
  w := array[case when dang[1] then 2.2 else 1 end, case when dang[2] then 2.2 else 1 end, case when dang[3] then 2.2 else 1 end]; tot := w[1] + w[2] + w[3];
  for c in select private.tat_card(h::uuid) from jsonb_array_elements_text(s -> 'b' -> 'hand') with ordinality x(h, o) order by o loop
    gain := case when private.tat_set((s -> 'b' -> 'won') || c) is not null then 5 else 1.3 end; v := random() * 0.5;
    for e in 0..2 loop
      v := v + (w[e + 1] / tot) * case when private.tat_beats((c ->> 'el')::int, e) then gain when private.tat_beats(e, (c ->> 'el')::int) then case when dang[e + 1] then -5 else -1 end when (c ->> 'n')::int > 5 then gain when (c ->> 'n')::int = 5 then 0 else case when dang[e + 1] then -5 else -1 end end;
    end loop;
    if v > top then top := v; best := i; end if; i := i + 1;
  end loop;
  return best;
end $$;

create or replace function private.tat_end(d private.tatami, w text) returns private.tatami language plpgsql security definer set search_path to '' as $$
declare k text; uid uuid; z private.belts; add_ int; bits int; cr int; was int; ok boolean; turns int := coalesce((d.state ->> 'turn')::int, 0); quit text := d.state ->> 'quit'; pr jsonb := '{}';
begin
  d.status := 'done'; d.winner := w; d.ended_at := now(); d.ver := d.ver + 1; d.deadline := null;
  foreach k in array array['a', 'b'] loop
    uid := case k when 'a' then d.a else d.b end; continue when uid is null; add_ := 0; cr := 0; bits := 0;
    insert into private.belts (user_id) values (uid) on conflict do nothing; select * into z from private.belts where user_id = uid for update;
    if z.day is distinct from private.today() then z.day := private.today(); z.bot_pts := 0; z.wins_day := 0; end if;
    was := private.tat_belt(z.pts, z.black_at is not null); ok := turns >= 3 and coalesce(quit, '') not in (k, 'x');
    if ok and w <> 'x' then
      if d.b is null then add_ := greatest(0, least(case when w = k then 15 else 5 end, 60 - z.bot_pts)); z.bot_pts := z.bot_pts + add_;
      elsif (select count(*) from private.tatami x where x.status = 'done' and x.day = d.day and x.id <> d.id and ((x.a = d.a and x.b = d.b) or (x.a = d.b and x.b = d.a)) and (x.state ->> 'turn')::int >= 3) < 2 then add_ := case when w = k then 30 else 10 end; end if;
      if w = k and z.wins_day < 3 then cr := 5; z.wins_day := z.wins_day + 1; end if;
    end if;
    if ok then bits := private.count_play(uid); end if;
    if cr > 0 then perform private.give(uid, 'crowns', cr); end if;
    update private.belts set pts = z.pts + add_, day = z.day, bot_pts = z.bot_pts, wins_day = z.wins_day, wins = z.wins + (w = k)::int, losses = z.losses + (w not in (k, 'x'))::int, streak = case when w = k then z.streak + 1 when w = 'x' then z.streak else 0 end where user_id = uid;
    pr := pr || jsonb_build_object(k, jsonb_build_object('pts', add_, 'crowns', cr, 'bits', bits, 'from', z.pts, 'was', was, 'belt', private.tat_belt(z.pts + add_, z.black_at is not null)));
  end loop;
  d.prize := pr; return d;
end $$;

create or replace function private.tat_step(d private.tatami) returns private.tatami language plpgsql security definer set search_path to '' as $$
declare s jsonb := d.state; k text; o text; ia int; ib int; ca jsonb; cb jsonb; r text; late boolean := d.deadline is not null and now() > d.deadline; back jsonb; st jsonb;
begin
  if d.status <> 'live' then return d; end if;
  foreach k in array array['a', 'b'] loop
    if jsonb_typeof(s -> k -> 'act') is distinct from 'number' then
      if k = 'b' and d.b is null then s := jsonb_set(s, '{b,act}', to_jsonb(private.tat_bot_act(s, (array[0.05, 0.2, 0.35, 0.45, 0.55, 0.65, 0.75, 0.85, 0.95])[d.level])));
      elsif late then s := jsonb_set(jsonb_set(s, array[k, 'act'], to_jsonb(floor(random() * jsonb_array_length(s -> k -> 'hand'))::int)), array[k, 'miss'], to_jsonb((s -> k ->> 'miss')::int + 1));
      else d.state := s; return d; end if;
    end if;
  end loop;
  if (s -> 'a' ->> 'miss')::int >= 3 or (s -> 'b' ->> 'miss')::int >= 3 then r := case when (s -> 'a' ->> 'miss')::int >= 3 and (s -> 'b' ->> 'miss')::int >= 3 then 'x' when (s -> 'a' ->> 'miss')::int >= 3 then 'a' else 'b' end; d.state := s || jsonb_build_object('quit', r); return private.tat_end(d, case r when 'a' then 'b' when 'b' then 'a' else 'x' end); end if;
  ia := (s -> 'a' ->> 'act')::int; ib := (s -> 'b' ->> 'act')::int; ca := private.tat_card((s -> 'a' -> 'hand' ->> ia)::uuid); cb := private.tat_card((s -> 'b' -> 'hand' ->> ib)::uuid);
  r := case when private.tat_beats((ca ->> 'el')::int, (cb ->> 'el')::int) then 'a' when private.tat_beats((cb ->> 'el')::int, (ca ->> 'el')::int) then 'b' when (ca ->> 'n')::int > (cb ->> 'n')::int then 'a' when (cb ->> 'n')::int > (ca ->> 'n')::int then 'b' else 'x' end;
  d.seen := d.seen || (cb ->> 'id')::uuid || (ca ->> 'id')::uuid;
  -- La ganadora se queda de trofeo; la otra vuelve al fondo del mazo. La carta robada ocupa el hueco
  foreach k in array array['a', 'b'] loop
    st := s -> k; back := case k when 'a' then ca else cb end; ia := (st ->> 'act')::int;
    if r = k then st := jsonb_set(st, '{won}', (st -> 'won') || back); else st := jsonb_set(st, '{deck}', (st -> 'deck') || (back -> 'id')); end if;
    if jsonb_array_length(st -> 'deck') > 0 then st := jsonb_set(jsonb_set(st, array['hand', ia::text], st -> 'deck' -> 0), '{deck}', (st -> 'deck') - 0); else st := jsonb_set(st, '{hand}', (st -> 'hand') - ia); end if;
    s := jsonb_set(s, array[k], st || '{"act": null}');
  end loop;
  s := s || jsonb_build_object('turn', coalesce((s ->> 'turn')::int, 0) + 1, 'last', jsonb_build_object('a', ca, 'b', cb, 'w', r, 'set', private.tat_set(s -> (case r when 'b' then 'b' else 'a' end) -> 'won')));
  d.state := s; d.ver := d.ver + 1; d.deadline := case when d.b is null then null else now() + interval '26 seconds' end;
  if r <> 'x' and private.tat_set(s -> r -> 'won') is not null then return private.tat_end(d, r); end if;
  if (s ->> 'turn')::int >= 25 or jsonb_array_length(s -> 'a' -> 'hand') = 0 or jsonb_array_length(s -> 'b' -> 'hand') = 0 then ia := jsonb_array_length(s -> 'a' -> 'won'); ib := jsonb_array_length(s -> 'b' -> 'won'); return private.tat_end(d, case when ia > ib then 'a' when ib > ia then 'b' else 'x' end); end if;
  return d;
end $$;
create or replace function private.tat_save(d private.tatami) returns void language sql security definer set search_path to '' as $$ update private.tatami set status = d.status, state = d.state, seen = d.seen, ver = d.ver, deadline = d.deadline, winner = d.winner, prize = d.prize, ended_at = d.ended_at where id = d.id $$;

-- Una carta tal y como se ve en la mesa, sea tuya, prestada o del rival
create or replace function private.tat_face(cid uuid, uid uuid) returns jsonb language sql stable security definer set search_path to '' as $$
  select (private.card_json(c, uid) - 'at' - 'times') || private.tat_card(c.id) || jsonb_build_object('fresh', false, 'loan', (private.card_json(c, uid) ->> 'owned') = 'false') || case when c.tier < 7 then jsonb_build_object('photo_path', split_part(c.photo_path, '#', 1), 'thumb_path', split_part(c.thumb_path, '#', 1), 'owned', true) else '{}' end from public.cards c where c.id = cid $$;
create or replace function private.tat_view(d private.tatami, uid uuid) returns jsonb language sql stable security definer set search_path to '' as $$
  with v as (select case when d.a = uid then 'a' else 'b' end me, case when d.a = uid then 'b' else 'a' end ri, case when d.a = uid then d.b else d.a end rid)
  select jsonb_build_object('id', d.id, 'status', d.status, 'ver', d.ver, 'level', d.level, 'turn', coalesce((d.state ->> 'turn')::int, 0), 'rival', (select display_name from public.profiles where id = v.rid), 'look', (select jsonb_build_object('back', look -> 'back', 'mat', look -> 'mat') from public.profiles where id = v.rid),
    'left', case when d.deadline is null then null else greatest(0, extract(epoch from d.deadline - now()))::int end, 'acted', jsonb_typeof(d.state -> v.me -> 'act') = 'number', 'racted', jsonb_typeof(d.state -> v.ri -> 'act') = 'number',
    'hand', (select coalesce(jsonb_agg(private.tat_face(h::uuid, uid) order by o), '[]') from jsonb_array_elements_text(d.state -> v.me -> 'hand') with ordinality t(h, o)), 'rhand', jsonb_array_length(d.state -> v.ri -> 'hand'),
    'won', d.state -> v.me -> 'won', 'rwon', d.state -> v.ri -> 'won',
    'last', case when d.state ? 'last' then jsonb_build_object('me', private.tat_face((d.state -> 'last' -> v.me ->> 'id')::uuid, uid), 'ri', private.tat_face((d.state -> 'last' -> v.ri ->> 'id')::uuid, uid), 'w', case d.state -> 'last' ->> 'w' when 'x' then 'x' when v.me then 'me' else 'ri' end, 'set', d.state -> 'last' -> 'set') end,
    'end', case when d.status = 'done' then jsonb_build_object('won', case d.winner when 'x' then 'x' when v.me then 'yes' else 'no' end, 'quit', case when d.state ? 'quit' then d.state ->> 'quit' = v.me end) || coalesce(d.prize -> v.me, '{}') end) from v $$;

create or replace function private.tat_reward(b int) returns jsonb language sql immutable set search_path to '' as $$ select (array['[{"k":"crowns","n":40}]', '[{"k":"pack","n":1}]', '[{"k":"special","n":1}]', '[{"k":"crowns","n":80}]', '[{"k":"special","n":2}]', '[{"k":"acc","s":"tatami"}]', '[{"k":"special","n":2},{"k":"relic","n":1}]', '[{"k":"special","n":3}]']::jsonb[])[b] $$;
create or replace function public.tat_home() returns jsonb language plpgsql security definer set search_path to '' as $$
declare uid uuid := auth.uid(); z private.belts; ids uuid[]; own boolean;
begin
  if not private.tat_open(uid) then raise exception 'NOT_YET'; end if;
  insert into private.belts (user_id) values (uid) on conflict do nothing; select * into z from private.belts where user_id = uid;
  update private.tatami set status = 'cancelled', ended_at = now() where a = uid and b is null and status = 'live' and created_at < now() - interval '2 hours';
  own := private.tat_deck_ok(uid, z.deck); ids := case when own then z.deck else private.tat_pick(uid, 20, false) end;
  return jsonb_build_object('pts', z.pts, 'belt', private.tat_belt(z.pts, z.black_at is not null), 'got', z.got, 'wins', z.wins, 'losses', z.losses, 'streak', z.streak, 'bot_left', 60 - case when z.day = private.today() then z.bot_pts else 0 end, 'cr_left', 3 - case when z.day = private.today() then z.wins_day else 0 end,
    'rewards', (select jsonb_agg(private.tat_reward(b) order by b) from generate_series(1, 8) b), 'own', own, 'deck', (select jsonb_agg(private.tat_face(x, uid) order by private.tat_el(c), private.tat_pow(c), c.id) from unnest(ids) x join public.cards c on c.id = x),
    'live', (select t.id from private.tatami t where t.status = 'live' and uid in (t.a, t.b) order by t.created_at desc limit 1));
end $$;
create or replace function public.tat_bot(p_level int) returns jsonb language plpgsql security definer set search_path to '' as $$
declare uid uuid := auth.uid(); z private.belts; d private.tatami; mine uuid[]; theirs uuid[];
begin
  if not private.tat_open(uid) then raise exception 'NOT_YET'; end if; perform 1 from public.profiles where id = uid for update;
  insert into private.belts (user_id) values (uid) on conflict do nothing; select * into z from private.belts where user_id = uid;
  if p_level is null or p_level not between 1 and 8 or p_level > private.tat_belt(z.pts, z.black_at is not null) + 1 then raise exception 'NO_USER'; end if;
  update private.tatami set status = 'cancelled', ended_at = now() where a = uid and b is null and status = 'live';
  mine := case when private.tat_deck_ok(uid, z.deck) then z.deck else private.tat_pick(uid, 20, false) end; theirs := private.tat_pick(uid, least(20, 16 + p_level / 2), true);
  insert into private.tatami (a, level, state, seen) values (uid, p_level, jsonb_build_object('a', private.tat_side(mine), 'b', private.tat_side(theirs), 'turn', 0), mine) returning * into d;
  return private.tat_view(d, uid);
end $$;
create or replace function public.tat_state(p_id uuid, p_ver int) returns jsonb language plpgsql security definer set search_path to '' as $$
declare d private.tatami; uid uuid := auth.uid();
begin
  select * into d from private.tatami where id = p_id and uid in (a, b); if not found then raise exception 'NO_DUEL'; end if;
  if d.status = 'live' and d.deadline < now() then select * into d from private.tatami where id = p_id for update; if d.status = 'live' and d.deadline < now() then d := private.tat_step(d); perform private.tat_save(d); end if; end if;
  if d.ver = p_ver then return jsonb_build_object('same', true, 'left', case when d.deadline is null then null else greatest(0, extract(epoch from d.deadline - now()))::int end, 'racted', jsonb_typeof(d.state -> (case when d.a = uid then 'b' else 'a' end) -> 'act') = 'number'); end if;
  return private.tat_view(d, uid);
end $$;
create or replace function public.tat_act(p_id uuid, p_ver int, p_slot int) returns jsonb language plpgsql security definer set search_path to '' as $$
declare d private.tatami; uid uuid := auth.uid(); k text; n int;
begin
  select * into d from private.tatami where id = p_id and uid in (a, b) and status = 'live' for update; if not found then raise exception 'NO_DUEL'; end if;
  k := case when d.a = uid then 'a' else 'b' end; if d.ver <> p_ver or jsonb_typeof(d.state -> k -> 'act') = 'number' then return private.tat_view(d, uid); end if;
  n := jsonb_array_length(d.state -> k -> 'hand'); if p_slot is not null and p_slot not between 0 and n - 1 then raise exception 'BAD_MOVE'; end if;
  d.state := jsonb_set(jsonb_set(d.state, array[k, 'act'], to_jsonb(coalesce(p_slot, floor(random() * n)::int))), array[k, 'miss'], case when p_slot is null then to_jsonb((d.state -> k ->> 'miss')::int + 1) else '0' end);
  d := private.tat_step(d); perform private.tat_save(d); return private.tat_view(d, uid);
end $$;
create or replace function public.tat_quit(p_id uuid) returns void language plpgsql security definer set search_path to '' as $$
declare d private.tatami; uid uuid := auth.uid(); k text;
begin
  select * into d from private.tatami where id = p_id and uid in (a, b) and status = 'live' for update; if not found then return; end if;
  k := case when d.a = uid then 'a' else 'b' end; d.state := d.state || jsonb_build_object('quit', k); d := private.tat_end(d, case k when 'a' then 'b' else 'a' end); perform private.tat_save(d);
end $$;
create or replace function public.tat_cards() returns jsonb language sql stable security definer set search_path to '' as $$
  select case when private.tat_open(auth.uid()) then (select coalesce(jsonb_agg((private.card_json(c, auth.uid()) - 'at' - 'times') || private.tat_card(c.id) || '{"fresh": false}' order by private.tat_pow(c) desc, c.tier desc, c.number), '[]') from public.cards c join public.owned_cards o on o.card_id = c.id and o.user_id = auth.uid() where c.status = 'published' and c.tier <> 8) end $$;
create or replace function public.tat_save_deck(p_cards uuid[]) returns void language plpgsql security definer set search_path to '' as $$
begin
  if not private.tat_open(auth.uid()) then raise exception 'NOT_YET'; end if; insert into private.belts (user_id) values (auth.uid()) on conflict do nothing;
  if p_cards is not null and not private.tat_deck_ok(auth.uid(), p_cards) then raise exception 'BAD_TATAMI'; end if;
  update private.belts set deck = p_cards where user_id = auth.uid();
end $$;
create or replace function public.tat_claim() returns jsonb language plpgsql security definer set search_path to '' as $$
declare uid uuid := auth.uid(); z private.belts; b int; g jsonb; acc uuid;
begin
  if not private.tat_open(uid) then raise exception 'NOT_YET'; end if; perform 1 from public.profiles where id = uid for update; select * into z from private.belts where user_id = uid for update;
  b := z.got + 1; if b > 8 or b > private.tat_belt(z.pts, z.black_at is not null) then raise exception 'NO_MISSION'; end if;
  for g in select * from jsonb_array_elements(private.tat_reward(b)) loop
    if g ->> 'k' = 'acc' then select id into acc from public.accessories where kind = 'mat' and style = g ->> 's'; insert into public.user_accessories (user_id, accessory_id) values (uid, acc) on conflict do nothing;
    else perform private.give(uid, g ->> 'k', (g ->> 'n')::int); end if;
  end loop;
  update private.belts set got = b where user_id = uid; return jsonb_build_object('belt', b, 'got', private.tat_reward(b));
end $$;
insert into public.accessories (kind, style, name, price, active, exclusive) select 'mat', 'tatami', 'Tatami', 300, false, true where not exists (select 1 from public.accessories where kind = 'mat' and style = 'tatami');

do $do$ declare f text; g text; begin
  f := replace(pg_get_functiondef('private.state_more(uuid)'::regprocedure), chr(13), '');
  g := replace(f, '''gold'', p.gold_packs,', '''gold'', p.gold_packs, ''tatami'', case when private.tat_open(p.id) then (select jsonb_build_object(''belt'', private.tat_belt(coalesce(z.pts, 0), z.black_at is not null), ''ready'', private.tat_belt(coalesce(z.pts, 0), z.black_at is not null) - coalesce(z.got, 0)) from (select 1) o left join private.belts z on z.user_id = p.id) end,'); if g = f then raise exception 'state'; end if; execute g;
  f := replace(pg_get_functiondef('private.can_see_file(text)'::regprocedure), chr(13), '');
  g := replace(f, 'or (c.tier < 7 and exists (select 1 from public.fights g', 'or (c.tier < 7 and exists (select 1 from private.tatami g where (select auth.uid()) in (g.a, g.b) and (g.status = ''live'' or g.ended_at > now() - interval ''10 minutes'') and c.id = any (g.seen)))' || chr(10) || '        or (c.tier < 7 and exists (select 1 from public.fights g'); if g = f then raise exception 'file'; end if; execute g;
end $do$;
do $do$ declare r record; begin
  for r in select p.oid::regprocedure as f, n.nspname as s from pg_proc p join pg_namespace n on n.oid = p.pronamespace where p.proname like 'tat\_%' and n.nspname in ('public', 'private') loop
    execute 'revoke all on function ' || r.f || ' from public, anon, authenticated'; if r.s = 'public' then execute 'grant execute on function ' || r.f || ' to authenticated'; end if;
  end loop;
end $do$;
notify pgrst, 'reload schema';
