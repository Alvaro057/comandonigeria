-- Volver a sacar los ritmos de una canción: guarda los de antes y ajusta los récords a las notas nuevas
create table if not exists respaldo.ritmos (song_id uuid, charts jsonb, bpm numeric, at timestamptz default now());
create table if not exists respaldo.ritmos_records as select r.*, now() as guardado from public.song_records r;
alter table respaldo.ritmos enable row level security; alter table respaldo.ritmos_records enable row level security;
create or replace function public.redo_song(p_song uuid, p_bpm numeric, p_charts jsonb) returns void language plpgsql security definer set search_path to '' as $$
declare s public.songs;
begin
  if not private.is_admin() then raise exception 'NO_ADMIN'; end if;
  select * into s from public.songs where id = p_song for update; if not found then raise exception 'NO_SONG'; end if;
  if exists (select 1 from unnest(array['e', 'n', 'h', 'x']) d where coalesce(jsonb_array_length(p_charts -> d), 0) < 20) or p_bpm not between 50 and 220 then raise exception 'NO_SONG'; end if;
  insert into respaldo.ritmos (song_id, charts, bpm) values (s.id, s.charts, s.bpm);
  update public.song_records r set score = round(r.score * jsonb_array_length(p_charts -> r.diff)::numeric / jsonb_array_length(s.charts -> r.diff)), combo = round(r.combo * jsonb_array_length(p_charts -> r.diff)::numeric / jsonb_array_length(s.charts -> r.diff)) where r.song_id = s.id and s.charts -> r.diff is not null;
  update public.songs set charts = p_charts, bpm = p_bpm where id = s.id;
end $$;
revoke all on function public.redo_song(uuid, numeric, jsonb) from public, anon; grant execute on function public.redo_song(uuid, numeric, jsonb) to authenticated;
update private.games set ms = 12 where key = 'defensa';
notify pgrst, 'reload schema';
