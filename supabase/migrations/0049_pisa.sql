-- Pisa Alpargatas: modo experto, trozo del estribillo para escuchar antes y récords en una tabla que admite las cuatro dificultades
alter table public.songs add column if not exists preview_path text, add column if not exists chorus numeric;
create table if not exists public.song_records (user_id uuid not null references public.profiles (id) on delete cascade, song_id uuid not null references public.songs (id) on delete cascade, diff text not null check (diff in ('e', 'n', 'h', 'x')), score int not null, combo int not null, at timestamptz not null default now(), primary key (user_id, song_id, diff));
alter table public.song_records enable row level security; revoke all on public.song_records from anon, authenticated;
insert into public.song_records select user_id, song_id, diff, score, combo, at from public.song_best on conflict do nothing;
do $$ declare d text; n text;
begin
  d := replace(pg_get_functiondef('public.start_song(uuid,text)'::regprocedure), chr(13), '');
  n := replace(d, $q$p_diff not in ('e', 'n', 'h')$q$, $q$p_diff not in ('e', 'n', 'h', 'x') or s.charts -> p_diff is null$q$); if n = d then raise exception 'start_song'; end if; execute n;
  d := replace(pg_get_functiondef('public.finish_song(uuid,integer,integer)'::regprocedure), chr(13), '');
  n := replace(d, 'public.song_best', 'public.song_records'); if n = d then raise exception 'finish_song'; end if; execute n;
  d := replace(pg_get_functiondef('public.songs_home()'::regprocedure), chr(13), '');
  n := replace(d, 'public.song_best', 'public.song_records');
  n := replace(n, $q$'h', jsonb_array_length(s.charts -> 'h'))$q$, $q$'h', jsonb_array_length(s.charts -> 'h'), 'x', coalesce(jsonb_array_length(s.charts -> 'x'), 0)), 'preview', s.preview_path$q$);
  if n not like '%song_records%' or n not like '%preview_path%' then raise exception 'songs_home'; end if; execute n;
  d := replace(pg_get_functiondef('public.admin_songs()'::regprocedure), chr(13), '');
  n := replace(d, $q$'bpm', s.bpm,$q$, $q$'bpm', s.bpm, 'audio', s.audio_path, 'preview', s.preview_path, 'chorus', s.chorus, 'x', coalesce(jsonb_array_length(s.charts -> 'x'), 0),$q$); if n = d then raise exception 'admin_songs'; end if; execute n;
  d := replace(pg_get_functiondef('private.can_hear(text)'::regprocedure), chr(13), '');
  n := replace(d, 'select private.is_admin() or (', 'select private.is_admin() or (private.is_member() and exists (select 1 from public.songs s where s.preview_path = p and s.active)) or ('); if n = d then raise exception 'can_hear'; end if; execute n;
  d := replace(pg_get_functiondef('public.shop()'::regprocedure), chr(13), '');
  n := replace(d, $q$'c', private.title_look(a),$q$, $q$'c', private.title_look(a), 'preview', case when a.kind = 'song' then (select so.preview_path from public.songs so where so.id::text = a.style) end,$q$); if n = d then raise exception 'shop'; end if; execute n;
end $$;
-- Lo que se saca escuchando la canción: notas de experto y estribillo
create or replace function public.song_extra(p_song uuid, p_x jsonb, p_preview text, p_chorus numeric) returns text language plpgsql security definer set search_path to '' as $$
declare old text;
begin
  if not private.is_admin() then raise exception 'NO_ADMIN'; end if;
  select preview_path into old from public.songs where id = p_song for update; if not found then raise exception 'NO_SONG'; end if;
  update public.songs set charts = case when jsonb_typeof(p_x) = 'array' then charts || jsonb_build_object('x', p_x) else charts end, preview_path = coalesce(p_preview, preview_path), chorus = coalesce(p_chorus, chorus) where id = p_song;
  return case when p_preview is not null and old is distinct from p_preview then old end;
end $$;
revoke all on function public.song_extra(uuid, jsonb, text, numeric) from public, anon, authenticated; grant execute on function public.song_extra(uuid, jsonb, text, numeric) to authenticated;
notify pgrst, 'reload schema';
