-- Última Navidad, modo pesadilla, seguir una partida y equipos que aguantan si alguien se cae
alter table public.game_runs add column if not exists map text, add column if not exists hard boolean not null default false, add column if not exists seen timestamptz;
alter table private.zt_rooms add column if not exists map text not null default 'casino', add column if not exists hard boolean not null default false;
alter table private.zt_eggs add column if not exists map text not null default 'casino';
alter table private.zt_avance add column if not exists tope int not null default 0;
update private.zt_avance a set tope = greatest(a.tope, a.round, coalesce((select max(r.round) from private.zt_in i join private.zt_rooms r on r.id = i.room where i.user_id = a.user_id and i.played), 0)) where a.map = 'casino';
insert into private.zt_avance (user_id, map, tope) select i.user_id, 'casino', max(r.round) from private.zt_in i join private.zt_rooms r on r.id = i.room where i.played and r.round > 0 group by i.user_id on conflict do nothing;

-- Quién puede abrir un mapa: Última Navidad es para siempre de quien haya pagado algún pase
create function private.zt_puede(uid uuid, p_map text) returns boolean language sql stable security definer set search_path to '' as $$ select p_map = 'casino' or (p_map = 'navidad' and exists (select 1 from public.user_passes where user_id = uid and paid)) $$;
create function private.zt_abre(uid uuid, p_map text, p_hard boolean) returns void language plpgsql stable security definer set search_path to '' as $$
begin
  if p_map is null or p_map not in ('casino', 'navidad') then raise exception 'BAD_GAME'; end if;
  if not private.zt_puede(uid, p_map) then raise exception 'ZT_PASE'; end if;
  if p_hard and not exists (select 1 from private.zt_avance where user_id = uid and map = p_map and tope >= 15) then raise exception 'ZT_DURO'; end if;
end $$;

create function public.zt_empieza(p_map text, p_hard boolean) returns uuid language plpgsql security definer set search_path to '' as $$
declare i uuid;
begin
  if not private.is_member() then raise exception 'NO_MEMBER'; end if; perform private.zt_abre(auth.uid(), p_map, p_hard);
  insert into public.game_runs (user_id, game, day, daily, map, hard) values (auth.uid(), 'ztarders', private.today(), true, p_map, coalesce(p_hard, false)) returning id into i; return i;
end $$;
-- Seguir otro día: el reloj de la partida continúa donde se quedó
create function public.zt_sigue(p_run uuid) returns uuid language plpgsql security definer set search_path to '' as $$
declare r public.game_runs;
begin
  select * into r from public.game_runs where id = p_run and user_id = auth.uid() and game = 'ztarders' and team is null and score is null and seen is not null and seen > now() - interval '30 days' for update; if not found then raise exception 'BAD_RUN'; end if;
  update public.game_runs set started_at = now() - least(r.seen - r.started_at, interval '10 hours'), seen = now(), day = private.today() where id = p_run; return p_run;
end $$;

create or replace function private.zt_view(p_room uuid, uid uuid) returns jsonb language sql stable security definer set search_path to '' as $$
  select jsonb_build_object('id', r.id, 'status', r.status, 'host', r.host = uid, 'boss', r.host, 'who', (select display_name from public.profiles where id = r.host), 'me', uid, 'map', r.map, 'hard', r.hard,
    'all', (select coalesce(jsonb_agg(jsonb_build_object('id', p.id, 'who', p.display_name, 'state', case when i.state = 'in' and i.at < now() - interval '25 seconds' then 'out' else i.state end) order by p.id = r.host desc, i.at, p.display_name), '[]') from private.zt_in i join public.profiles p on p.id = i.user_id where i.room = r.id))
  from private.zt_rooms r where r.id = p_room $$;

-- Relevo: si quien lleva la partida ya no está, pasa a otro de los que siguen dentro
create function private.zt_relevo(p_room uuid, p_now boolean) returns void language plpgsql security definer set search_path to '' as $$
declare r private.zt_rooms; n uuid;
begin
  select * into r from private.zt_rooms where id = p_room and status = 'live' for update; if not found then return; end if;
  if not p_now and exists (select 1 from private.zt_in where room = r.id and user_id = r.host and state = 'in' and at > now() - interval '12 seconds') then return; end if;
  select user_id into n from private.zt_in where room = r.id and user_id <> r.host and state = 'in' and played and at > now() - interval '12 seconds' order by user_id limit 1;
  if n is not null then update private.zt_rooms set host = n where id = r.id; elsif p_now then update private.zt_rooms set status = 'done' where id = r.id; end if;
