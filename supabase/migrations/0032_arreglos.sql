-- Arreglos de la V-1.1: autores, «Nuevo» por carta, tienda distinta para cada uno, tapetes, canciones del admin y combates en tiempo real
-- ── Quién propuso cada foto (reconstruido por la hora de envío y de publicación). Lo demás lo subió el administrador ──
do $$ declare x record; begin
  for x in select * from (values
    ('No1nfo', '{[80,80],[127,130],[132,149],[161,161],[168,168],[170,180],[183,195],[228,229],[252,256],[258,258],[260,263],[285,285],[299,299],[329,361],[363,394],[396,396],[401,403],[409,409],[442,447],[449,450],[490,490],[513,513],[515,523],[525,525]}'::int4multirange),
    ('Mery', '{[225,227],[248,248],[251,251],[404,404]}'), ('Kroghen', '{[157,158],[160,160],[162,167],[323,327]}'), ('Felices', '{[405,408],[410,411]}'), ('davidesp43', '{[441,441]}')) v(who, r) loop
    update public.cards c set author = p.id from public.profiles p where p.display_name = x.who and c.author is null and c.market_of is null and c.number <@ x.r;
  end loop;
  update public.cards c set author = (select id from public.profiles where role = 'admin' order by created_at limit 1) where author is null and market_of is null and tier < 8;
end $$;

-- ── «Nuevo»: amarillo hasta que abres esa carta; rojo, un día, para lo recién publicado ──
alter table public.owned_cards add column if not exists opened boolean not null default true;
alter table public.owned_cards alter column opened set default false;
create function public.see_card(p_card uuid) returns void language sql security definer set search_path to '' as $$ update public.owned_cards set opened = true where user_id = auth.uid() and card_id = p_card and not opened; $$;
create or replace function private.fresh_cards(uid uuid, k uuid) returns int language sql stable security definer set search_path to '' as $$
  select count(*)::int from public.cards c where c.collection_id = k and c.status = 'published' and c.market_of is null and c.tier < 7 and c.published_at > now() - interval '1 day'; $$;

-- ── Accesorios: entra el tapete. Se copia todo tal cual a tablas nuevas ──
alter table public.user_accessories rename to user_accessories_v1; alter table public.accessories rename to accessories_v1; alter table public.user_accessories_v1 set schema respaldo; alter table public.accessories_v1 set schema respaldo;
create table public.accessories (id uuid primary key default gen_random_uuid(), kind text not null check (kind in ('frame', 'back', 'title', 'fx', 'banner', 'cardframe', 'song', 'mat')), style text not null check (char_length(style) between 1 and 60), name text not null check (char_length(name) between 1 and 60),
  price int not null default 100 check (price between 60 and 1000), image_path text, active boolean not null default true, exclusive boolean not null default false, created_at timestamptz not null default now(), theme text);
insert into public.accessories (id, kind, style, name, price, image_path, active, exclusive, created_at, theme) select id, kind, style, name, price, image_path, active, exclusive, created_at, theme from respaldo.accessories_v1 where kind <> 'song';   -- las canciones de la casa se retiran
create table public.user_accessories (user_id uuid not null references public.profiles (id) on delete cascade, accessory_id uuid not null references public.accessories (id) on delete cascade, at timestamptz not null default now(), primary key (user_id, accessory_id));
insert into public.user_accessories select u.* from respaldo.user_accessories_v1 u join public.accessories a on a.id = u.accessory_id;
create index on public.user_accessories (accessory_id);
alter table public.accessories enable row level security; alter table public.user_accessories enable row level security; revoke all on public.accessories, public.user_accessories from anon, authenticated; grant select, insert, update on public.accessories to authenticated;
create policy "admin ve accesorios" on public.accessories for select to authenticated using ((select private.is_admin()));
create policy "admin crea accesorios" on public.accessories for insert to authenticated with check ((select private.is_admin()));
create policy "admin cambia accesorios" on public.accessories for update to authenticated using ((select private.is_admin())) with check ((select private.is_admin()));
update public.accessories a set name = v.n from (values ('oro', 'Cámara del tesoro'), ('neon', 'Ciudad de neón'), ('nigeria', 'Amanecer en Lagos'), ('galaxia', 'Viaje al infinito'), ('naipe', 'El rey de picas'), ('carbono', 'La gran ola'), ('aurora', 'Noche boreal')) v(s, n) where a.kind = 'back' and a.style = v.s;
insert into public.accessories (kind, style, name, price, created_at) values ('back', 'faro', 'El último faro', 60, '2026-12-01'), ('back', 'dragon', 'El dragón dormido', 200, '2026-12-01'),
  ('mat', 'casino', 'Timba clandestina', 60, '2026-12-01'), ('mat', 'sabana', 'Sabana al atardecer', 80, '2026-12-01'), ('mat', 'selva', 'Templo perdido', 100, '2026-12-01'), ('mat', 'oceano', 'Fondo marino', 120, '2026-12-01'),
  ('mat', 'neon', 'Azotea de neón', 140, '2026-12-01'), ('mat', 'lava', 'Boca del volcán', 160, '2026-12-01'), ('mat', 'galaxia', 'Fuera de órbita', 180, '2026-12-01'), ('mat', 'trono', 'Sala del trono', 200, '2026-12-01');
create function private.title_look(a public.accessories) returns text language sql immutable set search_path to '' as $$ select case when a.kind <> 'title' then null when a.theme is not null then a.theme when a.exclusive or a.price >= 180 then 't5' when a.price >= 120 then 't4' when a.price >= 100 then 't3' when a.price >= 80 then 't2' else 't1' end $$;
update public.profiles p set look = jsonb_set(p.look, '{title,c}', to_jsonb(private.title_look(a))) from public.accessories a where p.look ? 'title' and a.id = (p.look -> 'title' ->> 'id')::uuid;
create or replace function public.equip(p_kind text, p_id uuid) returns void language plpgsql security definer set search_path to '' as $$
declare a public.accessories;
begin
  if not private.is_member() then raise exception 'NO_MEMBER'; end if;
  if p_kind not in ('frame', 'back', 'title', 'fx', 'banner', 'cardframe', 'mat') then raise exception 'BAD_KIND'; end if;
  if p_id is null then update public.profiles set look = look - p_kind where id = auth.uid(); return; end if;
  select x.* into a from public.accessories x join public.user_accessories u on u.accessory_id = x.id and u.user_id = auth.uid() where x.id = p_id and x.kind = p_kind;
  if not found then raise exception 'NO_PRODUCT'; end if;
  update public.profiles set look = look || jsonb_build_object(p_kind, jsonb_strip_nulls(jsonb_build_object('id', a.id, 's', a.style, 'p', a.image_path, 'c', private.title_look(a)))) where id = auth.uid();
