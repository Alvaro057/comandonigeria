-- Tu canción de Pisa Alpargatas en equipo: salas «co:pisa:dificultad». El archivo va de móvil a móvil; aquí solo se apunta la partida
alter table private.mc_runs add column if not exists room uuid;
create or replace function public.mc_junto(p_room uuid) returns uuid language plpgsql security definer set search_path to '' as $function$
declare uid uuid := auth.uid(); r private.zt_rooms; i uuid; begin
  if not private.is_member() then raise exception 'NO_MEMBER'; end if;
  select r1.* into r from private.zt_in x join private.zt_rooms r1 on r1.id = x.room where r1.id = p_room and x.user_id = uid and x.state = 'in' and r1.status <> 'done' and r1.map like 'co:pisa:%'; if not found then raise exception 'ZT_GONE'; end if;
  update private.zt_rooms set status = 'live', started_at = now() where id = p_room and host = uid; update private.zt_in set played = true, at = now() where room = p_room and user_id = uid;
  insert into private.mc_runs (user_id, huella, diff, room) select uid, huella, split_part(r.map, ':', 3), p_room from private.mi_cancion where user_id = r.host returning id into i; if i is null then raise exception 'BAD_RUN'; end if; return i;
end $function$;
-- Paga como tu canción a solas, con un 15 % más por jugar en equipo. Si la canción es tuya, también cuenta para tu récord
create or replace function public.mc_junto_fin(p_run uuid, p_score int, p_combo int, p_marca int) returns json language plpgsql security definer set search_path to '' as $function$
declare uid uuid := auth.uid(); r private.mc_runs; m private.mi_cancion; n int; g int := 0; old int; begin
  perform 1 from public.profiles where id = uid for update; if not found then raise exception 'NO_MEMBER'; end if;
  select * into r from private.mc_runs where id = p_run and user_id = uid and room is not null and score is null and at > now() - interval '40 minutes' for update; if not found then raise exception 'BAD_RUN'; end if;
  select c.* into m from private.mi_cancion c join private.zt_in x on x.user_id = c.user_id and x.room = r.room where c.huella = r.huella order by c.user_id = uid desc limit 1; if not found then raise exception 'BAD_RUN'; end if;
  n := (m.notas ->> r.diff)::int; if p_score is null or p_score not between 0 and n * 200 or p_combo is null or p_combo not between 0 and n or extract(epoch from now() - r.at) < m.segs * 0.9 then raise exception 'BAD_SCORE'; end if;
  update private.mc_runs set score = p_score where id = r.id;
  if m.user_id = uid then old := coalesce((m.marcas -> r.diff ->> 's')::int, 0); if p_score > old then update private.mi_cancion set marcas = marcas || jsonb_build_object(r.diff, jsonb_build_object('s', p_score, 'c', p_combo, 'm', greatest(0, least(2, coalesce(p_marca, 0))))) where user_id = uid; end if; end if;
  if p_score >= n * 15 then g := private.count_play(uid, ceil(1.15 * private.bits_cancion(p_score::numeric / n, r.diff, m.segs * least(1, n / (m.segs * 0.5))))::int); update public.profiles set games_played = games_played + 1 where id = uid; end if;
  return json_build_object('bits', g, 'valid', p_score >= n * 15);
end $function$;
revoke all on function public.mc_junto(uuid), public.mc_junto_fin(uuid, int, int, int) from public, anon; grant execute on function public.mc_junto(uuid), public.mc_junto_fin(uuid, int, int, int) to authenticated;
do $p$
declare x record; d text; begin
  for x in select * from (values
    ('private.zt_abre(uuid,text,boolean)', 'if p_map = ''co:huida'' or', 'if p_map = ''co:huida'' or (p_map ~ ''^co:pisa:[enhx]$'' and exists (select 1 from private.mi_cancion where user_id = uid)) or'),
    ('public.zt_invitar(uuid,uuid)', 'like ''co:chapa:%'') then ''Fútbol Chapa'' when', 'like ''co:chapa:%'') then ''Fútbol Chapa'' when exists (select 1 from private.zt_rooms where id = p_room and map like ''co:pisa:%'') then ''Pisa Alpargatas con su canción'' when'),
    ('public.zt_invitar(uuid,uuid)', 'like ''co:chapa:%'') then ''#/chapas'' when', 'like ''co:chapa:%'') then ''#/chapas'' when exists (select 1 from private.zt_rooms where id = p_room and map like ''co:pisa:%'') then ''#/pisa'' when'),
    ('public.co_inicio()', 'and r.map not like ''co:chapa:%''', 'and r.map not like ''co:chapa:%'' and r.map not like ''co:pisa:%''')) v(f, a, b) loop
    d := pg_get_functiondef(x.f::regprocedure); if position('co:pisa' in d) > 0 and x.f <> 'public.zt_invitar(uuid,uuid)' then continue; end if; if length(d) - length(replace(d, x.a, '')) <> length(x.a) then raise exception 'No cuadra: % %', x.f, x.a; end if; execute replace(d, x.a, x.b);
  end loop;
end $p$;
notify pgrst, 'reload schema';