end $$;

drop function public.zt_crear();
create function public.zt_crear(p_map text default 'casino', p_hard boolean default false) returns jsonb language plpgsql security definer set search_path to '' as $$
declare uid uuid := auth.uid(); i uuid;
begin
  perform 1 from public.profiles where id = uid for update; if not found then raise exception 'NO_MEMBER'; end if; perform private.zt_abre(uid, p_map, p_hard);
  if (select count(*) from private.zt_rooms where host = uid and created_at > now() - interval '1 minute') >= 6 then raise exception 'VS_FAST'; end if;
  update private.zt_rooms set status = 'done' where host = uid and status <> 'done'; update private.zt_in x set state = 'out' from private.zt_rooms r where r.id = x.room and x.user_id = uid and r.status = 'open' and x.state = 'in';
  delete from private.zt_signals where at < now() - interval '1 hour';
  insert into private.zt_rooms (host, map, hard) values (uid, p_map, coalesce(p_hard, false)) returning id into i; insert into private.zt_in (room, user_id, state) values (i, uid, 'in'); return private.zt_view(i, uid);
end $$;

create or replace function public.zt_responder(p_room uuid, p_ok boolean) returns jsonb language plpgsql security definer set search_path to '' as $$
declare uid uuid := auth.uid(); r private.zt_rooms;
begin
  if not private.is_member() then raise exception 'NO_MEMBER'; end if;
  select * into r from private.zt_rooms where id = p_room for update; if not found then raise exception 'ZT_GONE'; end if;
  if not p_ok then update private.zt_in set state = 'no', at = now() where room = p_room and user_id = uid and state = 'asked'; return null; end if;
  -- Volver a una partida en marcha de la que uno se ha caído
  if r.status = 'live' and exists (select 1 from private.zt_in where room = r.id and user_id = uid and played) then
    if not exists (select 1 from private.zt_in where room = r.id and user_id <> uid and state = 'in' and played and at > now() - interval '12 seconds') then raise exception 'ZT_GONE'; end if;
    if r.host = uid then perform private.zt_relevo(r.id, true); end if;
    update private.zt_in set state = 'in', at = now() where room = r.id and user_id = uid; return private.zt_view(r.id, uid);
  end if;
  if r.status <> 'open' or not exists (select 1 from private.zt_in where room = r.id and user_id = r.host and state = 'in' and at > now() - interval '40 seconds') then raise exception 'ZT_GONE'; end if;
  if (select count(*) from private.zt_in where room = r.id and state = 'in' and at > now() - interval '25 seconds' and user_id <> uid) >= 4 then raise exception 'ZT_FULL'; end if;
  update private.zt_rooms set status = 'done' where host = uid and status = 'open' and id <> r.id;
  insert into private.zt_in (room, user_id, state) values (r.id, uid, 'in') on conflict (room, user_id) do update set state = 'in', at = now(); return private.zt_view(r.id, uid);
end $$;

create or replace function public.zt_salir(p_room uuid) returns void language plpgsql security definer set search_path to '' as $$
begin
  update private.zt_in set state = 'out', at = now() where room = p_room and user_id = auth.uid() and state <> 'no';
  update private.zt_rooms set status = 'done' where id = p_room and host = auth.uid() and status = 'open'; if exists (select 1 from private.zt_rooms where id = p_room and host = auth.uid() and status = 'live') then perform private.zt_relevo(p_room, true); end if;
end $$;

create or replace function public.zt_partida(p_room uuid) returns uuid language plpgsql security definer set search_path to '' as $$
declare uid uuid := auth.uid(); i uuid; r private.zt_rooms;
begin
  if not private.is_member() then raise exception 'NO_MEMBER'; end if;
  select r1.* into r from private.zt_in x join private.zt_rooms r1 on r1.id = x.room where r1.id = p_room and x.user_id = uid and x.state = 'in' and r1.status <> 'done'; if not found then raise exception 'ZT_GONE'; end if;
  -- Quien vuelve sigue con la suya
  if r.status = 'live' and r.host <> uid then select id into i from public.game_runs where user_id = uid and team = p_room and score is null and started_at > coalesce(r.started_at, now()) - interval '30 seconds' order by started_at desc limit 1; if i is not null then return i; end if; end if;
  update private.zt_rooms set status = 'live', started_at = now() where id = p_room and host = uid; update private.zt_in set played = true, at = now() where room = p_room and user_id = uid;
  insert into public.game_runs (user_id, game, day, daily, team, map, hard) values (uid, 'ztarders', private.today(), true, p_room, r.map, r.hard) returning id into i; return i;
