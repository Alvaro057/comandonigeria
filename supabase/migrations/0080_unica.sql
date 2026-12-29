-- La notificación de un intercambio dice si te piden una carta o una pieza que no tienes repetida
create or replace function private.only_text(uid uuid, cards uuid[], frags jsonb) returns text language sql stable security definer set search_path to '' as $$
  with l as (select c.name from public.owned_cards o join public.cards c on c.id = o.card_id where o.user_id = uid and o.card_id = any (cards) and o.copies = 1
    union all select 'una pieza de ' || c.name from jsonb_array_elements(coalesce(frags, '[]')) x join public.user_fragments f on f.user_id = uid and f.relic_id = (x ->> 'r')::uuid and f.idx = (x ->> 'i')::int and f.copies = 1 join public.relics r on r.id = f.relic_id join public.cards c on c.id = r.card_id)
  select case count(*) when 0 then 'Mira qué te ofrece.' when 1 then 'Te pide ' || min(name) || ', y es la única que tienes.' else 'Te pide ' || count(*) || ' que no tienes repetidas.' end from l $$;
revoke all on function private.only_text(uuid, uuid[], jsonb) from public, anon, authenticated;
do $$ declare d text; n text;
begin
  d := replace(pg_get_functiondef('public.offer_trade(uuid,uuid[],uuid[],jsonb,jsonb)'::regprocedure), chr(13), ''); n := replace(d, $q$'Mira qué te ofrece.'$q$, 'private.only_text(p_to, p_want, p_want_f)'); if n = d then raise exception 'offer'; end if; execute n;
end $$;
notify pgrst, 'reload schema';
