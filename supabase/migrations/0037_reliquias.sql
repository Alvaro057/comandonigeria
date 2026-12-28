-- Reliquias más difíciles: piezas raras, sobre mixto, y un fragmento de vez en cuando en el sobre general
alter table public.relics add column rare int[] not null default '{}' check (cardinality(rare) <= 4);
alter table public.profiles add column mix_packs int not null default 0 check (mix_packs >= 0), add column mix_bought int not null default 0;
alter table public.settings add column pick_price int not null default 180 check (pick_price > 0), add column frag_pct numeric not null default 10 check (frag_pct between 0 and 100);
grant select (pick_price, frag_pct), update (pick_price, frag_pct) on public.settings to authenticated;
-- Una pieza rara sale tres veces menos que una normal
create or replace function private.add_fragment(uid uuid, rel uuid) returns jsonb language plpgsql security definer set search_path to '' as $$
declare i int; n int; rr int[];
begin
  select rare into rr from public.relics where id = rel;
  select idx into i from public.relic_pieces where relic_id = rel order by -ln(1 - random()) * case when idx = any (rr) then 3 else 1 end limit 1;
  insert into public.user_fragments as f (user_id, relic_id, idx, copies) values (uid, rel, i, 1) on conflict (user_id, relic_id, idx) do update set copies = f.copies + 1 returning copies into n;
  return jsonb_build_object('relic', rel, 'idx', i, 'copies', n, 'path', (select path from public.relic_pieces where relic_id = rel and idx = i));
end $$;
-- Un fragmento de una reliquia activa cualquiera
create function private.any_fragment(uid uuid) returns jsonb language plpgsql security definer set search_path to '' as $$
declare rel uuid; begin select id into rel from private.open_relics() order by random() limit 1; if not found then return null; end if; return private.add_fragment(uid, rel); end $$;
create or replace function public.open_relic(p_kind text, p_relic uuid) returns json language plpgsql security definer set search_path to '' as $$
declare p public.profiles; rel uuid; r jsonb := '[]'; cr int := 0; du int := 0;
begin
  select * into p from public.profiles where id = auth.uid() for update; if not found then raise exception 'NO_MEMBER'; end if;
  if not exists (select 1 from private.open_relics()) then raise exception 'NO_RELIC'; end if;
  if p_kind = 'relic' then
    if p.relic_packs < 1 then raise exception 'NO_BONUS'; end if;
    select id into rel from private.open_relics() where id = p_relic; if not found then raise exception 'NO_RELIC'; end if;
    update public.profiles set relic_packs = relic_packs - 1 where id = p.id;
    for i in 1..2 loop r := r || private.add_fragment(p.id, rel); end loop;
  elsif p_kind = 'mix' then
    if p.mix_packs < 1 then raise exception 'NO_BONUS'; end if;
    update public.profiles set mix_packs = mix_packs - 1 where id = p.id;
    for i in 1..3 loop r := r || private.any_fragment(p.id); end loop;
  elsif p_kind = 'chest' then
    if p.chests < 1 then raise exception 'NO_BONUS'; end if;
    cr := 5 + floor(random() * 11)::int; du := 10 + floor(random() * 31)::int;
    update public.profiles set chests = chests - 1, crowns = crowns + cr, dust = dust + du where id = p.id;
    r := r || private.any_fragment(p.id);
  else raise exception 'BAD_KIND'; end if;
  return json_build_object('frags', r, 'crowns', cr, 'dust', du);
end $$;
-- Con dos o más activas: el mixto es al azar y el de elegir cuesta más
create or replace function public.buy_relic(p_kind text) returns void language plpgsql security definer set search_path to '' as $$
declare p public.profiles; s public.settings; a int; b int; m int; n int; cost int;
begin
  select * into p from public.profiles where id = auth.uid() for update; if not found then raise exception 'NO_MEMBER'; end if;
  select * into s from public.settings; select count(*) into n from private.open_relics(); if n = 0 then raise exception 'NO_RELIC'; end if;
  if p.relic_day = private.today() then a := p.relic_bought; b := p.chest_bought; m := p.mix_bought; else a := 0; b := 0; m := 0; end if;
  if p_kind = 'relic' then
    cost := case when n > 1 then s.pick_price else s.relic_price end; if a >= s.relic_limit then raise exception 'BOX_LIMIT'; end if; if p.crowns < cost then raise exception 'NO_CROWNS'; end if;
    update public.profiles set crowns = crowns - cost, relic_packs = relic_packs + 1, relic_day = private.today(), relic_bought = a + 1, chest_bought = b, mix_bought = m where id = p.id;
  elsif p_kind = 'mix' then
    if n < 2 then raise exception 'NO_PRODUCT'; end if; if m >= s.relic_limit then raise exception 'BOX_LIMIT'; end if; if p.crowns < s.relic_price then raise exception 'NO_CROWNS'; end if;
    update public.profiles set crowns = crowns - s.relic_price, mix_packs = mix_packs + 1, relic_day = private.today(), relic_bought = a, chest_bought = b, mix_bought = m + 1 where id = p.id;
  elsif p_kind = 'chest' then
    if b >= s.relic_limit then raise exception 'BOX_LIMIT'; end if; if p.dust < s.chest_price then raise exception 'NO_DUST_PACK'; end if;
    update public.profiles set dust = dust - s.chest_price, chests = chests + 1, relic_day = private.today(), relic_bought = a, chest_bought = b + 1, mix_bought = m where id = p.id;
  else raise exception 'NO_PRODUCT'; end if;
