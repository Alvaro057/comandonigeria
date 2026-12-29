-- Bajas de cada uno con cada arma: con 100 se domina y gana su acabado
create table private.zt_bajas (user_id uuid not null references public.profiles(id) on delete cascade, gun text not null, n int not null default 0, worn boolean not null default true, primary key (user_id, gun));
create table private.zt_bajas_run (run uuid primary key, at timestamptz not null default now());
alter table private.zt_bajas enable row level security; alter table private.zt_bajas_run enable row level security; revoke all on private.zt_bajas, private.zt_bajas_run from public, anon, authenticated;
create function public.zt_retos() returns jsonb language sql stable security definer set search_path to '' as $$
  select case when private.is_member() then (select coalesce(jsonb_object_agg(gun, jsonb_build_object('n', n, 'on', worn)), '{}') from private.zt_bajas where user_id = auth.uid()) end $$;
create function public.zt_bajas(p_run uuid, p_list jsonb) returns jsonb language plpgsql security definer set search_path to '' as $$
declare r public.game_runs; k text; v int; room int;
begin
  select * into r from public.game_runs where id = p_run and user_id = auth.uid() and game = 'ztarders' and started_at > now() - interval '3 hours'; if not found then raise exception 'BAD_RUN'; end if;
  insert into private.zt_bajas_run (run) values (p_run) on conflict do nothing; if not found then return public.zt_retos(); end if;
  room := floor(extract(epoch from now() - r.started_at) * 4)::int;   -- más de 4 bajas por segundo de media no es posible
  for k, v in select key, least(5000, greatest(0, (value #>> '{}')::numeric))::int from jsonb_each(p_list) where key in ('pistola', 'recortada', 'subfusil', 'fusil', 'barredora', 'as', 'ases', 'casa', 'baraja', 'fichas', 'rayo') loop
    v := least(v, room); room := room - v; if v > 0 then insert into private.zt_bajas as b (user_id, gun, n) values (r.user_id, k, v) on conflict (user_id, gun) do update set n = b.n + excluded.n; end if;
  end loop;
  return public.zt_retos();
end $$;
create function public.zt_reto_on(p_gun text, p_on boolean) returns void language sql security definer set search_path to '' as $$ update private.zt_bajas set worn = p_on where user_id = auth.uid() and gun = p_gun and n >= 100 $$;
revoke all on function public.zt_retos(), public.zt_bajas(uuid, jsonb), public.zt_reto_on(text, boolean) from public, anon; grant execute on function public.zt_retos(), public.zt_bajas(uuid, jsonb), public.zt_reto_on(text, boolean) to authenticated;
notify pgrst, 'reload schema';
