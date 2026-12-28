-- Espacio: cuánto se usa, qué fotos pesan de más y cambio de una foto por su copia ligera sin perder la de antes
create table if not exists private.heavy (old_path text primary key, new_path text not null, at timestamptz not null default now());
create or replace function private.path_used(p text) returns boolean language sql stable security definer set search_path to '' as $$
  select exists (select 1 from public.cards where photo_path in (p, p || '#n') or thumb_path in (p, p || '#n') or source_path = p)
    or exists (select 1 from public.settings where p in (general_cover, relic_cover, mix_cover, chest_cover, surprise_photo))
    or exists (select 1 from public.collections where p in (cover_path, frame_path)) or exists (select 1 from public.ideas where cover_path = p) or exists (select 1 from public.suggestions where photo_path = p)
    or exists (select 1 from public.passes where cover_path = p) or exists (select 1 from public.songs where cover_path = p) or exists (select 1 from public.accessories where image_path = p)
    or exists (select 1 from public.profiles where avatar = p) or exists (select 1 from public.news where p = any (images)) or exists (select 1 from public.alerts where p = any (images)) or exists (select 1 from public.relic_pieces where path = p) $$;
create or replace function public.admin_space() returns json language plpgsql stable security definer set search_path to '' as $$
begin
  if not private.is_admin() then raise exception 'NO_ADMIN'; end if;
  return (with o as (select name, bucket_id, (metadata ->> 'size')::bigint as b, metadata ->> 'mimetype' as m from storage.objects),
    h as (select o.name, o.b, 'carta' as k from o join public.cards c on c.market_of is null and split_part(c.photo_path, '#', 1) = o.name where o.m <> 'image/webp' and o.b > 120000
      union select o.name, o.b, 'portada' from o where o.b > 400000 and (o.name in (select unnest(array[s.general_cover, s.relic_cover, s.mix_cover, s.chest_cover]) from public.settings s) or o.name in (select cover_path from public.collections) or o.name in (select cover_path from public.passes)))
    select json_build_object('used', (select coalesce(sum(b), 0) from o), 'db', pg_database_size(current_database()), 'photos', (select count(*) from public.cards where market_of is null),
      'kinds', (select json_object_agg(k, n) from (select case when bucket_id = 'canciones' then 'songs' when name like 'cartas/%\_o.%' then 'sources' when name like 'cartas/%' then 'cards' else 'other' end as k, sum(b) as n from o group by 1) x),
      'recent', (select coalesce(avg(t), 0) from (select sum(b) as t from o where name like 'cartas/%' and m = 'image/webp' group by left(split_part(name, '/', 2), 36) having count(*) = 3) x),
      'heavy', (select coalesce(json_agg(json_build_object('p', name, 'b', b, 'k', k) order by k desc, b desc), '[]') from h where not exists (select 1 from private.heavy v where v.old_path = h.name)),
      'left', (select coalesce(json_agg(json_build_object('p', o.name, 'b', o.b)), '[]') from private.heavy v join o on o.name = v.old_path where not private.path_used(v.old_path))));
end $$;
create or replace function public.lighter_photo(p_old text, p_new text) returns void language plpgsql security definer set search_path to '' as $$
begin
  if not private.is_admin() then raise exception 'NO_ADMIN'; end if;
  if p_new !~ '^(cartas|sobres)/[0-9a-f-]{36}(\.jpg)?$' or not exists (select 1 from storage.objects where name = p_new) then raise exception 'BAD_PHOTO'; end if;
  update public.cards set photo_path = p_new where photo_path = p_old and market_of is null;
  update public.settings set general_cover = case when general_cover = p_old then p_new else general_cover end, relic_cover = case when relic_cover = p_old then p_new else relic_cover end, mix_cover = case when mix_cover = p_old then p_new else mix_cover end, chest_cover = case when chest_cover = p_old then p_new else chest_cover end where id and p_old in (general_cover, relic_cover, mix_cover, chest_cover);
  update public.collections set cover_path = p_new where cover_path = p_old;
  update public.passes set cover_path = p_new where cover_path = p_old;
  insert into private.heavy (old_path, new_path) values (p_old, p_new) on conflict (old_path) do update set new_path = excluded.new_path, at = now();
end $$;
revoke all on function public.admin_space(), public.lighter_photo(text, text) from public, anon, authenticated; grant execute on function public.admin_space(), public.lighter_photo(text, text) to authenticated;
notify pgrst, 'reload schema';
