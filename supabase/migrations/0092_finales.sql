-- Los ritmos con el final bien puesto son la versión 4
do $$ declare d text; o text; begin
  o := replace(pg_get_functiondef('public.redo_song'::regproc), chr(13), ''); d := replace(o, 'ear = 3 where', 'ear = 4 where'); if d = o then raise exception 'F'; end if; execute d;
end $$;
