-- Mientras El Tatami esté en pruebas no da coronas ni se recogen premios de cinturón. Al abrirlo (config «tatami» = on) vuelve solo
do $do$ declare f text; g text; begin
  f := replace(pg_get_functiondef('private.tat_end(private.tatami, text)'::regprocedure), chr(13), '');
  g := replace(f, 'if w = k and z.wins_day < 3 then', 'if w = k and z.wins_day < 3 and (select value from private.config where key = ''tatami'') = ''on'' then'); if g = f then raise exception 'end'; end if; execute g;
  f := replace(pg_get_functiondef('public.tat_claim()'::regprocedure), chr(13), '');
  g := replace(f, 'perform 1 from public.profiles', 'if (select value from private.config where key = ''tatami'') <> ''on'' then raise exception ''TATAMI_TEST''; end if; perform 1 from public.profiles'); if g = f then raise exception 'claim'; end if; execute g;
  f := replace(pg_get_functiondef('public.tat_home()'::regprocedure), chr(13), '');
  g := replace(f, 'jsonb_build_object(''pts'', z.pts,', 'jsonb_build_object(''test'', (select value from private.config where key = ''tatami'') <> ''on'', ''pts'', z.pts,'); if g = f then raise exception 'home'; end if; execute g;
end $do$;
notify pgrst, 'reload schema';
