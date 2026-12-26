-- Minijuegos: uno del día (da polvo y tiene ranking) y el resto por diversión

create table private.games (
  key   text primary key,
  pos   int not null unique,
  rate  numeric not null,   -- polvo por punto
  ms    int not null        -- milisegundos mínimos por punto, para descartar partidas imposibles
);
insert into private.games values
  ('torre', 0, 1, 330), ('caja', 1, 1, 230), ('corona', 2, 2, 800),
  ('salto', 3, 1, 380), ('trilero', 4, 4, 2200), ('carril', 5, 0.5, 200);
alter table private.games enable row level security;

create table public.game_runs (
  id           uuid primary key default gen_random_uuid(),
  user_id      uuid not null references public.profiles (id) on delete cascade,
  game         text not null,
  day          date not null,
  daily        boolean not null,
  started_at   timestamptz not null default now(),
  score        int,
  dust         int not null default 0
);
create index on public.game_runs (day, game, score desc) where score is not null;
create index on public.game_runs (user_id, day);
create table public.game_best (
  user_id  uuid not null references public.profiles (id) on delete cascade,
  game     text not null,
  best     int not null,
  primary key (user_id, game)
);
create table public.game_days (
  day      date primary key,
  game     text not null,
  user_id  uuid references public.profiles (id) on delete set null,
  score    int
);
create index on public.game_days (user_id);
revoke all on public.game_runs, public.game_best, public.game_days from anon, authenticated;
grant select, insert, update, delete on public.game_runs, public.game_best, public.game_days to service_role;
alter table public.game_runs enable row level security;
alter table public.game_best enable row level security;
alter table public.game_days enable row level security;

alter table public.feed drop constraint feed_kind_check, add constraint feed_kind_check
  check (kind in ('open', 'craft', 'trade', 'complete', 'streak', 'join', 'game'));

create function private.game_of(d date) returns text
language sql stable security definer set search_path = '' as $$
  select key from private.games where pos = mod(mod(d - date '2026-12-26', 6) + 6, 6);
$$;

create function public.games_state() returns json
language sql stable security definer set search_path = '' as $$
  select case when private.is_member() then json_build_object(
    'today', private.game_of(private.today()),
    'order', (select json_agg(private.game_of(private.today() + i) order by i) from generate_series(0, 5) i),
    'reset_at', ((private.today() + 1)::timestamp at time zone 'Europe/Madrid'),
    'cap', 40,
    'earned', (select coalesce(sum(dust), 0) from public.game_runs where user_id = auth.uid() and day = private.today()),
    'best', (select coalesce(json_object_agg(game, best), '{}') from public.game_best where user_id = auth.uid()),
    'tops', (select coalesce(json_object_agg(t.game, json_build_object('who', p.display_name, 'best', t.best)), '{}')
      from (select distinct on (game) game, user_id, best from public.game_best order by game, best desc) t
      join public.profiles p on p.id = t.user_id),
    'ranking', (select coalesce(json_agg(json_build_object('who', p.display_name, 'score', r.score, 'me', p.id = auth.uid()) order by r.score desc, r.at), '[]')
      from (select user_id, max(score) as score, min(started_at) as at from public.game_runs
        where day = private.today() and daily and score > 0 group by user_id) r
      join public.profiles p on p.id = r.user_id),
    'yesterday', (select json_build_object('game', d.game, 'who', p.display_name, 'score', d.score)
      from public.game_days d join public.profiles p on p.id = d.user_id where d.day = private.today() - 1)) end;
$$;

create function public.start_game(p_game text) returns uuid
language plpgsql security definer set search_path = '' as $$
declare new_id uuid;
begin
  if not private.is_member() then raise exception 'NO_MEMBER'; end if;
  if not exists (select 1 from private.games where key = p_game) then raise exception 'BAD_GAME'; end if;
  insert into public.game_runs (user_id, game, day, daily)
    values (auth.uid(), p_game, private.today(), p_game = private.game_of(private.today())) returning id into new_id;
  return new_id;
end $$;

create function public.finish_game(p_run uuid, p_score int) returns json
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
    select coalesce(sum(dust), 0) into earned from public.game_runs where user_id = uid and day = r.day;
    gain := greatest(0, least(floor(p_score * g.rate)::int, 40 - earned));
    select user_id, score into lead from public.game_runs
      where day = r.day and daily and score > 0 order by score desc, started_at limit 1;
  end if;
  update public.game_runs set score = p_score, dust = gain where id = r.id;
  if gain > 0 then update public.profiles set dust = dust + gain where id = uid; end if;

  if r.daily then
    select 1 + count(*) into place from (select user_id, max(score) s from public.game_runs
        where day = r.day and daily and user_id <> uid group by user_id) o
      where o.s > (select max(score) from public.game_runs where day = r.day and daily and user_id = uid);
    if lead.user_id is not null and lead.user_id <> uid and p_score > lead.score then
      perform private.push(array[lead.user_id],
        (select display_name from public.profiles where id = uid) || ' te ha quitado el primer puesto',
        'Ha hecho ' || p_score || ' puntos en el juego de hoy.', '#/juegos');
    end if;
  end if;
  return json_build_object('dust', gain, 'earned', coalesce(earned, 0) + gain, 'daily', r.daily,
    'record', p_score > coalesce(old_best, 0) and p_score > 0, 'best', greatest(coalesce(old_best, 0), p_score), 'place', place);
end $$;

-- Al cambiar el día: 50 de polvo para quien quedó primero, si jugaron al menos dos
create function private.close_games() returns void
language plpgsql security definer set search_path = '' as $$
declare d date := private.today() - 1; w record; n int;
begin
  if exists (select 1 from public.game_days where day = d) then return; end if;
  select count(distinct user_id) into n from public.game_runs where day = d and daily and score > 0;
  select user_id, score into w from public.game_runs where day = d and daily and score > 0
    order by score desc, started_at limit 1;
  insert into public.game_days values (d, private.game_of(d), case when n >= 2 then w.user_id end, w.score);
  if n >= 2 then
    update public.profiles set dust = dust + 50 where id = w.user_id;
    insert into public.feed (user_id, kind, detail) values (w.user_id, 'game', private.game_of(d) || ':' || w.score);
    perform private.push(array[w.user_id], '¡Ganaste el juego de ayer!', 'Te llevas 50 de polvo.', '#/juegos');
  end if;
  delete from public.game_runs where day < d - 2;
end $$;
select cron.schedule('comando-juegos', '1 * * * *', 'select private.close_games()');

revoke all on function private.game_of(date), private.close_games() from public;
revoke all on function public.games_state(), public.start_game(text), public.finish_game(uuid, int) from public, anon, authenticated;
grant execute on function public.games_state(), public.start_game(text), public.finish_game(uuid, int) to authenticated;