end $$;

-- Avance: la ronda manda en la clasificación si se juega solo; el tope cuenta también en equipo y abre la pesadilla y el traje
create or replace function public.zt_avanza(p_run uuid, p_map text, p_round int, p_step int) returns void language plpgsql security definer set search_path to '' as $$
declare r public.game_runs; q int; t int; m text;
begin
  select * into r from public.game_runs where id = p_run and user_id = auth.uid() and game = 'ztarders' and started_at > now() - interval '12 hours'; if not found or p_map !~ '^[a-z]{2,20}$' or p_step not between 0 and 12 then raise exception 'BAD_RUN'; end if;
  m := coalesce(r.map, 'casino'); t := greatest(0, least(p_round, 2 + floor(extract(epoch from now() - r.started_at) / 12)::int)); q := case when r.team is null then t else 0 end;
  update public.game_runs set seen = now() where id = r.id and score is null;
  insert into private.zt_avance as a (user_id, map, round, step, tope) values (r.user_id, case when r.hard then 'p' || m else m end, q, case when r.hard then 0 else p_step end, t) on conflict (user_id, map) do update set at = case when excluded.round > a.round then now() else a.at end, round = greatest(a.round, excluded.round), step = greatest(a.step, excluded.step), tope = greatest(a.tope, excluded.tope);
  if r.hard and p_step > 0 then update private.zt_avance set step = greatest(step, p_step) where user_id = r.user_id and map = m; end if;
  if m = 'navidad' and t >= 15 then insert into public.user_accessories (user_id, accessory_id) select r.user_id, id from public.accessories where kind = 'zpiel' and style = 'duende' on conflict do nothing; end if;
end $$;

insert into public.accessories (kind, style, name, price, active, exclusive) select v.k, v.s, v.n, 1000, false, true from (values ('zpiel', 'duende', 'Duende del turno de noche'), ('zpiel', 'krampus', 'Krampus'), ('zarma', 'caramelo', 'Bastón de caramelo'), ('zluz', 'aurora', 'Aurora boreal'), ('zmuerte', 'ventisca', 'Ventisca'), ('title', 'La cama de más', 'La cama de más')) v(k, s, n) where not exists (select 1 from public.accessories a where a.kind = v.k and a.style = v.s);

create or replace function public.ztarders_botin(p_run uuid) returns json language plpgsql security definer set search_path to '' as $$
declare a public.accessories; uid uuid := auth.uid(); fst int := 0; m text;
begin
  if not private.is_member() then raise exception 'NO_MEMBER'; end if; perform 1 from public.profiles where id = uid for update;
  select coalesce(map, 'casino') into m from public.game_runs where id = p_run and user_id = uid and game = 'ztarders' and score is null and started_at < now() - interval '4 minutes'; if m is null or exists (select 1 from private.zt_eggs where run = p_run) then raise exception 'BAD_RUN'; end if;
  insert into public.user_accessories (user_id, accessory_id) select uid, id from public.accessories where exclusive and theme is null and ((m = 'casino' and ((kind = 'title' and style = 'Quebró la banca') or (kind = 'mascota' and style = 'ztarder'))) or (m = 'navidad' and kind = 'title' and style = 'La cama de más')) on conflict do nothing; get diagnostics fst = row_count;
  -- Primero lo propio del mapa; el duende se gana por rondas y lo de Navidad solo sale en su mapa
  select x.* into a from public.accessories x, lateral (select (x.kind, x.style) in (('zpiel', 'krampus'), ('zarma', 'caramelo'), ('zluz', 'aurora'), ('zmuerte', 'ventisca')) nav) k where x.kind in ('zpiel', 'zarma', 'zmuerte', 'zluz') and not x.active and x.exclusive and not (x.kind = 'zpiel' and x.style = 'duende') and (m = 'navidad' or not k.nav) and not exists (select 1 from public.user_accessories u where u.user_id = uid and u.accessory_id = x.id) order by (m = 'navidad' and k.nav) desc, random() limit 1;
  insert into private.zt_eggs (run, user_id, item, map) values (p_run, uid, a.id, m);
  if a.id is null then perform private.give(uid, 'bits', 60); return json_build_object('name', '60 bits', 'first', fst > 0); end if;
  insert into public.user_accessories (user_id, accessory_id) values (uid, a.id); return json_build_object('kind', a.kind, 'style', a.style, 'name', a.name, 'first', fst > 0);
end $$;

