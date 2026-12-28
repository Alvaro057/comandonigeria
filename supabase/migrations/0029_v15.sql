-- V-1.5: Pisa Alpargatas, el minijuego musical
create table public.songs (id uuid primary key default gen_random_uuid(), name text not null check (char_length(name) between 1 and 40), audio_path text not null, cover_path text, start_at numeric not null default 0, secs numeric not null check (secs between 10 and 150), bpm numeric not null default 120, charts jsonb not null,
  unlock text not null default 'free' check (unlock in ('free', 'shop', 'prize')), active boolean not null default true, created_at timestamptz not null default now());
create table public.song_best (user_id uuid not null references public.profiles (id) on delete cascade, song_id uuid not null references public.songs (id) on delete cascade, diff text not null check (diff in ('e', 'n', 'h')), score int not null, combo int not null, at timestamptz not null default now(), primary key (user_id, song_id, diff));
create table public.song_runs (id uuid primary key default gen_random_uuid(), user_id uuid not null references public.profiles (id) on delete cascade, song_id uuid not null references public.songs (id) on delete cascade, diff text not null, score int, started_at timestamptz not null default now());
create index on public.song_best (song_id); create index on public.song_runs (user_id); create index on public.song_runs (song_id);
alter table public.songs enable row level security; alter table public.song_best enable row level security; alter table public.song_runs enable row level security; revoke all on public.songs, public.song_best, public.song_runs from anon, authenticated;
-- Las notas de las tres canciones de la casa van con la app (audio/notas.json); aquí solo cuántas son
create function private.blanks(e int, n int, h int) returns jsonb language sql immutable set search_path to '' as $$ select jsonb_build_object('e', (select jsonb_agg(0) from generate_series(1, e)), 'n', (select jsonb_agg(0) from generate_series(1, n)), 'h', (select jsonb_agg(0) from generate_series(1, h))); $$;
insert into public.songs (name, audio_path, start_at, secs, bpm, charts) values
  ('Himno del Comando', 'app:loop', 0.5, 58.3, 98, private.blanks(88, 137, 226)),
  ('Segunda ronda', 'app:loop3', 0.5, 57.8, 147.5, private.blanks(77, 139, 298)),
  ('El último sobre', 'app:loop4', 0.5, 52.5, 146, private.blanks(68, 115, 247));
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types) values ('canciones', 'canciones', false, 15728640, array['audio/mpeg', 'audio/mp3', 'audio/mp4', 'audio/x-m4a', 'audio/aac', 'audio/ogg', 'audio/wav', 'audio/x-wav', 'audio/webm']) on conflict (id) do nothing;
create function private.song_mine(uid uuid, s public.songs) returns boolean language sql stable security definer set search_path to '' as $$
  select s.unlock = 'free' or exists (select 1 from public.user_accessories u join public.accessories a on a.id = u.accessory_id where u.user_id = uid and a.kind = 'song' and a.style = s.id::text); $$;
create function private.can_hear(p text) returns boolean language sql stable security definer set search_path to '' as $$
  select private.is_admin() or (private.is_member() and exists (select 1 from public.songs s where s.audio_path = p and s.active and private.song_mine((select auth.uid()), s))); $$;
create policy "canciones: oír las mías" on storage.objects for select to authenticated using (bucket_id = 'canciones' and private.can_hear(name));
create policy "canciones: admin sube" on storage.objects for insert to authenticated with check (bucket_id = 'canciones' and (select private.is_admin()));
create policy "canciones: admin borra" on storage.objects for delete to authenticated using (bucket_id = 'canciones' and (select private.is_admin()));

create function public.songs_home() returns json language sql stable security definer set search_path to '' as $$
  select case when private.is_member() then coalesce(json_agg(json_build_object('id', s.id, 'name', s.name, 'cover', s.cover_path, 'secs', s.secs, 'bpm', s.bpm, 'unlock', s.unlock, 'mine', private.song_mine(auth.uid(), s), 'notes', json_build_object('e', jsonb_array_length(s.charts -> 'e'), 'n', jsonb_array_length(s.charts -> 'n'), 'h', jsonb_array_length(s.charts -> 'h')),
    'best', (select coalesce(json_object_agg(b.diff, json_build_object('score', b.score, 'combo', b.combo)), '{}') from public.song_best b where b.song_id = s.id and b.user_id = auth.uid()),
    'top', (select coalesce(json_object_agg(x.diff, x.l), '{}') from (select b.diff, json_agg(json_build_object('who', p.display_name, 'me', p.id = auth.uid(), 'score', b.score) order by b.score desc, b.at) as l from public.song_best b join public.profiles p on p.id = b.user_id where b.song_id = s.id group by b.diff) x)) order by private.song_mine(auth.uid(), s) desc, s.created_at desc, s.name), '[]') end from public.songs s where s.active; $$;
create function public.start_song(p_song uuid, p_diff text) returns json language plpgsql security definer set search_path to '' as $$
declare s public.songs; r uuid;
begin
  if not private.is_member() then raise exception 'NO_MEMBER'; end if;
  select * into s from public.songs where id = p_song and active; if not found or p_diff not in ('e', 'n', 'h') then raise exception 'NO_SONG'; end if;
  if not private.song_mine(auth.uid(), s) then raise exception 'SONG_LOCKED'; end if;
  insert into public.song_runs (user_id, song_id, diff) values (auth.uid(), s.id, p_diff) returning id into r;
  return json_build_object('run', r, 'audio', s.audio_path, 'start', s.start_at, 'secs', s.secs, 'bpm', s.bpm, 'notes', s.charts -> p_diff);
