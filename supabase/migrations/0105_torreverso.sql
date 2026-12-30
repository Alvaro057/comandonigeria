-- Torreverso: progreso por nivel y dificultad, fusiones descubiertas y premio al acabar
create table if not exists private.tv_niveles (user_id uuid not null references public.profiles(id) on delete cascade, nivel smallint not null, dif smallint not null default 0, estrellas smallint not null default 0, puntos integer not null default 0, ola smallint not null default 0, veces integer not null default 0, at timestamptz not null default now(), primary key (user_id, nivel, dif));
create table if not exists private.tv_fusiones (user_id uuid not null references public.profiles(id) on delete cascade, k text not null check (k ~ '^[a-z]{2,20}$'), at timestamptz not null default now(), primary key (user_id, k));
alter table private.tv_niveles enable row level security; alter table private.tv_fusiones enable row level security;
revoke all on private.tv_niveles, private.tv_fusiones from public, anon, authenticated;

-- Modo infinito: una fila por partida, para la clasificación de la semana, solo y en equipo
create table if not exists private.tv_infinito (run uuid primary key, user_id uuid not null references public.profiles(id) on delete cascade, team uuid, ola integer not null, puntos integer not null, week date not null, at timestamptz not null default now());
create index if not exists tv_infinito_week on private.tv_infinito (week, ola desc);
alter table private.tv_infinito enable row level security; revoke all on private.tv_infinito from public, anon, authenticated;

-- Un nivel se abre al pasar el anterior; cada dificultad, al pasar ese nivel en la de antes
create or replace function private.tv_abierto(uid uuid, n int, d int) returns boolean language sql stable set search_path to '' as $$
  select n between 0 and 11 and d between 0 and 2 and (n = 0 or exists (select 1 from private.tv_niveles where user_id = uid and nivel = n - 1 and estrellas > 0))
    and (d = 0 or exists (select 1 from private.tv_niveles where user_id = uid and nivel = n and dif = d - 1 and estrellas > 0));
$$;
-- p_nivel 99 es el infinito
create or replace function public.tv_empieza(p_nivel integer, p_dif integer) returns uuid language plpgsql security definer set search_path to '' as $$
declare i uuid;
begin
  if not private.is_member() then raise exception 'NO_MEMBER'; end if;
  if p_nivel is null or p_dif is null or not (p_nivel = 99 or private.tv_abierto(auth.uid(), p_nivel, p_dif)) then raise exception 'BAD_GAME'; end if;
  insert into public.game_runs (user_id, game, day, daily, map) values (auth.uid(), 'torreverso', private.today(), false, p_nivel || ':' || case when p_nivel = 99 then 0 else p_dif end) returning id into i; return i;
