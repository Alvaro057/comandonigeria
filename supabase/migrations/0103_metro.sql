-- Metro de Madrid: mapa que se compra con bits, sus objetos secretos y sus armas
insert into public.accessories (kind, style, name, price, active, exclusive) select v.* from (values ('zmapa', 'metro', 'Metro de Madrid', 400, true, true), ('zpiel', 'jefeestacion', 'Jefe de estación', 1000, false, true), ('zarma', 'linea', 'Plano de líneas', 1000, false, true), ('zluz', 'ultimotren', 'Faro del último tren', 1000, false, true), ('title', 'La última parada', 'La última parada', 1000, false, true)) v(kind, style, name, price, active, exclusive)
  where not exists (select 1 from public.accessories a where a.kind = v.kind and a.style = v.style);
create or replace function private.zt_puede(uid uuid, p_map text) returns boolean language sql stable security definer set search_path to '' as $f$
  select p_map = 'casino' or (p_map = 'navidad' and exists (select 1 from public.user_passes where user_id = uid and paid)) or (p_map = 'metro' and exists (select 1 from public.user_accessories u join public.accessories a on a.id = u.accessory_id where u.user_id = uid and a.kind = 'zmapa' and a.style = 'metro')) $f$;
do $m$
declare f text; n text; r record;
begin
  for r in select * from (values
    ('private.zt_abre(uuid,text,boolean)', 'not in (''casino'', ''navidad'')', 'not in (''casino'', ''navidad'', ''metro'')'),
    ('public.zt_bajas(uuid,jsonb)', '''ballesta'', ''bolas'')', '''ballesta'', ''bolas'', ''extintor'', ''remachadora'', ''bengalas'')'),
    ('public.ztarders_home()', 'then ''Secreto de Última Navidad'' end', 'then ''Secreto de Última Navidad'' when (a.kind, a.style) in ((''zpiel'', ''jefeestacion''), (''zarma'', ''linea''), (''zluz'', ''ultimotren'')) then ''Secreto del Metro'' end'),
    ('public.ztarders_botin(uuid)', '(m = ''navidad'' and kind = ''title'' and style = ''La cama de más'')', '(m = ''navidad'' and kind = ''title'' and style = ''La cama de más'') or (m = ''metro'' and kind = ''title'' and style = ''La última parada'')'),
    ('public.ztarders_botin(uuid)', '(''zmuerte'', ''ventisca'')) nav) k', '(''zmuerte'', ''ventisca'')) nav, (x.kind, x.style) in ((''zpiel'', ''jefeestacion''), (''zarma'', ''linea''), (''zluz'', ''ultimotren'')) met) k'),
    ('public.ztarders_botin(uuid)', '(m = ''navidad'' or not k.nav)', '(m = ''navidad'' or not k.nav) and (m = ''metro'' or not k.met)'),
    ('public.ztarders_botin(uuid)', '(m = ''navidad'' and k.nav) desc', '((m = ''navidad'' and k.nav) or (m = ''metro'' and k.met)) desc')) t(fn, a, b) loop
    f := replace(pg_get_functiondef(r.fn::regprocedure), chr(13), ''); if position(r.b in f) > 0 then continue; end if;
    n := replace(f, r.a, r.b); if n = f then raise exception 'sin cambios: % %', r.fn, r.a; end if; execute n;
  end loop;
end $m$;
notify pgrst, 'reload schema';
