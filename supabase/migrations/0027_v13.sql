-- V-1.3: Reliquias de Nigeria (Magistrales en fragmentos)
insert into public.rarities (tier, key, name, weight, dust_value, craft_cost) values (9, 'magistral', 'Magistral', 0, 1000, null);
alter table public.profiles add column if not exists chests int not null default 0 check (chests >= 0), add column if not exists relic_packs int not null default 0 check (relic_packs >= 0), add column if not exists relic_day date, add column if not exists relic_bought int not null default 0, add column if not exists chest_bought int not null default 0;
alter table public.settings add column if not exists relic_price int not null default 120 check (relic_price > 0), add column if not exists chest_price int not null default 150 check (chest_price > 0), add column if not exists relic_limit int not null default 1 check (relic_limit between 0 and 20);
grant update (relic_price, chest_price, relic_limit) on public.settings to authenticated;

-- La carta completa es una carta normal de rareza 9. Aquí va cómo se rompe. Las piezas son imágenes sueltas: nadie recibe la foto entera hasta forjarla
create table public.relics (id uuid primary key default gen_random_uuid(), card_id uuid not null unique references public.cards (id) on delete cascade, pieces int not null check (pieces between 6 and 24), cells jsonb not null, seed int not null, note text check (char_length(note) <= 300), ends_at timestamptz, created_at timestamptz not null default now());
create table public.relic_pieces (relic_id uuid not null references public.relics (id) on delete cascade, idx int not null, path text not null unique, primary key (relic_id, idx));
create table public.user_fragments (user_id uuid not null references public.profiles (id) on delete cascade, relic_id uuid not null references public.relics (id) on delete cascade, idx int not null, copies int not null default 0 check (copies >= 0), primary key (user_id, relic_id, idx));
create index on public.user_fragments (relic_id);
alter table public.relics enable row level security; alter table public.relic_pieces enable row level security; alter table public.user_fragments enable row level security;
revoke all on public.relics, public.relic_pieces, public.user_fragments from anon, authenticated;

create function private.open_relics() returns setof public.relics language sql stable security definer set search_path to '' as $$
  select r.* from public.relics r join public.cards c on c.id = r.card_id and c.status = 'published' where r.ends_at is null or r.ends_at > now(); $$;
create function private.add_fragment(uid uuid, rel uuid) returns jsonb language plpgsql security definer set search_path to '' as $$
declare i int; n int; pz int;
begin
  select pieces into pz from public.relics where id = rel; i := floor(random() * pz)::int;
  insert into public.user_fragments as f (user_id, relic_id, idx, copies) values (uid, rel, i, 1) on conflict (user_id, relic_id, idx) do update set copies = f.copies + 1 returning copies into n;
  return jsonb_build_object('relic', rel, 'idx', i, 'copies', n, 'path', (select path from public.relic_pieces where relic_id = rel and idx = i));
end $$;
create or replace function private.give(uid uuid, k text, amount int) returns void language plpgsql security definer set search_path to '' as $$
begin
  if amount <= 0 then return; end if;
  if k not in ('dust', 'crowns', 'bits', 'pack', 'special', 'chest', 'relic') then raise exception 'BAD_KIND'; end if;
  update public.profiles set dust = dust + case when k = 'dust' then amount else 0 end, crowns = crowns + case when k = 'crowns' then amount else 0 end, bits = bits + case when k = 'bits' then amount else 0 end,
    bonus_packs = bonus_packs + case when k = 'pack' then amount else 0 end, special_packs = special_packs + case when k = 'special' then amount else 0 end,
    chests = chests + case when k = 'chest' then amount else 0 end, relic_packs = relic_packs + case when k = 'relic' then amount else 0 end where id = uid;
end $$;
-- Las misiones también pueden dar cofres y sobres de reliquia
alter table public.missions rename to missions_v12; alter table public.missions_v12 set schema respaldo;
create table public.missions (key text primary key, weekly boolean not null, pos int not null, goal int not null check (goal between 1 and 100000), kind text not null, n int not null check (n between 1 and 10000), active boolean not null default true);
insert into public.missions select * from respaldo.missions_v12;
alter table public.missions enable row level security; revoke all on public.missions from anon, authenticated;