end $$;
create or replace function public.looks() returns json language sql stable security definer set search_path to '' as $$
  select coalesce(json_object_agg(display_name, look - 'back' - 'cardframe' - 'mat'), '{}') from public.profiles where look <> '{}' and private.is_member(); $$;
-- ── Canciones: solo las del administrador, enteras, y una de serie ──
alter table public.song_best rename to song_best_v1; alter table public.song_runs rename to song_runs_v1; alter table public.songs rename to songs_v1;
alter table public.song_best_v1 set schema respaldo; alter table public.song_runs_v1 set schema respaldo; alter table public.songs_v1 set schema respaldo;
create table public.songs (id uuid primary key default gen_random_uuid(), name text not null check (char_length(name) between 1 and 60), audio_path text not null, cover_path text, secs numeric not null check (secs between 10 and 900), bpm numeric not null default 120, charts jsonb not null, unlock text not null default 'shop' check (unlock in ('shop', 'prize')), active boolean not null default true, created_at timestamptz not null default now());
create table public.song_best (user_id uuid not null references public.profiles (id) on delete cascade, song_id uuid not null references public.songs (id) on delete cascade, diff text not null check (diff in ('e', 'n', 'h')), score int not null, combo int not null, at timestamptz not null default now(), primary key (user_id, song_id, diff));
create table public.song_runs (id uuid primary key default gen_random_uuid(), user_id uuid not null references public.profiles (id) on delete cascade, song_id uuid not null references public.songs (id) on delete cascade, diff text not null, score int, started_at timestamptz not null default now());
create index on public.song_best (song_id); create index on public.song_runs (user_id); create index on public.song_runs (song_id);
alter table public.songs enable row level security; alter table public.song_best enable row level security; alter table public.song_runs enable row level security; revoke all on public.songs, public.song_best, public.song_runs from anon, authenticated;
alter table public.settings add column if not exists default_song uuid references public.songs (id) on delete set null;
create function private.has_song(uid uuid, sid uuid) returns boolean language sql stable security definer set search_path to '' as $$
  select sid = (select default_song from public.settings) or exists (select 1 from public.user_accessories u join public.accessories a on a.id = u.accessory_id where u.user_id = uid and a.kind = 'song' and a.style = sid::text); $$;
create or replace function private.can_hear(p text) returns boolean language sql stable security definer set search_path to '' as $$
  select private.is_admin() or (private.is_member() and exists (select 1 from public.songs s where s.audio_path = p and s.active and private.has_song((select auth.uid()), s.id))); $$;
create or replace function public.songs_home() returns json language sql stable security definer set search_path to '' as $$
  select case when private.is_member() then coalesce(json_agg(json_build_object('id', s.id, 'name', s.name, 'cover', s.cover_path, 'secs', s.secs, 'bpm', s.bpm, 'unlock', s.unlock, 'base', s.id = (select default_song from public.settings), 'mine', coalesce(private.has_song(auth.uid(), s.id), false), 'notes', json_build_object('e', jsonb_array_length(s.charts -> 'e'), 'n', jsonb_array_length(s.charts -> 'n'), 'h', jsonb_array_length(s.charts -> 'h')),
    'best', (select coalesce(json_object_agg(b.diff, json_build_object('score', b.score, 'combo', b.combo)), '{}') from public.song_best b where b.song_id = s.id and b.user_id = auth.uid()),
    'top', (select coalesce(json_object_agg(x.diff, x.l), '{}') from (select b.diff, json_agg(json_build_object('who', p.display_name, 'me', p.id = auth.uid(), 'score', b.score) order by b.score desc, b.at) as l from public.song_best b join public.profiles p on p.id = b.user_id where b.song_id = s.id group by b.diff) x)) order by coalesce(private.has_song(auth.uid(), s.id), false) desc, s.created_at desc), '[]') end from public.songs s where s.active; $$;
create or replace function public.start_song(p_song uuid, p_diff text) returns json language plpgsql security definer set search_path to '' as $$
declare s public.songs; r uuid;
begin
  if not private.is_member() then raise exception 'NO_MEMBER'; end if;
  select * into s from public.songs where id = p_song and active; if not found or p_diff not in ('e', 'n', 'h') then raise exception 'NO_SONG'; end if;
  if not coalesce(private.has_song(auth.uid(), s.id), false) then raise exception 'SONG_LOCKED'; end if;
  insert into public.song_runs (user_id, song_id, diff) values (auth.uid(), s.id, p_diff) returning id into r;
  return json_build_object('run', r, 'audio', s.audio_path, 'start', 0, 'secs', s.secs, 'bpm', s.bpm, 'notes', s.charts -> p_diff);
