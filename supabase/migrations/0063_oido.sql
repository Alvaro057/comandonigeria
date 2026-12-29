-- Con qué versión del oído se sacaron los ritmos de cada canción: las de la 1 se rehacen solas cuando entra el administrador
alter table public.songs add column if not exists ear int not null default 1;
do $do$ declare f text; g text; begin
  f := replace(pg_get_functiondef('public.admin_songs()'::regprocedure), chr(13), ''); g := replace(f, '''bpm'', s.bpm, ', '''bpm'', s.bpm, ''ear'', s.ear, '); if g = f then raise exception 'admin_songs'; end if; execute g;
  f := replace(pg_get_functiondef('public.redo_song(uuid, numeric, jsonb)'::regprocedure), chr(13), ''); g := replace(f, 'set charts = p_charts, bpm = p_bpm where', 'set charts = p_charts, bpm = p_bpm, ear = 2 where'); if g = f then raise exception 'redo'; end if; execute g;
  f := replace(pg_get_functiondef('public.save_song(jsonb)'::regprocedure), chr(13), ''); g := replace(replace(f, 'charts, free, unlock) values', 'charts, ear, free, unlock) values'), 'p_song -> ''charts'', fr, u)', 'p_song -> ''charts'', coalesce((p_song ->> ''ear'')::int, 1), fr, u)'); if g = f then raise exception 'save'; end if; execute g;
end $do$;
notify pgrst, 'reload schema';