create function public.relics() returns json language sql stable security definer set search_path to '' as $$
  select coalesce(json_agg(x order by x.open desc, x.created_at desc), '[]') from (
    select r.id, r.card_id, c.name, c.collection_id, r.note, r.pieces, r.cells, r.ends_at, r.created_at, (r.ends_at is null or r.ends_at > now()) as open,
      exists (select 1 from public.owned_cards o where o.card_id = c.id and o.user_id = auth.uid()) as owned, (select count(*) from public.owned_cards o where o.card_id = c.id) as owners,
      (select json_agg(json_build_object('n', coalesce(f.copies, 0), 'path', case when f.copies > 0 then p.path end) order by p.idx) from public.relic_pieces p left join public.user_fragments f on f.relic_id = p.relic_id and f.idx = p.idx and f.user_id = auth.uid() where p.relic_id = r.id) as mine
    from public.relics r join public.cards c on c.id = r.card_id and c.status = 'published' where private.is_member()) x
  where x.open or x.owned or exists (select 1 from public.user_fragments f where f.relic_id = x.id and f.user_id = auth.uid() and f.copies > 0);
$$;
create function public.buy_relic(p_kind text) returns void language plpgsql security definer set search_path to '' as $$
declare p public.profiles; s public.settings; a int; b int;
begin
  select * into p from public.profiles where id = auth.uid() for update; if not found then raise exception 'NO_MEMBER'; end if;
  select * into s from public.settings;
  if not exists (select 1 from private.open_relics()) then raise exception 'NO_RELIC'; end if;
  a := case when p.relic_day = private.today() then p.relic_bought else 0 end; b := case when p.relic_day = private.today() then p.chest_bought else 0 end;
  if p_kind = 'relic' then
    if a >= s.relic_limit then raise exception 'BOX_LIMIT'; end if; if p.crowns < s.relic_price then raise exception 'NO_CROWNS'; end if;
    update public.profiles set crowns = crowns - s.relic_price, relic_packs = relic_packs + 1, relic_day = private.today(), relic_bought = a + 1, chest_bought = b where id = p.id;
  elsif p_kind = 'chest' then
    if b >= s.relic_limit then raise exception 'BOX_LIMIT'; end if; if p.dust < s.chest_price then raise exception 'NO_DUST_PACK'; end if;
    update public.profiles set dust = dust - s.chest_price, chests = chests + 1, relic_day = private.today(), relic_bought = a, chest_bought = b + 1 where id = p.id;
  else raise exception 'NO_PRODUCT'; end if;
end $$;
-- Sobre de reliquia: 3 fragmentos de la que elijas. Cofre: uno (a veces dos) de cualquiera y unas monedas
create function public.open_relic(p_kind text, p_relic uuid) returns json language plpgsql security definer set search_path to '' as $$
declare p public.profiles; rel uuid; r jsonb := '[]'; cr int := 0; du int := 0;
begin
  select * into p from public.profiles where id = auth.uid() for update; if not found then raise exception 'NO_MEMBER'; end if;
  if p_kind = 'relic' then
    if p.relic_packs < 1 then raise exception 'NO_BONUS'; end if;
    select id into rel from private.open_relics() where id = p_relic; if not found then raise exception 'NO_RELIC'; end if;
    update public.profiles set relic_packs = relic_packs - 1 where id = p.id;
    for i in 1..3 loop r := r || private.add_fragment(p.id, rel); end loop;
  elsif p_kind = 'chest' then
    if p.chests < 1 then raise exception 'NO_BONUS'; end if;
    if not exists (select 1 from private.open_relics()) then raise exception 'NO_RELIC'; end if;
    cr := 5 + floor(random() * 11)::int; du := 10 + floor(random() * 31)::int;
    update public.profiles set chests = chests - 1, crowns = crowns + cr, dust = dust + du where id = p.id;
    for i in 1..(case when random() < 0.3 then 2 else 1 end) loop select id into rel from private.open_relics() order by random() limit 1; r := r || private.add_fragment(p.id, rel); end loop;
  else raise exception 'BAD_KIND'; end if;
  return json_build_object('frags', r, 'crowns', cr, 'dust', du);