end $$;
-- 100 por nota clavada, y el doble mientras dura el multiplicador: nunca más de 200 por nota
create or replace function public.finish_song(p_run uuid, p_score int, p_combo int) returns json language plpgsql security definer set search_path to '' as $$
declare uid uuid := auth.uid(); r public.song_runs; s public.songs; old int; g int := 0; place int; n int;
begin
  perform 1 from public.profiles where id = uid for update; if not found then raise exception 'NO_MEMBER'; end if;
  select * into r from public.song_runs where id = p_run and user_id = uid and score is null and started_at > now() - interval '40 minutes' for update; if not found then raise exception 'BAD_RUN'; end if;
  select * into s from public.songs where id = r.song_id; n := jsonb_array_length(s.charts -> r.diff);
  if p_score not between 0 and n * 200 or p_combo < 0 or p_combo > n or extract(epoch from now() - r.started_at) < s.secs * 0.9 then raise exception 'BAD_SCORE'; end if;
  update public.song_runs set score = p_score where id = r.id;
  select score into old from public.song_best where user_id = uid and song_id = s.id and diff = r.diff;
  if p_score > coalesce(old, 0) then insert into public.song_best as b (user_id, song_id, diff, score, combo) values (uid, s.id, r.diff, p_score, p_combo) on conflict (user_id, song_id, diff) do update set score = excluded.score, combo = excluded.combo, at = now(); end if;
  if p_score >= n * 15 then g := private.count_play(uid); update public.profiles set games_played = games_played + 1 where id = uid; end if;
  select 1 + count(*) into place from public.song_best where song_id = s.id and diff = r.diff and user_id <> uid and score > greatest(p_score, coalesce(old, 0));
  return json_build_object('bits', g, 'valid', p_score >= n * 15, 'bits_today', (select bits_today from public.profiles where id = uid), 'bits_day', (select bits_day from public.settings), 'record', p_score > coalesce(old, 0), 'best', greatest(p_score, coalesce(old, 0)), 'place', place);
end $$;
create or replace function public.admin_songs() returns json language plpgsql stable security definer set search_path to '' as $$
begin
  if not private.is_admin() then raise exception 'NO_ADMIN'; end if;
  return (select coalesce(json_agg(json_build_object('id', s.id, 'name', s.name, 'cover', s.cover_path, 'secs', s.secs, 'bpm', s.bpm, 'unlock', s.unlock, 'active', s.active, 'base', coalesce(s.id = (select default_song from public.settings), false), 'price', coalesce((select price from public.accessories a where a.kind = 'song' and a.style = s.id::text limit 1), 100), 'plays', (select count(*) from public.song_runs r where r.song_id = s.id and r.score is not null)) order by s.created_at desc), '[]') from public.songs s);
end $$;
create or replace function public.save_song(p_song jsonb) returns uuid language plpgsql security definer set search_path to '' as $$
declare sid uuid := (p_song ->> 'id')::uuid; u text := p_song ->> 'unlock'; pr int := coalesce((p_song ->> 'price')::int, 100);
begin
  if not private.is_admin() then raise exception 'NO_ADMIN'; end if;
  if sid is null then
    insert into public.songs (name, audio_path, cover_path, secs, bpm, charts, unlock) values (p_song ->> 'name', p_song ->> 'audio', p_song ->> 'cover', (p_song ->> 'secs')::numeric, (p_song ->> 'bpm')::numeric, p_song -> 'charts', u) returning id into sid;
  else
    update public.songs set name = p_song ->> 'name', unlock = u, active = (p_song ->> 'active')::boolean, cover_path = coalesce(p_song ->> 'cover', cover_path) where id = sid; if not found then raise exception 'NO_SONG'; end if;
  end if;
  if coalesce((p_song ->> 'base')::boolean, false) or not exists (select 1 from public.settings where default_song is not null) then update public.settings set default_song = sid where id; end if;
  update public.accessories a set name = s.name, price = pr, active = s.active, exclusive = u = 'prize', image_path = s.cover_path from public.songs s where s.id = sid and a.kind = 'song' and a.style = sid::text;
  if not found then insert into public.accessories (kind, style, name, price, exclusive, image_path) select 'song', sid::text, name, pr, u = 'prize', cover_path from public.songs where id = sid; end if;
  return sid;
end $$;

-- Escaparate propio de cada persona: uno de cada tipo, dos títulos y dos canciones. Siempre hay algo a 60
create function private.shop_for(uid uuid) returns table (id uuid) language sql stable security definer set search_path to '' as $$
  with t as (select (private.today() - date '2026-12-28') / acc_days as n, date '2026-12-28' + ((private.today() - date '2026-12-28') / acc_days) * acc_days as since from public.settings),
  a as (select x.id, x.kind, x.price, md5(x.id::text || t.n || uid::text) as h, row_number() over (partition by x.kind order by md5(x.id::text || t.n || uid::text)) as r
    from public.accessories x, t where x.active and not x.exclusive and (x.kind = 'song' or (x.created_at at time zone 'Europe/Madrid')::date < t.since) and (x.kind <> 'song' or x.style <> coalesce((select default_song::text from public.settings), ''))),
  s as (select a.id, a.price from a where r = 1 or (kind in ('title', 'song') and r = 2))
  select s.id from s union (select a.id from a where a.price = 60 and not exists (select 1 from s where s.price = 60) order by a.h limit 1); $$;

-- ── Combates en tiempo real, con mazos de 5 (2 altas como mucho) ──
create or replace function private.deck_ok(uid uuid, ids uuid[]) returns boolean language sql stable security definer set search_path to '' as $$
  select cardinality(ids) = 5 and (select count(*) = 5 and count(*) filter (where private.is_high(c)) <= 2 and count(*) filter (where c.tier = 9) <= 1 from public.cards c join public.owned_cards o on o.card_id = c.id and o.user_id = uid where c.id = any (ids) and c.status = 'published' and c.tier <> 8); $$;
create or replace function private.auto_deck(uid uuid) returns uuid[] language sql stable security definer set search_path to '' as $$
  with own as (select c.*, private.is_high(c) as high from public.cards c join public.owned_cards o on o.card_id = c.id and o.user_id = uid where c.status = 'published' and c.tier <> 8),
  hi as (select id from own where high and (tier <> 9 or id = (select id from own where tier = 9 limit 1)) order by tier desc, number limit 2),
  lo as (select id from own where not high order by tier desc, md5(id::text || uid::text) limit 5 - (select count(*) from hi))
  select coalesce(array_agg(id), '{}') from (select id from hi union all select id from lo) x; $$;
alter table public.profiles add column if not exists last_seen timestamptz;
create table public.duels (id uuid primary key default gen_random_uuid(), a uuid not null references public.profiles (id) on delete cascade, b uuid references public.profiles (id) on delete cascade, level int not null default 0, day date not null default private.today(),
  status text not null default 'asked' check (status in ('asked', 'live', 'done', 'declined', 'cancelled')), state jsonb not null default '{}', seen uuid[] not null default '{}', ver int not null default 0, deadline timestamptz, winner text check (winner in ('a', 'b', 'x')), points jsonb not null default '{}', created_at timestamptz not null default now(), ended_at timestamptz);
