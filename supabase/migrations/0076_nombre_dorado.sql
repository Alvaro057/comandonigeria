-- Quien tiene el Pase Premium de la temporada lleva el nombre dorado en toda la app
do $$ declare d text; n text;
begin
  d := replace(pg_get_functiondef('public.looks()'::regprocedure), chr(13), '');
  n := replace(replace(d, $q$else '{}' end), '{}') from public.profiles where (look <> '{}'$q$, $q$else '{}' end || case when exists (select 1 from private.current_pass() c join public.user_passes u on u.pass_id = c.id and u.paid where u.user_id = profiles.id) then '{"prem": true}'::jsonb else '{}' end), '{}') from public.profiles where (exists (select 1 from public.user_passes z where z.user_id = profiles.id and z.paid) or look <> '{}'$q$), chr(13), '');
  if n = d then raise exception 'looks'; end if; execute n;
end $$;
notify pgrst, 'reload schema';
