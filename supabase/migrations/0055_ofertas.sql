-- Ofertas de la tienda que salen solas cada cierto tiempo. Con 0 no salen
alter table public.settings add column if not exists promo_hours numeric not null default 12 check (promo_hours between 0 and 336);
grant update (promo_hours) on public.settings to authenticated;
do $$ declare d text; n text;
begin
  d := replace(pg_get_functiondef('private.state_more(uuid)'::regprocedure), chr(13), '');
  n := replace(d, $q$'theme', s.theme,$q$, $q$'theme', s.theme, 'promo_hours', s.promo_hours,$q$); if n = d then raise exception 'state_more'; end if; execute n;
end $$;
notify pgrst, 'reload schema';