end $$;
create function public.swap_fragments(p_relic uuid, p_idx int) returns void language plpgsql security definer set search_path to '' as $$
declare uid uuid := auth.uid();
begin
  perform 1 from public.profiles where id = uid for update; if not found then raise exception 'NO_MEMBER'; end if;
  if not exists (select 1 from public.relic_pieces where relic_id = p_relic and idx = p_idx) then raise exception 'NO_RELIC'; end if;
  if exists (select 1 from public.user_fragments where user_id = uid and relic_id = p_relic and idx = p_idx and copies > 0) then raise exception 'HAVE_FRAG'; end if;
  if (select coalesce(sum(copies - 1), 0) from public.user_fragments where user_id = uid and relic_id = p_relic and copies > 1) < 5 then raise exception 'FEW_FRAGS'; end if;
  for i in 1..5 loop
    update public.user_fragments set copies = copies - 1 where user_id = uid and relic_id = p_relic and idx = (select f.idx from public.user_fragments f where f.user_id = uid and f.relic_id = p_relic order by f.copies desc, f.idx limit 1);
  end loop;
  insert into public.user_fragments as f (user_id, relic_id, idx, copies) values (uid, p_relic, p_idx, 1) on conflict (user_id, relic_id, idx) do update set copies = f.copies + 1;
end $$;
create function public.forge_relic(p_relic uuid) returns jsonb language plpgsql security definer set search_path to '' as $$
declare uid uuid := auth.uid(); r public.relics; c public.cards;
begin
  perform 1 from public.profiles where id = uid for update; if not found then raise exception 'NO_MEMBER'; end if;
  select * into r from public.relics where id = p_relic; if not found then raise exception 'NO_RELIC'; end if;
  select * into c from public.cards where id = r.card_id and status = 'published'; if not found then raise exception 'NO_RELIC'; end if;
  if exists (select 1 from public.owned_cards where user_id = uid and card_id = c.id) then raise exception 'ALREADY_OWNED'; end if;
  if (select count(*) from public.user_fragments where user_id = uid and relic_id = r.id and copies > 0) < r.pieces then raise exception 'FEW_FRAGS'; end if;
  update public.user_fragments set copies = copies - 1 where user_id = uid and relic_id = r.id;
  insert into public.owned_cards (user_id, card_id) values (uid, c.id);
  insert into public.feed (user_id, kind, cards) values (uid, 'craft', array[c.id]);
  perform private.push(array(select id from public.profiles where id <> uid), (select display_name from public.profiles where id = uid) || ' ha forjado una Magistral', 'Ya tiene «' || c.name || '».', '#/muro');
  return private.card_json(c, uid) || jsonb_build_object('copies', 1, 'is_new', true);
end $$;

-- Panel
create function public.save_relic(p_relic jsonb) returns uuid language plpgsql security definer set search_path to '' as $$
declare rid uuid := (p_relic ->> 'id')::uuid; cid uuid; r public.relics;
begin
  if not private.is_admin() then raise exception 'NO_ADMIN'; end if;
  if rid is null then
    if jsonb_array_length(p_relic -> 'paths') <> jsonb_array_length(p_relic -> 'cells') then raise exception 'BAD_RELIC'; end if;
    insert into public.cards (collection_id, tier, name, photo_path, thumb_path, source_path, status, author) values ((p_relic ->> 'collection')::uuid, 9, p_relic ->> 'name', p_relic ->> 'photo', p_relic ->> 'thumb', p_relic ->> 'source', 'draft', auth.uid()) returning id into cid;
    insert into public.relics (card_id, pieces, cells, seed, note, ends_at) values (cid, jsonb_array_length(p_relic -> 'cells'), p_relic -> 'cells', (p_relic ->> 'seed')::int, nullif(p_relic ->> 'note', ''), (p_relic ->> 'ends_at')::timestamptz) returning id into rid;
    insert into public.relic_pieces (relic_id, idx, path) select rid, o - 1, x from jsonb_array_elements_text(p_relic -> 'paths') with ordinality t(x, o);
  else
    select * into r from public.relics where id = rid; if not found then raise exception 'NO_RELIC'; end if; cid := r.card_id;
    update public.relics set note = nullif(p_relic ->> 'note', ''), ends_at = (p_relic ->> 'ends_at')::timestamptz where id = rid;
    update public.cards set name = p_relic ->> 'name' where id = cid;
  end if;
  if p_relic ->> 'status' in ('published', 'withdrawn') then update public.cards set status = p_relic ->> 'status' where id = cid and status <> p_relic ->> 'status'; end if;
  return rid;
