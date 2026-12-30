-- Ztarders: dificultad Clásico, abierta desde el principio y con clasificación propia ('c' + mapa)
alter table public.game_runs add column if not exists clas boolean not null default false;
alter table private.zt_rooms add column if not exists clas boolean not null default false;
drop function if exists public.zt_empieza(text, boolean);
create or replace function public.zt_empieza(p_map text, p_hard boolean, p_clas boolean default false) returns uuid language plpgsql security definer set search_path to '' as $f$
declare i uuid;
begin
  if not private.is_member() then raise exception 'NO_MEMBER'; end if; perform private.zt_abre(auth.uid(), p_map, p_hard);
  insert into public.game_runs (user_id, game, day, daily, map, hard, clas) values (auth.uid(), 'ztarders', private.today(), true, p_map, coalesce(p_hard, false), coalesce(p_clas, false) and not coalesce(p_hard, false)) returning id into i; return i;
end $f$;
do $m$ declare d text; n text; begin
  d := pg_get_functiondef('public.zt_crear(text,boolean)'::regprocedure);
  n := replace(replace(replace(d, 'p_hard boolean DEFAULT false)', 'p_hard boolean DEFAULT false, p_clas boolean DEFAULT false)'), '(host, map, hard)', '(host, map, hard, clas)'), 'coalesce(p_hard, false))', 'coalesce(p_hard, false), coalesce(p_clas, false) and not coalesce(p_hard, false))');
  if position('hard, clas)' in n) = 0 or position('and not coalesce' in n) = 0 or position('p_clas boolean' in n) = 0 then raise exception 'zt_crear'; end if; drop function public.zt_crear(text, boolean); execute n;
  d := pg_get_functiondef('private.zt_view(uuid,uuid)'::regprocedure); n := replace(d, '''hard'', r.hard,', '''hard'', r.hard, ''clas'', r.clas,'); if n = d then raise exception 'zt_view'; end if; execute n;
  d := pg_get_functiondef('public.zt_partida(uuid)'::regprocedure); n := replace(replace(d, 'team, map, hard)', 'team, map, hard, clas)'), ' r.hard) returning', ' r.hard, r.clas) returning'); if position('r.hard, r.clas)' in n) = 0 or position('map, hard, clas)' in n) = 0 then raise exception 'zt_partida'; end if; execute n;
  d := pg_get_functiondef('public.zt_avanza(uuid,text,integer,integer)'::regprocedure); n := replace(replace(replace(d, 'case when r.hard then ''p'' || m else m end', 'case when r.hard then ''p'' || m when r.clas then ''c'' || m else m end'), 'case when r.hard then 0 else p_step end', 'case when r.hard or r.clas then 0 else p_step end'), 'if r.hard and p_step', 'if (r.hard or r.clas) and p_step'); if position('''c'' || m' in n) = 0 or position('(r.hard or r.clas) and' in n) = 0 or position('r.hard or r.clas then 0' in n) = 0 then raise exception 'zt_avanza'; end if; execute n;
  d := pg_get_functiondef('private.zt_abre(uuid,text,boolean)'::regprocedure); n := replace(d, 'map = p_map and tope', 'map in (p_map, ''c'' || p_map) and tope'); if n = d then raise exception 'zt_abre'; end if; execute n;
  d := pg_get_functiondef('public.zt_inicio()'::regprocedure); n := replace(replace(replace(d, '''hard'', r.hard,', '''hard'', r.hard, ''clas'', r.clas,'), '''hard'', t.hard,', '''hard'', t.hard, ''clas'', t.clas,'), 'select r.round, r.map, r.hard, row_number() over (partition by r.map, r.hard ', 'select r.round, r.map, r.hard, r.clas, row_number() over (partition by r.map, r.hard, r.clas '); if position('r.hard, r.clas order' in n) = 0 or position('t.clas' in n) = 0 then raise exception 'zt_inicio'; end if; execute n;
end $m$;
revoke all on function public.zt_empieza(text, boolean, boolean) from public, anon; grant execute on function public.zt_empieza(text, boolean, boolean) to authenticated;
revoke all on function public.zt_crear(text, boolean, boolean) from public, anon; grant execute on function public.zt_crear(text, boolean, boolean) to authenticated;
notify pgrst, 'reload schema';
