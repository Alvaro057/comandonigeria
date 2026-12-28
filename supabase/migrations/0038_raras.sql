-- Cuántas veces menos sale una pieza rara: 5, y se ajusta en el panel
alter table public.settings add column rare_x int not null default 5 check (rare_x between 1 and 20);
grant select (rare_x), update (rare_x) on public.settings to authenticated;
create or replace function private.add_fragment(uid uuid, rel uuid) returns jsonb language plpgsql security definer set search_path to '' as $$
declare i int; n int; rr int[]; k int := (select rare_x from public.settings);
begin
  select rare into rr from public.relics where id = rel;
  select idx into i from public.relic_pieces where relic_id = rel order by -ln(1 - random()) * case when idx = any (rr) then k else 1 end limit 1;
  insert into public.user_fragments as f (user_id, relic_id, idx, copies) values (uid, rel, i, 1) on conflict (user_id, relic_id, idx) do update set copies = f.copies + 1 returning copies into n;
  return jsonb_build_object('relic', rel, 'idx', i, 'copies', n, 'path', (select path from public.relic_pieces where relic_id = rel and idx = i));
end $$;
do $$ declare d text; f text; begin d := replace(pg_get_functiondef('private.state_more(uuid)'::regprocedure), chr(13), ''); f := replace(d, '''pct'', s.frag_pct,', '''pct'', s.frag_pct, ''rx'', s.rare_x,'); if f = d then raise exception 'sin cambios'; end if; execute f; end $$;
notify pgrst, 'reload schema';
