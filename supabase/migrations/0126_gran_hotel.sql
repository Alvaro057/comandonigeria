-- Gran Hotel Valcárcel: mapa nuevo de Ztarders, abierto a todos, con su título y sus objetos secretos
insert into public.accessories (kind, style, name, price, active, exclusive)
select v.* from (values ('title', 'Dejó la llave', 'Dejó la llave', 1000, true, true), ('zpiel', 'director', 'Frac del Director', 300, false, true), ('zarma', 'valcarcel', 'Terciopelo y latón', 240, false, true), ('zluz', 'candil', 'Luz de candelabro', 200, false, true)) v (kind, style, name, price, active, exclusive)
where not exists (select 1 from public.accessories a where a.kind = v.kind and a.style = v.style);
do $p$
declare x record; d text; begin
  for x in select * from (values
    ('private.zt_puede(uuid,text)', '''penal'', ''pinaco'')', '''penal'', ''pinaco'', ''hotel'')'),
    ('private.zt_abre(uuid,text,boolean)', '''penal'', ''pinaco'')', '''penal'', ''pinaco'', ''hotel'')'),
    ('public.zt_avanza(uuid,text,integer,integer)', 'p_step not between 0 and 12', 'p_step not between 0 and 15'),
    ('public.ztarders_botin(uuid)', 'or (m = ''pinaco'' and kind = ''title'' and style = ''Original firmado'')', 'or (m = ''pinaco'' and kind = ''title'' and style = ''Original firmado'') or (m = ''hotel'' and kind = ''title'' and style = ''Dejó la llave'')'),
    ('public.ztarders_botin(uuid)', '(''zluz'', ''foco'')) pin) k', '(''zluz'', ''foco'')) pin, (x.kind, x.style) in ((''zpiel'', ''director''), (''zarma'', ''valcarcel''), (''zluz'', ''candil'')) hot) k'),
    ('public.ztarders_botin(uuid)', 'and (m = ''pinaco'' or not k.pin)', 'and (m = ''pinaco'' or not k.pin) and (m = ''hotel'' or not k.hot)'),
    ('public.ztarders_botin(uuid)', 'or (m = ''pinaco'' and k.pin)) desc', 'or (m = ''pinaco'' and k.pin) or (m = ''hotel'' and k.hot)) desc, (m = ''hotel'' and x.style = ''director'') desc'),
    ('public.zt_bajas(uuid,jsonb)', '''remachadora'', ''bengalas'')', '''remachadora'', ''bengalas'', ''arpon'', ''pincel'', ''candelabro'')'),
    ('public.ztarders_home()', 'then ''Secreto de La Pinacoteca'' end', 'then ''Secreto de La Pinacoteca'' when (a.kind, a.style) in ((''zpiel'', ''director''), (''zarma'', ''valcarcel''), (''zluz'', ''candil'')) then ''Secreto del Gran Hotel'' end')) v(f, a, b) loop
    d := pg_get_functiondef(x.f::regprocedure); if position(x.b in d) > 0 then continue; end if; if length(d) - length(replace(d, x.a, '')) <> length(x.a) then raise exception 'No cuadra: % %', x.f, x.a; end if; execute replace(d, x.a, x.b);
  end loop;
end $p$;
notify pgrst, 'reload schema';
