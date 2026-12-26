-- Una colección no entra en la rotación hasta tener 8 cartas publicadas (sin contar el Mercado Negro)
create or replace function private.rotating() returns setof public.collections
language sql stable security definer set search_path = '' as $$
  select k.* from public.collections k where k.active and k.ends_at is null and not k.base
    and (select count(*) from public.cards c where c.collection_id = k.id and c.status = 'published' and c.market_of is null) >= 8;
$$;
