-- Pase de Reyes: coches, cosas de Cochebol y cosas de Ztarders. Los coches se ganan como cualquier accesorio
insert into public.accessories (kind, style, name, price, active, exclusive, theme)
select v.* from (values ('coche', 'tizon', 'Tizón', 400, true, true, 'enero'), ('coche', 'dromedario', 'Dromedario GT', 400, true, true, 'enero'), ('coche', 'reyes', 'Carroza de Reyes', 500, true, true, 'enero'),
  ('ctecho', 'regalos', 'Regalos hasta arriba', 200, true, true, 'enero'), ('ctecho', 'corona', 'Corona de Oriente', 250, true, true, 'enero'), ('cbalon', 'roscon', 'Roscón gigante', 250, true, true, 'enero'), ('cestela', 'estrella', 'Estela de Oriente', 250, true, true, 'enero'), ('cgol', 'caramelos', 'Cabalgata', 300, true, true, 'enero'),
  ('zpiel', 'mago', 'Rey Mago errante', 300, true, true, 'enero'), ('zgorro', 'reyes', 'Corona de rey perdido', 220, true, true, 'enero'), ('zarma', 'mirra', 'Oro, incienso y mirra', 240, true, true, 'enero'), ('zmuerte', 'carbon', 'Carbón dulce', 240, true, true, 'enero')) v (kind, style, name, price, active, exclusive, theme)
where not exists (select 1 from public.accessories a where a.kind = v.kind and a.style = v.style);

do $d$
declare d text; n text; f record; r jsonb; p public.passes; x record; a uuid;
begin
  -- Equiparse los objetos de coches
  d := pg_get_functiondef('public.equip'::regproc); if position('cbalon' in d) = 0 then n := replace(d, '''zlapida'')', '''zlapida'', ''ctecho'', ''cbalon'', ''cestela'', ''cgol'')'); if n = d then raise exception 'equip'; end if; execute n; end if;
  -- Los coches del pase valen como propios
  d := pg_get_functiondef('private.co_mio'::regproc); if position('user_accessories' in d) = 0 then n := replace(d, 'where user_id = uid and k = p_k)', 'where user_id = uid and k = p_k) or exists (select 1 from public.user_accessories u join public.accessories a on a.id = u.accessory_id where u.user_id = uid and a.kind = ''coche'' and a.style = p_k)'); if n = d then raise exception 'co_mio'; end if; execute n; end if;
  for f in select p2.oid from pg_proc p2 where p2.proname = 'co_empieza' and p2.pronamespace = 'public'::regnamespace and p2.pronargs = 2 loop
    d := pg_get_functiondef(f.oid); if position('co_mio' in d) > 0 then continue; end if;
    n := replace(d, 'c is null or (c > 0 and not exists (select 1 from private.co_coches where user_id = auth.uid() and k = p_coche))', 'p_coche is null or p_coche like ''c%'' or not private.co_mio(auth.uid(), p_coche)'); if n = d then raise exception 'co_empieza'; end if; execute n;
  end loop;
  d := pg_get_functiondef('public.co_inicio'::regproc); if position('''cosas''' in d) = 0 then
    n := replace(d, '(select coalesce(json_agg(k), ''[]'') from private.co_coches where user_id = auth.uid())', '(select coalesce(json_agg(q.k), ''[]'') from (select k from private.co_coches where user_id = auth.uid() union select a.style from public.user_accessories u join public.accessories a on a.id = u.accessory_id where u.user_id = auth.uid() and a.kind = ''coche'') q),
    ''cosas'', (select coalesce(json_agg(json_build_object(''id'', a.id, ''k'', a.kind, ''s'', a.style)), ''[]'') from public.user_accessories u join public.accessories a on a.id = u.accessory_id where u.user_id = auth.uid() and a.kind in (''ctecho'', ''cbalon'', ''cestela'', ''cgol'')),
    ''puesto'', (select coalesce(json_object_agg(e.key, e.value ->> ''s''), ''{}'') from public.profiles pr, jsonb_each(pr.look) e where pr.id = auth.uid() and e.key in (''ctecho'', ''cbalon'', ''cestela'', ''cgol''))');
    if n = d then raise exception 'co_inicio'; end if; execute n; end if;
  -- En Ztarders, lo del pase se ve pero no se vende
  d := pg_get_functiondef('public.ztarders_home'::regproc); if position('''pase'', a.theme' in d) = 0 then n := replace(d, '''secret'', not a.active,', '''secret'', not a.active, ''pase'', a.theme is not null,'); if n = d then raise exception 'ztarders_home'; end if; execute n; end if;
end $d$;

-- Al pase de enero, sin quitar ningún premio. A quien ya hubiera recogido ese nivel se le da directamente
do $d$
declare p public.passes; r jsonb; x record; a uuid;
begin
  for p in select * from public.passes where theme = 'enero' and ends_at > now() for update loop
    r := p.rewards;
    for x in select * from (values (2, 'ctecho', 'regalos'), (4, 'coche', 'tizon'), (6, 'zmuerte', 'carbon'), (7, 'cestela', 'estrella'), (9, 'zgorro', 'reyes'), (11, 'cbalon', 'roscon'), (14, 'coche', 'dromedario'), (16, 'zarma', 'mirra'), (19, 'cgol', 'caramelos'), (21, 'ctecho', 'corona'), (24, 'zpiel', 'mago'), (29, 'coche', 'reyes')) v (l, k, s) loop
      select id into a from public.accessories where kind = x.k and style = x.s;
      continue when a is null or x.l > jsonb_array_length(r) or r::text like '%' || a || '%';
      r := private.pass_add_item(r, x.l - 1, x.k, x.s); if r is null or r::text not like '%' || a || '%' then raise exception 'pase %', x.l; end if;
      insert into public.user_accessories (user_id, accessory_id) select u.user_id, a from public.user_passes u where u.pass_id = p.id and u.paid and ('p' || x.l) = any (u.claimed) on conflict do nothing;
    end loop;
    if (select count(*) from jsonb_array_elements(r)) <> jsonb_array_length(p.rewards) then raise exception 'niveles'; end if;
    update public.passes set rewards = r where id = p.id;
  end loop;
end $d$;
notify pgrst, 'reload schema';