end $$;
create function public.admin_relics() returns json language plpgsql stable security definer set search_path to '' as $$
begin
  if not private.is_admin() then raise exception 'NO_ADMIN'; end if;
  return (select coalesce(json_agg(x order by x.created_at desc), '[]') from (select r.id, r.pieces, r.note, r.ends_at, r.created_at, c.name, c.status, c.thumb_path, c.photo_path, c.collection_id, (select count(distinct user_id) from public.user_fragments f where f.relic_id = r.id and f.copies > 0) as people, (select count(*) from public.owned_cards o where o.card_id = c.id) as owners
    from public.relics r join public.cards c on c.id = r.card_id) x);
end $$;
create function public.admin_give(p_user uuid, p_kind text, p_n int) returns void language plpgsql security definer set search_path to '' as $$
begin
  if not private.is_admin() then raise exception 'NO_ADMIN'; end if;
  if p_n not between 1 and (case when p_kind in ('dust', 'crowns', 'bits') then 10000 else 20 end) then raise exception 'BAD_AMOUNT'; end if;
  perform private.give(p_user, p_kind, p_n);
end $$;

-- ── Fragmentos en los intercambios. Cada uno: {"r": reliquia, "i": pieza} ──
alter table public.trades add column if not exists give_f jsonb not null default '[]', add column if not exists want_f jsonb not null default '[]';
create function private.has_frags(uid uuid, fs jsonb) returns boolean language sql stable security definer set search_path to '' as $$
  select not exists (select 1 from jsonb_array_elements(fs) x where not exists (select 1 from public.user_fragments f where f.user_id = uid and f.relic_id = (x ->> 'r')::uuid and f.idx = (x ->> 'i')::int and f.copies > 0)); $$;
create function private.move_frags(src uuid, dst uuid, fs jsonb) returns void language plpgsql security definer set search_path to '' as $$
declare x jsonb;
begin
  for x in select * from jsonb_array_elements(fs) loop
    update public.user_fragments set copies = copies - 1 where user_id = src and relic_id = (x ->> 'r')::uuid and idx = (x ->> 'i')::int;
    insert into public.user_fragments as f (user_id, relic_id, idx, copies) values (dst, (x ->> 'r')::uuid, (x ->> 'i')::int, 1) on conflict (user_id, relic_id, idx) do update set copies = f.copies + 1;
  end loop;
end $$;
create function private.frags_json(fs jsonb, viewer uuid) returns json language sql stable security definer set search_path to '' as $$
  select coalesce(json_agg(json_build_object('r', r.id, 'i', p.idx, 'name', c.name, 'cell', r.cells -> p.idx, 'pieces', r.pieces, 'mine', coalesce(f.copies, 0), 'path', case when f.copies > 0 then p.path end)), '[]')
  from jsonb_array_elements(fs) x join public.relics r on r.id = (x ->> 'r')::uuid join public.cards c on c.id = r.card_id join public.relic_pieces p on p.relic_id = r.id and p.idx = (x ->> 'i')::int left join public.user_fragments f on f.relic_id = r.id and f.idx = p.idx and f.user_id = viewer; $$;
create function public.trade_frags(p_user uuid) returns json language sql stable security definer set search_path to '' as $$
  select coalesce(json_agg(json_build_object('r', f.relic_id, 'i', f.idx, 'n', f.copies)), '[]') from public.user_fragments f join public.relics r on r.id = f.relic_id join public.cards c on c.id = r.card_id and c.status = 'published' where f.user_id = p_user and f.copies > 0 and private.is_member(); $$;
