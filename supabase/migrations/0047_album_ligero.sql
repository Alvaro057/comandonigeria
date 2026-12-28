-- El álbum baja solo lo que ha cambiado: una marca para el catálogo (igual para todos) y otra para lo de cada uno
create table if not exists private.revs (id boolean primary key default true check (id), n bigint not null default 1);
insert into private.revs (id) values (true) on conflict do nothing;
create or replace function private.bump_rev() returns trigger language plpgsql security definer set search_path to '' as $$ begin update private.revs set n = n + 1 where id; return null; end $$;
create or replace trigger marca after insert or update on public.cards for each statement execute function private.bump_rev();
create or replace trigger marca after insert or update on public.collections for each statement execute function private.bump_rev();
create or replace trigger marca after insert or update on public.relics for each statement execute function private.bump_rev();
create or replace trigger marca after update of surprise_card on public.settings for each statement execute function private.bump_rev();
-- La numeración de todas las cartas de una vez (lo mismo que card_no, sin ir carta a carta)
create or replace function private.card_numbers() returns table (id uuid, no text) language sql stable security definer set search_path to '' as $$
  with t as (select collection_id, max(seq) as t from public.cards where market_of is null and tier < 7 and status = 'published' group by 1),
    s as (select id, row_number() over (partition by collection_id order by number) as r from public.cards where market_of is null and tier = 7 and status = 'published')
  select c.id, lpad(x.n::text, 3, '0') || '/' || lpad(coalesce(t.t, 0)::text, 3, '0')
  from public.cards c left join public.cards b on b.id = c.market_of left join t on t.collection_id = c.collection_id left join s on s.id = coalesce(c.market_of, c.id)
    cross join lateral (select case when c.tier < 7 then coalesce(c.seq, b.seq) when c.tier = 7 then coalesce(t.t, 0) + s.r end as n) x
  where c.status = 'published' and c.tier < 8 $$;
create or replace function public.album_sync(p_cat text default null, p_mine text default null) returns json language plpgsql stable security definer set search_path to '' as $$
declare uid uuid := auth.uid(); bond boolean; ct text; mt text; sur uuid; ks json; cat json; mine json;
begin
  if not private.is_member() then return json_build_object('ct', '', 'mt', '', 'k', '[]'::json, 'c', '[]'::json, 'm', '[]'::json, 'f', '[]'::json); end if;
  bond := private.bonded(); sur := private.surprise_collection();
  ct := md5(concat_ws('|', 'v1', (select n from private.revs), bond, (select count(*) from public.cards), (select count(*) from public.collections), (select count(*) from public.collections where starts_at > now()), (select count(*) from public.cards where published_at > now() - interval '1 day')));
  mt := md5(ct || coalesce((select sum(hashtextextended(concat_ws(',', card_id, copies, times, extract(epoch from first_at)), 0)::numeric)::text || ',' || count(*) from public.owned_cards where user_id = uid), ''));
  if ct is distinct from p_cat then
    select json_agg(id order by created_at, id) into ks from public.collections where active and (starts_at is null or starts_at <= now());
    select json_agg(json_build_array(c.id, k.i, c.tier, w.no, case when c.market_of is null then c.number else c.number - 100000 end, case when c.market_of is null then c.effect end, case when c.market_of is null then 0 else 1 end, case when c.market_of is null and c.published_at > now() - interval '1 day' then extract(epoch from c.published_at)::bigint end) order by c.number) into cat
    from public.cards c join (select value #>> '{}' as id, ordinality - 1 as i from json_array_elements(ks) with ordinality) k on k.id = c.collection_id::text left join private.card_numbers() w on w.id = c.id
    where c.status = 'published' and (c.tier < 7 or (c.tier = 8 and bond)) and c.collection_id is distinct from sur;
  end if;
  if mt is distinct from p_mine then
    select json_agg(json_build_object('id', c.id, 'k', c.collection_id, 't', c.tier, 'no', w.no, 'n', case when c.market_of is null then c.number else c.number - 100000 end, 'e', case when c.market_of is null then c.effect end, 'm', case when c.market_of is null then 0 else 1 end,
      'p', case when c.market_of is null and c.published_at > now() - interval '1 day' then extract(epoch from c.published_at)::bigint end, 'name', c.name, 'ed', case when c.tier = 9 then (select r.edition from public.relics r where r.card_id = c.id) end, 'q', o.copies, 'x', o.times, 'at', o.first_at,
      'ph', split_part(c.photo_path, '#', 1), 'th', split_part(c.thumb_path, '#', 1))) into mine
    from public.owned_cards o join public.cards c on c.id = o.card_id and c.status = 'published' join public.collections k on k.id = c.collection_id and k.active and (k.starts_at is null or k.starts_at <= now()) left join private.card_numbers() w on w.id = c.id where o.user_id = uid;
  end if;
  return json_build_object('ct', ct, 'mt', mt, 'k', ks, 'c', case when ct is distinct from p_cat then coalesce(cat, '[]') end, 'm', case when mt is distinct from p_mine then coalesce(mine, '[]') end,
    'f', (select coalesce(json_agg(card_id), '[]') from public.owned_cards where user_id = uid and not opened));
end $$;
revoke all on function public.album_sync(text, text) from public, anon, authenticated; grant execute on function public.album_sync(text, text) to authenticated;
notify pgrst, 'reload schema';