end $$;
create or replace function public.tv_acaba(p_run uuid, p_estrellas integer, p_ola integer, p_puntos integer) returns json language plpgsql security definer set search_path to '' as $$
declare uid uuid := auth.uid(); r public.game_runs; n int; d int; olas int; antes int; mejor int; nuevas int; earned int; gain int := 0; nb int := 0; secs numeric;
begin
  perform 1 from public.profiles where id = uid for update; if not found then raise exception 'NO_MEMBER'; end if;
  select * into r from public.game_runs where id = p_run and user_id = uid and game = 'torreverso' and score is null and started_at > now() - interval '6 hours' for update;
  if not found then raise exception 'BAD_RUN'; end if;
  n := split_part(r.map, ':', 1)::int; d := split_part(r.map, ':', 2)::int; olas := (array[8, 10, 11, 12, 13, 14, 13, 14, 15, 15, 16, 18])[n + 1]; secs := extract(epoch from now() - r.started_at);
  if p_estrellas is null or p_ola is null or p_puntos is null or p_estrellas not between 0 and 3 or p_ola not between 0 and coalesce(olas, 200) or p_puntos not between 0 and 400000 or (n = 99 and p_estrellas <> 0) or (n < 99 and (p_puntos > 60000 or (p_estrellas > 0 and p_ola <> olas))) or secs < p_ola * 2 then raise exception 'BAD_SCORE'; end if;
  if n = 99 then
    select max(puntos) into mejor from private.tv_infinito where user_id = uid; nuevas := 0;
    if p_ola > 0 then insert into private.tv_infinito (run, user_id, team, ola, puntos, week) values (r.id, uid, r.team, p_ola, p_puntos, private.week_of(private.today())); end if;
  else
    -- En equipo las estrellas cuentan para todos; la mejor marca solo se mueve jugando solo
    select estrellas, puntos into antes, mejor from private.tv_niveles where user_id = uid and nivel = n and dif = d; nuevas := greatest(0, p_estrellas - coalesce(antes, 0));
    insert into private.tv_niveles as t (user_id, nivel, dif, estrellas, puntos, ola, veces) values (uid, n, d, p_estrellas, case when r.team is null then p_puntos else 0 end, p_ola, 1)
      on conflict (user_id, nivel, dif) do update set at = case when excluded.puntos > t.puntos then now() else t.at end, estrellas = greatest(t.estrellas, excluded.estrellas), puntos = greatest(t.puntos, excluded.puntos), ola = greatest(t.ola, excluded.ola), veces = t.veces + 1;
  end if;
  select coalesce(sum(dust), 0) into earned from public.game_runs where user_id = uid and day = r.day;
  if p_ola > 0 then gain := greatest(0, least(5 + least(20, floor(p_ola * 0.8)::int) + p_estrellas * 2, 120 - earned)); end if;
  update public.game_runs set score = p_puntos, dust = gain where id = r.id;
  update public.profiles set dust = dust + gain, bits = bits + nuevas * 2, games_played = games_played + case when p_ola > 0 then 1 else 0 end where id = uid;
  if p_ola > 0 and secs > 25 then nb := private.count_play(uid); end if;
  return json_build_object('dust', gain, 'earned', earned + gain, 'bits', nb, 'premio', nuevas * 2, 'nuevas', nuevas, 'record', (r.team is null or n = 99) and p_puntos > coalesce(mejor, 0) and p_puntos > 0, 'mejor', greatest(coalesce(mejor, 0), p_puntos),
    'bits_today', (select bits_today from public.profiles where id = uid), 'bits_day', (select bits_day from public.settings));
end $$;
create or replace function public.tv_fusion(p_k text) returns void language plpgsql security definer set search_path to '' as $$
begin
  if not private.is_member() then raise exception 'NO_MEMBER'; end if;
  if p_k is null or p_k <> all (array['trueno', 'glacial', 'supernova', 'cazadora', 'falange', 'oro']) then raise exception 'BAD_GAME'; end if;
  insert into private.tv_fusiones (user_id, k) values (auth.uid(), p_k) on conflict do nothing;
end $$;
create or replace function public.tv_inicio() returns json language sql stable security definer set search_path to '' as $$
  select case when private.is_member() then json_build_object(
    'mio', (select coalesce(json_agg(json_build_object('n', nivel, 'd', dif, 'e', estrellas, 'p', puntos, 'o', ola)), '[]') from private.tv_niveles where user_id = auth.uid()),
    'inf', json_build_object('mio', (select max(ola) from private.tv_infinito where user_id = auth.uid()),
      'solo', (select coalesce(json_agg(json_build_object('who', p.display_name, 'me', p.id = auth.uid(), 'o', x.ola, 'p', x.puntos) order by x.puntos desc), '[]') from (select distinct on (user_id) user_id, ola, puntos from private.tv_infinito where team is null and week = private.week_of(private.today()) order by user_id, puntos desc) x join public.profiles p on p.id = x.user_id),
      'equipos', (select coalesce(json_agg(json_build_object('who', y.w, 'o', y.ola, 'p', y.puntos) order by y.puntos desc), '[]') from (select max(x.ola) ola, max(x.puntos) puntos, json_agg(p.display_name order by p.display_name) w from private.tv_infinito x join public.profiles p on p.id = x.user_id where x.team is not null and x.week = private.week_of(private.today()) group by x.team order by 2 desc limit 10) y)),
    'salas', (select coalesce(json_agg(json_build_object('id', r.id, 'map', r.map, 'who', p.display_name, 'n', (select count(*) from private.zt_in i where i.room = r.id and i.state = 'in' and i.at > now() - interval '25 seconds')) order by r.created_at desc), '[]') from private.zt_rooms r join public.profiles p on p.id = r.host join private.zt_in h on h.room = r.id and h.user_id = r.host and h.state = 'in' and h.at > now() - interval '25 seconds' where r.map like 'tv:%' and r.status = 'open' and r.host <> auth.uid()),
    'vuelve', (select json_build_object('id', r.id, 'map', r.map) from private.zt_in i join private.zt_rooms r on r.id = i.room where i.user_id = auth.uid() and i.played and r.status = 'live' and r.map like 'tv:%' and exists (select 1 from private.zt_in o where o.room = r.id and o.user_id <> auth.uid() and o.state = 'in' and o.played and o.at > now() - interval '12 seconds') order by r.started_at desc limit 1),
    'fusiones', (select coalesce(json_agg(k), '[]') from private.tv_fusiones where user_id = auth.uid()),
    'grupo', (select coalesce(json_agg(json_build_object('who', p.display_name, 'me', p.id = auth.uid(), 'e', x.e, 'p', x.p) order by x.e desc, x.p desc), '[]') from (select user_id, sum(estrellas) e, sum(puntos) p from private.tv_niveles group by user_id) x join public.profiles p on p.id = x.user_id where x.e > 0 or x.p > 0),
    'tops', (select coalesce(json_agg(json_build_object('n', x.nivel, 'who', p.display_name, 'me', p.id = auth.uid(), 'p', x.puntos, 'd', x.dif)), '[]') from (select distinct on (nivel) nivel, dif, user_id, puntos from private.tv_niveles where puntos > 0 order by nivel, puntos desc, at) x join public.profiles p on p.id = x.user_id)) end;
