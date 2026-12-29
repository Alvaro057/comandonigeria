-- Las mascotas de la tienda rotan con los adornos: 6 por turno, las mismas para todos, y salen todas antes de repetir
create or replace function private.pets_now() returns table(id uuid) language sql stable security definer set search_path to '' as $f$
  with m as (select a.id, (row_number() over (order by md5(a.style || 'e')) - 1) / 6 as g, (count(*) over () + 5) / 6 as n from public.accessories a where a.kind = 'mascota' and a.active and a.theme is null)
  select m.id from m, public.settings s where m.g = ((private.shop_since() - date '2026-12-28') / s.acc_days) % m.n $f$;
revoke all on function private.pets_now() from public, anon, authenticated;
do $$ declare d text; n text;
begin
  d := replace(pg_get_functiondef('private.shop_for(uuid)'::regprocedure), chr(13), ''); n := replace(d, $q$a.kind in ('pista', 'fondo', 'mascota', 'zapa', 'nota', 'nombre') or ($q$, $q$a.kind in ('pista', 'fondo', 'zapa', 'nota', 'nombre') or (a.kind = 'mascota' and a.id in (select p.id from private.pets_now() p)) or ($q$); if n = d then raise exception 'shop_for'; end if; execute n;
end $$;
notify pgrst, 'reload schema';
