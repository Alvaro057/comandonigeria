-- Ztarders: cosméticos propios (unos se compran y otros solo salen del secreto), registro de secretos completados y su pantalla
create table if not exists private.zt_eggs (run uuid primary key, user_id uuid not null references public.profiles (id) on delete cascade, item uuid, at timestamptz not null default now());
revoke all on private.zt_eggs from public, anon, authenticated;
insert into public.accessories (kind, style, name, price, active, exclusive) select k, s, n, p, on_, true from (values
  ('zpiel', 'superviviente', 'Superviviente', 200, true), ('zpiel', 'medico', 'Médico de guardia', 220, true), ('zpiel', 'crupier', 'Crupier maldito', 250, true), ('zpiel', 'hazmat', 'Traje antirradiación', 1000, false), ('zpiel', 'espectro', 'Espectro', 1000, false), ('zpiel', 'rey', 'Rey del casino', 1000, false),
  ('zarma', 'oxido', 'Óxido', 150, true), ('zarma', 'selva', 'Selva', 150, true), ('zarma', 'nieve', 'Ártico', 150, true), ('zarma', 'tigre', 'Tigre', 200, true), ('zarma', 'lava', 'Magma', 1000, false), ('zarma', 'hueso', 'Osario', 1000, false), ('zarma', 'diamante', 'Diamante', 1000, false), ('zarma', 'vacio', 'Vacío', 1000, false),
  ('zmuerte', 'azul', 'Llama azul', 150, true), ('zmuerte', 'toxica', 'Residuo tóxico', 150, true), ('zmuerte', 'infierno', 'Fuego infernal', 1000, false), ('zmuerte', 'abismo', 'Al abismo', 1000, false),
  ('zluz', 'fria', 'Luz fría', 100, true), ('zluz', 'verde', 'Visión nocturna', 120, true), ('zluz', 'roja', 'Luz de emergencia', 120, true), ('zluz', 'espectral', 'Luz espectral', 1000, false)) v (k, s, n, p, on_)
  where not exists (select 1 from public.accessories a where a.kind = v.k and a.style = v.s);

create or replace function public.ztarders_home() returns json language sql stable security definer set search_path to '' as $$
  select case when private.is_member() then json_build_object('eggs', (select count(*) from private.zt_eggs where user_id = auth.uid()),
    'hunters', (select coalesce(json_agg(json_build_object('who', x.display_name, 'n', x.n) order by x.n desc, x.f), '[]') from (select p.display_name, count(*) n, min(e.at) f from private.zt_eggs e join public.profiles p on p.id = e.user_id group by p.display_name) x),
    'items', (select coalesce(json_agg(json_build_object('id', a.id, 'kind', a.kind, 'style', case when a.active or m.mine then a.style end, 'name', case when a.active or m.mine then a.name end, 'price', a.price, 'secret', not a.active, 'mine', m.mine)), '[]') from public.accessories a, lateral (select exists (select 1 from public.user_accessories u where u.user_id = auth.uid() and u.accessory_id = a.id) as mine) m where a.kind in ('zpiel', 'zarma', 'zmuerte', 'zluz', 'zmapa'))) end $$;

-- El botín: uno por partida en la que se complete. La primera vez, además, el título y la mascota
create or replace function public.ztarders_botin(p_run uuid) returns json language plpgsql security definer set search_path to '' as $$
declare a public.accessories; uid uuid := auth.uid(); fst int := 0;
begin
  if not private.is_member() then raise exception 'NO_MEMBER'; end if; perform 1 from public.profiles where id = uid for update;
  if not exists (select 1 from public.game_runs where id = p_run and user_id = uid and game = 'ztarders' and score is null and started_at < now() - interval '4 minutes') or exists (select 1 from private.zt_eggs where run = p_run) then raise exception 'BAD_RUN'; end if;
  insert into public.user_accessories (user_id, accessory_id) select uid, id from public.accessories where exclusive and theme is null and ((kind = 'title' and style = 'Quebró la banca') or (kind = 'mascota' and style = 'ztarder')) on conflict do nothing; get diagnostics fst = row_count;
  select x.* into a from public.accessories x where x.kind in ('zpiel', 'zarma', 'zmuerte', 'zluz') and not x.active and x.exclusive and not exists (select 1 from public.user_accessories u where u.user_id = uid and u.accessory_id = x.id) order by random() limit 1;
  insert into private.zt_eggs (run, user_id, item) values (p_run, uid, a.id);
  if a.id is null then perform private.give(uid, 'bits', 60); return json_build_object('name', '60 bits', 'first', fst > 0); end if;
  insert into public.user_accessories (user_id, accessory_id) values (uid, a.id); return json_build_object('kind', a.kind, 'style', a.style, 'name', a.name, 'first', fst > 0);
