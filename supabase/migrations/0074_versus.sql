-- Pisa Alpargatas: versus de 2 a 5 en directo, notas S+ y SS, y colores de pista en la tienda
alter table public.song_records add column if not exists mark smallint not null default 0;   -- 1: sin fallos, 2: todo perfecto
create table if not exists private.song_vs (id uuid primary key default gen_random_uuid(), host uuid not null references public.profiles (id) on delete cascade, song_id uuid not null references public.songs (id) on delete cascade, diff text not null check (diff in ('e', 'n', 'h', 'x')), status text not null default 'open' check (status in ('open', 'live', 'done', 'cancelled')), start_at timestamptz, created_at timestamptz not null default now());
create table if not exists private.song_vs_in (vs uuid not null references private.song_vs (id) on delete cascade, user_id uuid not null references public.profiles (id) on delete cascade, state text not null default 'asked' check (state in ('asked', 'in', 'ready', 'play', 'done', 'out', 'no')), score int not null default 0, combo int not null default 0, mark smallint not null default 0, run uuid, at timestamptz not null default now(), primary key (vs, user_id));
create index if not exists song_vs_in_user on private.song_vs_in (user_id, state); create index if not exists song_vs_song on private.song_vs (song_id); create index if not exists song_vs_host on private.song_vs (host);
alter table private.song_vs enable row level security; alter table private.song_vs_in enable row level security; revoke all on private.song_vs, private.song_vs_in from public, anon, authenticated;

-- Terminar una canción contando cada tipo de acierto
create or replace function public.song_done(p_run uuid, p_score int, p_combo int, p_stats jsonb) returns jsonb language plpgsql security definer set search_path to '' as $$
declare uid uuid := auth.uid(); r public.song_runs; n int; k jsonb; m int := 0; pf int; gd int; ok int; ms int; ai int;
begin
  k := public.finish_song(p_run, p_score, p_combo)::jsonb; select * into r from public.song_runs where id = p_run; select jsonb_array_length(charts -> r.diff) into n from public.songs where id = r.song_id;
  pf := coalesce((p_stats ->> 'p')::int, 0); gd := coalesce((p_stats ->> 'g')::int, 0); ok := coalesce((p_stats ->> 'o')::int, 0); ms := coalesce((p_stats ->> 'm')::int, 1); ai := coalesce((p_stats ->> 'a')::int, 1);
  if least(pf, gd, ok, ms, ai) >= 0 and pf + gd + ok = n and ms = 0 and ai = 0 and p_combo = n and p_score >= pf * 100 + gd * 65 + ok * 35 then m := case when pf = n then 2 else 1 end; end if;
  if m > 0 then update public.song_records set mark = greatest(mark, m) where user_id = uid and song_id = r.song_id and diff = r.diff; end if;
  return k || jsonb_build_object('mark', m);
end $$;

create or replace function private.vs_view(p_id uuid, uid uuid) returns jsonb language sql stable security definer set search_path to '' as $$
  select jsonb_build_object('id', v.id, 'status', v.status, 'host', v.host = uid, 'boss', (select display_name from public.profiles where id = v.host), 'song', s.id, 'name', s.name, 'cover', s.cover_path, 'diff', v.diff, 'n', jsonb_array_length(s.charts -> v.diff), 'in_ms', case when v.start_at is not null then round(extract(epoch from v.start_at - clock_timestamp()) * 1000) end,
    'all', (select jsonb_agg(jsonb_build_object('id', p.id, 'who', p.display_name, 'me', p.id = uid, 'state', i.state, 'score', i.score, 'combo', i.combo, 'mark', i.mark) order by i.score desc, i.at, p.display_name) from private.song_vs_in i join public.profiles p on p.id = i.user_id where i.vs = v.id),
    'next', (select w.id from private.song_vs w join private.song_vs_in j on j.vs = w.id and j.user_id = uid and j.state = 'asked' where w.status = 'open' and w.created_at > v.created_at and w.created_at > now() - interval '3 minutes' and w.host in (select user_id from private.song_vs_in where vs = v.id) order by w.created_at desc limit 1))
  from private.song_vs v join public.songs s on s.id = v.song_id where v.id = p_id $$;
