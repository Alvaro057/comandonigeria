-- Juegos ordenados por lo que más se juega: media de partidas por día en que estuvo disponible, tuyas y del grupo
do $$ declare d text; n text;
begin
  d := replace(pg_get_functiondef('public.games_state()'::regprocedure), chr(13), '');
  n := replace(d, $q$'cap', 120,$q$, $q$'cap', 120, 'popular', (select coalesce(json_object_agg(z.g, json_build_object('me', z.m, 'all', z.a)), '{}') from (select x.g, round(count(*) filter (where x.u = auth.uid())::numeric / count(distinct x.d), 1) as m, round(count(*)::numeric / count(distinct x.d), 1) as a from (select r.game as g, r.user_id as u, r.day as d from public.game_runs r where r.day > private.today() - 14
    union all select 'pisa', s.user_id, (s.started_at at time zone 'Europe/Madrid')::date from public.song_runs s where s.started_at > now() - interval '14 days'
    union all select 'tatami', t.p, t.day from (select a as p, day from private.tatami where status in ('live', 'done') union all select b, day from private.tatami where status in ('live', 'done') and b is not null) t where t.day > private.today() - 14) x group by x.g) z),$q$);
  if n = d then raise exception 'games_state'; end if; execute n;
end $$;
notify pgrst, 'reload schema';