$$;
-- Las salas en equipo son las de Ztarders, con el mapa «tv:nivel:dificultad»
do $do$ declare f text; g text; begin
  f := replace(pg_get_functiondef('private.zt_abre(uuid,text,boolean)'::regprocedure), chr(13), '');
  g := replace(f, E'begin\n  if p_map is null', E'begin\n  if p_map ~ ''^tv:([0-9]|1[01]|99):[0-2]$'' then if split_part(p_map, '':'', 2) = ''99'' or private.tv_abierto(uid, split_part(p_map, '':'', 2)::int, split_part(p_map, '':'', 3)::int) then return; end if; raise exception ''BAD_GAME''; end if;\n  if p_map is null'); if g = f then raise exception 'abre'; end if; execute g;
  f := replace(pg_get_functiondef('public.zt_partida(uuid)'::regprocedure), chr(13), '');
  g := replace(f, 'values (uid, ''ztarders'', private.today(), true, p_room, r.map, r.hard)', 'values (uid, case when r.map like ''tv:%'' then ''torreverso'' else ''ztarders'' end, private.today(), r.map not like ''tv:%'', p_room, replace(r.map, ''tv:'', ''''), r.hard)'); if g = f then raise exception 'partida'; end if; execute g;
  f := replace(pg_get_functiondef('public.zt_invitar(uuid,uuid)'::regprocedure), chr(13), '');
  g := replace(replace(f, ''' te invita a Ztarders''', ''' te invita a '' || case when exists (select 1 from private.zt_rooms where id = p_room and map like ''tv:%'') then ''Torreverso'' else ''Ztarders'' end'), '''#/ztarders''', 'case when exists (select 1 from private.zt_rooms where id = p_room and map like ''tv:%'') then ''#/torreverso'' else ''#/ztarders'' end'); if g = f then raise exception 'invitar'; end if; execute g;
  f := replace(pg_get_functiondef('public.zt_inicio()'::regprocedure), chr(13), '');
  g := replace(replace(f, 'where r.status = ''open'' and r.host <> auth.uid()', 'where r.map not like ''tv:%'' and r.status = ''open'' and r.host <> auth.uid()'), 'and i.played and r.status = ''live'' and exists', 'and i.played and r.map not like ''tv:%'' and r.status = ''live'' and exists'); if g = f then raise exception 'inicio'; end if; execute g;
  f := replace(pg_get_functiondef('public.duel_ping()'::regprocedure), chr(13), '');
  g := replace(f, '''zt'', (select json_build_object(''id'', r.id, ''who'', p.display_name)', '''zt'', (select json_build_object(''id'', r.id, ''map'', r.map, ''who'', p.display_name)'); if g = f then raise exception 'ping'; end if; execute g;
end $do$;
revoke all on function private.tv_abierto(uuid, int, int) from public, anon, authenticated;
revoke all on function public.tv_empieza(integer, integer), public.tv_acaba(uuid, integer, integer, integer), public.tv_fusion(text), public.tv_inicio() from public, anon;
grant execute on function public.tv_empieza(integer, integer), public.tv_acaba(uuid, integer, integer, integer), public.tv_fusion(text), public.tv_inicio() to authenticated;
notify pgrst, 'reload schema';
