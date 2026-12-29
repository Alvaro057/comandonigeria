-- Los ritmos con escaleras y eses son la versión 5
do $$ declare d text; o text; begin
  o := replace(pg_get_functiondef('public.redo_song'::regproc), chr(13), ''); d := replace(o, 'ear = 4 where', 'ear = 5 where'); if d = o then raise exception 'F'; end if; execute d;
end $$;
