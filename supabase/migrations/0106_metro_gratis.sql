-- El mapa del Metro de Madrid pasa a ser gratis para todos
do $do$ declare f text; g text; begin
  f := replace(pg_get_functiondef('private.zt_puede(uuid,text)'::regprocedure), chr(13), '');
  g := replace(f, 'select p_map = ''casino'' or', 'select p_map in (''casino'', ''metro'') or'); if g = f then raise exception 'puede'; end if; execute g;
end $do$;
update public.accessories set active = false where kind = 'zmapa' and style = 'metro';
notify pgrst, 'reload schema';