-- Pone la sala al día: caducan los avisos, se quita a quien ya no está y empieza sola cuando todos están listos
create or replace function private.vs_step(p_id uuid, go boolean) returns void language plpgsql security definer set search_path to '' as $$
declare v private.song_vs; r int; w int;
begin
  select * into v from private.song_vs where id = p_id for update; if not found then return; end if;
  if v.status = 'open' then
    update private.song_vs_in set state = 'no' where vs = v.id and state = 'asked' and v.created_at < now() - interval '3 minutes';
    update private.song_vs_in set state = 'out' where vs = v.id and state in ('in', 'ready') and at < now() - interval '170 seconds';
    select count(*) filter (where state = 'ready' and at > now() - interval '8 seconds'), count(*) filter (where state in ('asked', 'in') or (state = 'ready' and at <= now() - interval '8 seconds')) into r, w from private.song_vs_in where vs = v.id;
    if go and r < 2 then raise exception 'VS_ALONE'; end if;
    if r >= 2 and (go or w = 0) then
      update private.song_vs_in set state = case when state = 'asked' then 'no' else 'out' end where vs = v.id and (state in ('asked', 'in') or (state = 'ready' and at <= now() - interval '8 seconds'));
      update private.song_vs_in set state = 'play' where vs = v.id and state = 'ready'; update private.song_vs set status = 'live', start_at = clock_timestamp() + interval '6 seconds' where id = v.id;
    elsif r + w < 2 or not exists (select 1 from private.song_vs_in where vs = v.id and user_id = v.host and state in ('in', 'ready')) then update private.song_vs set status = 'cancelled' where id = v.id; end if;
  elsif v.status = 'live' then
    update private.song_vs_in set state = 'out' where vs = v.id and state = 'play' and at < now() - interval '20 seconds';
    if not exists (select 1 from private.song_vs_in where vs = v.id and state = 'play') then update private.song_vs set status = 'done' where id = v.id; end if;
  end if;
end $$;

create or replace function public.vs_people() returns jsonb language plpgsql security definer set search_path to '' as $$
begin
  update public.profiles set last_seen = now() where id = auth.uid(); if not found then raise exception 'NO_MEMBER'; end if;
  return (select coalesce(jsonb_agg(jsonb_build_object('id', q.id, 'who', q.display_name, 'on', x.o, 'busy', exists (select 1 from private.song_vs_in i join private.song_vs v on v.id = i.vs where i.user_id = q.id and v.status = 'live' and i.state = 'play' and i.at > now() - interval '20 seconds')) order by x.o desc, q.display_name), '[]') from public.profiles q, lateral (select coalesce(q.last_seen > now() - interval '45 seconds', false) as o) x where q.id <> auth.uid());
end $$;
create or replace function public.vs_ask(p_song uuid, p_diff text, p_ids uuid[]) returns jsonb language plpgsql security definer set search_path to '' as $$
declare uid uuid := auth.uid(); me text; s public.songs; i uuid; ids uuid[];
begin
  select display_name into me from public.profiles where id = uid for update; if not found then raise exception 'NO_MEMBER'; end if;
  select * into s from public.songs where id = p_song and active; if not found or p_diff not in ('e', 'n', 'h', 'x') or coalesce(jsonb_array_length(s.charts -> p_diff), 0) = 0 then raise exception 'NO_SONG'; end if;
  if not coalesce(private.has_song(uid, s.id), false) then raise exception 'SONG_LOCKED'; end if;
  select array_agg(distinct p.id) into ids from public.profiles p where p.id = any (p_ids) and p.id <> uid; if coalesce(cardinality(ids), 0) not between 1 and 4 then raise exception 'VS_MANY'; end if;
  if (select count(*) from private.song_vs where host = uid and created_at > now() - interval '1 minute') >= 6 then raise exception 'VS_FAST'; end if;
  update private.song_vs set status = 'cancelled' where host = uid and status = 'open';
  update private.song_vs_in x set state = 'out' from private.song_vs v where v.id = x.vs and x.user_id = uid and v.status in ('open', 'live') and x.state in ('in', 'ready', 'play');
  insert into private.song_vs (host, song_id, diff) values (uid, s.id, p_diff) returning id into i; insert into private.song_vs_in (vs, user_id, state) select i, uid, 'in' union all select i, x, 'asked' from unnest(ids) x;
  perform private.push(ids, '¡' || me || ' te reta en Pisa Alpargatas!', '«' || s.name || '» en ' || case p_diff when 'e' then 'fácil' when 'n' then 'normal' when 'h' then 'difícil' else 'experto' end || '. Tienes 3 minutos para aceptar.', '#/pisa');
  return private.vs_view(i, uid);
