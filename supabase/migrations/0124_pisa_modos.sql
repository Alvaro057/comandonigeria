-- Pisa Alpargatas: Reto del día, Sin fallos y Duelo
create table if not exists private.rd_dias (dia date primary key, song uuid not null references public.songs(id) on delete cascade, diff text not null, reglas text[] not null, cerrado boolean not null default false);
create table if not exists private.rd_runs (dia date not null references private.rd_dias(dia) on delete cascade, user_id uuid not null references public.profiles(id) on delete cascade, score int not null default 0, stats jsonb, at timestamptz not null default now(), fin timestamptz, premio int not null default 0, primary key (dia, user_id));
create table if not exists private.sf_runs (id uuid primary key default gen_random_uuid(), user_id uuid not null references public.profiles(id) on delete cascade, diff text not null, songs uuid[] not null, at timestamptz not null default now(), fin timestamptz, n int not null default 0, week date not null default private.week_of(private.today()));
create index if not exists sf_runs_i on private.sf_runs (week, diff, user_id);
create index if not exists sf_runs_u on private.sf_runs (user_id, at desc);
create table if not exists private.song_vs_atk (id bigserial primary key, vs uuid not null references private.song_vs(id) on delete cascade, de uuid not null, k text not null, at timestamptz not null default clock_timestamp());
create index if not exists song_vs_atk_i on private.song_vs_atk (vs, id);
alter table private.song_vs add column if not exists modo text not null default 'versus';
alter table private.rd_dias enable row level security; alter table private.rd_runs enable row level security; alter table private.sf_runs enable row level security; alter table private.song_vs_atk enable row level security;
revoke all on private.rd_dias, private.rd_runs, private.sf_runs, private.song_vs_atk from anon, authenticated;

-- ── Reto del día ── La misma canción, dificultad y reglas para todos. Se decide la primera vez que alguien mira
create or replace function private.rd_hoy() returns private.rd_dias language plpgsql security definer set search_path to '' as $f$
declare d date := private.today(); r private.rd_dias; s uuid; f text; g text[]; n int := d - date '2026-12-28'; w int := extract(isodow from d); R1 text[] := array['apagon', 'prisa', 'perfecto', 'temblor', 'fantasma', 'reves', 'bocabajo'];
begin
  select * into r from private.rd_dias where dia = d; if found then return r; end if;
  f := (array['n', 'e', 'n', 'h', 'n', 'h', 'n'])[w];
  -- La que lleva más tiempo sin salir; las de premio no se regalan
  select x.id into s from public.songs x left join private.rd_dias o on o.song = x.id where x.active and (x.free or x.unlock <> 'prize') and coalesce(jsonb_array_length(x.charts -> f), 0) > 0 group by x.id order by max(o.dia) nulls first, md5(x.id::text || d::text) limit 1;
  if s is null then return null; end if;
  g := array[R1[1 + (n * 3) % 7]];
  -- Los fines de semana, dos reglas que se lleven bien
  if w >= 6 then g := (array[array['temblor', 'perfecto'], array['prisa', 'temblor'], array['bocabajo', 'perfecto'], array['apagon', 'perfecto'], array['fantasma', 'temblor'], array['prisa', 'perfecto']])[1 + n % 6 : 1 + n % 6]; end if;
  if w >= 6 then select array_agg(x) into g from unnest(g) x; end if;
  insert into private.rd_dias (dia, song, diff, reglas) values (d, s, f, g) on conflict do nothing; select * into r from private.rd_dias where dia = d; return r;
end $f$;
-- Los días pasados se cierran solos: 100, 60 y 40 bits a los tres primeros si jugaron al menos dos
create or replace function private.rd_cierra() returns void language plpgsql security definer set search_path to '' as $f$
declare d record; x record; begin
  for d in select dia from private.rd_dias where dia < private.today() and not cerrado order by dia for update skip locked loop
    if (select count(*) from private.rd_runs where dia = d.dia and score > 0) >= 2 then
      for x in select user_id, row_number() over (order by score desc, fin nulls last, at) p from private.rd_runs where dia = d.dia and score > 0 order by score desc, fin nulls last, at limit 3 loop
        perform private.give(x.user_id, 'bits', (array[100, 60, 40])[x.p]); update private.rd_runs set premio = (array[100, 60, 40])[x.p] where dia = d.dia and user_id = x.user_id;
      end loop;
    end if; update private.rd_dias set cerrado = true where dia = d.dia;
  end loop;