create index on public.duels (a, status); create index on public.duels (b, status);
alter table public.duels enable row level security; revoke all on public.duels from anon, authenticated;

create function private.duel_side(ids uuid[]) returns jsonb language sql stable security definer set search_path to '' as $$ select jsonb_build_object('cards', private.fighters(ids), 'on', -1, 'act', null, 'shout', true, 'miss', 0) $$;
create function private.duel_needs(s jsonb, k text) returns boolean language sql immutable set search_path to '' as $$ select (s -> k ->> 'on')::int < 0 or (s -> k -> 'cards' -> (s -> k ->> 'on')::int ->> 'hp')::int <= 0 $$;
create function private.duel_alive(s jsonb, k text) returns int language sql immutable set search_path to '' as $$ select count(*)::int from jsonb_array_elements(s -> k -> 'cards') e where (e ->> 'hp')::int > 0 $$;
-- El bot elige: a veces lo mejor, a veces lo que sea, según el nivel
create function private.duel_bot_act(s jsonb, lvl int) returns jsonb language plpgsql volatile set search_path to '' as $$
declare smart numeric := (array[0.15, 0.5, 0.75])[lvl]; foe jsonb; mine jsonb; best int; edge int;
begin
  if (s -> 'a' ->> 'on')::int >= 0 then foe := s -> 'a' -> 'cards' -> (s -> 'a' ->> 'on')::int; end if;
  select o - 1 into best from jsonb_array_elements(s -> 'b' -> 'cards') with ordinality t(e, o) where (e ->> 'hp')::int > 0
    order by case when foe is not null and random() < smart then case ((foe ->> 'type')::int - (e ->> 'type')::int + 3) % 3 when 1 then 0 when 0 then 1 else 2 end else 1 end, random() limit 1;
  if private.duel_needs(s, 'b') then return jsonb_build_object('k', 'pick', 'c', best); end if;
  mine := s -> 'b' -> 'cards' -> (s -> 'b' ->> 'on')::int; edge := ((mine ->> 'type')::int - (foe ->> 'type')::int + 3) % 3;
  if edge = 1 and best <> (s -> 'b' ->> 'on')::int and random() < smart * 0.35 then return jsonb_build_object('k', 'swap', 'c', best); end if;
  if (s -> 'b' ->> 'shout')::boolean and random() < smart * (case when edge = 2 then 0.5 else 0.15 end) then return '{"k": "shout"}'; end if;
  return '{"k": "hit"}';
end $$;
create function private.duel_end(d public.duels, w text) returns public.duels language plpgsql security definer set search_path to '' as $$
declare k text; uid uuid; pts int; pa int := 0; pb int := 0; wk date := private.week_of(private.today()); ok boolean; turns int := coalesce((d.state ->> 'turn')::int, 0); bits jsonb := '{}';
begin
  d.status := 'done'; d.winner := w; d.ended_at := now(); d.ver := d.ver + 1; d.deadline := null;
  foreach k in array array['a', 'b'] loop
    uid := case k when 'a' then d.a else d.b end; continue when uid is null; pts := 0;
    if d.b is not null and turns >= 3 and w <> 'x' then   -- puntúan 2 al día contra la misma persona y los que diga el ajuste en total
      ok := (select count(*) from public.duels x where x.status = 'done' and x.day = d.day and x.b is not null and x.id <> d.id and uid in (x.a, x.b) and coalesce((x.points ->> (case when x.a = uid then 'a' else 'b' end))::int, 0) > 0) < (select fight_limit from public.settings)
        and (select count(*) from public.duels x where x.status = 'done' and x.day = d.day and x.id <> d.id and ((x.a = d.a and x.b = d.b) or (x.a = d.b and x.b = d.a)) and x.points <> '{}') < 2;
      if ok then pts := case when w = 'x' then 2 when w = k then 3 else 1 end; end if;
      insert into public.fight_weeks as f (week, user_id, points, wins, losses, all_wins) values (wk, uid, pts, (w = k)::int, (w <> k and w <> 'x')::int, (w = k)::int) on conflict (week, user_id) do update set points = f.points + pts, wins = f.wins + (w = k)::int, losses = f.losses + (w <> k and w <> 'x')::int, all_wins = f.all_wins + (w = k)::int, at = now();
    elsif d.b is null and w = k then insert into public.fight_weeks as f (week, user_id, all_wins) values (wk, uid, 1) on conflict (week, user_id) do update set all_wins = f.all_wins + 1; end if;
    if k = 'a' then pa := pts; else pb := pts; end if;
    if turns >= 3 and coalesce(d.state ->> 'quit', '') not in (k, 'x') then bits := bits || jsonb_build_object(k, private.count_play(uid)); end if;
  end loop;
  if pa + pb > 0 then d.points := jsonb_build_object('a', pa, 'b', pb); end if; d.state := d.state || jsonb_build_object('bits', bits);
  return d;
