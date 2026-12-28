-- Las canciones no van por turnos: están siempre todas a la venta
create or replace function private.shop_for(uid uuid) returns table (id uuid) language sql stable security definer set search_path to '' as $$
  select s.accessory_id from public.shop_slots s join public.accessories a on a.id = s.accessory_id and a.active and not a.exclusive where s.user_id = uid and s.since = private.shop_since() and a.kind <> 'song'
  union select a.id from public.accessories a join public.songs g on g.id::text = a.style and g.active and not g.free where a.kind = 'song' and a.active and not a.exclusive; $$;
notify pgrst, 'reload schema';
