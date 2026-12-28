-- Fusión: juego permanente con clasificación semanal, y su reto del día (las bolas salen en el mismo orden para todos)
alter table private.games add column if not exists every boolean not null default false;
alter table private.games add column if not exists cap int not null default 5000;
update private.games set cap = 20000 where key = 'asedio';
insert into private.games (key, pos, rate, ms, always, every, cap) values ('fusion', 11, 0.05, 20, true, false, 20000), ('fusiondia', 12, 0.05, 20, false, true, 20000) on conflict (key) do nothing;

do $do$
declare f text; g text;
  -- Cambia un trozo de una función y avisa si no estaba
begin
  f := replace(pg_get_functiondef('public.start_game(text)'::regprocedure), chr(13), '');
  g := replace(f, 'p_game = any (private.games_of(private.today())))', 'p_game = any (private.games_of(private.today())) or (select every from private.games where key = p_game))');
  if g = f then raise exception 'start_game'; end if; execute g;

  f := replace(pg_get_functiondef('public.finish_game(uuid,integer)'::regprocedure), chr(13), '');
  g := replace(f, '(case when g.always then 20000 else 5000 end)', 'g.cap'); if g = f then raise exception 'finish 1'; end if; f := g;
  g := replace(f, 'case when g.always then '' puntos en el Asedio.'' else '' puntos en uno de los juegos de hoy.'' end', 'case when g.key = ''fusion'' then '' puntos en Fusión.'' when g.key = ''fusiondia'' then '' puntos en el reto de Fusión de hoy.'' when g.always then '' puntos en el Asedio.'' else '' puntos en uno de los juegos de hoy.'' end'); if g = f then raise exception 'finish 2'; end if;
  execute g;

  f := replace(pg_get_functiondef('private.close_week()'::regprocedure), chr(13), '');
  g := replace(f, '''Primero en el Asedio. Te llevas un sobre de colección.''', 'case when g.key = ''fusion'' then ''Primero en Fusión.'' else ''Primero en el Asedio.'' end || '' Te llevas un sobre de colección.'''); if g = f then raise exception 'week'; end if; execute g;

  f := replace(pg_get_functiondef('private.achievements(uuid)'::regprocedure), chr(13), '');
  g := replace(f, '    (10, ''week'', array[1, 4, 12]', '    (10, ''merge'', array[500, 1500, 3000, 6000, 10000], array[20, 50, 80, 120, 200], ''crowns'', false, (select max(best) from public.game_best b where b.user_id = uid and b.game in (''fusion'', ''fusiondia''))),' || chr(10) || '    (10, ''week'', array[1, 4, 12]'); if g = f then raise exception 'logros'; end if; execute g;

  -- 'always', 'week' y 'week_won' siguen siendo solo del Asedio para quien aún tenga abierta la versión anterior
  f := replace(pg_get_functiondef('public.games_state()'::regprocedure), chr(13), '');
  g := replace(f, 'from private.games where always)', 'from private.games where key = ''asedio''), ''fixed'', (select coalesce(json_agg(key order by pos), ''[]'') from private.games where always), ''seed'', private.today(),
    ''bits_day'', (select bits_day from public.settings), ''bits_today'', (select case when play_day = private.today() then bits_today else 0 end from public.profiles where id = auth.uid()),
    ''weeks'', (select coalesce(json_object_agg(z.game, z.l), ''{}'') from (select w.game, json_agg(json_build_object(''who'', p.display_name, ''score'', w.score, ''me'', p.id = auth.uid()) order by w.score desc, w.at) as l from public.game_weeks w join public.profiles p on p.id = w.user_id where w.week = private.week_of(private.today()) group by w.game) z),
    ''weeks_won'', (select coalesce(json_object_agg(w.game, json_build_object(''who'', p.display_name, ''score'', w.score)), ''{}'') from public.week_wins w join public.profiles p on p.id = w.user_id where w.week = private.week_of(private.today()) - 7)'); if g = f then raise exception 'state 1'; end if; f := g;
  g := replace(f, 'where w.week = private.week_of(private.today())),', 'where w.week = private.week_of(private.today()) and w.game = ''asedio''),'); if g = f then raise exception 'state 2'; end if; f := g;
  g := replace(f, 'where w.week = private.week_of(private.today()) - 7 limit 1)', 'where w.week = private.week_of(private.today()) - 7 and w.game = ''asedio'' limit 1)'); if g = f then raise exception 'state 3'; end if;
  execute g;
end $do$;
notify pgrst, 'reload schema';
