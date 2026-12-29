-- Tienda de Ztarders: cascos, mochilas, gestos y lápidas, y más trajes, camuflajes, muertes y linternas. Todo estético
do $m$
declare f text; n text; r record;
begin
  for r in select * from (values
    ('public.equip(text,uuid)', '''zmuerte'', ''zluz'')', '''zmuerte'', ''zluz'', ''zgorro'', ''zmoch'', ''zgesto'', ''zlapida'')'),
    ('public.looks()', '- ''zluz'')', '- ''zluz'' - ''zgorro'' - ''zmoch'' - ''zgesto'' - ''zlapida'')'),
    ('private.shop_for(uuid)', '''zluz'', ''zmapa'')', '''zluz'', ''zgorro'', ''zmoch'', ''zgesto'', ''zlapida'', ''zmapa'')'),
    ('public.ztarders_home()', '''zluz'', ''zmapa'')', '''zluz'', ''zgorro'', ''zmoch'', ''zgesto'', ''zlapida'', ''zmapa'')')) t(fn, a, b) loop
    f := replace(pg_get_functiondef(r.fn::regprocedure), chr(13), ''); if position(r.b in f) > 0 then continue; end if;
    n := replace(f, r.a, r.b); if n = f then raise exception 'sin cambios: %', r.fn; end if; execute n;
  end loop;
end $m$;
insert into public.accessories (kind, style, name, price, active, exclusive)
select v.kind, v.style, v.name, v.price, true, true from (values
  ('zpiel', 'motero', 'Motero', 220), ('zpiel', 'bombero', 'Bombero', 240), ('zpiel', 'antidisturbios', 'Antidisturbios', 240), ('zpiel', 'carnicero', 'Carnicero', 240), ('zpiel', 'polar', 'Explorador polar', 240), ('zpiel', 'torero', 'Matador', 300), ('zpiel', 'novia', 'Novia plantada', 300),
  ('zarma', 'urbano', 'Asfalto', 150), ('zarma', 'mantel', 'Mantel de bar', 180), ('zarma', 'azulejo', 'Azulejo', 200), ('zarma', 'cobra', 'Piel de cobra', 200), ('zarma', 'noche', 'Medianoche', 200), ('zarma', 'cromo', 'Cromado', 240),
  ('zmuerte', 'tinta', 'Tinta negra', 120), ('zmuerte', 'petalos', 'Pétalos', 150), ('zmuerte', 'purpurina', 'Purpurina', 180), ('zmuerte', 'confeti', 'Confeti', 180), ('zmuerte', 'monedas', 'Lluvia de monedas', 240),
  ('zluz', 'ambar', 'Farol antiguo', 100), ('zluz', 'turquesa', 'Turquesa', 120), ('zluz', 'violeta', 'Ultravioleta', 140), ('zluz', 'rosa', 'Neón rosa', 140),
  ('zgorro', 'lana', 'Gorro de lana', 100), ('zgorro', 'obra', 'Casco de obra', 120), ('zgorro', 'minero', 'Casco de minero', 150), ('zgorro', 'gas', 'Máscara antigás', 180), ('zgorro', 'vaquero', 'Sombrero de ala ancha', 180), ('zgorro', 'chistera', 'Chistera', 180), ('zgorro', 'moto', 'Casco de moto', 200), ('zgorro', 'vikingo', 'Casco con cuernos', 220), ('zgorro', 'calabaza', 'Calabaza hueca', 240),
  ('zmoch', 'asalto', 'Mochila de asalto', 140), ('zmoch', 'oxigeno', 'Bombonas de oxígeno', 160), ('zmoch', 'radio', 'Radio de campaña', 160), ('zmoch', 'guitarra', 'Guitarra', 200), ('zmoch', 'peluche', 'Oso de peluche', 200), ('zmoch', 'espada', 'Espadón', 220), ('zmoch', 'ataud', 'Ataúd a cuestas', 260), ('zmoch', 'alas', 'Alas quemadas', 280),
  ('zgesto', 'aplauso', 'Aplauso', 100), ('zgesto', 'ven', 'Ven si te atreves', 120), ('zgesto', 'reverencia', 'Reverencia', 120), ('zgesto', 'victoria', 'Victoria', 140), ('zgesto', 'baile', 'Baile de medianoche', 200), ('zgesto', 'sevillanas', 'Sevillanas', 220),
  ('zlapida', 'marmol', 'Mármol', 120), ('zlapida', 'nevada', 'Tumba nevada', 150), ('zlapida', 'ataud', 'Ataúd abierto', 180), ('zlapida', 'angel', 'Ángel caído', 220), ('zlapida', 'neon', 'Neón averiado', 240), ('zlapida', 'oro', 'Mausoleo de oro', 300)
) v(kind, style, name, price) where not exists (select 1 from public.accessories a where a.kind = v.kind and a.style = v.style);
notify pgrst, 'reload schema';
