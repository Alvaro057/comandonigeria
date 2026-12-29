-- Defensa del Garito: juego permanente con clasificación semanal. Cada juego fijo lleva su nombre para los avisos
alter table private.games add column if not exists title text;
update private.games set title = case key when 'asedio' then 'el Asedio' when 'fusion' then 'Fusión' when 'fusiondia' then 'el reto de Fusión de hoy' end where key in ('asedio', 'fusion', 'fusiondia');
insert into private.games (key, pos, rate, ms, always, every, cap, title) values ('defensa', 13, 0.07, 30, true, false, 20000, 'la Defensa del Garito') on conflict (key) do nothing;
do $do$
declare f text; g text;
begin
  f := replace(pg_get_functiondef('public.finish_game(uuid,integer)'::regprocedure), chr(13), '');
  g := replace(f, 'case when g.key = ''fusion'' then '' puntos en Fusión.'' when g.key = ''fusiondia'' then '' puntos en el reto de Fusión de hoy.'' when g.always then '' puntos en el Asedio.'' else '' puntos en uno de los juegos de hoy.'' end', ''' puntos en '' || coalesce(g.title, ''uno de los juegos de hoy'') || ''.'''); if g = f then raise exception 'finish'; end if; execute g;
  f := replace(pg_get_functiondef('private.close_week()'::regprocedure), chr(13), '');
  g := replace(f, 'case when g.key = ''fusion'' then ''Primero en Fusión.'' else ''Primero en el Asedio.'' end || '' Te llevas', '''Primero en '' || coalesce((select title from private.games x where x.key = g.key), ''un juego'') || ''. Te llevas'); if g = f then raise exception 'week'; end if; execute g;
  f := replace(pg_get_functiondef('private.achievements(uuid)'::regprocedure), chr(13), '');
  g := replace(f, '    (10, ''week'', array[1, 4, 12]', '    (10, ''guard'', array[300, 1000, 2000, 3500, 6000], array[20, 50, 80, 120, 200], ''crowns'', false, (select best from public.game_best b where b.user_id = uid and b.game = ''defensa'')),' || chr(10) || '    (10, ''week'', array[1, 4, 12]'); if g = f then raise exception 'logros'; end if; execute g;
end $do$;
notify pgrst, 'reload schema';
