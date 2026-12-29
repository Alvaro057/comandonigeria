-- La foto del sensei vive en el almacén privado y solo la ve el grupo
create or replace function public.tat_sensei(p_path text) returns text language plpgsql security definer set search_path to '' as $$
declare o text;
begin
  if not private.is_admin() then raise exception 'NOT_ADMIN'; end if; select value into o from private.config where key = 'sensei';
  if p_path is null or p_path !~ '^tatami/[a-z0-9.-]+$' then raise exception 'BAD_ALERT'; end if;
  insert into private.config (key, value) values ('sensei', p_path) on conflict (key) do update set value = excluded.value; return o;
end $$;
revoke all on function public.tat_sensei(text) from public, anon, authenticated; grant execute on function public.tat_sensei(text) to authenticated;
do $do$ declare f text; g text; begin
  f := replace(pg_get_functiondef('private.state_more(uuid)'::regprocedure), chr(13), ''); g := replace(f, '(select jsonb_build_object(''on'', private.tat_mode() = ''on'',', '(select jsonb_build_object(''on'', private.tat_mode() = ''on'', ''sensei'', (select value from private.config where key = ''sensei''),'); if g = f then raise exception 'state'; end if; execute g;
  f := replace(pg_get_functiondef('private.can_see_file(text)'::regprocedure), chr(13), ''); g := replace(f, 'exists (select 1 from public.profiles p where p.avatar = path)', 'exists (select 1 from public.profiles p where p.avatar = path) or exists (select 1 from private.config z where z.key = ''sensei'' and z.value = path)'); if g = f then raise exception 'file'; end if; execute g;
  f := replace(pg_get_functiondef('private.path_used(text)'::regprocedure), chr(13), ''); g := replace(f, 'or exists (select 1 from public.profiles where avatar = p)', 'or exists (select 1 from public.profiles where avatar = p) or exists (select 1 from private.config where key = ''sensei'' and value = p)'); if g = f then raise exception 'used'; end if; execute g;
end $do$;
notify pgrst, 'reload schema';