end $$;
-- Avanza el combate si los dos han elegido, o si se ha acabado el tiempo
create function private.duel_step(d public.duels) returns public.duels language plpgsql security definer set search_path to '' as $$
declare s jsonb := d.state; k text; o text; need boolean; picks boolean; late boolean; act jsonb; ca jsonb; cb jsonb; ia int; ib int; da int := 0; db int := 0; lg jsonb; al int; bl int; rounds int := 0;
begin
  loop
    exit when d.status <> 'live' or rounds > 3; rounds := rounds + 1;
    picks := private.duel_needs(s, 'a') or private.duel_needs(s, 'b'); late := d.deadline is not null and now() > d.deadline;
    foreach k in array array['a', 'b'] loop
      need := case when picks then private.duel_needs(s, k) else true end;
      if need and jsonb_typeof(s -> k -> 'act') is distinct from 'object' then
        if k = 'b' and d.b is null then s := jsonb_set(s, '{b,act}', private.duel_bot_act(s, d.level));
        elsif late then
          select jsonb_build_object('k', case when picks then 'pick' else 'hit' end, 'c', (select x.o - 1 from jsonb_array_elements(s -> k -> 'cards') with ordinality x(e, o) where (e ->> 'hp')::int > 0 order by x.o limit 1), 'late', true) into act;
          s := jsonb_set(jsonb_set(s, array[k, 'act'], act), array[k, 'miss'], to_jsonb((s -> k ->> 'miss')::int + 1));
        else d.state := s; return d; end if;
      end if;
    end loop;
    if (s -> 'a' ->> 'miss')::int >= 3 and (s -> 'b' ->> 'miss')::int >= 3 then d.state := s || '{"quit": "x"}'; return private.duel_end(d, 'x'); end if;
    if (s -> 'a' ->> 'miss')::int >= 3 or (s -> 'b' ->> 'miss')::int >= 3 then d.state := s || jsonb_build_object('quit', case when (s -> 'a' ->> 'miss')::int >= 3 then 'a' else 'b' end); return private.duel_end(d, case when (s -> 'a' ->> 'miss')::int >= 3 then 'b' else 'a' end); end if;
    lg := jsonb_build_object('n', coalesce((s -> 'logs' -> -1 ->> 'n')::int, 0) + 1, 'kind', case when picks then 'pick' else 'round' end);
    foreach k in array array['a', 'b'] loop
      act := s -> k -> 'act';
      if jsonb_typeof(act) = 'object' then
        if act ->> 'k' in ('pick', 'swap') then s := jsonb_set(s, array[k, 'on'], act -> 'c'); d.seen := array_append(d.seen, (s -> k -> 'cards' -> (act ->> 'c')::int ->> 'id')::uuid); end if;
        if act ->> 'k' = 'shout' then s := jsonb_set(s, array[k, 'shout'], 'false'); end if;
      end if;
      lg := lg || jsonb_build_object(k, jsonb_build_object('k', act -> 'k', 'on', s -> k -> 'on', 'hp', case when (s -> k ->> 'on')::int >= 0 then s -> k -> 'cards' -> (s -> k ->> 'on')::int -> 'hp' end));
    end loop;
    if not picks then
      ia := (s -> 'a' ->> 'on')::int; ib := (s -> 'b' ->> 'on')::int; ca := s -> 'a' -> 'cards' -> ia; cb := s -> 'b' -> 'cards' -> ib;
      if s -> 'a' -> 'act' ->> 'k' in ('hit', 'shout') then da := private.blow(ca, cb, s -> 'a' -> 'act' ->> 'k' = 'shout'); end if;
      if s -> 'b' -> 'act' ->> 'k' in ('hit', 'shout') then db := private.blow(cb, ca, s -> 'b' -> 'act' ->> 'k' = 'shout'); end if;
      s := jsonb_set(jsonb_set(s, array['a', 'cards', ia::text, 'hp'], to_jsonb(greatest(0, (ca ->> 'hp')::int - db))), array['b', 'cards', ib::text, 'hp'], to_jsonb(greatest(0, (cb ->> 'hp')::int - da)));
      lg := lg || jsonb_build_object('a', (lg -> 'a') || jsonb_build_object('dmg', da, 'hp', greatest(0, (ca ->> 'hp')::int - db), 'good', ((cb ->> 'type')::int - (ca ->> 'type')::int + 3) % 3 = 1, 'ko', (cb ->> 'hp')::int <= da), 'b', (lg -> 'b') || jsonb_build_object('dmg', db, 'hp', greatest(0, (cb ->> 'hp')::int - da), 'good', ((ca ->> 'type')::int - (cb ->> 'type')::int + 3) % 3 = 1, 'ko', (ca ->> 'hp')::int <= db));
      s := s || jsonb_build_object('turn', coalesce((s ->> 'turn')::int, 0) + 1);
    end if;
    s := jsonb_set(jsonb_set(s, '{a,act}', 'null'), '{b,act}', 'null') || jsonb_build_object('logs', (select jsonb_agg(z.v order by z.i) from (select t.v, t.i from jsonb_array_elements(coalesce(s -> 'logs', '[]') || lg) with ordinality t(v, i) order by t.i desc limit 4) z)); d.ver := d.ver + 1; d.state := s;
    al := private.duel_alive(s, 'a'); bl := private.duel_alive(s, 'b');
    if al = 0 or bl = 0 then return private.duel_end(d, case when al = 0 and bl = 0 then case when da > db or (da = db and random() < 0.5) then 'a' else 'b' end when bl = 0 then 'a' else 'b' end); end if;   -- si caen las dos a la vez, gana el golpe más fuerte
    d.deadline := case when d.b is null then null else now() + interval '25 seconds' end;
    -- Con un bot, si solo le toca a él, sigue sin esperar
    exit when d.b is not null or private.duel_needs(s, 'a') or not private.duel_needs(s, 'b');
  end loop;
  return d;
end $$;
create function private.duel_save(d public.duels) returns void language sql security definer set search_path to '' as $$
  update public.duels set status = d.status, state = d.state, seen = d.seen, ver = d.ver, deadline = d.deadline, winner = d.winner, points = d.points, ended_at = d.ended_at where id = d.id; $$;
