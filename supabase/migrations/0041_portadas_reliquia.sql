-- Diseño propio para el sobre de reliquia, el mixto y el cofre
alter table public.settings add column relic_cover text, add column mix_cover text, add column chest_cover text;
grant select (relic_cover, mix_cover, chest_cover), update (relic_cover, mix_cover, chest_cover) on public.settings to authenticated;
do $$ declare p record; d text; f text; begin
  for p in select * from (values
    (1, 'private.can_see_file(text)', 'where s.general_cover = path)', 'where path in (s.general_cover, s.relic_cover, s.mix_cover, s.chest_cover))'),
    (2, 'private.state_more(uuid)', '''rx'', s.rare_x,', '''rx'', s.rare_x, ''covers'', jsonb_build_object(''relic'', s.relic_cover, ''mix'', s.mix_cover, ''chest'', s.chest_cover),')
  ) v(i, sig, a, b) order by i loop
    d := replace(pg_get_functiondef(p.sig::regprocedure), chr(13), ''); f := replace(d, p.a, p.b); if f = d then raise exception 'sin cambios: % %', p.i, p.sig; end if; execute f;
  end loop; end $$;
notify pgrst, 'reload schema';
