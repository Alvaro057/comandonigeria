-- Al aceptar un pedido, la persona recibe un «Compra confirmada, gracias» en el móvil y dentro de la app, una sola vez
alter table public.orders add column if not exists thanked boolean not null default true;
alter table public.orders alter column thanked set default false;
create or replace function public.thanks() returns json language plpgsql security definer set search_path to '' as $$
declare r json;
begin
  if not private.is_member() then raise exception 'NO_MEMBER'; end if;
  with u as (update public.orders set thanked = true where user_id = auth.uid() and status = 'done' and not thanked returning name, dust, crowns, pass, resolved_at)
  select coalesce(json_agg(json_build_object('name', name, 'dust', dust, 'crowns', crowns, 'pass', pass) order by resolved_at), '[]') into r from u;
  return r;
end $$;
revoke all on function public.thanks() from public, anon, authenticated; grant execute on function public.thanks() to authenticated;
do $$ declare d text; n text;
begin
  d := replace(pg_get_functiondef('public.resolve_order(uuid,boolean)'::regprocedure), chr(13), '');
  n := replace(d, $q$'Pedido entregado'$q$, $q$'¡Compra confirmada!'$q$);
  n := replace(n, $q$o.name || case when p_ok then ' ya es tuyo.' else$q$, $q$case when p_ok then 'Has comprado ' else '' end || o.name || case when p_ok then '. ¡Muchas gracias por tu compra!' else$q$);
  if n not like '%Compra confirmada%' or n not like '%Muchas gracias%' then raise exception 'resolve_order'; end if; execute n;
  d := replace(pg_get_functiondef('private.state_more(uuid)'::regprocedure), chr(13), '');
  n := replace(d, $q$'theme', s.theme,$q$, $q$'bought', (select count(*) from public.orders o where o.user_id = p.id and o.status = 'done' and not o.thanked), 'theme', s.theme,$q$); if n = d then raise exception 'state_more'; end if; execute n;
  d := replace(pg_get_functiondef('public.duel_ping()'::regprocedure), chr(13), '');
  n := replace(d, $q$json_build_object('ask', (select$q$, $q$json_build_object('bought', (select count(*) from public.orders o where o.user_id = auth.uid() and o.status = 'done' and not o.thanked), 'ask', (select$q$); if n = d then raise exception 'duel_ping'; end if; execute n;
end $$;
notify pgrst, 'reload schema';
