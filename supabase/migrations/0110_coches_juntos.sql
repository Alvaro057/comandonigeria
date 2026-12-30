-- Carreras de noche: circuitos que se compran con bits y partidas de 2 a 4 (huir juntos o correr entre amigos)
create or replace function private.co_precio(p_k text) returns integer language sql immutable set search_path to '' as $f$ select case p_k when 'relente' then 0 when 'umbria' then 0 when 'avispa' then 0 when 'macarra' then 150 when 'robado' then 300
  when 'cciudad' then 0 when 'cpuerto' then 120 when 'ccosta' then 150 when 'cdesierto' then 150 when 'cferia' then 200 when 'cpolo' then 200 when 'carcoiris' then 350 end; $f$;
create or replace function private.co_mio(uid uuid, p_k text) returns boolean language sql stable set search_path to '' as $f$ select coalesce(private.co_precio(p_k) = 0 or exists (select 1 from private.co_coches where user_id = uid and k = p_k), false); $f$;
revoke all on function private.co_mio(uuid, text) from public, anon, authenticated;
alter table private.co_marcas add column if not exists circuito text not null default 'ciudad';
alter table private.co_marcas add column if not exists team uuid;
alter table private.co_marcas add column if not exists ronda timestamptz;   -- salida de esa partida: una sala puede jugar varias
create or replace function public.co_inicio() returns json language sql stable security definer set search_path to '' as $f$
  select case when private.is_member() then json_build_object('bits', (select bits from public.profiles where id = auth.uid()),
    'precios', (select json_object_agg(k, private.co_precio(k)) from unnest(array['macarra', 'robado', 'cpuerto', 'ccosta', 'cdesierto', 'cferia', 'cpolo', 'carcoiris']) k),
    'coches', (select coalesce(json_agg(k), '[]') from private.co_coches where user_id = auth.uid()),
    'retos', (select coalesce(json_agg(reto order by reto), '[]') from private.co_retos where user_id = auth.uid()),
    'huida', (select max(valor) from private.co_marcas where user_id = auth.uid() and modo = 'huida' and team is null), 'carrera', (select min(valor) from private.co_marcas where user_id = auth.uid() and modo = 'carrera' and circuito = 'ciudad'),
    'semana', (select coalesce(json_agg(json_build_object('who', p.display_name, 'me', p.id = auth.uid(), 'v', x.valor, 'c', x.coche) order by x.valor desc), '[]') from (select distinct on (user_id) user_id, valor, coche from private.co_marcas where modo = 'huida' and team is null and week = private.week_of(private.today()) order by user_id, valor desc) x join public.profiles p on p.id = x.user_id),
    'equipos', (select coalesce(json_agg(json_build_object('who', y.w, 'v', y.v) order by y.v desc), '[]') from (select x.team, sum(x.v) v, json_agg(p.display_name order by p.display_name) w from (select distinct on (team, ronda, user_id) team, ronda, user_id, valor v from private.co_marcas where modo = 'huida' and team is not null and week = private.week_of(private.today()) order by team, ronda, user_id, valor desc) x join public.profiles p on p.id = x.user_id group by x.team, x.ronda having count(*) > 1 order by 2 desc limit 10) y),
    'tiempos', (select coalesce(json_agg(json_build_object('who', p.display_name, 'me', p.id = auth.uid(), 'v', x.valor, 'c', x.coche, 'z', x.circuito) order by x.valor), '[]') from (select distinct on (circuito, user_id) circuito, user_id, valor, coche from private.co_marcas where modo = 'carrera' order by circuito, user_id, valor) x join public.profiles p on p.id = x.user_id),
    'salas', (select coalesce(json_agg(json_build_object('id', r.id, 'map', r.map, 'who', p.display_name, 'n', (select count(*) from private.zt_in i where i.room = r.id and i.state = 'in' and i.at > now() - interval '25 seconds')) order by r.created_at desc), '[]') from private.zt_rooms r join public.profiles p on p.id = r.host join private.zt_in h on h.room = r.id and h.user_id = r.host and h.state = 'in' and h.at > now() - interval '25 seconds' where r.map like 'co:%' and r.status = 'open' and r.host <> auth.uid()),
    'vuelve', (select json_build_object('id', r.id, 'map', r.map) from private.zt_in i join private.zt_rooms r on r.id = i.room where i.user_id = auth.uid() and i.played and r.status = 'live' and r.map = 'co:huida' and exists (select 1 from private.zt_in o where o.room = r.id and o.user_id <> auth.uid() and o.state = 'in' and o.played and o.at > now() - interval '12 seconds') order by r.started_at desc limit 1)) end; $f$;
