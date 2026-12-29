-- La lista de canciones trae también el archivo de las que ya son tuyas, para escucharlas sin jugar
do $do$ declare f text; g text; begin
  f := replace(pg_get_functiondef('public.songs_home()'::regprocedure), chr(13), '');
  g := replace(f, '''preview'', s.preview_path,', '''preview'', s.preview_path, ''audio'', case when private.has_song(auth.uid(), s.id) then s.audio_path end,'); if g = f then raise exception 'songs_home'; end if; execute g;
end $do$;
notify pgrst, 'reload schema';