end $f$;
create or replace function public.rd_estado() returns jsonb language plpgsql security definer set search_path to '' as $f$
declare uid uuid := auth.uid(); r private.rd_dias; s public.songs; begin
  if not private.is_member() then raise exception 'NO_MEMBER'; end if; perform private.rd_cierra(); r := private.rd_hoy(); if r.dia is null then return null; end if; select * into s from public.songs where id = r.song;
  return jsonb_build_object('dia', r.dia, 'song', s.id, 'name', s.name, 'cover', s.cover_path, 'audio', s.audio_path, 'preview', s.preview_path, 'secs', s.secs, 'bpm', s.bpm, 'skin', s.skin, 'diff', r.diff, 'reglas', r.reglas, 'n', jsonb_array_length(s.charts -> r.diff), 'fin', ((private.today() + 1)::timestamp at time zone 'Europe/Madrid'),
    'mio', (select jsonb_build_object('score', x.score, 'hecho', x.fin is not null) from private.rd_runs x where x.dia = r.dia and x.user_id = uid),
    'lista', (select coalesce(jsonb_agg(jsonb_build_object('who', p.display_name, 'me', p.id = uid, 'score', x.score, 'ya', x.fin is not null or x.at < now() - interval '20 minutes') order by x.score desc, x.fin nulls last, x.at), '[]') from private.rd_runs x join public.profiles p on p.id = x.user_id where x.dia = r.dia),
    'ayer', (select coalesce(jsonb_agg(jsonb_build_object('who', p.display_name, 'me', p.id = uid, 'score', x.score, 'premio', x.premio) order by x.score desc, x.fin nulls last, x.at), '[]') from private.rd_runs x join public.profiles p on p.id = x.user_id where x.dia = r.dia - 1 and x.score > 0),
    'ganados', (select coalesce(jsonb_agg(jsonb_build_object('who', z.w, 'n', z.n) order by z.n desc, z.w), '[]') from (select p.display_name w, count(*) n from private.rd_runs x join public.profiles p on p.id = x.user_id where x.premio = 100 group by 1) z),
    'racha', (select count(*) from (select x.dia, row_number() over (order by x.dia desc) k from private.rd_runs x where x.user_id = uid) z where z.dia = (case when exists (select 1 from private.rd_runs y where y.user_id = uid and y.dia = r.dia) then r.dia else r.dia - 1 end) - (z.k - 1)::int));
end $f$;
create or replace function public.rd_empieza() returns jsonb language plpgsql security definer set search_path to '' as $f$
declare r private.rd_dias; begin
  if not private.is_member() then raise exception 'NO_MEMBER'; end if; r := private.rd_hoy(); if r.dia is null then raise exception 'NO_SONG'; end if;
  insert into private.rd_runs (dia, user_id) values (r.dia, auth.uid()) on conflict do nothing; if not found then raise exception 'RD_HECHO'; end if;
  return (select jsonb_build_object('dia', r.dia, 'notes', charts -> r.diff) from public.songs where id = r.song);
end $f$;
-- Mientras se juega se van guardando los puntos: si se corta, cuenta lo que llevabas. Con p_fin se cierra y se cobra
create or replace function public.rd_punto(p_dia date, p_score int, p_stats jsonb, p_fin boolean) returns jsonb language plpgsql security definer set search_path to '' as $f$
declare uid uuid := auth.uid(); x private.rd_runs; r private.rd_dias; s public.songs; n int; ya int; t numeric; g int; begin
  select * into x from private.rd_runs where dia = p_dia and user_id = uid for update; if not found or x.fin is not null or x.at < now() - interval '40 minutes' then raise exception 'BAD_RUN'; end if;
  select * into r from private.rd_dias where dia = p_dia; select * into s from public.songs where id = r.song; n := jsonb_array_length(s.charts -> r.diff); t := extract(epoch from clock_timestamp() - x.at);
  select count(*) into ya from jsonb_array_elements(s.charts -> r.diff) q where (q ->> 0)::numeric <= t * 1000 + 1500; if p_score is null or p_score < 0 or p_score > ya * 200 then raise exception 'BAD_SCORE'; end if;
  update private.rd_runs set score = p_score, stats = coalesce(p_stats, stats), fin = case when p_fin then now() end where dia = p_dia and user_id = uid; if not p_fin then return null; end if;
  g := private.bits_cancion(p_score::numeric / n, r.diff, s.secs); if p_score >= n * 15 then g := private.count_play(uid, g); update public.profiles set games_played = games_played + 1 where id = uid; else g := 0; end if;
  return public.rd_estado() || jsonb_build_object('bits', g);
end $f$;