-- Se queda también la de dos datos, que es la que llaman las versiones de antes
create or replace function public.co_empieza(p_modo text, p_coche text, p_circuito text) returns uuid language plpgsql security definer set search_path to '' as $f$
declare i uuid;
begin
  if not private.is_member() then raise exception 'NO_MEMBER'; end if;
  if p_modo is null or p_modo not in ('huida', 'carrera') or p_coche is null or p_coche like 'c%' or not private.co_mio(auth.uid(), p_coche) or p_circuito is null or not private.co_mio(auth.uid(), 'c' || p_circuito) then raise exception 'BAD_GAME'; end if;
  insert into public.game_runs (user_id, game, day, daily, map) values (auth.uid(), 'coches', private.today(), false, p_modo || ':' || p_coche || ':' || case when p_modo = 'huida' then 'ciudad' else p_circuito end) returning id into i; return i;
end $f$;
-- En equipo la partida la abre la sala. Correr en el circuito de quien invita no exige tenerlo
create or replace function public.co_equipo(p_room uuid, p_coche text) returns uuid language plpgsql security definer set search_path to '' as $f$
declare i uuid; m text; k text := case when p_coche is not null and p_coche not like 'c%' and private.co_mio(auth.uid(), p_coche) then p_coche else 'relente' end;
begin
  select map into m from private.zt_rooms where id = p_room; if m is null or m not like 'co:%' then raise exception 'BAD_GAME'; end if;
  i := public.zt_partida(p_room); update public.game_runs set map = split_part(m, ':', 2) || ':' || k || ':' || coalesce(nullif(split_part(m, ':', 3), ''), 'ciudad') where id = i and user_id = auth.uid() and score is null; return i;
end $f$;
create or replace function public.co_acaba(p_run uuid, p_valor integer, p_segs integer, p_retos integer[]) returns json language plpgsql security definer set search_path to '' as $f$
declare uid uuid := auth.uid(); r public.game_runs; m text; z text; secs numeric; mejor int; earned int; gain int := 0; nb int := 0; nr int := 0; rec boolean := false; pu int; ro timestamptz;
begin
  perform 1 from public.profiles where id = uid for update; if not found then raise exception 'NO_MEMBER'; end if;
  select * into r from public.game_runs where id = p_run and user_id = uid and game = 'coches' and score is null and started_at > now() - interval '3 hours' for update; if not found then raise exception 'BAD_RUN'; end if;
  m := split_part(r.map, ':', 1); z := coalesce(nullif(split_part(r.map, ':', 3), ''), 'ciudad'); secs := extract(epoch from now() - r.started_at) + 3;
  if p_valor is null or p_segs is null or p_segs < 0 or p_segs > secs or p_valor < 0 or (m = 'huida' and p_valor > 3000 + p_segs * 3000) or (m = 'carrera' and (p_valor not between 500 and 9000 or p_valor / 10 > secs or p_segs < p_valor / 10 - 2)) or coalesce(cardinality(p_retos), 0) > 30 then raise exception 'BAD_SCORE'; end if;
  if m = 'huida' then
    if r.team is null then select max(valor) into mejor from private.co_marcas where user_id = uid and modo = m and team is null; rec := p_valor > coalesce(mejor, 0); else select started_at into ro from private.zt_rooms where id = r.team; end if;
    with n as (insert into private.co_retos (user_id, reto) select distinct uid, x from unnest(p_retos) x where x between 0 and 29 on conflict do nothing returning 1) select count(*) into nr from n;
  else select min(valor) into mejor from private.co_marcas where user_id = uid and modo = m and circuito = z; rec := mejor is null or p_valor < mejor; end if;
  if p_valor > 0 then insert into private.co_marcas (run, user_id, modo, valor, coche, week, circuito, team, ronda) values (r.id, uid, m, p_valor, split_part(r.map, ':', 2), private.week_of(private.today()), z, r.team, ro); end if;
  select coalesce(sum(dust), 0) into earned from public.game_runs where user_id = uid and day = r.day;
  if p_segs >= 15 then gain := greatest(0, least(4 + least(21, p_segs / 8), 120 - earned)); end if;
  update public.game_runs set score = p_valor, dust = gain where id = r.id;
  update public.profiles set dust = dust + gain, bits = bits + nr * 3, games_played = games_played + case when p_segs >= 15 then 1 else 0 end where id = uid;
  if p_segs >= 25 then nb := private.count_play(uid); end if;
  if m = 'huida' and r.team is null then select count(*) + 1 into pu from (select user_id, max(valor) v from private.co_marcas where modo = m and team is null and week = private.week_of(private.today()) and user_id <> uid group by 1) x where x.v > p_valor;
  elsif m = 'carrera' then select count(*) + 1 into pu from (select user_id, min(valor) v from private.co_marcas where modo = m and circuito = z and user_id <> uid group by 1) x where x.v < p_valor; end if;
  return json_build_object('dust', gain, 'bits', nb, 'premio', nr * 3, 'nuevos', nr, 'record', rec, 'puesto', pu, 'total', (select bits from public.profiles where id = uid));