end $$;
-- La nota final va de 0 a 10.000. Hay que haber tocado la canción entera
create function public.finish_song(p_run uuid, p_score int, p_combo int) returns json language plpgsql security definer set search_path to '' as $$
declare uid uuid := auth.uid(); r public.song_runs; s public.songs; old int; g int := 0; place int;
begin
  perform 1 from public.profiles where id = uid for update; if not found then raise exception 'NO_MEMBER'; end if;
  select * into r from public.song_runs where id = p_run and user_id = uid and score is null and started_at > now() - interval '20 minutes' for update; if not found then raise exception 'BAD_RUN'; end if;
  select * into s from public.songs where id = r.song_id;
  if p_score not between 0 and 10000 or p_combo < 0 or p_combo > jsonb_array_length(s.charts -> r.diff) or extract(epoch from now() - r.started_at) < s.secs * 0.9 then raise exception 'BAD_SCORE'; end if;
  update public.song_runs set score = p_score where id = r.id;
  select score into old from public.song_best where user_id = uid and song_id = s.id and diff = r.diff;
  if p_score > coalesce(old, 0) then insert into public.song_best as b (user_id, song_id, diff, score, combo) values (uid, s.id, r.diff, p_score, p_combo) on conflict (user_id, song_id, diff) do update set score = excluded.score, combo = excluded.combo, at = now(); end if;
  if p_score >= 1500 then g := private.count_play(uid); update public.profiles set games_played = games_played + 1 where id = uid; end if;
  select 1 + count(*) into place from public.song_best where song_id = s.id and diff = r.diff and user_id <> uid and score > greatest(p_score, coalesce(old, 0));
  return json_build_object('bits', g, 'bits_today', (select bits_today from public.profiles where id = uid), 'bits_day', (select bits_day from public.settings), 'record', p_score > coalesce(old, 0), 'best', greatest(p_score, coalesce(old, 0)), 'place', place);
end $$;
create function public.admin_songs() returns json language plpgsql stable security definer set search_path to '' as $$
begin
  if not private.is_admin() then raise exception 'NO_ADMIN'; end if;
  return (select coalesce(json_agg(json_build_object('id', s.id, 'name', s.name, 'cover', s.cover_path, 'audio', s.audio_path, 'start', s.start_at, 'secs', s.secs, 'bpm', s.bpm, 'unlock', s.unlock, 'active', s.active, 'price', coalesce((select price from public.accessories a where a.kind = 'song' and a.style = s.id::text limit 1), 100), 'plays', (select count(*) from public.song_runs r where r.song_id = s.id and r.score is not null)) order by s.created_at desc, s.name), '[]') from public.songs s);
end $$;
create function public.save_song(p_song jsonb) returns uuid language plpgsql security definer set search_path to '' as $$
declare sid uuid := (p_song ->> 'id')::uuid; u text := p_song ->> 'unlock'; pr int := coalesce((p_song ->> 'price')::int, 100);
begin
  if not private.is_admin() then raise exception 'NO_ADMIN'; end if;
  if sid is null then
    insert into public.songs (name, audio_path, cover_path, start_at, secs, bpm, charts, unlock) values (p_song ->> 'name', p_song ->> 'audio', p_song ->> 'cover', (p_song ->> 'start')::numeric, (p_song ->> 'secs')::numeric, (p_song ->> 'bpm')::numeric, p_song -> 'charts', u) returning id into sid;
  else
    update public.songs set name = p_song ->> 'name', unlock = u, active = (p_song ->> 'active')::boolean, cover_path = coalesce(p_song ->> 'cover', cover_path) where id = sid; if not found then raise exception 'NO_SONG'; end if;
  end if;
  update public.accessories a set name = s.name, price = pr, active = s.active and u <> 'free', exclusive = u = 'prize', image_path = s.cover_path from public.songs s where s.id = sid and a.kind = 'song' and a.style = sid::text;
  if not found and u <> 'free' then insert into public.accessories (kind, style, name, price, exclusive, image_path) select 'song', sid::text, name, pr, u = 'prize', cover_path from public.songs where id = sid; end if;
  return sid;
end $$;
do $$
declare d text; f text;
begin
  d := replace(pg_get_functiondef('private.can_see_file(text)'::regprocedure), chr(13), ''); f := replace(d, 'or exists (select 1 from public.accessories a where a.image_path = path)', 'or exists (select 1 from public.accessories a where a.image_path = path) or exists (select 1 from public.songs so where so.cover_path = path)');
  if f = d then raise exception 'can_see_file'; end if; execute f;
end $$;
revoke all on function private.blanks(int, int, int), private.song_mine(uuid, public.songs), public.songs_home(), public.start_song(uuid, text), public.finish_song(uuid, int, int), public.admin_songs(), public.save_song(jsonb) from public, anon, authenticated;
revoke all on function private.can_hear(text) from public, anon; grant execute on function private.can_hear(text) to authenticated;
grant execute on function public.songs_home(), public.start_song(uuid, text), public.finish_song(uuid, int, int), public.admin_songs(), public.save_song(jsonb) to authenticated;
