-- Regalo sorpresa de un día: una foto y hasta cuándo dura. Solo se enseña; no da ni quita nada
alter table public.settings add column surprise_photo text, add column surprise_until timestamptz;
grant select (surprise_photo, surprise_until), update (surprise_photo, surprise_until) on public.settings to authenticated;
do $$ declare p record; d text; f text; begin
  for p in select * from (values
    (1, 'private.can_see_file(text)', 's.mix_cover, s.chest_cover))', 's.mix_cover, s.chest_cover) or (s.surprise_photo = path and s.surprise_until > now()))'),
    (2, 'private.state_more(uuid)', '''theme'', s.theme,', '''theme'', s.theme, ''surprise'', case when s.surprise_until > now() then s.surprise_photo end,')
  ) v(i, sig, a, b) order by i loop
    d := replace(pg_get_functiondef(p.sig::regprocedure), chr(13), ''); f := replace(d, p.a, p.b); if f = d then raise exception 'sin cambios: % %', p.i, p.sig; end if; execute f;
  end loop; end $$;
notify pgrst, 'reload schema';