-- Lo que ve cada uno: del rival, sus cartas ya enseñadas; el resto, solo el dorso
create function private.duel_view(d public.duels, uid uuid) returns jsonb language sql stable security definer set search_path to '' as $$
  with v as (select case when d.a = uid then 'a' else 'b' end as me, case when d.a = uid then 'b' else 'a' end as ri, case when d.a = uid then d.b else d.a end as rid)
  select jsonb_build_object('id', d.id, 'status', d.status, 'ver', d.ver, 'level', d.level, 'rival', coalesce((select display_name from public.profiles where id = v.rid), (array['Bot novato', 'Bot veterano', 'Bot jefazo'])[d.level]), 'look', coalesce((select jsonb_build_object('back', look -> 'back', 'mat', look -> 'mat') from public.profiles where id = v.rid), '{}'),
    'left', case when d.deadline is null then null else greatest(0, extract(epoch from d.deadline - now()))::int end, 'won', case when d.status <> 'done' then null when d.winner = 'x' then 'x' when d.winner = v.me then 'yes' else 'no' end, 'quit', case when d.state ? 'quit' then d.state ->> 'quit' = v.me end, 'points', coalesce((d.points ->> v.me)::int, 0), 'bits', coalesce((d.state -> 'bits' ->> v.me)::int, 0), 'turn', coalesce((d.state ->> 'turn')::int, 0),
    'logs', (select coalesce(jsonb_agg(jsonb_strip_nulls(jsonb_build_object('n', e -> 'n', 'kind', e -> 'kind', 'me', e -> v.me, 'ri', e -> v.ri)) order by (e ->> 'n')::int), '[]') from jsonb_array_elements(coalesce(d.state -> 'logs', '[]')) e),
    'on', d.state -> v.me -> 'on', 'ron', d.state -> v.ri -> 'on', 'shout', d.state -> v.me -> 'shout', 'rshout', d.state -> v.ri -> 'shout', 'acted', jsonb_typeof(d.state -> v.me -> 'act') = 'object', 'racted', jsonb_typeof(d.state -> v.ri -> 'act') = 'object',
    'need', private.duel_needs(d.state, v.me), 'rneed', private.duel_needs(d.state, v.ri),
    'me', (select jsonb_agg(x || (private.card_json(c, uid) - 'at' - 'times') order by o) from jsonb_array_elements(d.state -> v.me -> 'cards') with ordinality t(x, o) join public.cards c on c.id = (x ->> 'id')::uuid),
    'ri', (select jsonb_agg(case when c.id = any (d.seen) then (x || (private.card_json(c, uid) - 'at' - 'times') || case when c.tier < 7 then jsonb_build_object('photo_path', split_part(c.photo_path, '#', 1), 'thumb_path', split_part(c.thumb_path, '#', 1), 'show', true) else '{"show": true}'::jsonb end) else jsonb_build_object('hidden', true, 'hp', 1) end order by o) from jsonb_array_elements(d.state -> v.ri -> 'cards') with ordinality t(x, o) join public.cards c on c.id = (x ->> 'id')::uuid)) from v; $$;
-- Cierra los que se han quedado colgados
create function private.duel_tidy(uid uuid) returns void language plpgsql security definer set search_path to '' as $$
declare d public.duels;
begin
  update public.duels set status = 'cancelled', ended_at = now() where status = 'asked' and uid in (a, b) and created_at < now() - interval '3 minutes';
  for d in select * from public.duels where status = 'live' and uid in (a, b) and (deadline < now() - interval '3 minutes' or (b is null and created_at < now() - interval '1 hour')) for update loop
    d.status := 'cancelled'; d.ended_at := now(); d.ver := d.ver + 1; perform private.duel_save(d);
  end loop;
end $$;
create function public.duel_home() returns json language plpgsql security definer set search_path to '' as $$
declare p public.profiles;
begin
  update public.profiles set last_seen = now() where id = auth.uid() returning * into p; if not found then raise exception 'NO_MEMBER'; end if; perform private.duel_tidy(p.id);
  return json_build_object('deck', private.deck_of(p.id), 'own', private.deck_ok(p.id, p.deck), 'ready', private.deck_ok(p.id, private.deck_of(p.id)), 'limit', (select fight_limit from public.settings),
    'live', (select id from public.duels where status = 'live' and p.id in (a, b) order by created_at desc limit 1), 'asked', (select id from public.duels where status = 'asked' and a = p.id order by created_at desc limit 1),
    'people', (select coalesce(json_agg(json_build_object('id', q.id, 'who', q.display_name, 'on', coalesce(q.last_seen > now() - interval '45 seconds', false), 'busy', exists (select 1 from public.duels d where d.status = 'live' and q.id in (d.a, d.b))) order by coalesce(q.last_seen > now() - interval '45 seconds', false) desc, q.display_name), '[]') from public.profiles q where q.id <> p.id and private.deck_ok(q.id, private.deck_of(q.id))),
    'rank', (select coalesce(json_agg(json_build_object('who', q.display_name, 'me', q.id = p.id, 'points', w.points, 'wins', w.wins, 'losses', w.losses) order by w.points desc, w.wins desc, w.at), '[]') from public.fight_weeks w join public.profiles q on q.id = w.user_id where w.week = private.week_of(private.today()) and w.points > 0),
    'end', ((private.week_of(private.today()) + 7)::timestamp at time zone 'Europe/Madrid'),
    'last', (select coalesce(json_agg(x), '[]') from (select case when d.a = p.id then y.display_name else z.display_name end as who, case when d.winner = 'x' then 'x' when (d.winner = 'a') = (d.a = p.id) then 'yes' else 'no' end as won from public.duels d join public.profiles z on z.id = d.a join public.profiles y on y.id = d.b where p.id in (d.a, d.b) and d.status = 'done' order by d.ended_at desc limit 6) x));
end $$;
-- Latido de la app: dice que estoy y si me esperan para pelear
create function public.duel_ping() returns json language plpgsql security definer set search_path to '' as $$
begin
  update public.profiles set last_seen = now() where id = auth.uid(); if not found then raise exception 'NO_MEMBER'; end if;
  return json_build_object('ask', (select json_build_object('id', d.id, 'who', p.display_name, 'left', extract(epoch from d.created_at + interval '3 minutes' - now())::int) from public.duels d join public.profiles p on p.id = d.a where d.b = auth.uid() and d.status = 'asked' and d.created_at > now() - interval '3 minutes' order by d.created_at desc limit 1),
    'live', (select d.id from public.duels d where d.status = 'live' and d.b is not null and auth.uid() in (d.a, d.b) and d.deadline > now() - interval '20 seconds' order by d.created_at desc limit 1));