create function public.offer_trade(p_to uuid, p_give uuid[], p_want uuid[], p_give_f jsonb, p_want_f jsonb) returns uuid language plpgsql security definer set search_path to '' as $$
declare uid uuid := auth.uid(); new_id uuid; g int; w int;
begin
  perform 1 from public.profiles where id = uid for update; if not found then raise exception 'NO_MEMBER'; end if;
  if p_to = uid or not exists (select 1 from public.profiles where id = p_to) then raise exception 'NO_USER'; end if;
  p_give := coalesce(p_give, '{}'); p_want := coalesce(p_want, '{}'); p_give_f := coalesce(p_give_f, '[]'); p_want_f := coalesce(p_want_f, '[]');
  g := cardinality(p_give) + jsonb_array_length(p_give_f); w := cardinality(p_want) + jsonb_array_length(p_want_f);
  if g not between 1 and 3 or w not between 1 and 3 or cardinality(p_give) <> (select count(distinct x) from unnest(p_give) x) or cardinality(p_want) <> (select count(distinct x) from unnest(p_want) x) or p_give && p_want
     or jsonb_array_length(p_give_f || p_want_f) <> (select count(distinct (x ->> 'r', x ->> 'i')) from jsonb_array_elements(p_give_f || p_want_f) x) then raise exception 'BAD_TRADE'; end if;
  if not private.has_all(uid, p_give) or not private.has_all(p_to, p_want) or not private.has_frags(uid, p_give_f) or not private.has_frags(p_to, p_want_f) then raise exception 'TRADE_GONE'; end if;
  if (select count(*) from public.trades where from_user = uid and status = 'pending') >= 10 then raise exception 'TOO_MANY'; end if;
  insert into public.trades (from_user, to_user, give, want, give_f, want_f) values (uid, p_to, p_give, p_want, p_give_f, p_want_f) returning id into new_id;
  perform private.push(array[p_to], (select display_name from public.profiles where id = uid) || ' te propone un cambio', 'Mira qué te ofrece.', '#/intercambiar');
  return new_id;
end $$;
-- Vitrina: también vale una Magistral
create function private.can_show(uid uuid, ids uuid[]) returns boolean language sql stable security definer set search_path to '' as $$
  select count(*) = cardinality(ids) from public.owned_cards o join public.cards c on c.id = o.card_id and c.status = 'published' and c.tier <> 8 where o.user_id = uid and o.card_id = any (ids); $$;

create or replace function private.state_more(uid uuid) returns jsonb language sql stable security definer set search_path to '' as $$
  select jsonb_build_object('bits', p.bits, 'bits_today', case when p.play_day = private.today() then p.bits_today else 0 end, 'bits_day', s.bits_day, 'look', p.look, 'weekly', private.weekly(p.id), 'group', private.group_state(p.id),
    'held', (select coalesce(json_object_agg(u.collection_id, u.qty), '{}') from public.user_packs u where u.user_id = p.id and u.qty > 0),
    'orders_in', case when p.role = 'admin' then (select count(*) from public.orders where status = 'pending') else 0 end, 'orders_new', (select count(*) from public.orders o where o.user_id = p.id and o.status in ('done', 'rejected') and not o.seen),
    'relic', jsonb_build_object('open', (select count(*) from private.open_relics()), 'chests', p.chests, 'packs', p.relic_packs, 'price', s.relic_price, 'chest_price', s.chest_price,
      'left', s.relic_limit - case when p.relic_day = private.today() then p.relic_bought else 0 end, 'chest_left', s.relic_limit - case when p.relic_day = private.today() then p.chest_bought else 0 end))
  from public.profiles p, public.settings s where p.id = uid;
$$;

