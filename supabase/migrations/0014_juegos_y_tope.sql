-- Tope diario de sobres por colaborar (fotos y colecciones aceptadas)
alter table public.settings add column if not exists help_limit int not null default 5 check (help_limit between 0 and 50);
grant update (help_limit) on public.settings to authenticated;
alter table public.profiles add column if not exists help_day date, add column if not exists helped int not null default 0,
  add column if not exists games_played int not null default 0;   -- las partidas viejas se borran: aquí queda la cuenta
create function private.thank(uid uuid, n int) returns int language plpgsql security definer set search_path to '' as $$
declare used int; k int;
begin
  select case when help_day = private.today() then helped else 0 end into used from public.profiles where id = uid for update;
  k := greatest(0, least(n, (select help_limit from public.settings) - used));
  update public.profiles set special_packs = special_packs + k, help_day = private.today(), helped = used + k where id = uid;
  return k;
end $$;
revoke all on function private.thank(uuid, int) from public;

create or replace function public.resolve_suggestion(p_id uuid, p_accept boolean) returns text language plpgsql security definer set search_path to '' as $$
declare s public.suggestions; k int;
begin
  if not private.is_admin() then raise exception 'NO_ADMIN'; end if;
  update public.suggestions set status = case when p_accept then 'accepted' else 'rejected' end
    where id = p_id and status = 'pending' returning * into s;
  if not found then return null; end if;
  if p_accept then
    k := private.thank(s.user_id, 1);
    if k > 0 then perform private.push(array[s.user_id], 'Tu foto ya es una carta', 'Has ganado un sobre de colección.', '#/sobre');
    elsif not exists (select 1 from public.suggestions x where x.idea_id = s.idea_id and x.id <> s.id and x.status = 'accepted') then
      perform private.push(array[s.user_id], 'Tu foto ya es una carta', 'Hoy ya has ganado todos los sobres por colaborar.', '#/proponer'); end if;
  end if;
  return s.photo_path;
end $$;
create or replace function public.resolve_idea(p_id uuid, p_accept boolean) returns uuid language plpgsql security definer set search_path to '' as $$
declare i public.ideas; k uuid; n int;
begin
  if not private.is_admin() then raise exception 'NO_ADMIN'; end if;
  update public.ideas set status = case when p_accept then 'accepted' else 'rejected' end where id = p_id and status = 'pending' returning * into i;
  if not found then return null; end if;
  if p_accept then
    insert into public.collections (name) values (i.name) returning id into k;
    update public.suggestions set collection_id = k where idea_id = i.id;
    n := private.thank(i.user_id, 3);
    perform private.push(array[i.user_id], 'Tu colección se hace realidad', case when n = 0 then 'Hoy ya has ganado todos los sobres por colaborar.' when n = 1 then 'Has ganado un sobre de colección.' else 'Has ganado ' || n || ' sobres de colección.' end, '#/sobre');
  end if;
  return k;
end $$;

-- ── Juegos ── cuatro diarios más y uno fijo con ranking semanal
alter table private.games add column if not exists always boolean not null default false;
insert into private.games (key, pos, rate, ms, always) values
  ('tajo', 6, 0.7, 90, false), ('eco', 7, 4, 700, false), ('lluvia', 8, 0.5, 150, false), ('zigzag', 9, 0.3, 100, false), ('asedio', 10, 0.2, 60, true);
create table public.game_weeks (week date not null, game text not null, user_id uuid not null references public.profiles (id) on delete cascade,
  score int not null, at timestamptz not null default now(), primary key (week, game, user_id));
create index game_weeks_user_id_idx on public.game_weeks (user_id);
create table public.week_wins (week date not null, game text not null, user_id uuid references public.profiles (id) on delete cascade, score int, primary key (week, game));
create index week_wins_user_id_idx on public.week_wins (user_id);
alter table public.game_weeks enable row level security; alter table public.week_wins enable row level security;
revoke all on public.game_weeks, public.week_wins from anon, authenticated;

create or replace function private.games_of(d date) returns text[] language sql stable set search_path to '' as $$
  -- El orden mezcla nuevos y viejos. 0, 2 y 3 dan tres juegos distintos cada día
  select array_agg(k.o[1 + mod(mod(d - date '2026-12-26', 10) + 10 + x.i, 10)] order by x.i)
  from (values (0), (2), (3)) x(i), (select array['torre', 'tajo', 'corona', 'salto', 'zigzag', 'eco', 'caja', 'lluvia', 'trilero', 'carril'] as o) k;
$$;
create function private.week_of(d date) returns date language sql immutable set search_path to '' as $$ select date_trunc('week', d::timestamp)::date; $$;

create or replace function public.finish_game(p_run uuid, p_score integer) returns json language plpgsql security definer set search_path to '' as $$
declare
  uid uuid := auth.uid(); r public.game_runs; g private.games; wk date := private.week_of(private.today());
  old_best int; earned int; gain int := 0; lead record; place int;
