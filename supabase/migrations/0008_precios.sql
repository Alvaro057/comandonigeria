-- Ajuste de precios: más sobres, sin abaratar lo bueno
--   General 100 -> 80 de polvo, colección 80 -> 60 coronas, 5 sobres de bienvenida
--   Fabricar una común costaba más que un sobre entero: 120/300/750/2400 -> 60/150/500/2000

update public.rarities r set craft_cost = v.c
from (values (1, 60), (2, 150), (3, 500), (4, 2000)) v(t, c) where r.tier = v.t;

alter table public.profiles alter column bonus_packs set default 5;
update public.profiles set bonus_packs = bonus_packs + 5 where created_at < now();

do $$
declare d text; f text;
begin
  d := pg_get_functiondef('public.my_state()'::regprocedure);
  f := replace(replace(d, '''pack_price'', 100', '''pack_price'', 80'), '''special_price'', 80', '''special_price'', 60');
  if f = d then raise exception 'my_state no ha cambiado'; end if;
  execute f;
  d := pg_get_functiondef('public.buy_pack(boolean)'::regprocedure);
  f := replace(replace(replace(replace(d, 'p.crowns < 80', 'p.crowns < 60'), 'crowns - 80', 'crowns - 60'), 'p.dust < 100', 'p.dust < 80'), 'dust - 100', 'dust - 80');
  if f = d then raise exception 'buy_pack no ha cambiado'; end if;
  execute f;
end $$;