end $$;
create or replace function public.vs_answer(p_id uuid, p_ok boolean) returns jsonb language plpgsql security definer set search_path to '' as $$
declare uid uuid := auth.uid(); v private.song_vs;
begin
  select * into v from private.song_vs where id = p_id for update; if not found or not exists (select 1 from private.song_vs_in where vs = p_id and user_id = uid) then raise exception 'VS_GONE'; end if;
  if not p_ok then update private.song_vs_in set state = 'no', at = now() where vs = p_id and user_id = uid and state = 'asked'; perform private.vs_step(p_id, false); return null; end if;
  if v.status <> 'open' or v.created_at < now() - interval '3 minutes' then raise exception 'VS_GONE'; end if;
  update private.song_vs set status = 'cancelled' where host = uid and status = 'open' and id <> p_id; update private.song_vs_in set state = 'in', at = now() where vs = p_id and user_id = uid and state in ('asked', 'no', 'out');
  return private.vs_view(p_id, uid);
end $$;
-- Notas y permiso para bajar la canción, aunque el invitado no la tenga
create or replace function public.vs_load(p_id uuid) returns jsonb language plpgsql security definer set search_path to '' as $$
declare uid uuid := auth.uid(); v private.song_vs; s public.songs; r uuid;
begin
  select * into v from private.song_vs where id = p_id and status = 'open'; if not found or not exists (select 1 from private.song_vs_in where vs = p_id and user_id = uid and state in ('in', 'ready')) then raise exception 'VS_GONE'; end if;
  select * into s from public.songs where id = v.song_id; insert into public.song_runs (user_id, song_id, diff) values (uid, s.id, v.diff) returning id into r; update private.song_vs_in set run = r, at = now() where vs = p_id and user_id = uid;
  return jsonb_build_object('audio', s.audio_path, 'secs', s.secs, 'bpm', s.bpm, 'notes', s.charts -> v.diff);
end $$;
create or replace function public.vs_beat(p_id uuid, p_ready boolean, p_score int, p_combo int) returns jsonb language plpgsql security definer set search_path to '' as $$
declare uid uuid := auth.uid(); n int;
begin
  select jsonb_array_length(s.charts -> v.diff) into n from private.song_vs v join public.songs s on s.id = v.song_id where v.id = p_id; if not found then raise exception 'VS_GONE'; end if;
  update private.song_vs_in set at = case when state = 'done' then at else now() end, state = case when state = 'in' and p_ready and run is not null then 'ready' else state end, score = case when state = 'play' then greatest(0, least(coalesce(p_score, 0), n * 200)) else score end, combo = case when state = 'play' then greatest(0, least(coalesce(p_combo, 0), n)) else combo end where vs = p_id and user_id = uid; if not found then raise exception 'VS_GONE'; end if;
  update public.profiles set last_seen = now() where id = uid and (last_seen is null or last_seen < now() - interval '15 seconds'); perform private.vs_step(p_id, false); return private.vs_view(p_id, uid);
end $$;
create or replace function public.vs_go(p_id uuid) returns jsonb language plpgsql security definer set search_path to '' as $$
begin
  if not exists (select 1 from private.song_vs where id = p_id and host = auth.uid()) then raise exception 'VS_GONE'; end if; perform private.vs_step(p_id, true); return private.vs_view(p_id, auth.uid());
end $$;
create or replace function public.vs_leave(p_id uuid) returns void language plpgsql security definer set search_path to '' as $$
begin
  update private.song_vs_in set state = 'out' where vs = p_id and user_id = auth.uid() and state in ('asked', 'in', 'ready', 'play'); if found then perform private.vs_step(p_id, false); end if;
end $$;
create or replace function public.vs_done(p_id uuid, p_score int, p_combo int, p_stats jsonb) returns jsonb language plpgsql security definer set search_path to '' as $$
declare uid uuid := auth.uid(); i private.song_vs_in; k jsonb;
begin
  select * into i from private.song_vs_in where vs = p_id and user_id = uid and state in ('play', 'out') and run is not null for update; if not found then raise exception 'VS_GONE'; end if;
  k := public.song_done(i.run, p_score, p_combo, p_stats); update private.song_vs_in set state = 'done', score = p_score, combo = p_combo, mark = (k ->> 'mark')::int, at = now() where vs = p_id and user_id = uid;
  perform private.vs_step(p_id, false); return k || jsonb_build_object('vs', private.vs_view(p_id, uid));
