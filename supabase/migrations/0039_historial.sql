-- Historial de duelos: cuándo fue y cuántas cartas tumbó cada uno
do $$ declare d text; f text; begin d := replace(pg_get_functiondef('public.duel_home()'::regprocedure), chr(13), '');
  f := replace(d, 'else ''no'' end as won from public.duels d', 'else ''no'' end as won, d.ended_at as at, (select count(*) from jsonb_array_elements(d.state -> case when d.a = p.id then ''b'' else ''a'' end -> ''cards'') c where (c ->> ''hp'')::int <= 0) as mine, (select count(*) from jsonb_array_elements(d.state -> case when d.a = p.id then ''a'' else ''b'' end -> ''cards'') c where (c ->> ''hp'')::int <= 0) as theirs from public.duels d');
  if f = d then raise exception 'sin cambios'; end if; execute f; end $$;
