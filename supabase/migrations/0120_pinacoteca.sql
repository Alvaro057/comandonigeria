-- La Pinacoteca: mapa nuevo de Ztarders, abierto a todos, con su título y sus objetos secretos
insert into public.accessories (kind, style, name, price, active, exclusive)
select v.* from (values ('title', 'Original firmado', 'Original firmado', 1000, true, true), ('zpiel', 'copista', 'Bata del copista', 300, false, true), ('zarma', 'oleo', 'Óleo y pan de oro', 240, false, true), ('zluz', 'foco', 'Foco de galería', 200, false, true)) v (kind, style, name, price, active, exclusive)
where not exists (select 1 from public.accessories a where a.kind = v.kind and a.style = v.style);
do $p$
declare x record; d text; begin
  for x in select * from (values
    ('private.zt_puede(uuid,text)', 'p_map in (''casino'', ''metro'', ''penal'')', 'p_map in (''casino'', ''metro'', ''penal'', ''pinaco'')'),
    ('private.zt_abre(uuid,text,boolean)', 'p_map not in (''casino'', ''navidad'', ''metro'', ''penal'')', 'p_map not in (''casino'', ''navidad'', ''metro'', ''penal'', ''pinaco'')'),
    ('public.ztarders_botin(uuid)', 'or (m = ''penal'' and kind = ''title'' and style = ''Apagó el faro'')', 'or (m = ''penal'' and kind = ''title'' and style = ''Apagó el faro'') or (m = ''pinaco'' and kind = ''title'' and style = ''Original firmado'')'),
    ('public.ztarders_botin(uuid)', '(''zluz'', ''faro'')) pen) k', '(''zluz'', ''faro'')) pen, (x.kind, x.style) in ((''zpiel'', ''copista''), (''zarma'', ''oleo''), (''zluz'', ''foco'')) pin) k'),
    ('public.ztarders_botin(uuid)', 'and (m = ''penal'' or not k.pen)', 'and (m = ''penal'' or not k.pen) and (m = ''pinaco'' or not k.pin)'),
    ('public.ztarders_botin(uuid)', 'or (m = ''penal'' and k.pen)) desc', 'or (m = ''penal'' and k.pen) or (m = ''pinaco'' and k.pin)) desc'),
    ('public.ztarders_home()', 'then ''Secreto de El Penal'' end', 'then ''Secreto de El Penal'' when (a.kind, a.style) in ((''zpiel'', ''copista''), (''zarma'', ''oleo''), (''zluz'', ''foco'')) then ''Secreto de La Pinacoteca'' end')) v(f, a, b) loop
    d := pg_get_functiondef(x.f::regprocedure); if position(x.b in d) > 0 then continue; end if; if length(d) - length(replace(d, x.a, '')) <> length(x.a) then raise exception 'No cuadra: % %', x.f, x.a; end if; execute replace(d, x.a, x.b);
  end loop;
end $p$;
notify pgrst, 'reload schema';
