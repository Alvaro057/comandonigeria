-- Mientras una ruleta está en marcha, todo el grupo ve sus cartas aunque aún no las tenga
do $$
declare p record; d text; f text;
begin
  for p in select * from (values
    (1, 'public.event_view(uuid)', '|| case when j ->> ''owned'' = ''true'' then ''{}''::jsonb else ''{"name": null}''::jsonb end order by', '|| jsonb_build_object(''photo_path'', photo, ''thumb_path'', thumb) order by'),
    (2, 'public.event_view(uuid)', 'c.wheel_pct pct, c.tier,', 'c.wheel_pct pct, split_part(c.photo_path, ''#'', 1) photo, split_part(c.thumb_path, ''#'', 1) thumb, c.tier,'),
    (3, 'private.can_see_file(text)', '-- Cartas en la vitrina de alguien', 'or exists (select 1 from public.events e where e.collection_id = c.collection_id and e.active and not e.gone and now() >= e.starts_at and now() < e.ends_at)
        -- Cartas en la vitrina de alguien')
  ) v(i, sig, a, b) order by i loop
    d := pg_get_functiondef(p.sig::regprocedure); f := replace(d, p.a, p.b);
    if f = d then raise exception 'sin cambios: % %', p.i, p.sig; end if;
    execute f;
  end loop;
end $$;