end $$;
create function public.duel_ask(p_rival uuid) returns uuid language plpgsql security definer set search_path to '' as $$
declare uid uuid := auth.uid(); i uuid;
begin
  perform 1 from public.profiles where id = uid for update; if not found then raise exception 'NO_MEMBER'; end if; perform private.duel_tidy(uid); perform private.duel_tidy(p_rival);
  if p_rival = uid or not exists (select 1 from public.profiles where id = p_rival) then raise exception 'NO_USER'; end if;
  if not private.deck_ok(uid, private.deck_of(uid)) then raise exception 'FEW_CARDS'; end if; if not private.deck_ok(p_rival, private.deck_of(p_rival)) then raise exception 'NO_USER'; end if;
  if exists (select 1 from public.duels where status = 'live' and b is not null and uid in (a, b)) then raise exception 'DUEL_BUSY'; end if;
  if exists (select 1 from public.duels where status = 'live' and b is not null and p_rival in (a, b)) then raise exception 'RIVAL_BUSY'; end if;
  update public.duels set status = 'cancelled', ended_at = now() where a = uid and (status = 'asked' or (status = 'live' and b is null));
  insert into public.duels (a, b) values (uid, p_rival) returning id into i;
  perform private.push(array[p_rival], '¡' || (select display_name from public.profiles where id = uid) || ' te reta a un combate!', 'Tienes 3 minutos para aceptar.', '#/combates');
  return i;
end $$;
create function private.duel_open(d public.duels) returns public.duels language plpgsql security definer set search_path to '' as $$
declare theirs uuid[]; n int;
begin
  if d.b is not null then theirs := private.deck_of(d.b);
  else n := d.level - 1;
    select array_agg(id) into theirs from ((select c.id from public.cards c join public.owned_cards o on o.card_id = c.id and o.user_id = d.a where c.status = 'published' and private.is_high(c) and c.tier < 8 order by random() limit n)
      union all (select c.id from public.cards c left join public.owned_cards o on o.card_id = c.id and o.user_id = d.a where c.status = 'published' and not private.is_high(c) and c.tier < 4 order by (o.card_id is null), case d.level when 3 then -c.tier when 2 then -c.tier + random() * 2.5 else 0 end, random() limit 5)) x; theirs := theirs[1:5];
  end if;
  d.status := 'live'; d.ver := 1; d.seen := '{}'; d.deadline := case when d.b is null then null else now() + interval '40 seconds' end;
  d.state := jsonb_build_object('a', private.duel_side(private.deck_of(d.a)), 'b', private.duel_side(theirs), 'turn', 0); return d;
end $$;
create function public.duel_answer(p_id uuid, p_ok boolean) returns jsonb language plpgsql security definer set search_path to '' as $$
declare d public.duels; uid uuid := auth.uid();
begin
  select * into d from public.duels where id = p_id and b = uid and status = 'asked' and created_at > now() - interval '3 minutes' for update; if not found then raise exception 'NO_DUEL'; end if;
  if not p_ok then update public.duels set status = 'declined', ended_at = now() where id = d.id; return null; end if;
  if exists (select 1 from public.duels where status = 'live' and b is not null and id <> d.id and (a in (d.a, d.b) or b in (d.a, d.b))) then raise exception 'RIVAL_BUSY'; end if;
  update public.duels set status = 'cancelled', ended_at = now() where status in ('asked', 'live') and id <> d.id and (a = uid and (status = 'asked' or b is null));
  if not private.deck_ok(uid, private.deck_of(uid)) then raise exception 'FEW_CARDS'; end if;
  d := private.duel_open(d); perform private.duel_save(d); return private.duel_view(d, uid);
end $$;
create function public.duel_cancel(p_id uuid) returns void language sql security definer set search_path to '' as $$ update public.duels set status = 'cancelled', ended_at = now() where id = p_id and a = auth.uid() and status = 'asked'; $$;
create function public.duel_bot(p_level int) returns jsonb language plpgsql security definer set search_path to '' as $$
declare d public.duels; uid uuid := auth.uid();
begin
  perform 1 from public.profiles where id = uid for update; if not found then raise exception 'NO_MEMBER'; end if;
  if p_level not between 1 and 3 then raise exception 'NO_USER'; end if; if not private.deck_ok(uid, private.deck_of(uid)) then raise exception 'FEW_CARDS'; end if; perform private.duel_tidy(uid);
  if exists (select 1 from public.duels where status = 'live' and b is not null and uid in (a, b)) then raise exception 'DUEL_BUSY'; end if;
  update public.duels set status = 'cancelled', ended_at = now() where a = uid and (status = 'asked' or (status = 'live' and b is null));
  insert into public.duels (a, level) values (uid, p_level) returning * into d; d := private.duel_open(d); perform private.duel_save(d); return private.duel_view(d, uid);
end $$;
create function public.duel_state(p_id uuid, p_ver int) returns jsonb language plpgsql security definer set search_path to '' as $$
declare d public.duels; uid uuid := auth.uid();
begin
  select * into d from public.duels where id = p_id and uid in (a, b); if not found then raise exception 'NO_DUEL'; end if;
  update public.profiles set last_seen = now() where id = uid and (last_seen is null or last_seen < now() - interval '15 seconds');
  if d.status = 'asked' and d.created_at < now() - interval '3 minutes' then update public.duels set status = 'cancelled', ended_at = now() where id = d.id and status = 'asked'; return '{"status": "cancelled"}'; end if;
  if d.status in ('asked', 'declined', 'cancelled') then return jsonb_build_object('status', d.status); end if;
  if d.status = 'live' and d.deadline < now() then select * into d from public.duels where id = p_id for update; if d.status = 'live' and d.deadline < now() then d := private.duel_step(d); perform private.duel_save(d); end if; end if;
  if d.ver = p_ver then return jsonb_build_object('same', true, 'left', case when d.deadline is null then null else greatest(0, extract(epoch from d.deadline - now()))::int end, 'racted', jsonb_typeof(d.state -> (case when d.a = uid then 'b' else 'a' end) -> 'act') = 'object'); end if;
  return private.duel_view(d, uid);
