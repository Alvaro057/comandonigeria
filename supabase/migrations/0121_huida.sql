-- Ztarders: premio por escapar. Una vez por partida y solo si en ella se completó el secreto
insert into public.accessories (kind, style, name, price, active, exclusive)
select 'title', 'El que salió', 'El que salió', 1000, true, true where not exists (select 1 from public.accessories where kind = 'title' and style = 'El que salió');
alter table private.zt_eggs add column if not exists huida timestamptz;
create or replace function public.zt_huida(p_run uuid) returns json language plpgsql security definer set search_path to '' as $function$
declare uid uuid := auth.uid(); n int; f int;
begin
  if not private.is_member() then raise exception 'NO_MEMBER'; end if;
  update private.zt_eggs e set huida = now() where e.run = p_run and e.user_id = uid and e.huida is null and e.at < now() - interval '80 seconds'
    and exists (select 1 from public.game_runs g where g.id = p_run and g.user_id = uid and g.game = 'ztarders' and g.score is null);
  get diagnostics n = row_count; if n = 0 then return json_build_object('bits', 0); end if;
  perform private.give(uid, 'bits', 50);
  insert into public.user_accessories (user_id, accessory_id) select uid, id from public.accessories where kind = 'title' and style = 'El que salió' on conflict do nothing; get diagnostics f = row_count;
  return json_build_object('bits', 50, 'titulo', case when f > 0 then 'El que salió' end);
end $function$;
revoke all on function public.zt_huida(uuid) from public, anon; grant execute on function public.zt_huida(uuid) to authenticated;
notify pgrst, 'reload schema';
update private.games set cap = 900000 where key = 'ztarders';
