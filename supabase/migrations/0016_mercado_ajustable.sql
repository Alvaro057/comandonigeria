-- Probabilidad del Mercado Negro por carta, en %, ajustable desde el panel
alter table public.settings add column if not exists market_pct numeric(4,1) not null default 2.5 check (market_pct between 0 and 50);
grant update (market_pct) on public.settings to authenticated;
do $$
declare p record; d text; f text;
begin
  for p in select * from (values
    (1, 'public.open_pack(uuid)', 'if random() < 0.025 then', 'if random() * 100 < (select market_pct from public.settings) then'),
    (2, 'public.my_state()', '''buy_limit'', (select buy_limit', '''market_pct'', (select market_pct from public.settings), ''buy_limit'', (select buy_limit')
  ) v(i, sig, a, b) order by i loop
    d := pg_get_functiondef(p.sig::regprocedure); f := replace(d, p.a, p.b);
    if f = d then raise exception 'sin cambios: % %', p.i, p.sig; end if;
    execute f;
  end loop;
end $$;