end $$;
create function public.duel_act(p_id uuid, p_ver int, p_kind text, p_card int) returns jsonb language plpgsql security definer set search_path to '' as $$
declare d public.duels; uid uuid := auth.uid(); k text; s jsonb; need boolean;
begin
  select * into d from public.duels where id = p_id and uid in (a, b) and status = 'live' for update; if not found then raise exception 'NO_DUEL'; end if;
  if d.ver <> p_ver then return private.duel_view(d, uid); end if;
  k := case when d.a = uid then 'a' else 'b' end; s := d.state; need := private.duel_needs(s, k);
  if jsonb_typeof(s -> k -> 'act') = 'object' then return private.duel_view(d, uid); end if;
  if need <> (p_kind = 'pick') or p_kind not in ('pick', 'swap', 'hit', 'shout') or (not need and private.duel_needs(s, case k when 'a' then 'b' else 'a' end)) then raise exception 'BAD_MOVE'; end if;
  if p_kind in ('pick', 'swap') and (p_card is null or p_card not between 0 and 4 or p_card = (s -> k ->> 'on')::int or coalesce((s -> k -> 'cards' -> p_card ->> 'hp')::int, 0) <= 0) then raise exception 'BAD_MOVE'; end if;
  if p_kind = 'shout' and not (s -> k ->> 'shout')::boolean then raise exception 'BAD_MOVE'; end if;
  d.state := jsonb_set(jsonb_set(s, array[k, 'act'], jsonb_build_object('k', p_kind, 'c', p_card)), array[k, 'miss'], '0');
  d := private.duel_step(d); perform private.duel_save(d); return private.duel_view(d, uid);
end $$;
create function public.duel_quit(p_id uuid) returns void language plpgsql security definer set search_path to '' as $$
declare d public.duels; uid uuid := auth.uid();
begin
  select * into d from public.duels where id = p_id and uid in (a, b) and status = 'live' for update; if not found then return; end if;
  d.state := d.state || jsonb_build_object('quit', case when d.a = uid then 'a' else 'b' end); d := private.duel_end(d, case when d.a = uid then 'b' else 'a' end); perform private.duel_save(d);
end $$;

-- Comprar una caja la abre entera: los cinco sobres de golpe. El gratis no se toca
create function public.open_box(p_kind text) returns json language plpgsql security definer set search_path to '' as $$
declare uid uuid := auth.uid(); got json; was timestamptz; ids uuid[] := '{}'; r json; packs jsonb := '[]'; done jsonb := '[]';
begin
  select free_at into was from public.profiles where id = uid for update; if not found then raise exception 'NO_MEMBER'; end if;
  got := public.buy_box(p_kind);
  if p_kind = 'general' then ids := array[null, null, null, null, null]::uuid[]; else select array_agg((e ->> 'id')::uuid) into ids from json_array_elements(got) e, generate_series(1, (e ->> 'n')::int); end if;
  update public.profiles set free_at = now() + interval '1 day' where id = uid;
  for i in 1..5 loop r := public.open_pack(ids[i]); packs := packs || jsonb_build_object('id', ids[i], 'cards', r -> 'cards'); if json_typeof(r -> 'completed') = 'array' then done := done || (r -> 'completed')::jsonb; end if; end loop;
  update public.profiles set free_at = was where id = uid;
  return json_build_object('packs', packs, 'completed', done);
end $$;
do $$ declare p record; d text; f text; begin
  for p in select * from (values
    (1, 'private.card_json(public.cards,uuid)', '''at'', o.first_at,', '''at'', o.first_at, ''fresh'', o.card_id is not null and not o.opened, ''recent'', c.market_of is null and coalesce(c.published_at > now() - interval ''1 day'', false),'),
    (2, 'public.shop()', 'private.shop_now() x', 'private.shop_for(p.id) x'),
    (3, 'public.shop()', '''image'', a.image_path,', '''image'', a.image_path, ''c'', private.title_look(a),'),
    (4, 'public.buy_accessory(uuid)', 'private.shop_now() x', 'private.shop_for(p.id) x'),
    (5, 'public.wardrobe()', '''image'', a.image_path', '''image'', a.image_path, ''c'', private.title_look(a)'),
    (6, 'private.can_see_file(text)', 'or (c.tier < 7 and exists (select 1 from public.fights g', 'or (c.tier < 7 and exists (select 1 from public.duels g where (select auth.uid()) in (g.a, g.b) and (g.status = ''live'' or g.ended_at > now() - interval ''10 minutes'') and c.id = any (g.seen)))' || chr(10) || '        or (c.tier < 7 and exists (select 1 from public.fights g'),
    (7, 'private.state_more(uuid)', '''theme'', s.theme,', '''theme'', s.theme, ''new_cards'', (select count(*) from public.owned_cards o join public.cards c on c.id = o.card_id and c.status = ''published'' where o.user_id = p.id and not o.opened and c.tier <> 8),'),
    (8, 'private.rewards_view(jsonb)', '''image'', a.image_path)', '''image'', a.image_path, ''c'', private.title_look(a))')
  ) v(i, sig, a, b) order by i loop
    d := replace(pg_get_functiondef(p.sig::regprocedure), chr(13), ''); f := replace(d, p.a, p.b);
    if f = d then raise exception 'sin cambios: % %', p.i, p.sig; end if; execute f;
  end loop; end $$;
revoke all on function public.see_card(uuid), private.title_look(public.accessories), private.shop_for(uuid), private.has_song(uuid, uuid), private.duel_side(uuid[]), private.duel_needs(jsonb, text), private.duel_alive(jsonb, text), private.duel_bot_act(jsonb, int), private.duel_end(public.duels, text), private.duel_step(public.duels), private.duel_save(public.duels), private.duel_view(public.duels, uuid), private.duel_tidy(uuid), private.duel_open(public.duels),
  public.open_box(text), public.duel_home(), public.duel_ping(), public.duel_ask(uuid), public.duel_answer(uuid, boolean), public.duel_cancel(uuid), public.duel_bot(int), public.duel_state(uuid, int), public.duel_act(uuid, int, text, int), public.duel_quit(uuid) from public, anon, authenticated;
grant execute on function public.see_card(uuid), public.open_box(text), public.duel_home(), public.duel_ping(), public.duel_ask(uuid), public.duel_answer(uuid, boolean), public.duel_cancel(uuid), public.duel_bot(int), public.duel_state(uuid, int), public.duel_act(uuid, int, text, int), public.duel_quit(uuid) to authenticated;
