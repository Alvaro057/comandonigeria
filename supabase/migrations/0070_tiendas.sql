-- Los tapetes se venden en El Tatami. Cuando se estrene, dejan de salir en la tienda general
create or replace function private.tat_goods() returns setof public.accessories language sql stable security definer set search_path to '' as $$ select * from public.accessories where kind in ('golpe', 'remate') or (kind = 'mat' and (style in ('bambu', 'cascada', 'dojo') or (active and not exclusive))) $$;
do $do$ declare f text; g text; begin
  f := replace(pg_get_functiondef('private.shop_for(uuid)'::regprocedure), chr(13), '');
  g := replace(f, 'and a.kind <> ''song''', 'and a.kind <> ''song'' and (a.kind <> ''mat'' or private.tat_mode() <> ''on'')'); if g = f then raise exception 'shop_for'; end if; execute g;
  f := replace(pg_get_functiondef('private.shop_roll(uuid)'::regprocedure), chr(13), '');
  g := replace(f, 'where x.active and not x.exclusive and', 'where x.active and not x.exclusive and (x.kind <> ''mat'' or private.tat_mode() <> ''on'') and'); if g = f then raise exception 'shop_roll'; end if; execute g;
end $do$;
revoke all on function private.tat_goods() from public, anon, authenticated;