end $f$;
-- Las salas son las de Ztarders, con el mapa «co:huida» o «co:carrera:circuito»
do $do$ declare f text; g text; begin
  f := replace(pg_get_functiondef('private.zt_abre(uuid,text,boolean)'::regprocedure), chr(13), '');
  g := replace(f, E'begin\n  if p_map ~', E'begin\n  if p_map ~ ''^co:'' then if p_map = ''co:huida'' or (p_map ~ ''^co:carrera:[a-z]{2,12}$'' and private.co_mio(uid, ''c'' || split_part(p_map, '':'', 3))) then return; end if; raise exception ''BAD_GAME''; end if;\n  if p_map ~'); if g = f then raise exception 'abre'; end if; execute g;
  f := replace(pg_get_functiondef('public.zt_partida(uuid)'::regprocedure), chr(13), '');
  g := replace(replace(replace(f, 'case when r.map like ''tv:%'' then ''torreverso'' else', 'case when r.map like ''co:%'' then ''coches'' when r.map like ''tv:%'' then ''torreverso'' else'), 'r.map not like ''tv:%'', p_room', 'r.map not like ''tv:%'' and r.map not like ''co:%'', p_room'), 'replace(r.map, ''tv:'', '''')', 'replace(replace(r.map, ''tv:'', ''''), ''co:'', '''')'); if g = f then raise exception 'partida'; end if; execute g;
  f := replace(pg_get_functiondef('public.zt_invitar(uuid,uuid)'::regprocedure), chr(13), '');
  g := replace(replace(f, 'case when exists (select 1 from private.zt_rooms where id = p_room and map like ''tv:%'') then ''Torreverso''', 'case when exists (select 1 from private.zt_rooms where id = p_room and map like ''co:%'') then ''Carreras de noche'' when exists (select 1 from private.zt_rooms where id = p_room and map like ''tv:%'') then ''Torreverso'''), 'case when exists (select 1 from private.zt_rooms where id = p_room and map like ''tv:%'') then ''#/torreverso''', 'case when exists (select 1 from private.zt_rooms where id = p_room and map like ''co:%'') then ''#/coches'' when exists (select 1 from private.zt_rooms where id = p_room and map like ''tv:%'') then ''#/torreverso'''); if g = f then raise exception 'invitar'; end if; execute g;
  f := replace(pg_get_functiondef('public.zt_inicio()'::regprocedure), chr(13), '');
  g := replace(f, 'r.map not like ''tv:%''', 'r.map not like ''tv:%'' and r.map not like ''co:%'''); if g = f then raise exception 'inicio'; end if; execute g;
end $do$;
revoke all on function public.co_inicio(), public.co_empieza(text, text, text), public.co_equipo(uuid, text), public.co_acaba(uuid, integer, integer, integer[]) from public, anon;
grant execute on function public.co_inicio(), public.co_empieza(text, text, text), public.co_equipo(uuid, text), public.co_acaba(uuid, integer, integer, integer[]) to authenticated;
notify pgrst, 'reload schema';
