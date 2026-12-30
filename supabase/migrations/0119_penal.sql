-- El Penal del Levante: mapa nuevo de Ztarders, abierto a todos, con su título y sus objetos secretos
insert into public.accessories (kind, style, name, price, active, exclusive)
select v.* from (values ('title', 'Apagó el faro', 'Apagó el faro', 1000, true, true), ('zpiel', 'farero', 'Impermeable del farero', 300, false, true), ('zarma', 'redes', 'Red de almadraba', 240, false, true), ('zluz', 'faro', 'Lente del faro', 200, false, true)) v (kind, style, name, price, active, exclusive)
where not exists (select 1 from public.accessories a where a.kind = v.kind and a.style = v.style);
do $p$
declare x record; d text; begin
  for x in select * from (values
    ('private.zt_puede(uuid,text)', 'p_map in (''casino'', ''metro'')', 'p_map in (''casino'', ''metro'', ''penal'')'),
    ('private.zt_abre(uuid,text,boolean)', 'p_map not in (''casino'', ''navidad'', ''metro'')', 'p_map not in (''casino'', ''navidad'', ''metro'', ''penal'')'),
    ('public.ztarders_botin(uuid)', 'or (m = ''metro'' and kind = ''title'' and style = ''La última parada'')', 'or (m = ''metro'' and kind = ''title'' and style = ''La última parada'') or (m = ''penal'' and kind = ''title'' and style = ''Apagó el faro'')'),
    ('public.ztarders_botin(uuid)', '(''zluz'', ''ultimotren'')) met) k', '(''zluz'', ''ultimotren'')) met, (x.kind, x.style) in ((''zpiel'', ''farero''), (''zarma'', ''redes''), (''zluz'', ''faro'')) pen) k'),
    ('public.ztarders_botin(uuid)', 'and (m = ''metro'' or not k.met)', 'and (m = ''metro'' or not k.met) and (m = ''penal'' or not k.pen)'),
    ('public.ztarders_botin(uuid)', 'or (m = ''metro'' and k.met)) desc', 'or (m = ''metro'' and k.met) or (m = ''penal'' and k.pen)) desc'),
    ('public.ztarders_home()', 'then ''Secreto del Metro'' end', 'then ''Secreto del Metro'' when (a.kind, a.style) in ((''zpiel'', ''farero''), (''zarma'', ''redes''), (''zluz'', ''faro'')) then ''Secreto de El Penal'' end')) v(f, a, b) loop
    d := pg_get_functiondef(x.f::regprocedure); if position(x.b in d) > 0 then continue; end if; if length(d) - length(replace(d, x.a, '')) <> length(x.a) then raise exception 'No cuadra: % %', x.f, x.a; end if; execute replace(d, x.a, x.b);
  end loop;
end $p$;
notify pgrst, 'reload schema';
-- Las notas del Metro (41 a 53) y las de El Penal (61 a 73) no cabían en el límite de 40
alter table private.zt_notas drop constraint if exists zt_notas_n_check;
alter table private.zt_notas add constraint zt_notas_n_check check (n between 1 and 200);