end $$;
-- Ocho repetidos normales por una pieza normal. Las raras ni se gastan ni se consiguen así
create or replace function public.swap_fragments(p_relic uuid, p_idx int) returns void language plpgsql security definer set search_path to '' as $$
declare uid uuid := auth.uid(); rr int[];
begin
  perform 1 from public.profiles where id = uid for update; if not found then raise exception 'NO_MEMBER'; end if;
  select r.rare into rr from public.relics r join public.relic_pieces x on x.relic_id = r.id and x.idx = p_idx where r.id = p_relic; if not found then raise exception 'NO_RELIC'; end if;
  if p_idx = any (rr) then raise exception 'RARE_FRAG'; end if;
  if exists (select 1 from public.user_fragments where user_id = uid and relic_id = p_relic and idx = p_idx and copies > 0) then raise exception 'HAVE_FRAG'; end if;
  if (select coalesce(sum(copies - 1), 0) from public.user_fragments where user_id = uid and relic_id = p_relic and copies > 1 and idx <> all (rr)) < 8 then raise exception 'FEW_FRAGS'; end if;
  for i in 1..8 loop
    update public.user_fragments set copies = copies - 1 where user_id = uid and relic_id = p_relic and idx = (select f.idx from public.user_fragments f where f.user_id = uid and f.relic_id = p_relic and f.idx <> all (rr) order by f.copies desc, f.idx limit 1);
  end loop;
  insert into public.user_fragments as f (user_id, relic_id, idx, copies) values (uid, p_relic, p_idx, 1) on conflict (user_id, relic_id, idx) do update set copies = f.copies + 1;
end $$;
do $$ declare p record; d text; f text; begin
  for p in select * from (values
    (1, 'public.relics()', 'r.pieces, r.cells,', 'r.pieces, r.rare, r.cells,'),
    (2, 'public.admin_relics()', 'select r.id, r.pieces,', 'select r.id, r.pieces, r.rare,'),
    (3, 'private.frags_json(jsonb,uuid)', '''pieces'', r.pieces,', '''pieces'', r.pieces, ''rare'', p.idx = any (r.rare),'),
    (4, 'public.save_relic(jsonb)', 'insert into public.relics (card_id, pieces, cells, seed, note, ends_at) values (cid, jsonb_array_length(p_relic -> ''cells''), p_relic -> ''cells'',', 'if exists (select 1 from jsonb_array_elements_text(coalesce(p_relic -> ''rare'', ''[]'')) x where x::int not between 0 and jsonb_array_length(p_relic -> ''cells'') - 1) then raise exception ''BAD_RELIC''; end if;
    insert into public.relics (card_id, pieces, rare, cells, seed, note, ends_at) values (cid, jsonb_array_length(p_relic -> ''cells''), array(select distinct x::int from jsonb_array_elements_text(coalesce(p_relic -> ''rare'', ''[]'')) x), p_relic -> ''cells'','),
    (5, 'private.state_more(uuid)', '''packs'', p.relic_packs, ''price'', s.relic_price,', '''packs'', p.relic_packs, ''mix'', p.mix_packs, ''price'', s.relic_price, ''pick'', s.pick_price, ''pct'', s.frag_pct, ''mix_left'', s.relic_limit - case when p.relic_day = private.today() then p.mix_bought else 0 end,'),
    (6, 'public.open_pack(uuid)', 'out_cards jsonb := ''[]'';', 'out_cards jsonb := ''[]''; frag jsonb;'),
    (7, 'public.open_pack(uuid)', '  return json_build_object(
    ''cards'',', '  -- A veces, en el general, un fragmento de reliquia además de las cartas
  if p_collection is null and random() * 100 < (select frag_pct from public.settings) then frag := private.any_fragment(p.id); end if;
  return json_build_object(
    ''frags'', case when frag is null then ''[]''::jsonb else jsonb_build_array(frag) end,
    ''cards'','),
    (8, 'public.open_box(text)', 'done jsonb := ''[]'';', 'done jsonb := ''[]''; fr jsonb := ''[]'';'),
    (9, 'public.open_box(text)', 'r := public.open_pack(ids[i]);', 'r := public.open_pack(ids[i]); fr := fr || (r -> ''frags'')::jsonb;'),
    (10, 'public.open_box(text)', 'json_build_object(''packs'', packs,', 'json_build_object(''packs'', packs, ''frags'', fr,')
  ) v(i, sig, a, b) order by i loop
    d := replace(pg_get_functiondef(p.sig::regprocedure), chr(13), ''); f := replace(d, p.a, p.b); if f = d then raise exception 'sin cambios: % %', p.i, p.sig; end if; execute f;
  end loop; end $$;
revoke all on function private.any_fragment(uuid), private.add_fragment(uuid, uuid) from public, anon, authenticated;
notify pgrst, 'reload schema';
