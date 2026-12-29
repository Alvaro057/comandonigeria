-- Ztarders cooperativo: salas de 2 a 4, invitaciones y avisos para conectar los móviles
create table private.zt_rooms (id uuid primary key default gen_random_uuid(), host uuid not null references public.profiles(id) on delete cascade, status text not null default 'open' check (status in ('open', 'live', 'done')), round int not null default 0, created_at timestamptz not null default now(), started_at timestamptz);
create table private.zt_in (room uuid not null references private.zt_rooms(id) on delete cascade, user_id uuid not null references public.profiles(id) on delete cascade, state text not null check (state in ('asked', 'in', 'no', 'out')), played boolean not null default false, at timestamptz not null default now(), primary key (room, user_id));
create table private.zt_signals (id bigserial primary key, room uuid not null references private.zt_rooms(id) on delete cascade, src uuid not null, dst uuid not null, data jsonb not null, at timestamptz not null default now());
create index on private.zt_in (user_id, state); create index on private.zt_signals (room, dst, id);
alter table private.zt_rooms enable row level security; alter table private.zt_in enable row level security; alter table private.zt_signals enable row level security;
revoke all on private.zt_rooms, private.zt_in, private.zt_signals from public, anon, authenticated;
alter table public.game_runs add column if not exists team uuid;

create function private.zt_view(p_room uuid, uid uuid) returns jsonb language sql stable security definer set search_path to '' as $$
  select jsonb_build_object('id', r.id, 'status', r.status, 'host', r.host = uid, 'boss', r.host, 'who', (select display_name from public.profiles where id = r.host), 'me', uid,
    'all', (select coalesce(jsonb_agg(jsonb_build_object('id', p.id, 'who', p.display_name, 'state', case when i.state = 'in' and i.at < now() - interval '25 seconds' then 'out' else i.state end) order by p.id = r.host desc, i.at, p.display_name), '[]') from private.zt_in i join public.profiles p on p.id = i.user_id where i.room = r.id))
  from private.zt_rooms r where r.id = p_room $$;

create function public.zt_crear() returns jsonb language plpgsql security definer set search_path to '' as $$
declare uid uuid := auth.uid(); i uuid;
begin
  perform 1 from public.profiles where id = uid for update; if not found then raise exception 'NO_MEMBER'; end if;
  if (select count(*) from private.zt_rooms where host = uid and created_at > now() - interval '1 minute') >= 6 then raise exception 'VS_FAST'; end if;
  update private.zt_rooms set status = 'done' where host = uid and status <> 'done'; update private.zt_in x set state = 'out' from private.zt_rooms r where r.id = x.room and x.user_id = uid and r.status = 'open' and x.state = 'in';
  delete from private.zt_signals where at < now() - interval '1 hour';
  insert into private.zt_rooms (host) values (uid) returning id into i; insert into private.zt_in (room, user_id, state) values (i, uid, 'in'); return private.zt_view(i, uid);
end $$;

create function public.zt_invitar(p_room uuid, p_user uuid) returns jsonb language plpgsql security definer set search_path to '' as $$
declare uid uuid := auth.uid(); n int;
begin
  perform 1 from private.zt_rooms where id = p_room and host = uid and status = 'open' for update; if not found then raise exception 'ZT_GONE'; end if;
  if p_user = uid or not exists (select 1 from public.profiles where id = p_user) then raise exception 'NO_MEMBER'; end if;
  if (select count(*) from private.zt_in where room = p_room and state = 'asked') >= 12 then raise exception 'ZT_FULL'; end if;
  insert into private.zt_in (room, user_id, state) values (p_room, p_user, 'asked') on conflict (room, user_id) do update set state = 'asked', at = now() where zt_in.state in ('no', 'out') and zt_in.at < now() - interval '10 seconds'; get diagnostics n = row_count;
  if n > 0 then perform private.push(array[p_user], (select display_name from public.profiles where id = uid) || ' te invita a Ztarders', 'Hay una partida en equipo esperándote. Entra desde aquí.', '#/ztarders'); end if;
  return private.zt_view(p_room, uid);
