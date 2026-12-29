-- Ztarders: juego fijo con clasificación semanal, y las caras de las cartas que salen en los zombis
insert into private.games (key, pos, rate, ms, always, every, cap, title) values ('ztarders', 14, 0.022, 4, true, false, 300000, 'Ztarders') on conflict (key) do nothing;
create table if not exists private.caras (card_id uuid primary key references public.cards (id) on delete cascade, path text, at timestamptz not null default now());
revoke all on private.caras from public, anon, authenticated;

create or replace function public.ztarders_caras() returns json language sql stable security definer set search_path to '' as $$
  select case when private.is_member() then (select coalesce(json_agg(f.path), '[]') from private.caras f join public.cards c on c.id = f.card_id where f.path is not null and c.status = 'published') end $$;
create or replace function public.admin_caras() returns json language plpgsql stable security definer set search_path to '' as $$
begin
  if not private.is_admin() then raise exception 'NO_ADMIN'; end if;
  return (select coalesce(json_agg(json_build_object('id', c.id, 'name', c.name, 'thumb', c.thumb_path, 'photo', c.photo_path, 'path', f.path, 'done', f.card_id is not null) order by c.number), '[]') from public.cards c left join private.caras f on f.card_id = c.id where c.status = 'published' and c.market_of is null and c.tier < 7);
end $$;
-- p_path: el recorte; null = en esa carta no se ve la cara; p_drop = olvidarla. Devuelve el recorte anterior para borrarlo
create or replace function public.admin_cara(p_card uuid, p_path text, p_drop boolean default false) returns text language plpgsql security definer set search_path to '' as $$
declare o text;
begin
  if not private.is_admin() then raise exception 'NO_ADMIN'; end if;
  if p_path is not null and p_path !~ '^caras/[0-9a-f-]{36}-[0-9]+$' then raise exception 'BAD_PHOTO'; end if;
  select path into o from private.caras where card_id = p_card;
  if p_drop then delete from private.caras where card_id = p_card; return o; end if;
  insert into private.caras (card_id, path) values (p_card, p_path) on conflict (card_id) do update set path = excluded.path, at = now(); return o;
end $$;
revoke all on function public.ztarders_caras(), public.admin_caras(), public.admin_cara(uuid, text, boolean) from public, anon, authenticated;
grant execute on function public.ztarders_caras(), public.admin_caras(), public.admin_cara(uuid, text, boolean) to authenticated;
do $do$ declare f text; g text;
begin
  f := replace(pg_get_functiondef('private.can_see_file(text)'::regprocedure), chr(13), ''); g := replace(f, 'exists (select 1 from public.profiles p where p.avatar = path)', 'exists (select 1 from public.profiles p where p.avatar = path) or (private.is_member() and exists (select 1 from private.caras y where y.path = can_see_file.path))'); if g = f then raise exception 'file'; end if; execute g;
  f := replace(pg_get_functiondef('private.path_used(text)'::regprocedure), chr(13), ''); g := replace(f, 'or exists (select 1 from public.profiles where avatar = p)', 'or exists (select 1 from public.profiles where avatar = p) or exists (select 1 from private.caras y where y.path = p)'); if g = f then raise exception 'used'; end if; execute g;
  f := replace(pg_get_functiondef('public.finish_game(uuid,integer)'::regprocedure), chr(13), ''); g := replace(f, 'interval ''1 hour''', 'interval ''3 hours'''); if g = f then raise exception 'finish'; end if; execute g;
end $do$;
notify pgrst, 'reload schema';
