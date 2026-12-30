-- Cochebol: fútbol con coches. Partidos aparte de las marcas, con victorias y goles de la semana
create table if not exists private.co_partidos (run uuid primary key references public.game_runs (id) on delete cascade, user_id uuid not null references public.profiles (id) on delete cascade, fav int not null, con int not null, goles int not null, gana boolean not null, coche text not null, week date not null, dia date not null, team uuid, at timestamptz not null default now());
create index if not exists co_partidos_semana on private.co_partidos (week, user_id);
create index if not exists co_partidos_user on private.co_partidos (user_id, dia);
alter table private.co_partidos enable row level security;
revoke all on private.co_partidos from public, anon, authenticated;

create or replace function public.co_balon(p_run uuid, p_fav int, p_con int, p_goles int, p_segs int) returns json language plpgsql security definer set search_path to '' as $f$
declare uid uuid := auth.uid(); r public.game_runs; secs numeric; g boolean; earned int; gain int := 0; nb int := 0; pr int := 0; pu int;
begin
  perform 1 from public.profiles where id = uid for update; if not found then raise exception 'NO_MEMBER'; end if;
  select * into r from public.game_runs where id = p_run and user_id = uid and game = 'coches' and score is null and map like 'balon:%' and started_at > now() - interval '3 hours' for update; if not found then raise exception 'BAD_RUN'; end if;
  secs := extract(epoch from now() - r.started_at) + 3;
  if p_fav is null or p_con is null or p_goles is null or p_segs is null or p_segs < 0 or p_segs > secs or p_fav < 0 or p_con < 0 or p_goles < 0 or p_goles > p_fav or p_fav + p_con > 1 + p_segs / 4 then raise exception 'BAD_SCORE'; end if;
  -- Solo cuenta como victoria el partido entero: 3 minutos de reloj
  g := p_fav > p_con and p_segs >= 175;
  if g and (select count(*) from private.co_partidos where user_id = uid and dia = private.today() and gana) < 5 then pr := 3; end if;
  if p_segs >= 60 then insert into private.co_partidos (run, user_id, fav, con, goles, gana, coche, week, dia, team) values (r.id, uid, p_fav, p_con, p_goles, g, split_part(r.map, ':', 2), private.week_of(private.today()), private.today(), r.team); end if;
  select coalesce(sum(dust), 0) into earned from public.game_runs where user_id = uid and day = r.day;
  if p_segs >= 15 then gain := greatest(0, least(4 + least(21, p_segs / 8), 120 - earned)); end if;
  update public.game_runs set score = p_goles, dust = gain where id = r.id;
  update public.profiles set dust = dust + gain, bits = bits + pr, games_played = games_played + case when p_segs >= 15 then 1 else 0 end where id = uid;
  if p_segs >= 25 then nb := private.count_play(uid); end if;
  select x.pos into pu from (select user_id, rank() over (order by count(*) filter (where gana) desc, sum(goles) desc) pos from private.co_partidos where week = private.week_of(private.today()) group by 1) x where x.user_id = uid;
  return json_build_object('dust', gain, 'bits', nb, 'premio', pr, 'gana', g, 'puesto', pu, 'total', (select bits from public.profiles where id = uid));
end $f$;
revoke all on function public.co_balon(uuid, int, int, int, int) from public, anon;
grant execute on function public.co_balon(uuid, int, int, int, int) to authenticated;

do $d$
declare d text; n text; f record;
begin
  for f in select p.oid, p.pronargs from pg_proc p where p.proname = 'co_empieza' and p.pronamespace = 'public'::regnamespace loop
    d := pg_get_functiondef(f.oid); if position('balon' in d) > 0 then continue; end if;
    n := replace(replace(d, 'not in (''huida'', ''carrera'')', 'not in (''huida'', ''carrera'', ''balon'')'), 'when p_modo = ''huida'' then', 'when p_modo <> ''carrera'' then'); if n = d then raise exception 'co_empieza'; end if; execute n;
  end loop;
  d := pg_get_functiondef('private.zt_abre'::regproc); if position('co:balon' in d) = 0 then n := replace(d, 'p_map = ''co:huida'' or', 'p_map in (''co:huida'', ''co:balon'') or'); if n = d then raise exception 'zt_abre'; end if; execute n; end if;
  d := pg_get_functiondef('public.co_inicio'::regproc); if position('co_partidos' in d) = 0 then n := replace(d, '''salas'', (select', '''balon'', (select coalesce(json_agg(json_build_object(''who'', p.display_name, ''me'', p.id = auth.uid(), ''g'', x.g, ''t'', x.t) order by x.g desc, x.t desc), ''[]'') from (select user_id, count(*) filter (where gana) g, sum(goles) t from private.co_partidos where week = private.week_of(private.today()) group by 1) x join public.profiles p on p.id = x.user_id),
    ''salas'', (select'); if n = d then raise exception 'co_inicio'; end if; execute n; end if;
end $d$;
notify pgrst, 'reload schema';