end $$;

create function public.zt_responder(p_room uuid, p_ok boolean) returns jsonb language plpgsql security definer set search_path to '' as $$
declare uid uuid := auth.uid(); r private.zt_rooms;
begin
  if not private.is_member() then raise exception 'NO_MEMBER'; end if;
  select * into r from private.zt_rooms where id = p_room for update; if not found then raise exception 'ZT_GONE'; end if;
  if not p_ok then update private.zt_in set state = 'no', at = now() where room = p_room and user_id = uid and state = 'asked'; return null; end if;
  if r.status <> 'open' or not exists (select 1 from private.zt_in where room = r.id and user_id = r.host and state = 'in' and at > now() - interval '40 seconds') then raise exception 'ZT_GONE'; end if;
  if (select count(*) from private.zt_in where room = r.id and state = 'in' and at > now() - interval '25 seconds' and user_id <> uid) >= 4 then raise exception 'ZT_FULL'; end if;
  update private.zt_rooms set status = 'done' where host = uid and status = 'open' and id <> r.id;
  insert into private.zt_in (room, user_id, state) values (r.id, uid, 'in') on conflict (room, user_id) do update set state = 'in', at = now(); return private.zt_view(r.id, uid);
end $$;

-- Latido de la sala: dice que sigues, entrega tus mensajes y recoge los que te han dejado
create function public.zt_sala(p_room uuid, p_after bigint, p_out jsonb) returns jsonb language plpgsql security definer set search_path to '' as $$
declare uid uuid := auth.uid(); m jsonb;
begin
  update private.zt_in set at = now() where room = p_room and user_id = uid and state = 'in'; if not found then raise exception 'ZT_GONE'; end if;
  for m in select * from jsonb_array_elements(coalesce(p_out, '[]')) limit 8 loop
    if length(m::text) > 20000 or not exists (select 1 from private.zt_in where room = p_room and user_id = (m ->> 'to')::uuid) then continue; end if;
    insert into private.zt_signals (room, src, dst, data) values (p_room, uid, (m ->> 'to')::uuid, m -> 'data');
  end loop;
  return private.zt_view(p_room, uid) || jsonb_build_object('mail', (select coalesce(jsonb_agg(jsonb_build_object('n', s.id, 'from', s.src, 'data', s.data) order by s.id), '[]') from private.zt_signals s where s.room = p_room and s.dst = uid and s.id > p_after));
end $$;

create function public.zt_salir(p_room uuid) returns void language plpgsql security definer set search_path to '' as $$
begin
  update private.zt_in set state = 'out', at = now() where room = p_room and user_id = auth.uid() and state <> 'no'; update private.zt_rooms set status = 'done' where id = p_room and host = auth.uid();
end $$;

-- Cada uno abre su propia partida: puntos, bits y botín van por separado, pero no cuentan para la clasificación de uno solo
create function public.zt_partida(p_room uuid) returns uuid language plpgsql security definer set search_path to '' as $$
declare uid uuid := auth.uid(); i uuid;
begin
  if not private.is_member() then raise exception 'NO_MEMBER'; end if;
  if not exists (select 1 from private.zt_in x join private.zt_rooms r on r.id = x.room where r.id = p_room and x.user_id = uid and x.state = 'in' and r.status <> 'done') then raise exception 'ZT_GONE'; end if;
  update private.zt_rooms set status = 'live', started_at = now() where id = p_room and host = uid; update private.zt_in set played = true, at = now() where room = p_room and user_id = uid;
  insert into public.game_runs (user_id, game, day, daily, team) values (uid, 'ztarders', private.today(), true, p_room) returning id into i; return i;
end $$;
create function public.zt_marca(p_room uuid, p_round int) returns void language sql security definer set search_path to '' as $$
  update private.zt_rooms set round = greatest(round, p_round) where id = p_room and host = auth.uid() and started_at is not null and p_round between 1 and 200 and p_round <= 2 + extract(epoch from now() - started_at) / 12 $$;
