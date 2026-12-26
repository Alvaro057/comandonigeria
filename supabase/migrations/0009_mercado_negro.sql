-- Mercado Negro, 3 juegos al día, polvo por partida, fotos de perfil, propuestas de varias fotos
-- y de colecciones, y tablón de novedades.

-- ───────────── Mercado Negro ─────────────
-- Cada carta publicada tiene una gemela en negativo. No se sortea aparte: al salir una carta,
-- hay un 2,5 % de que venga su gemela. Comparte los archivos de la original (sufijo #n en la ruta).
alter table public.cards add column market_of uuid references public.cards (id) on delete cascade;
create unique index cards_market_of_key on public.cards (market_of);

create function private.sync_market() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  update public.cards set collection_id = new.collection_id, tier = new.tier, name = new.name, status = new.status,
    photo_path = new.photo_path || '#n', thumb_path = new.thumb_path || '#n' where market_of = new.id;
  if not found and new.status = 'published' then
    insert into public.cards (number, collection_id, tier, name, photo_path, thumb_path, status, market_of)
      overriding system value values (new.number + 100000, new.collection_id, new.tier, new.name, new.photo_path || '#n', new.thumb_path || '#n', new.status, new.id);
  end if;
  return new;
end $$;
create trigger gemela after insert or update of collection_id, tier, name, status, photo_path, thumb_path on public.cards
  for each row when (new.market_of is null) execute function private.sync_market();
insert into public.cards (number, collection_id, tier, name, photo_path, thumb_path, status, market_of)
  overriding system value
  select number + 100000, collection_id, tier, name, photo_path || '#n', thumb_path || '#n', status, id
  from public.cards where status = 'published' and market_of is null;

create or replace function private.card_json(c public.cards, viewer uuid) returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object('id', c.id, 'number', case when c.market_of is null then c.number else c.number - 100000 end, 'collection_id', c.collection_id,
      'tier', c.tier, 'effect', case when c.market_of is null then c.effect else 'negro' end, 'market', c.market_of is not null, 'name', c.name, 'owned', o.card_id is not null,
      'copies', coalesce(o.copies, 0), 'times', coalesce(o.times, 0),
      'photo_path', case when o.card_id is not null then split_part(c.photo_path, '#', 1) end,
      'thumb_path', case when o.card_id is not null then split_part(c.thumb_path, '#', 1) end)
  from (select 1) x
  left join public.owned_cards o on o.card_id = c.id and o.user_id = viewer;
$$;

-- ───────────── Fotos de perfil ─────────────
alter table public.profiles add column avatar text, add column news_seen_at timestamptz not null default now() - interval '1 day';
create function private.can_avatar(path text) returns boolean
language sql stable security definer set search_path = '' as $$
  select private.is_member() and split_part(path, '/', 2) = auth.uid()::text
    and (select count(*) from storage.objects o where o.bucket_id = 'fotos' and o.name like 'avatares/' || auth.uid()::text || '/%') < 40;
$$;
create policy "fotos: mi avatar" on storage.objects for insert to authenticated
  with check (bucket_id = 'fotos' and split_part(name, '/', 1) = 'avatares' and private.can_avatar(name));
create function public.set_avatar(p_path text) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if p_path is not null and p_path not like 'avatares/' || auth.uid()::text || '/%' then raise exception 'BAD_PHOTO'; end if;
  update public.profiles set avatar = p_path where id = auth.uid();
  if not found then raise exception 'NO_MEMBER'; end if;
end $$;
create function public.avatars() returns json
language sql stable security definer set search_path = '' as $$
  select coalesce(json_object_agg(display_name, avatar), '{}') from public.profiles where avatar is not null and private.is_member();
$$;

create or replace function private.can_see_file(path text) returns boolean
language sql stable security definer set search_path = '' as $$
  select private.is_member() and (
    exists (select 1 from public.profiles p where p.avatar = path)
    or exists (select 1 from public.collections k where k.cover_path = path and k.active and (k.starts_at is null or k.starts_at <= now()))
    or exists (select 1 from public.settings s where s.general_cover = path)
    or exists (select 1 from public.cards c
      where (c.photo_path in (path, path || '#n') or c.thumb_path in (path, path || '#n')) and c.status = 'published' and (
        exists (select 1 from public.owned_cards o where o.card_id = c.id and o.user_id = (select auth.uid()))
        -- Cartas en la vitrina de alguien que todavía las tiene
        or exists (select 1 from public.profiles p join public.owned_cards o on o.card_id = c.id and o.user_id = p.id where c.id = any (p.showcase))
        -- Lo que alguien ha sacado y sale en el muro lo puede ver el grupo, menos las secretas
        or (c.tier < 7 and exists (select 1 from public.feed f where f.kind in ('open', 'craft') and c.id = any (f.cards))))));
$$;

-- ───────────── Juegos: tres al día y polvo en cada partida ─────────────
create function private.games_of(d date) returns text[]
language sql stable set search_path = '' as $$
  select array_agg(g.key order by o.i) from (values (0), (2), (3)) o(i)
    join private.games g on g.pos = mod(mod(d - date '2026-12-26', 6) + 6 + o.i, 6);
$$;
create table public.game_wins (
  day     date not null,
  game    text not null,
  user_id uuid references public.profiles (id) on delete set null,
  score   int,
  primary key (day, game)
);
alter table public.game_wins enable row level security;
revoke all on public.game_wins from anon, authenticated;
grant select, insert, update, delete on public.game_wins to service_role;

create or replace function public.games_state() returns json
language sql stable security definer set search_path = '' as $$
  with ranks as (
    select r.game, json_agg(json_build_object('who', p.display_name, 'score', r.score, 'me', p.id = auth.uid()) order by r.score desc, r.at) as l
    from (select game, user_id, max(score) as score, min(started_at) as at from public.game_runs
      where day = private.today() and daily and score > 0 group by game, user_id) r
    join public.profiles p on p.id = r.user_id group by r.game)
  select case when private.is_member() then json_build_object(
    'games', private.games_of(private.today()),
    'rankings', (select coalesce(json_object_agg(game, l), '{}') from ranks),
    'today', (private.games_of(private.today()))[1],
    'ranking', coalesce((select l from ranks where game = (private.games_of(private.today()))[1]), '[]'),
    'reset_at', ((private.today() + 1)::timestamp at time zone 'Europe/Madrid'),
    'cap', 120,
    'earned', (select coalesce(sum(dust), 0) from public.game_runs where user_id = auth.uid() and day = private.today()),
    'best', (select coalesce(json_object_agg(game, best), '{}') from public.game_best where user_id = auth.uid()),
    'tops', (select coalesce(json_object_agg(t.game, json_build_object('who', p.display_name, 'best', t.best)), '{}')
      from (select distinct on (game) game, user_id, best from public.game_best order by game, best desc) t
      join public.profiles p on p.id = t.user_id),
    'winners', (select coalesce(json_agg(json_build_object('game', w.game, 'who', p.display_name, 'score', w.score)), '[]')
      from public.game_wins w join public.profiles p on p.id = w.user_id where w.day = private.today() - 1)) end;
$$;

create or replace function public.finish_game(p_run uuid, p_score int) returns json
language plpgsql security definer set search_path = '' as $$
declare
  uid uuid := auth.uid(); r public.game_runs; g private.games;
  old_best int; earned int; gain int := 0; lead record; place int;
begin
  perform 1 from public.profiles where id = uid for update;
  if not found then raise exception 'NO_MEMBER'; end if;
  select * into r from public.game_runs where id = p_run and user_id = uid and score is null
    and started_at > now() - interval '1 hour' for update;
  if not found then raise exception 'BAD_RUN'; end if;
  select * into g from private.games where key = r.game;
  if p_score < 0 or p_score > 5000 or extract(epoch from now() - r.started_at) * 1000 < p_score * g.ms then
    raise exception 'BAD_SCORE'; end if;

  select best into old_best from public.game_best where user_id = uid and game = r.game;
  if p_score > coalesce(old_best, 0) then
    insert into public.game_best values (uid, r.game, p_score)
      on conflict (user_id, game) do update set best = excluded.best;
  end if;

  if r.daily then
    -- 5 por jugar y más cuanto mejor lo haces. A partir de 120 al día, 1 por partida
    select coalesce(sum(dust), 0) into earned from public.game_runs where user_id = uid and day = r.day;
    gain := greatest(1, least(5 + floor(p_score * g.rate / 4)::int, 120 - earned));
    select user_id, score into lead from public.game_runs
      where day = r.day and game = r.game and daily and score > 0 order by score desc, started_at limit 1;
  end if;
  update public.game_runs set score = p_score, dust = gain where id = r.id;
  if gain > 0 then update public.profiles set dust = dust + gain where id = uid; end if;

  if r.daily then
    select 1 + count(*) into place from (select user_id, max(score) s from public.game_runs
        where day = r.day and game = r.game and daily and user_id <> uid group by user_id) o
      where o.s > (select max(score) from public.game_runs where day = r.day and game = r.game and daily and user_id = uid);
    if lead.user_id is not null and lead.user_id <> uid and p_score > lead.score then
      perform private.push(array[lead.user_id],
        (select display_name from public.profiles where id = uid) || ' te ha quitado el primer puesto',
        'Ha hecho ' || p_score || ' puntos en uno de los juegos de hoy.', '#/juegos');
    end if;
  end if;
  return json_build_object('dust', gain, 'earned', coalesce(earned, 0) + gain, 'daily', r.daily,
    'record', p_score > coalesce(old_best, 0) and p_score > 0, 'best', greatest(coalesce(old_best, 0), p_score), 'place', place);
end $$;

-- Al cambiar el día: 25 de polvo para quien ganó cada juego, si jugaron al menos dos
create or replace function private.close_games() returns void
language plpgsql security definer set search_path = '' as $$
declare d date := private.today() - 1; w record; g text; n int;
begin
  for g in select distinct game from public.game_runs where day = d and daily and score > 0 loop
    select count(distinct user_id) into n from public.game_runs where day = d and game = g and daily and score > 0;
    select user_id, score into w from public.game_runs where day = d and game = g and daily and score > 0
      order by score desc, started_at limit 1;
    insert into public.game_wins values (d, g, case when n >= 2 then w.user_id end, w.score) on conflict do nothing;
    if found and n >= 2 then
      update public.profiles set dust = dust + 25 where id = w.user_id;
      insert into public.feed (user_id, kind, detail) values (w.user_id, 'game', g || ':' || w.score);
      perform private.push(array[w.user_id], '¡Ganaste un juego de ayer!', 'Te llevas 25 de polvo.', '#/juegos');
    end if;
  end loop;
  delete from public.game_runs where day < d - 2;
end $$;

-- ───────────── Propuestas: varias fotos y colecciones ─────────────
create table public.ideas (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null references public.profiles (id) on delete cascade,
  name       text not null check (char_length(name) between 2 and 40),
  note       text not null default '' check (char_length(note) <= 300),
  status     text not null default 'pending' check (status in ('pending', 'accepted', 'rejected')),
  created_at timestamptz not null default now()
);
create index on public.ideas (user_id);
alter table public.ideas enable row level security;
revoke all on public.ideas from anon, authenticated;
grant select on public.ideas to authenticated;
grant select, insert, update, delete on public.ideas to service_role;
create policy "mis ideas, admin todas" on public.ideas for select to authenticated
  using (user_id = (select auth.uid()) or (select private.is_admin()));
alter table public.suggestions
  add column collection_id uuid references public.collections (id) on delete set null,
  add column idea_id uuid references public.ideas (id) on delete set null;
create index on public.suggestions (collection_id);
create index on public.suggestions (idea_id);

create or replace function private.can_suggest(path text) returns boolean
language sql stable security definer set search_path = '' as $$
  select private.is_member() and split_part(path, '/', 2) = auth.uid()::text
    and (select count(*) from storage.objects o where o.bucket_id = 'fotos'
         and o.name like 'propuestas/' || auth.uid()::text || '/%') < 60;
$$;
create function public.suggest_photos(p_paths text[], p_name text, p_note text, p_collection uuid, p_idea text) returns void
language plpgsql security definer set search_path = '' as $$
declare uid uuid := auth.uid(); idea uuid; n int := coalesce(cardinality(p_paths), 0); who text;
begin
  if not private.is_member() then raise exception 'NO_MEMBER'; end if;
  if n > 20 or (n = 0 and coalesce(trim(p_idea), '') = '') then raise exception 'BAD_PHOTO'; end if;
  if exists (select 1 from unnest(p_paths) x where x not like 'propuestas/' || uid::text || '/%') then raise exception 'BAD_PHOTO'; end if;
  if (select count(*) from public.suggestions where user_id = uid and status = 'pending') + n > 40 then raise exception 'TOO_MANY_PHOTOS'; end if;
  if coalesce(trim(p_idea), '') <> '' then
    if (select count(*) from public.ideas where user_id = uid and status = 'pending') >= 3 then raise exception 'TOO_MANY_IDEAS'; end if;
    insert into public.ideas (user_id, name, note) values (uid, trim(p_idea), trim(p_note)) returning id into idea;
  end if;
  insert into public.suggestions (user_id, photo_path, name, note, collection_id, idea_id)
    select uid, x, trim(p_name), trim(p_note), case when idea is null then p_collection end, idea from unnest(p_paths) x;
  select display_name into who from public.profiles where id = uid;
  perform private.push(array(select id from public.profiles where role = 'admin' and id <> uid),
    who || case when idea is not null then ' propone una colección' when n = 1 then ' propone una foto' else ' propone ' || n || ' fotos' end, 'Revísalo en el panel.', '#/panel');
end $$;
create function public.resolve_idea(p_id uuid, p_accept boolean) returns uuid
language plpgsql security definer set search_path = '' as $$
declare i public.ideas; k uuid;
begin
  if not private.is_admin() then raise exception 'NO_ADMIN'; end if;
  update public.ideas set status = case when p_accept then 'accepted' else 'rejected' end where id = p_id and status = 'pending' returning * into i;
  if not found then return null; end if;
  if p_accept then
    insert into public.collections (name) values (i.name) returning id into k;
    update public.suggestions set collection_id = k where idea_id = i.id;
    update public.profiles set special_packs = special_packs + 3 where id = i.user_id;
    perform private.push(array[i.user_id], 'Tu colección se hace realidad', 'Has ganado 3 sobres de colección.', '#/sobre');
  end if;
  return k;
end $$;

-- ───────────── Novedades ─────────────
create table public.news (
  id            bigint generated always as identity primary key,
  kind          text not null default 'post' check (kind in ('post', 'cards')),
  title         text not null default '' check (char_length(title) <= 80),
  body          text not null default '' check (char_length(body) <= 1500),
  collection_id uuid references public.collections (id) on delete cascade,
  n             int not null default 0,
  first         boolean not null default false,
  hidden        boolean not null default false,
  created_at    timestamptz not null default now()
);
create index on public.news (collection_id);
alter table public.news enable row level security;
revoke all on public.news from anon, authenticated;
grant select, insert, update, delete on public.news to service_role;

create function private.news_cards() returns trigger
language plpgsql security definer set search_path = '' as $$
declare k text; is_first boolean;
begin
  if tg_op = 'UPDATE' and old.status = 'published' then return new; end if;
  -- Las que se publican seguidas se juntan en un solo anuncio
  update public.news set n = n + 1 where id = (select id from public.news where kind = 'cards' and collection_id = new.collection_id
    and created_at > now() - interval '3 hours' order by id desc limit 1);
  if found then return new; end if;
  is_first := not exists (select 1 from public.cards c where c.collection_id = new.collection_id and c.status = 'published' and c.id <> new.id and c.market_of is null);
  insert into public.news (kind, collection_id, n, first) values ('cards', new.collection_id, 1, is_first);
  select name into k from public.collections where id = new.collection_id;
  perform private.push(array(select id from public.profiles where id is distinct from auth.uid()),
    case when is_first then 'Colección nueva: ' || k else 'Cartas nuevas en ' || k end, 'Ya pueden salir en los sobres.', '#/novedades');
  return new;
end $$;
create trigger anuncia after insert or update of status on public.cards
  for each row when (new.status = 'published' and new.market_of is null) execute function private.news_cards();

create function public.get_news() returns json
language plpgsql security definer set search_path = '' as $$
declare r json; s timestamptz;
begin
  select news_seen_at into s from public.profiles where id = auth.uid();
  if not found then raise exception 'NO_MEMBER'; end if;
  select coalesce(json_agg(x order by x.id desc), '[]') into r from (
    select n.id, n.kind, n.title, n.body, n.n, n.first, n.created_at as at, n.created_at > s as fresh, k.id as collection_id, k.name as collection, k.cover_path as cover
    from public.news n left join public.collections k on k.id = n.collection_id
    where not n.hidden and (n.collection_id is null or k.active) order by n.id desc limit 40) x;
  update public.profiles set news_seen_at = now() where id = auth.uid();
  return r;
end $$;
create function public.post_news(p_title text, p_body text, p_push boolean) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not private.is_admin() then raise exception 'NO_ADMIN'; end if;
  insert into public.news (title, body) values (trim(p_title), trim(p_body));
  if p_push then perform private.push(array(select id from public.profiles where id <> auth.uid()), trim(p_title), left(trim(p_body), 120), '#/novedades'); end if;
end $$;
create function public.hide_news(p_id bigint) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not private.is_admin() then raise exception 'NO_ADMIN'; end if;
  update public.news set hidden = true where id = p_id;
end $$;

-- ───────────── Dos sobres de colección a la vez ─────────────
-- Con 4 colecciones o más que tengan al menos 10 cartas, salen dos cada vez y se cambian las dos juntas
create function private.packs_at_once() returns int
language sql stable security definer set search_path = '' as $$
  select case when count(*) >= 4 then 2 else 1 end from (
    select 1 from private.rotating() r join public.cards c on c.collection_id = r.id and c.status = 'published' and c.market_of is null
    group by r.id having count(*) >= 10) x;
$$;
-- La actual y las que le siguen, por orden de creación y dando la vuelta
create function private.current_packs(skip int default 0) returns setof uuid
language sql stable security definer set search_path = '' as $$
  select r.id from private.rotating() r, public.collections c where c.id = private.current_pack()
  order by ((r.created_at, r.id) < (c.created_at, c.id)), r.created_at, r.id offset skip limit private.packs_at_once();
$$;
create or replace function private.rotate() returns void
language plpgsql security definer set search_path = '' as $$
declare s public.settings; cur uuid := private.current_pack(); n int := private.packs_at_once(); total int; nxt uuid; names text;
begin
  select * into s from public.settings for update;
  if s.rotates_at > now() and s.current_collection is not distinct from cur then return; end if;
  if s.rotates_at is null or s.current_collection is distinct from cur then   -- primera vez, o la actual ya no vale
    update public.settings set current_collection = cur, rotates_at = now() + make_interval(days => rotation_days) where id;
    return;
  end if;
  select count(*) into total from private.rotating();
  select x into nxt from private.current_packs(case when total > n then n else least(1, total - 1) end) x limit 1;
  update public.settings set current_collection = nxt, rotates_at = now() + make_interval(days => rotation_days) where id;
  if nxt <> cur then
    select string_agg(k.name, ' y ') into names from private.current_packs() x join public.collections k on k.id = x;
    perform private.push(array(select id from public.profiles), case when names like '% y %' then 'Sobres nuevos: ' else 'Nuevo sobre: ' end || names,
      case when s.rotation_days = 1 then 'Solo durante 1 día.' else 'Solo durante ' || s.rotation_days || ' días.' end, '#/sobre');
  end if;
end $$;

-- ───────────── Retoques en funciones que ya existían ─────────────
do $$
declare p record; d text; f text;
begin
  for p in select * from (values
    (1, 'private.pool(uuid)', 'where c.status = ''published'' and', 'where c.status = ''published'' and c.market_of is null and'),
    (19, 'private.pool(uuid)', 'k.id = private.current_pack()', 'k.id in (select private.current_packs())'),
    (20, 'public.my_state()', 'k.id = private.current_pack()', 'k.id in (select private.current_packs())'),
    (21, 'public.my_state()', '(select rotates_at from public.settings where current_collection = k.id)', '(select rotates_at from public.settings where k.id in (select private.current_packs()))'),
    (2, 'private.award_complete(uuid)', 'and c.tier < 7', 'and c.tier < 7 and c.market_of is null'),
    (3, 'public.open_pack(uuid)', 'c public.cards;', 'c public.cards; twin public.cards;'),
    (4, 'public.open_pack(uuid)', 'then 3 else 5 end', 'then 5 else 3 end'),
    (5, 'public.open_pack(uuid)', 'order by (x.id = any (drawn)), random() limit 1;', 'order by (x.id = any (drawn)), random() limit 1;
    if random() < 0.025 then   -- Mercado Negro
      select x.* into twin from public.cards x where x.market_of = c.id and x.status = ''published'';
      if found then c := twin; end if;
    end if;'),
    (6, 'public.open_pack(uuid)', 'or c.effect is not null then', 'or c.effect is not null or c.market_of is not null then'),
    (7, 'public.craft_card(uuid)', 'raise exception ''NO_CARD''; end if;', 'raise exception ''NO_CARD''; end if;
  if c.market_of is not null then raise exception ''NOT_CRAFTABLE''; end if;'),
    (8, 'public.recycle(uuid)', '(o.copies - 1) * r.dust_value', '(o.copies - 1) * r.dust_value * case when c.market_of is null then 1 else 5 end'),
    (9, 'public.get_feed(bigint)', 'else cj end as j', 'else cj || jsonb_build_object(''photo_path'', split_part(c.photo_path, ''#'', 1), ''thumb_path'', split_part(c.thumb_path, ''#'', 1)) end as j'),
    (10, 'public.start_game(text)', 'p_game = private.game_of(private.today())', 'p_game = any (private.games_of(private.today()))'),
    (11, 'private.missions(uuid)', '''reward'', 10', '''reward'', case when pos = 3 then 20 else 15 end'),
    (12, 'public.claim_mission(text)', 'crowns = crowns + 10', 'crowns = crowns + (m ->> ''reward'')::int'),
    (13, 'public.claim_mission(text)', 'return 10;', 'return (m ->> ''reward'')::int;'),
    (14, 'public.buy_pack(boolean)', 'p.dust < 80', 'p.dust < 100'),
    (15, 'public.buy_pack(boolean)', 'dust - 80', 'dust - 100'),
    (16, 'public.my_state()', '''pack_price'', 80', '''avatar'', p.avatar, ''news_new'', (select count(*) from public.news n where not n.hidden and n.created_at > p.news_seen_at), ''pack_price'', 100'),
    (17, 'public.my_state()', '(select count(*) from public.suggestions where status = ''pending'')', '(select count(*) from public.suggestions where status = ''pending'') + (select count(*) from public.ideas where status = ''pending'')'),
    (18, 'public.my_state()', 'c.collection_id = k.id and c.status = ''published'')', 'c.collection_id = k.id and c.status = ''published'' and c.market_of is null)')
  ) v(i, sig, a, b) order by i loop
    d := pg_get_functiondef(p.sig::regprocedure); f := replace(d, p.a, p.b);
    if f = d then raise exception 'sin cambios: % %', p.i, p.sig; end if;
    execute f;
  end loop;
end $$;

insert into public.news (title, body) values ('Actualización grande', 'mercado|Mercado Negro|Algunas cartas salen en negativo, con marco negro y brillo holográfico. Una de cada 40.
album|El álbum es un archivador|Pasa las páginas con el dedo y rellena todos los huecos.
juegos|3 minijuegos al día|Cada partida da polvo, y más cuanto mejor lo hagas. Hay un ranking para cada juego.
coronas|Un sobre de colección al día|Es lo que dan las tres misiones y la recompensa diaria si las haces todas.
sobres|Más cartas por sobre|El general trae 5 cartas, y sigue siendo gratis cada 5 horas. El de colección trae 3.
foto|Pon tu cara|Ya puedes elegir foto de perfil. También puedes proponer muchas fotos a la vez, o una colección entera.
muro|Cotillea el muro|Toca cualquier carta que haya sacado alguien para verla en grande.
musica|Suena el Comando|La música cambia entre tres canciones nuestras.');

revoke all on function private.packs_at_once(), private.current_packs(int), private.sync_market(), private.can_avatar(text), private.games_of(date), private.news_cards() from public;
grant execute on function private.can_avatar(text) to authenticated;
revoke all on function public.set_avatar(text), public.avatars(), public.suggest_photos(text[], text, text, uuid, text), public.resolve_idea(uuid, boolean),
  public.get_news(), public.post_news(text, text, boolean), public.hide_news(bigint) from public, anon, authenticated;
grant execute on function public.set_avatar(text), public.avatars(), public.suggest_photos(text[], text, text, uuid, text), public.resolve_idea(uuid, boolean),
  public.get_news(), public.post_news(text, text, boolean), public.hide_news(bigint) to authenticated;
