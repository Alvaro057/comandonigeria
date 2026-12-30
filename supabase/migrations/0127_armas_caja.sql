-- Las armas nuevas de la caja también cuentan para sus retos
create or replace function public.zt_bajas(p_run uuid, p_list jsonb) returns jsonb language plpgsql security definer set search_path to '' as $function$
declare r public.game_runs; k text; v int; room int;
begin
  select * into r from public.game_runs where id = p_run and user_id = auth.uid() and game = 'ztarders' and started_at > now() - interval '12 hours'; if not found then raise exception 'BAD_RUN'; end if;
  insert into private.zt_bajas_run (run) values (p_run) on conflict do nothing; if not found then return public.zt_retos(); end if;
  room := floor(extract(epoch from now() - r.started_at) * 4)::int;   -- más de 4 bajas por segundo de media no es posible
  for k, v in select key, least(5000, greatest(0, (value #>> '{}')::numeric))::int from jsonb_each(p_list) where key in ('pistola', 'recortada', 'subfusil', 'fusil', 'barredora', 'as', 'ases', 'casa', 'baraja', 'fichas', 'rayo', 'carbon', 'ballesta', 'bolas', 'extintor', 'remachadora', 'bengalas', 'arpon', 'pincel', 'candelabro', 'revolver', 'palanca', 'tactico', 'rafaga', 'bolsillo', 'doble', 'giratoria', 'lanzallamas', 'cohetes', 'explosiva', 'motosierra', 'minas', 'dardos', 'aire') loop
    v := least(v, room); room := room - v; if v > 0 then insert into private.zt_bajas as b (user_id, gun, n) values (r.user_id, k, v) on conflict (user_id, gun) do update set n = b.n + excluded.n; end if;
  end loop;
  return public.zt_retos();
end $function$;
notify pgrst, 'reload schema';
