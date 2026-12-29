-- Una canción puede traer su propia pista. Navidad 2026, la de hielo. Y Experto se rehace con más notas (ear = 1 hace que la app lo recalcule al abrirla el administrador)
alter table public.songs add column if not exists skin text;
do $do$ declare f text; g text; x record; begin
  for x in select p.oid, p.proname from pg_proc p join pg_namespace n on n.oid = p.pronamespace where n.nspname = 'public' and p.proname in ('start_song', 'vs_load', 'live_watch') loop
    f := replace(pg_get_functiondef(x.oid), chr(13), ''); g := regexp_replace(f, '''notes'', s\.charts', '''skin'', s.skin, ''notes'', s.charts'); if g = f then raise exception '%', x.proname; end if; execute g; end loop;
  f := replace(pg_get_functiondef('public.songs_home()'::regprocedure), chr(13), ''); g := replace(f, '''preview'', s.preview_path,', '''skin'', s.skin, ''preview'', s.preview_path,'); if g = f then raise exception 'home'; end if; execute g;
  f := replace(pg_get_functiondef('public.admin_songs()'::regprocedure), chr(13), ''); g := replace(f, '''preview'', s.preview_path,', '''skin'', s.skin, ''preview'', s.preview_path,'); if g = f then raise exception 'admin'; end if; execute g;
  f := replace(pg_get_functiondef('public.save_song(jsonb)'::regprocedure), chr(13), ''); g := replace(f, '  if coalesce((p_song ->> ''base'')::boolean, false)', '  if p_song ? ''skin'' then update public.songs set skin = nullif(p_song ->> ''skin'', '''') where id = sid; end if;' || chr(10) || '  if coalesce((p_song ->> ''base'')::boolean, false)'); if g = f then raise exception 'save'; end if; execute g;
end $do$;
update public.songs set skin = 'hielo' where name = 'Navidad 2026';
update public.songs set ear = 1 where active;
notify pgrst, 'reload schema';