end $$;
revoke all on function public.ztarders_home(), public.ztarders_botin(uuid) from public, anon, authenticated; grant execute on function public.ztarders_home(), public.ztarders_botin(uuid) to authenticated;
revoke all on function public.ztarders_secreto(uuid) from authenticated;
-- Doblaje: una grabación por frase, en el almacén privado de canciones
create table if not exists private.zt_voces (key text primary key, path text not null, at timestamptz not null default now());
revoke all on private.zt_voces from public, anon, authenticated;
create or replace function public.ztarders_voces() returns json language sql stable security definer set search_path to '' as $$
  select case when private.is_member() then json_build_object('fx', coalesce((select path from private.zt_voces where key = 'fx'), '1') = '1', 'list', (select coalesce(json_object_agg(key, path), '{}') from private.zt_voces where key <> 'fx')) end $$;
create or replace function public.admin_voz(p_key text, p_path text) returns text language plpgsql security definer set search_path to '' as $$
declare o text;
begin
  if not private.is_admin() then raise exception 'NO_ADMIN'; end if;
  if p_key !~ '^[a-z]{2,20}$' or (p_key = 'fx' and p_path not in ('0', '1')) or (p_key <> 'fx' and p_path is not null and p_path !~ '^voces/[a-z]{2,20}-[0-9]+$') then raise exception 'BAD_PHOTO'; end if;
  select path into o from private.zt_voces where key = p_key; if p_path is null then delete from private.zt_voces where key = p_key; else insert into private.zt_voces (key, path) values (p_key, p_path) on conflict (key) do update set path = excluded.path, at = now(); end if;
  return case when p_key <> 'fx' then o end;
end $$;
revoke all on function public.ztarders_voces(), public.admin_voz(text, text) from public, anon, authenticated; grant execute on function public.ztarders_voces(), public.admin_voz(text, text) to authenticated;
do $do$ declare f text; g text; begin
  f := replace(pg_get_functiondef('private.can_hear(text)'::regprocedure), chr(13), ''); g := replace(f, 'select private.is_admin() or', 'select private.is_admin() or (private.is_member() and exists (select 1 from private.zt_voces z where z.path = p)) or'); if g = f then raise exception 'hear'; end if; execute g;
  f := replace(pg_get_functiondef('private.shop_for(uuid)'::regprocedure), chr(13), ''); g := replace(f, 'a.kind in (''pista'', ''fondo'', ''zapa'', ''nota'', ''nombre'')', 'a.kind in (''pista'', ''fondo'', ''zapa'', ''nota'', ''nombre'', ''zpiel'', ''zarma'', ''zmuerte'', ''zluz'', ''zmapa'')'); if g = f then raise exception 'shop'; end if; execute g;
  f := replace(pg_get_functiondef('public.equip(text,uuid)'::regprocedure), chr(13), ''); g := replace(f, '''nota'', ''nombre'')', '''nota'', ''nombre'', ''zpiel'', ''zarma'', ''zmuerte'', ''zluz'')'); if g = f then raise exception 'equip'; end if; execute g;
  f := replace(pg_get_functiondef('public.looks()'::regprocedure), chr(13), ''); g := replace(f, '- ''nota'')', '- ''nota'' - ''zpiel'' - ''zarma'' - ''zmuerte'' - ''zluz'')'); if g = f then raise exception 'looks'; end if; execute g;
  f := replace(pg_get_functiondef('public.redo_song(uuid,numeric,jsonb)'::regprocedure), chr(13), ''); g := replace(f, 'ear = 2', 'ear = 3'); if g = f then raise exception 'redo'; end if; execute g;
end $do$;
notify pgrst, 'reload schema';
