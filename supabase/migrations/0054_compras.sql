-- Las compras con dinero valen más: más moneda, regalos en los packs, primera compra doble, título de mecenas y ventajas con el Pase Premium
alter table public.products add column if not exists extra jsonb not null default '[]';
alter table public.orders add column if not exists extra jsonb not null default '[]', add column if not exists first boolean not null default false;
alter table public.accessories add column if not exists perk text;
insert into public.accessories (kind, style, name, price, exclusive, perk) values ('title', 'Mecenas del Comando', 'Mecenas del Comando', 200, true, 'mecenas');
insert into public.user_accessories (user_id, accessory_id) select distinct o.user_id, a.id from public.orders o, public.accessories a where o.status = 'done' and a.perk = 'mecenas' on conflict do nothing;
update public.products p set dust = v.d, crowns = v.c, extra = v.x::jsonb, name = v.n from (values
  ('polvo1', 200, 0, '200 de polvo', '[]'), ('polvo2', 500, 0, '500 de polvo', '[]'), ('polvo3', 800, 0, '800 de polvo', '[{"k": "special", "n": 1}]'), ('polvo4', 1100, 0, '1.100 de polvo', '[{"k": "special", "n": 2}]'),
  ('corona1', 0, 150, '150 coronas', '[]'), ('corona2', 0, 330, '330 coronas', '[{"k": "special", "n": 1}]'), ('corona3', 0, 500, '500 coronas', '[{"k": "relic", "n": 1}]'), ('corona4', 0, 1000, '1.000 coronas', '[{"k": "special", "n": 3}, {"k": "relic", "n": 1}]')) v(k, d, c, n, x) where p.key = v.k;

create function private.premium(uid uuid) returns boolean language sql stable security definer set search_path to '' as $$
  select exists (select 1 from private.current_pass() c join public.user_passes u on u.pass_id = c.id and u.user_id = uid and u.paid); $$;
-- Con Premium, el sobre gratis llega un 20 % antes
create function private.free_hours(uid uuid) returns numeric language sql stable security definer set search_path to '' as $$
  select round(free_hours::numeric * case when private.premium(uid) then 0.8 else 1 end, 2) from public.settings; $$;
create function private.first_buy(uid uuid) returns boolean language sql stable security definer set search_path to '' as $$
  select not exists (select 1 from public.orders o where o.user_id = uid and o.status = 'done' and o.dust + o.crowns > 0); $$;

create or replace function public.resolve_order(p_id uuid, p_ok boolean) returns void language plpgsql security definer set search_path to '' as $$
declare o public.orders; x jsonb; twice boolean;
begin
  if not private.is_admin() then raise exception 'NO_ADMIN'; end if;
  select * into o from public.orders where id = p_id and status = 'pending' for update; if not found then raise exception 'ORDER_DONE'; end if;
  perform 1 from public.profiles where id = o.user_id for update;
  twice := p_ok and o.dust + o.crowns > 0 and private.first_buy(o.user_id);
  update public.orders set status = case when p_ok then 'done' else 'rejected' end, resolved_at = now(), first = twice, dust = dust * case when twice then 2 else 1 end, crowns = crowns * case when twice then 2 else 1 end where id = p_id returning * into o;
  if p_ok then
    if o.pass then perform private.pass_buy(o.user_id); end if;
    perform private.give(o.user_id, 'dust', o.dust); perform private.give(o.user_id, 'crowns', o.crowns);
    for x in select * from jsonb_array_elements(o.extra) loop perform private.give(o.user_id, x ->> 'k', (x ->> 'n')::int); end loop;
    insert into public.user_accessories (user_id, accessory_id) select o.user_id, a.id from public.accessories a where a.perk = 'mecenas' on conflict do nothing;
  end if;
  perform private.push(array[o.user_id], case when p_ok then '¡Compra confirmada!' else 'Pedido rechazado' end, case when p_ok then 'Has comprado ' else '' end || o.name || case when p_ok then case when twice then ', y por ser la primera te llevas el doble' else '' end || '. ¡Muchas gracias por tu compra!' else '. Habla con el administrador si no lo esperabas.' end, '#/tienda');
end $$;

create or replace function public.save_products(p_list jsonb) returns void language plpgsql security definer set search_path to '' as $$
begin
  if not private.is_admin() then raise exception 'NO_ADMIN'; end if;
  update public.products p set cents = (x ->> 'cents')::int, active = (x ->> 'active')::boolean, dust = case when p.dust > 0 then greatest(1, (x ->> 'n')::int) else 0 end, crowns = case when p.crowns > 0 then greatest(1, (x ->> 'n')::int) else 0 end,
    extra = case when x ? 'extra' then (select coalesce(jsonb_agg(jsonb_build_object('k', e ->> 'k', 'n', (e ->> 'n')::int)), '[]') from jsonb_array_elements(x -> 'extra') e where e ->> 'k' in ('special', 'relic') and (e ->> 'n')::int between 1 and 50) else p.extra end,
    name = case when p.pass then p.name else replace(to_char((x ->> 'n')::int, 'FM999G999'), ',', '.') || case when p.dust > 0 then ' de polvo' else ' coronas' end end from jsonb_array_elements(p_list) x where x ->> 'key' = p.key;
end $$;

do $$ declare r record; d text; n text;
begin
  for r in select * from (values
    ('public.request_product(text)', 'cents, dust, crowns, pass) values', 'cents, dust, crowns, pass, extra) values'),
    ('public.request_product(text)', 'p.dust, p.crowns, p.pass) returning', 'p.dust, p.crowns, p.pass, p.extra) returning'),
    ('public.shop()', $q$'crowns', q.crowns, 'pass', q.pass)$q$, $q$'crowns', q.crowns, 'pass', q.pass, 'extra', q.extra)$q$),
    ('public.shop()', $q$    'orders', (select$q$, $q$    'first', private.first_buy(p.id), 'orders', (select$q$),
    ('public.thanks()', 'returning name, dust, crowns, pass, resolved_at)', 'returning name, dust, crowns, pass, extra, first, resolved_at)'),
    ('public.thanks()', $q$'crowns', crowns, 'pass', pass)$q$, $q$'crowns', crowns, 'pass', pass, 'extra', extra, 'first', first)$q$),
    ('public.open_pack(uuid)', '(select (free_hours * 3600)::double precision from public.settings)', '(private.free_hours(p.id) * 3600)::double precision'),
    ('public.my_state()', $q$'free_hours', (select free_hours from public.settings)$q$, $q$'free_hours', private.free_hours(p.id)$q$),
    ('private.daily(profiles)', $q$'rewards', json_build_array(10, 10, 10, 15, 15, 15, 0))$q$, $q$'rewards', case when private.premium(p.id) then json_build_array(20, 20, 20, 30, 30, 30, 0) else json_build_array(10, 10, 10, 15, 15, 15, 0) end)$q$),
    ('public.claim_daily()', '(array[10, 10, 10, 15, 15, 15, 0])[d];', '(array[10, 10, 10, 15, 15, 15, 0])[d] * case when private.premium(p.id) then 2 else 1 end;'),
    ('public.group_members()', 'as lv,', 'as lv, private.premium(p.id) as premium,')) v(f, a, b)
  loop
    d := replace(pg_get_functiondef(r.f::regprocedure), chr(13), ''); n := replace(d, r.a, r.b); if n = d then raise exception '% %', r.f, r.a; end if; execute n;
  end loop;
end $$;
revoke all on function private.premium(uuid), private.free_hours(uuid), private.first_buy(uuid) from public, anon, authenticated;
notify pgrst, 'reload schema';