do $$ declare d text; o text; begin
  o := replace(pg_get_functiondef('public.ztarders_home'::regproc), chr(13), ''); d := replace(o, '''hunters'',', '''nav'', private.zt_puede(auth.uid(), ''navidad''), ''eggmap'', (select coalesce(json_object_agg(map, n), ''{}'') from (select map, count(*) n from private.zt_eggs where user_id = auth.uid() group by map) z), ''caza'', (select coalesce(json_agg(json_build_object(''map'', x.map, ''who'', x.display_name, ''n'', x.n) order by x.n desc, x.f), ''[]'') from (select e.map, p.display_name, count(*) n, min(e.at) f from private.zt_eggs e join public.profiles p on p.id = e.user_id group by e.map, p.display_name) x), ''hunters'','); if d = o then raise exception 'H1'; end if; o := d;
  d := replace(d, '''secret'', not a.active,', '''secret'', not a.active, ''how'', case when a.style = ''duende'' then ''Ronda 15 en Última Navidad'' when (a.kind, a.style) in ((''zpiel'', ''krampus''), (''zarma'', ''caramelo''), (''zluz'', ''aurora''), (''zmuerte'', ''ventisca'')) then ''Secreto de Última Navidad'' end,'); if d = o then raise exception 'H2'; end if; execute d;
  o := replace(pg_get_functiondef('public.zt_inicio'::regproc), chr(13), ''); d := replace(o, '''step'', a.step)', '''step'', a.step, ''tope'', a.tope)'); if d = o then raise exception 'I1'; end if; o := d;
  d := replace(d, '''id'', r.id, ''who'', p.display_name, ''n'',', '''id'', r.id, ''map'', r.map, ''hard'', r.hard, ''who'', p.display_name, ''n'','); if d = o then raise exception 'I2'; end if; o := d;
  d := replace(d, '''round'', t.round, ''who'', t.w', '''round'', t.round, ''map'', t.map, ''hard'', t.hard, ''who'', t.w'); if d = o then raise exception 'I3'; end if; o := d;
  d := replace(d, 'from (select r.round, r.started_at at,', 'from (select r.round, r.map, r.hard, row_number() over (partition by r.map, r.hard order by r.round desc, r.started_at) pos, r.started_at at,'); if d = o then raise exception 'I4'; end if; o := d;
  d := replace(d, 'order by r.round desc, r.started_at limit 5) t)', ') t where t.pos <= 5), ''back'', (select jsonb_build_object(''id'', r.id, ''map'', r.map, ''hard'', r.hard, ''who'', (select p.display_name from private.zt_in o join public.profiles p on p.id = o.user_id where o.room = r.id and o.user_id <> auth.uid() and o.state = ''in'' and o.at > now() - interval ''12 seconds'' limit 1)) from private.zt_in i join private.zt_rooms r on r.id = i.room where i.user_id = auth.uid() and i.played and r.status = ''live'' and exists (select 1 from private.zt_in o where o.room = r.id and o.user_id <> auth.uid() and o.state = ''in'' and o.played and o.at > now() - interval ''12 seconds'') order by r.started_at desc limit 1)'); if d = o then raise exception 'I5'; end if; execute d;
  o := replace(pg_get_functiondef('public.zt_sala'::regproc), chr(13), ''); d := replace(o, '  for m in select', '  perform private.zt_relevo(p_room, false);
  for m in select'); if d = o then raise exception 'S'; end if; execute d;
  o := replace(pg_get_functiondef('public.zt_bajas'::regproc), chr(13), ''); d := replace(replace(o, '''fichas'', ''rayo''', '''fichas'', ''rayo'', ''carbon'', ''ballesta'', ''bolas'''), '3 hours', '12 hours'); if d = o then raise exception 'B'; end if; execute d;
  o := replace(pg_get_functiondef('public.finish_game'::regproc), chr(13), ''); d := replace(o, 'started_at > now() - interval ''3 hours''', 'started_at > now() - case when game = ''ztarders'' then interval ''12 hours'' else interval ''3 hours'' end'); if d = o then raise exception 'F'; end if; execute d;
end $$;
revoke all on function private.zt_puede(uuid, text), private.zt_abre(uuid, text, boolean), private.zt_relevo(uuid, boolean), public.zt_empieza(text, boolean), public.zt_sigue(uuid), public.zt_crear(text, boolean) from public, anon;
revoke all on function private.zt_puede(uuid, text), private.zt_abre(uuid, text, boolean), private.zt_relevo(uuid, boolean) from authenticated;
grant execute on function public.zt_empieza(text, boolean), public.zt_sigue(uuid), public.zt_crear(text, boolean) to authenticated;
notify pgrst, 'reload schema';