create function public.zt_inicio() returns jsonb language sql stable security definer set search_path to '' as $$
  select case when private.is_member() then jsonb_build_object(
    'open', (select coalesce(jsonb_agg(jsonb_build_object('id', r.id, 'who', p.display_name, 'n', (select count(*) from private.zt_in i where i.room = r.id and i.state = 'in' and i.at > now() - interval '25 seconds')) order by r.created_at desc), '[]') from private.zt_rooms r join public.profiles p on p.id = r.host join private.zt_in h on h.room = r.id and h.user_id = r.host and h.state = 'in' and h.at > now() - interval '25 seconds' where r.status = 'open' and r.host <> auth.uid()),
    'teams', (select coalesce(jsonb_agg(jsonb_build_object('round', t.round, 'who', t.w) order by t.round desc, t.at), '[]') from (select r.round, r.started_at at, (select jsonb_agg(p.display_name order by p.id = r.host desc, p.display_name) from private.zt_in i join public.profiles p on p.id = i.user_id where i.room = r.id and i.played) w from private.zt_rooms r where r.round > 0 and (select count(*) from private.zt_in i where i.room = r.id and i.played) > 1 order by r.round desc, r.started_at limit 5) t)) end $$;

do $$ declare d text; o text; f text; begin
  -- Terminar una partida en equipo: paga igual, sin tocar récord ni clasificación semanal
  d := replace(pg_get_functiondef('public.finish_game'::regproc), chr(13), ''); o := d;
  d := replace(d, 'if p_score > coalesce(old_best, 0) then', 'if r.team is null and p_score > coalesce(old_best, 0) then'); if d = o then raise exception 'F1'; end if; o := d;
  d := replace(d, E'if g.always then\n    if p_score > 0 then', E'if g.always then\n    if p_score > 0 and r.team is null then'); if d = o then raise exception 'F2'; end if; o := d;
  d := replace(d, 'if (g.always or r.daily) and lead', 'if r.team is null and (g.always or r.daily) and lead'); if d = o then raise exception 'F3'; end if; o := d;
  d := replace(d, '''record'', p_score', '''team'', r.team is not null, ''record'', r.team is null and p_score'); if d = o then raise exception 'F4'; end if; execute d;
end $$;
revoke all on function private.zt_view(uuid, uuid), public.zt_crear(), public.zt_invitar(uuid, uuid), public.zt_responder(uuid, boolean), public.zt_sala(uuid, bigint, jsonb), public.zt_salir(uuid), public.zt_partida(uuid), public.zt_marca(uuid, int), public.zt_inicio() from public, anon;
grant execute on function public.zt_crear(), public.zt_invitar(uuid, uuid), public.zt_responder(uuid, boolean), public.zt_sala(uuid, bigint, jsonb), public.zt_salir(uuid), public.zt_partida(uuid), public.zt_marca(uuid, int), public.zt_inicio() to authenticated;
do $$ declare d text; o text; begin
  -- Que la invitación salte también con la app abierta
  d := replace(pg_get_functiondef('public.duel_ping'::regproc), chr(13), ''); o := d;
  d := replace(d, '''ask'', (select json_build_object(', '''zt'', (select json_build_object(''id'', r.id, ''who'', p.display_name) from private.zt_in i join private.zt_rooms r on r.id = i.room join public.profiles p on p.id = r.host join private.zt_in h on h.room = r.id and h.user_id = r.host and h.state = ''in'' and h.at > now() - interval ''25 seconds'' where i.user_id = auth.uid() and i.state = ''asked'' and r.status = ''open'' and i.at > now() - interval ''5 minutes'' order by i.at desc limit 1), ''ask'', (select json_build_object('); if d = o then raise exception 'F5'; end if; execute d;
end $$;
notify pgrst, 'reload schema';