end $$;

do $$ declare d text; n text;
begin
  d := replace(pg_get_functiondef('public.duel_ping()'::regprocedure), chr(13), '');
  n := replace(d, $q$'tat', (select$q$, $q$'vs', (select jsonb_build_object('id', v.id, 'who', p.display_name, 'song', s.name, 'diff', v.diff, 'n', (select count(*) from private.song_vs_in o where o.vs = v.id)) from private.song_vs_in i join private.song_vs v on v.id = i.vs join public.profiles p on p.id = v.host join public.songs s on s.id = v.song_id where i.user_id = auth.uid() and i.state = 'asked' and v.status = 'open' and v.created_at > now() - interval '3 minutes' order by v.created_at desc limit 1), 'tat', (select$q$); if n = d then raise exception 'duel_ping'; end if; execute n;
  d := replace(pg_get_functiondef('private.can_hear(text)'::regprocedure), chr(13), '');
  n := replace(d, 'select private.is_admin() or (', $q$select private.is_admin() or (private.is_member() and exists (select 1 from private.song_vs_in i join private.song_vs v on v.id = i.vs join public.songs s on s.id = v.song_id where i.user_id = (select auth.uid()) and i.state in ('in', 'ready', 'play') and v.status in ('open', 'live') and v.created_at > now() - interval '1 hour' and s.audio_path = p)) or ($q$); if n = d then raise exception 'can_hear'; end if; execute n;
  d := replace(pg_get_functiondef('public.songs_home()'::regprocedure), chr(13), '');
  n := replace(replace(d, $q$'combo', b.combo$q$, $q$'combo', b.combo, 'mark', b.mark$q$), $q$'me', p.id = auth.uid(), 'score', b.score$q$, $q$'me', p.id = auth.uid(), 'score', b.score, 'mark', b.mark$q$); if length(n) < length(d) + 30 then raise exception 'songs_home'; end if; execute n;
  d := replace(pg_get_functiondef('public.equip(text,uuid)'::regprocedure), chr(13), '');
  n := replace(d, $q$'golpe', 'remate')$q$, $q$'golpe', 'remate', 'pista')$q$); if n = d then raise exception 'equip'; end if; execute n;
  d := replace(pg_get_functiondef('private.shop_for(uuid)'::regprocedure), chr(13), '');
  n := replace(d, 'union select a.id from public.accessories a join public.songs g', $q$union select a.id from public.accessories a where a.kind = 'pista' and a.active
  union select a.id from public.accessories a join public.songs g$q$); if n = d then raise exception 'shop_for'; end if; execute n;
end $$;
-- Siempre a la venta, sin rotación: por eso van fuera del reparto del escaparate
insert into public.accessories (kind, style, name, price, active, exclusive) select 'pista', v.*, true, true from (values ('glaciar', 'Glaciar', 120), ('magma', 'Magma', 120), ('caramelo', 'Caramelo', 150), ('selva', 'Selva', 150), ('ocaso', 'Ocaso', 180), ('verdiblanca', 'Verde y blanco', 200), ('oro', 'Oro macizo', 350), ('libre', 'A tu gusto', 500)) v (s, n, p) where not exists (select 1 from public.accessories a where a.kind = 'pista' and a.style = v.s);

revoke all on function private.vs_view(uuid, uuid), private.vs_step(uuid, boolean) from public, anon, authenticated;
revoke all on function public.song_done(uuid, int, int, jsonb), public.vs_people(), public.vs_ask(uuid, text, uuid[]), public.vs_answer(uuid, boolean), public.vs_load(uuid), public.vs_beat(uuid, boolean, int, int), public.vs_go(uuid), public.vs_leave(uuid), public.vs_done(uuid, int, int, jsonb) from public, anon;
grant execute on function public.song_done(uuid, int, int, jsonb), public.vs_people(), public.vs_ask(uuid, text, uuid[]), public.vs_answer(uuid, boolean), public.vs_load(uuid), public.vs_beat(uuid, boolean, int, int), public.vs_go(uuid), public.vs_leave(uuid), public.vs_done(uuid, int, int, jsonb) to authenticated;
notify pgrst, 'reload schema';
