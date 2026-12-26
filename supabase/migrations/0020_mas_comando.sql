-- En el sobre general, qué parte de las cartas sale de la colección principal, en % (ajustable desde el panel)
alter table public.settings add column if not exists base_pct numeric(4,1) not null default 25 check (base_pct between 0 and 100);
grant update (base_pct) on public.settings to authenticated;
do $$
declare p record; d text; f text;
begin
  for p in select * from (values
    (1, 'public.open_pack(uuid)', '  n int;', '  n int; home uuid; at_home boolean;'),
    (2, 'public.open_pack(uuid)', '  guaranteed := p.pity >= 80;', '  select id into home from public.collections where base limit 1; guaranteed := p.pity >= 80;'),
    (3, 'public.open_pack(uuid)', '    select x.* into c from private.pool(p_collection) x where', '    at_home := random() * 100 < (select base_pct from public.settings);   -- El Comando sale más en el general
    select x.* into c from private.pool(p_collection) x where'),
    (4, 'public.open_pack(uuid)', 'order by (x.id = any (drawn)), random() limit 1;', 'order by (x.id = any (drawn)), (p_collection is null and (x.collection_id is not distinct from home) <> at_home), random() limit 1;'),
    (5, 'public.my_state()', '''buy_limit'', (select buy_limit', '''base_pct'', (select base_pct from public.settings), ''buy_limit'', (select buy_limit')
  ) v(i, sig, a, b) order by i loop
    d := pg_get_functiondef(p.sig::regprocedure); f := replace(d, p.a, p.b);
    if f = d then raise exception 'sin cambios: % %', p.i, p.sig; end if;
    execute f;
  end loop;
end $$;