-- ── Sin fallos ── Canciones tuyas al azar, una detrás de otra, hasta el primer fallo
create or replace function private.sf_otra(uid uuid, d text, ya uuid[]) returns uuid language sql volatile security definer set search_path to '' as $f$
  select id from public.songs where active and private.has_song(uid, id) and coalesce(jsonb_array_length(charts -> d), 0) > 0 order by (id = any (ya)), (id = ya[array_upper(ya, 1)]), random() limit 1 $f$;
create or replace function private.sf_cancion(p uuid, d text) returns jsonb language sql stable security definer set search_path to '' as $f$
  select jsonb_build_object('song', id, 'name', name, 'cover', cover_path, 'audio', audio_path, 'secs', secs, 'bpm', bpm, 'skin', skin, 'notes', charts -> d) from public.songs where id = p $f$;
create or replace function public.sf_estado() returns jsonb language plpgsql stable security definer set search_path to '' as $f$
declare uid uuid := auth.uid(); begin if not private.is_member() then raise exception 'NO_MEMBER'; end if;
  return jsonb_build_object('mejor', (select coalesce(jsonb_object_agg(diff, m), '{}') from (select diff, max(n) m from private.sf_runs where user_id = uid and n > 0 group by diff) z),
    'semana', (select coalesce(jsonb_object_agg(diff, l), '{}') from (select z.diff, jsonb_agg(jsonb_build_object('who', p.display_name, 'me', p.id = uid, 'n', z.m) order by z.m desc, z.a) l from (select user_id, diff, max(n) m, min(fin) a from private.sf_runs where week = private.week_of(private.today()) and n > 0 group by 1, 2) z join public.profiles p on p.id = z.user_id group by z.diff) y));
end $f$;
create or replace function public.sf_empieza(p_diff text) returns jsonb language plpgsql security definer set search_path to '' as $f$
declare uid uuid := auth.uid(); s uuid; i uuid; begin
  if not private.is_member() then raise exception 'NO_MEMBER'; end if; if p_diff is null or p_diff not in ('e', 'n', 'h', 'x') then raise exception 'NO_SONG'; end if;
  s := private.sf_otra(uid, p_diff, coalesce((select songs from private.sf_runs where user_id = uid order by at desc limit 1), '{}')); if s is null then raise exception 'NO_SONG'; end if;
  insert into private.sf_runs (user_id, diff, songs) values (uid, p_diff, array[s]) returning id into i; return private.sf_cancion(s, p_diff) || jsonb_build_object('run', i);
end $f$;
-- Lo mínimo que se tarda en llegar a la nota n, sin contar las entradas de las canciones
create or replace function private.sf_segundos(r private.sf_runs, p_n int) returns numeric language plpgsql stable security definer set search_path to '' as $f$
declare q uuid; c jsonb; k int; t numeric := 0; m int := p_n; begin
  foreach q in array r.songs loop exit when m <= 0; select charts -> r.diff into c from public.songs where id = q; k := least(m, jsonb_array_length(c)); t := t + ((c -> (k - 1) ->> 0)::numeric - (c -> 0 ->> 0)::numeric) / 1000; m := m - k; end loop;
  return case when m > 0 then null else t end; end $f$;
create or replace function public.sf_sigue(p_run uuid) returns jsonb language plpgsql security definer set search_path to '' as $f$
declare r private.sf_runs; s uuid; t int; begin
  select * into r from private.sf_runs where id = p_run and user_id = auth.uid() and fin is null for update; if not found or cardinality(r.songs) >= 40 then raise exception 'BAD_RUN'; end if;
  select sum(jsonb_array_length(x.charts -> r.diff)) into t from unnest(r.songs) q join public.songs x on x.id = q; if extract(epoch from clock_timestamp() - r.at) < private.sf_segundos(r, t) * 0.85 - 45 then raise exception 'BAD_RUN'; end if;
  s := private.sf_otra(auth.uid(), r.diff, r.songs); update private.sf_runs set songs = songs || s where id = r.id; return private.sf_cancion(s, r.diff);
