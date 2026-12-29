-- La canción de un pase se puede escuchar antes de conseguirla
do $do$ declare f text; g text; begin
  f := replace(pg_get_functiondef('private.reward_view(jsonb)'::regprocedure), chr(13), ''); g := replace(f, '''c'', private.title_look(a))', '''c'', private.title_look(a), ''preview'', case when a.kind = ''song'' then (select so.preview_path from public.songs so where so.id::text = a.style) end)'); if g = f then raise exception 'reward'; end if; execute g;
end $do$;
notify pgrst, 'reload schema';
