-- Lo de hoy, para la portada del panel
create or replace function public.admin_today() returns json language plpgsql stable security definer set search_path to '' as $$
declare t0 timestamptz := private.today()::timestamp at time zone 'Europe/Madrid';
begin
  if not private.is_admin() then raise exception 'NO_ADMIN'; end if;
  return json_build_object('people', (select count(*) from public.profiles), 'seen', (select count(*) from public.profiles where last_seen >= t0), 'packs', (select count(*) from public.pack_opens where opened_at >= t0),
    'games', (select coalesce(sum(plays_today), 0) from public.profiles where play_day = private.today()), 'money', (select coalesce(sum(cents), 0) from public.orders where status = 'done' and resolved_at >= date_trunc('month', private.today()::timestamp) at time zone 'Europe/Madrid'));
end $$;
revoke all on function public.admin_today() from public, anon; grant execute on function public.admin_today() to authenticated;
notify pgrst, 'reload schema';