do $$
declare p record; d text; f text;
begin
  for p in select * from (values
    (1, 'private.pool(uuid)', 'c.market_of is null and case', 'c.market_of is null and c.tier < 8 and case'),
    (2, 'private.sync_market()', 'begin', 'begin' || chr(10) || '  if new.tier = 9 then return new; end if;'),
    (3, 'private.news_cards()', 'if new.tier = 8 or', 'if new.tier = 9 and (tg_op = ''INSERT'' or old.status = ''draft'') then' || chr(10) || '    insert into public.news (title, body) values (''Reliquia nueva'', ''reliquia|'' || replace(new.name, ''|'', '' '') || ''|Reúne todos sus fragmentos y fórjala en Álbum, Reliquias.'');' || chr(10) || '    perform private.push(array(select id from public.profiles where id is distinct from auth.uid()), ''Nueva Reliquia de Nigeria'', ''«'' || new.name || ''» está hecha pedazos. A por los fragmentos.'', ''#/reliquias'');' || chr(10) || '  end if;' || chr(10) || '  if new.tier >= 8 or'),
    (4, 'private.can_see_file(text)', 'exists (select 1 from public.profiles p where p.avatar = path)', 'exists (select 1 from public.profiles p where p.avatar = path)' || chr(10) || '    or exists (select 1 from public.accessories a where a.image_path = path)' || chr(10) || '    or exists (select 1 from public.relic_pieces rp join public.user_fragments uf on uf.relic_id = rp.relic_id and uf.idx = rp.idx and uf.copies > 0 and uf.user_id = (select auth.uid()) where rp.path = can_see_file.path)'),
    (5, 'private.card_no(cards)', 'c.tier = 8 then null', 'c.tier >= 8 then null'),
    (6, 'public.set_showcase(uuid[])', 'private.has_all(', 'private.can_show('),
    (7, 'public.group_members()', 'where c.id = any (p.showcase) and c.status = ''published'' and c.tier < 8', 'where c.id = any (p.showcase) and c.status = ''published'' and c.tier <> 8'),
    (8, 'public.get_feed(bigint)', 'cj || ''{"name": "???"}'' else', 'cj || ''{"name": "???"}'' when c.tier = 9 and not (cj ->> ''owned'')::boolean then cj else'),
    (9, 'public.my_state()', 'where r.tier < 8 or', 'where r.tier <> 8 or'),
    (10, 'private.current_packs(integer)', 'x', 'x'),
    (11, 'public.my_trades()', '''[]'') from public.cards c' || chr(10) || '        where c.id = any (case when t.from_user = uid then t.want else t.give end) and c.status = ''published'') as you_get', '''[]'') from public.cards c' || chr(10) || '        where c.id = any (case when t.from_user = uid then t.want else t.give end) and c.status = ''published'') as you_get,' || chr(10) || '      private.frags_json(case when t.from_user = uid then t.give_f else t.want_f end, uid) as give_f, private.frags_json(case when t.from_user = uid then t.want_f else t.give_f end, uid) as get_f'),
    (12, 'public.answer_trade(uuid,boolean)', 'if not private.has_all(t.from_user, t.give) or not private.has_all(t.to_user, t.want) then', 'if not private.has_all(t.from_user, t.give) or not private.has_all(t.to_user, t.want) or not private.has_frags(t.from_user, t.give_f) or not private.has_frags(t.to_user, t.want_f) then'),
    (13, 'public.answer_trade(uuid,boolean)', 'perform private.move_cards(t.to_user, t.from_user, t.want);', 'perform private.move_cards(t.to_user, t.from_user, t.want); perform private.move_frags(t.from_user, t.to_user, t.give_f); perform private.move_frags(t.to_user, t.from_user, t.want_f);'),
    (14, 'public.answer_trade(uuid,boolean)', '''completed'', won,', '''completed'', won, ''frags'', private.frags_json(t.give_f, uid),'),
    (15, 'public.admin_export()', '''accesorios'',', '''reliquias'', (select json_agg(r) from public.relics r), ''fragmentos'', (select json_agg(f) from public.user_fragments f), ''accesorios'',')
  ) v(i, sig, a, b) order by i loop
    if p.a = p.b then continue; end if;
    d := replace(pg_get_functiondef(p.sig::regprocedure), chr(13), ''); f := replace(d, p.a, p.b);
    if f = d then raise exception 'sin cambios: % %', p.i, p.sig; end if;
    execute f;
  end loop;
end $$;
revoke all on function private.open_relics(), private.add_fragment(uuid, uuid), private.has_frags(uuid, jsonb), private.move_frags(uuid, uuid, jsonb), private.frags_json(jsonb, uuid), private.can_show(uuid, uuid[]), public.relics(), public.buy_relic(text), public.open_relic(text, uuid), public.swap_fragments(uuid, int), public.forge_relic(uuid), public.save_relic(jsonb), public.admin_relics(), public.admin_give(uuid, text, int), public.trade_frags(uuid), public.offer_trade(uuid, uuid[], uuid[], jsonb, jsonb) from public, anon, authenticated;
grant execute on function public.relics(), public.buy_relic(text), public.open_relic(text, uuid), public.swap_fragments(uuid, int), public.forge_relic(uuid), public.save_relic(jsonb), public.admin_relics(), public.admin_give(uuid, text, int), public.trade_frags(uuid), public.offer_trade(uuid, uuid[], uuid[], jsonb, jsonb) to authenticated;