begin
  perform 1 from public.profiles where id = uid for update;
  if not found then raise exception 'NO_MEMBER'; end if;
  select * into r from public.game_runs where id = p_run and user_id = uid and score is null
    and started_at > now() - interval '1 hour' for update;
  if not found then raise exception 'BAD_RUN'; end if;
  select * into g from private.games where key = r.game;
  if p_score < 0 or p_score > (case when g.always then 20000 else 5000 end) or extract(epoch from now() - r.started_at) * 1000 < p_score * g.ms then
    raise exception 'BAD_SCORE'; end if;

  select best into old_best from public.game_best where user_id = uid and game = r.game;
  if p_score > coalesce(old_best, 0) then
    insert into public.game_best values (uid, r.game, p_score)
      on conflict (user_id, game) do update set best = excluded.best;
  end if;

  if r.daily or g.always then
    -- 5 por jugar y más cuanto mejor lo haces. A partir de 120 al día, 1 por partida
    select coalesce(sum(dust), 0) into earned from public.game_runs where user_id = uid and day = r.day;
    gain := greatest(1, least(5 + floor(p_score * g.rate / 4)::int, 120 - earned));
  end if;
  if g.always then
    select user_id, score into lead from public.game_weeks where week = wk and game = r.game order by score desc, at limit 1;
  else
    select user_id, score into lead from public.game_runs
      where day = r.day and game = r.game and daily and score > 0 order by score desc, started_at limit 1;
  end if;
  update public.game_runs set score = p_score, dust = gain where id = r.id;
  update public.profiles set dust = dust + gain, games_played = games_played + case when p_score > 0 and gain > 0 then 1 else 0 end where id = uid;

  if g.always then
    if p_score > 0 then
      insert into public.game_weeks as w (week, game, user_id, score) values (wk, r.game, uid, p_score)
        on conflict (week, game, user_id) do update set score = excluded.score, at = now() where excluded.score > w.score;
    end if;
    select 1 + count(*) into place from public.game_weeks where week = wk and game = r.game and user_id <> uid
      and score > coalesce((select score from public.game_weeks where week = wk and game = r.game and user_id = uid), 0);
  elsif r.daily then
    select 1 + count(*) into place from (select user_id, max(score) s from public.game_runs
        where day = r.day and game = r.game and daily and user_id <> uid group by user_id) o
      where o.s > (select max(score) from public.game_runs where day = r.day and game = r.game and daily and user_id = uid);
  end if;
  if (g.always or r.daily) and lead.user_id is not null and lead.user_id <> uid and p_score > lead.score then
    perform private.push(array[lead.user_id],
      (select display_name from public.profiles where id = uid) || ' te ha quitado el primer puesto',
      'Ha hecho ' || p_score || case when g.always then ' puntos en el Asedio.' else ' puntos en uno de los juegos de hoy.' end, '#/juegos');
  end if;
  return json_build_object('dust', gain, 'earned', coalesce(earned, 0) + gain, 'daily', r.daily, 'always', g.always,
    'record', p_score > coalesce(old_best, 0) and p_score > 0, 'best', greatest(coalesce(old_best, 0), p_score), 'place', place);
end $$;

-- El lunes, quien acabó primero en el juego fijo se lleva un sobre de colección (si jugaron al menos dos)
create function private.close_week() returns void language plpgsql security definer set search_path to '' as $$
declare wk date := private.week_of(private.today()) - 7; g record; w record; n int;
begin
  for g in select key from private.games where always loop
    select count(*) into n from public.game_weeks where week = wk and game = g.key;
    continue when n = 0;
    select user_id, score into w from public.game_weeks where week = wk and game = g.key order by score desc, at limit 1;
    insert into public.week_wins values (wk, g.key, case when n >= 2 then w.user_id end, w.score) on conflict do nothing;
    if found and n >= 2 then
      update public.profiles set special_packs = special_packs + 1 where id = w.user_id;
      insert into public.feed (user_id, kind, detail) values (w.user_id, 'game', g.key || ':' || w.score);
      perform private.push(array[w.user_id], '¡Has ganado la semana!', 'Primero en el Asedio. Te llevas un sobre de colección.', '#/sobre');
    end if;
  end loop;
end $$;
revoke all on function private.close_week(), private.week_of(date) from public;

update public.profiles p set games_played = (select count(*) from public.game_runs g where g.user_id = p.id and g.daily and g.score > 0) where true;
do $$
declare p record; d text; f text;
begin
  for p in select * from (values
    (1, 'private.hourly()', 'perform private.rotate();', 'perform private.rotate(); perform private.close_week();'),
    (2, 'public.games_state()', '''cap'', 120,', '''cap'', 120, ''always'', (select coalesce(json_agg(key order by pos), ''[]'') from private.games where always),
    ''week'', (select coalesce(json_agg(json_build_object(''who'', p.display_name, ''score'', w.score, ''me'', p.id = auth.uid()) order by w.score desc, w.at), ''[]'') from public.game_weeks w join public.profiles p on p.id = w.user_id where w.week = private.week_of(private.today())),
    ''week_end'', ((private.week_of(private.today()) + 7)::timestamp at time zone ''Europe/Madrid''),
    ''week_won'', (select json_build_object(''who'', p.display_name, ''score'', w.score) from public.week_wins w join public.profiles p on p.id = w.user_id where w.week = private.week_of(private.today()) - 7 limit 1),'),
    (3, 'private.achievements(uuid)', '(select count(*) from public.game_runs g where g.user_id = uid and g.daily and g.score > 0)', '(select games_played from p)'),
    (4, 'private.achievements(uuid)', '(select count(*) from public.game_wins g where g.user_id = uid))', '(select count(*) from public.game_wins g where g.user_id = uid)),
    (10, ''siege'', array[150, 500, 1200], array[20, 50, 100], ''crowns'', false, (select best from public.game_best b where b.user_id = uid and b.game = ''asedio''))')
    ,(5, 'public.suggest_photos(text[],text,text,uuid,text)', 'if n > 20 or', 'if n > 40 or'),
    (6, 'public.suggest_photos(text[],text,text,uuid,text)', '+ n > 40 then', '+ n > 80 then')
  ) v(i, sig, a, b) order by i loop
    d := pg_get_functiondef(p.sig::regprocedure); f := replace(d, p.a, p.b);
    if f = d then raise exception 'sin cambios: % %', p.i, p.sig; end if;
    execute f;
  end loop;
end $$;
