-- El cofre ya no trae fragmento seguro: tiene una probabilidad, y cuando no toca da más coronas y polvo
alter table public.settings add column if not exists chest_pct int not null default 35 check (chest_pct between 0 and 100);
grant update (chest_pct) on public.settings to authenticated;
update public.settings set chest_price = 120 where chest_price = 150;
do $$ declare d text; n text;
begin
  d := replace(pg_get_functiondef('public.open_relic(text,uuid)'::regprocedure), chr(13), '');
  n := replace(d, 'cr := 5 + floor(random() * 11)::int; du := 10 + floor(random() * 31)::int;', 'if random() * 100 < (select chest_pct from public.settings) then r := r || private.any_fragment(p.id); cr := 5 + floor(random() * 11)::int; du := 10 + floor(random() * 31)::int; else cr := 15 + floor(random() * 11)::int; du := 40 + floor(random() * 31)::int; end if;');
  n := replace(n, E'dust = dust + du where id = p.id;\n    r := r || private.any_fragment(p.id);', 'dust = dust + du where id = p.id;');
  if (length(n) - length(replace(n, 'private.any_fragment', ''))) / length('private.any_fragment') <> 2 or n not like '%chest_pct%' then raise exception 'open_relic'; end if; execute n;
  d := replace(pg_get_functiondef('private.state_more(uuid)'::regprocedure), chr(13), '');
  n := replace(d, $q$'chest_price', s.chest_price,$q$, $q$'chest_price', s.chest_price, 'chest_pct', s.chest_pct,$q$); if n = d then raise exception 'state_more'; end if; execute n;
end $$;
notify pgrst, 'reload schema';
