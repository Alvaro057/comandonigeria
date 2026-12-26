-- Probabilidad de cada rareza ajustable desde el panel. Común se lleva siempre lo que falte hasta 100.
create function public.set_odds(p_odds jsonb) returns void language plpgsql security definer set search_path to '' as $$
declare total numeric; n int; bad int;
begin
  if not private.is_admin() then raise exception 'NO_ADMIN'; end if;
  select count(distinct x.tier), sum(x.pct), count(*) filter (where x.tier is null or x.tier not between 2 and 7 or x.pct is null or x.pct not between 0 and 100)
    into n, total, bad from jsonb_to_recordset(p_odds) x(tier int, pct numeric);
  if n <> 6 or bad > 0 or jsonb_array_length(p_odds) <> 6 or total > 100 then raise exception 'BAD_ODDS'; end if;
  update public.rarities r set weight = x.pct from jsonb_to_recordset(p_odds) x(tier int, pct numeric) where r.tier = x.tier;
  update public.rarities set weight = 100 - total where tier = 1;
end $$;
revoke all on function public.set_odds(jsonb) from public, anon, authenticated;
grant execute on function public.set_odds(jsonb) to authenticated;