end $f$;
create or replace function public.sf_acaba(p_run uuid, p_n int) returns jsonb language plpgsql security definer set search_path to '' as $f$
declare uid uuid := auth.uid(); r private.sf_runs; t numeric; g int := 0; old int; begin
  perform 1 from public.profiles where id = uid for update; select * into r from private.sf_runs where id = p_run and user_id = uid and fin is null for update; if not found or r.at < now() - interval '3 hours' then raise exception 'BAD_RUN'; end if;
  if p_n is null or p_n < 0 then raise exception 'BAD_SCORE'; end if; if p_n > 0 then t := private.sf_segundos(r, p_n); if t is null or extract(epoch from clock_timestamp() - r.at) < t * 0.9 then raise exception 'BAD_SCORE'; end if; end if;
  select coalesce(max(n), 0) into old from private.sf_runs where user_id = uid and diff = r.diff; update private.sf_runs set n = p_n, fin = now() where id = r.id;
  if p_n >= 20 then g := private.count_play(uid, greatest(1, least(40, round(p_n / case r.diff when 'e' then 45.0 when 'n' then 55 when 'h' then 60 else 65 end)::int))); update public.profiles set games_played = games_played + 1 where id = uid; end if;
  return public.sf_estado() || jsonb_build_object('bits', g, 'n', p_n, 'record', p_n > old, 'antes', old);
end $f$;

-- ── Duelo ── Un versus de dos en el que las rachas se convierten en jugarretas
create or replace function public.vs_duelo(p_song uuid, p_diff text, p_id uuid) returns jsonb language plpgsql security definer set search_path to '' as $f$
declare v jsonb; i uuid; begin
  v := public.vs_ask(p_song, p_diff, array[p_id]); i := (v ->> 'id')::uuid; update private.song_vs set modo = 'duelo' where id = i; return private.vs_view(i, auth.uid());
end $f$;
create or replace function public.vs_ataca(p_id uuid, p_k text) returns void language plpgsql security definer set search_path to '' as $f$
begin
  if p_k is null or p_k not in ('apagon', 'prisa', 'reves', 'tomate', 'temblor', 'fantasma') or not exists (select 1 from private.song_vs v join private.song_vs_in i on i.vs = v.id where v.id = p_id and v.modo = 'duelo' and v.status = 'live' and i.user_id = auth.uid() and i.state = 'play') then raise exception 'VS_GONE'; end if;
  if exists (select 1 from private.song_vs_atk where vs = p_id and de = auth.uid() and at > clock_timestamp() - interval '2 seconds') then return; end if;
  insert into private.song_vs_atk (vs, de, k) values (p_id, auth.uid(), p_k);
end $f$;
do $m$ declare d text; n text; begin
  d := pg_get_functiondef('private.vs_view(uuid,uuid)'::regprocedure);
  if position('''modo''' in d) = 0 then
    n := replace(d, 'jsonb_build_object(''id'', v.id, ''status'', v.status,', 'jsonb_build_object(''id'', v.id, ''status'', v.status, ''modo'', v.modo, ''atk'', case when v.modo = ''duelo'' then (select coalesce(jsonb_agg(jsonb_build_array(q.id, q.k, q.de = uid) order by q.id), ''[]'') from private.song_vs_atk q where q.vs = v.id) end, ''cara'', case when v.modo = ''duelo'' then (select jsonb_build_array(count(*) filter (where a.score > b.score), count(*) filter (where b.score > a.score)) from private.song_vs z join private.song_vs_in a on a.vs = z.id and a.user_id = uid and a.state = ''done'' join private.song_vs_in b on b.vs = z.id and b.user_id <> uid and b.state = ''done'' where z.modo = ''duelo'' and b.user_id in (select user_id from private.song_vs_in where vs = v.id)) end,');
    if n = d then raise exception 'vs_view'; end if; execute n;
  end if;
  d := pg_get_functiondef('private.can_hear(text)'::regprocedure);
  if position('rd_dias' in d) = 0 then
    n := replace(d, 'select private.is_admin() or (', 'select private.is_admin() or (private.is_member() and exists (select 1 from private.rd_dias k join public.songs s on s.id = k.song where k.dia >= private.today() - 1 and s.audio_path = p)) or (');
    if n = d then raise exception 'can_hear'; end if; execute n;
  end if;
  d := pg_get_functiondef('public.duel_ping()'::regprocedure);
  if position('''modo'', v.modo' in d) = 0 then
    n := replace(d, '''song'', s.name, ''diff'', v.diff,', '''song'', s.name, ''modo'', v.modo, ''diff'', v.diff,');
    if n = d then raise exception 'duel_ping'; end if; execute n;
  end if;
end $m$;
do $m$ declare f text; begin
  foreach f in array array['rd_estado()', 'rd_empieza()', 'rd_punto(date, int, jsonb, boolean)', 'sf_estado()', 'sf_empieza(text)', 'sf_sigue(uuid)', 'sf_acaba(uuid, int)', 'vs_duelo(uuid, text, uuid)', 'vs_ataca(uuid, text)'] loop execute format('revoke all on function public.%s from public, anon', f); execute format('grant execute on function public.%s to authenticated', f); end loop;
end $m$;
notify pgrst, 'reload schema';
