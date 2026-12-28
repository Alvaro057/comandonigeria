-- V-1.1: numeración por colección, autor de la foto, «Nuevo», sobres configurables, nombres y motivos de rechazo
alter table public.cards add column if not exists seq int, add column if not exists author uuid references public.profiles (id) on delete set null, add column if not exists published_at timestamptz;
alter table public.settings add column if not exists free_hours numeric(5,2) not null default 5 check (free_hours between 0.5 and 72), add column if not exists pack_cards int not null default 5 check (pack_cards between 1 and 10),
  add column if not exists col_cards int not null default 5 check (col_cards between 1 and 10), add column if not exists pity_max int not null default 80 check (pity_max between 10 and 500);
grant update (free_hours, pack_cards, col_cards, pity_max) on public.settings to authenticated;
alter table public.suggestions add column if not exists reason text check (char_length(reason) <= 200), add column if not exists reward int not null default 0, add column if not exists seen boolean not null default false, add column if not exists resolved_at timestamptz;
update public.suggestions set seen = true where status <> 'pending';
create table public.seen_collections (user_id uuid not null references public.profiles (id) on delete cascade, collection_id uuid not null references public.collections (id) on delete cascade, at timestamptz not null default now(), primary key (user_id, collection_id));
create index on public.seen_collections (collection_id);
create index if not exists cards_col_seq on public.cards (collection_id, seq);
create index if not exists cards_author on public.cards (author);
alter table public.seen_collections enable row level security; revoke all on public.seen_collections from anon, authenticated;

-- Número dentro de su colección: se da al publicar por primera vez y ya no cambia
create function private.set_seq() returns trigger language plpgsql security definer set search_path to '' as $$
begin
  if new.market_of is not null then return new; end if;
  if tg_op = 'UPDATE' and new.collection_id <> old.collection_id then new.seq := null; end if;
  if new.status = 'published' then
    new.published_at := coalesce(new.published_at, now());
    if new.seq is null and new.tier < 7 then
      perform pg_advisory_xact_lock(hashtext('seq' || new.collection_id::text));
      select coalesce(max(seq), 0) + 1 into new.seq from public.cards where collection_id = new.collection_id and market_of is null;
    end if;
  end if;
  return new;
end $$;
update public.cards c set seq = x.n from (select id, row_number() over (partition by collection_id order by number) n from public.cards where market_of is null and tier < 7 and status = 'published') x where x.id = c.id;
update public.cards set published_at = created_at where status <> 'draft';
create trigger a_seq before insert or update on public.cards for each row execute function private.set_seq();
-- «007/020». Las secretas van por encima del total: «021/020»
create function private.card_no(c public.cards) returns text language sql stable security definer set search_path to '' as $$
  select case when c.tier = 8 then null when o.n is null then null else lpad(o.n::text, 3, '0') || '/' || lpad(o.t::text, 3, '0') end from (
    select t.t, case when c.tier < 7 then coalesce(c.seq, (select m.seq from public.cards m where m.id = c.market_of))
      else t.t + (select count(*) from public.cards s where s.collection_id = c.collection_id and s.market_of is null and s.tier = 7 and s.status = 'published' and s.number <= coalesce((select m.number from public.cards m where m.id = c.market_of), c.number)) end as n
    from (select coalesce(max(x.seq), 0) as t from public.cards x where x.collection_id = c.collection_id and x.market_of is null and x.tier < 7 and x.status = 'published') t) o;
$$;

-- Autor de las que ya hay: solo donde está claro (toda la colección salió de las propuestas de una sola persona)
update public.cards c set author = s.u from (
  select g.collection_id, min(g.user_id::text)::uuid u, count(*) n from public.suggestions g where g.status = 'accepted' and g.collection_id is not null group by 1 having count(distinct g.user_id) = 1) s
  where s.collection_id = c.collection_id and c.market_of is null and c.author is null
    and s.n >= (select count(*) from public.cards x where x.collection_id = c.collection_id and x.market_of is null);

insert into public.seen_collections (user_id, collection_id) select p.id, k.id from public.profiles p, public.collections k on conflict do nothing;
create function public.see_collection(p_id uuid) returns void language plpgsql security definer set search_path to '' as $$
begin
  if not private.is_member() then raise exception 'NO_MEMBER'; end if;
  insert into public.seen_collections (user_id, collection_id) select auth.uid(), id from public.collections where id = p_id on conflict (user_id, collection_id) do update set at = now();
end $$;
create function private.fresh_cards(uid uuid, k uuid) returns int language sql stable security definer set search_path to '' as $$
  select count(*)::int from public.cards c where c.collection_id = k and c.status = 'published' and c.market_of is null and c.tier < 7
    and c.published_at > coalesce((select at from public.seen_collections s where s.user_id = uid and s.collection_id = k), (select created_at from public.profiles where id = uid));
$$;

-- Ficha de una carta que tienes: cuándo se añadió y quién puso la foto
create function public.card_info(p_card uuid) returns json language plpgsql stable security definer set search_path to '' as $$
declare c public.cards; o public.cards;
begin
  if not private.is_member() then raise exception 'NO_MEMBER'; end if;
  select * into c from public.cards where id = p_card; o := c;
  if c.market_of is not null then select * into o from public.cards where id = c.market_of; end if;
  if not exists (select 1 from public.owned_cards w where w.card_id = c.id and w.user_id = auth.uid()) then raise exception 'NO_CARD'; end if;
  return json_build_object('added', coalesce(o.published_at, o.created_at), 'author', (select display_name from public.profiles where id = o.author),
    'mine', (select first_at from public.owned_cards w where w.card_id = c.id and w.user_id = auth.uid()), 'owners', (select count(*) from public.owned_cards w where w.card_id = c.id));
end $$;

-- Cambiar el nombre visible. El de entrar no cambia
create function public.rename_member(p_user uuid, p_name text) returns void language plpgsql security definer set search_path to '' as $$
declare n text := btrim(regexp_replace(p_name, '\s+', ' ', 'g'));
begin
  if not private.is_admin() then raise exception 'NO_ADMIN'; end if;
  if n is null or char_length(n) not between 2 and 24 then raise exception 'BAD_NAME'; end if;
  if exists (select 1 from public.profiles where lower(display_name) = lower(n) and id <> p_user) then raise exception 'NAME_TAKEN'; end if;
  update public.profiles set display_name = n where id = p_user;
  if not found then raise exception 'NO_USER'; end if;
end $$;

-- Rechazar una propuesta con motivo, y contárselo a quien la mandó
create function public.reject_photos(p_ids uuid[], p_reason text) returns text[] language plpgsql security definer set search_path to '' as $$
declare r text := nullif(left(btrim(p_reason), 200), ''); paths text[]; x record;
begin
  if not private.is_admin() then raise exception 'NO_ADMIN'; end if;
  with g as (update public.suggestions set status = 'rejected', reason = r, resolved_at = now() where id = any (p_ids) and status = 'pending' returning user_id, photo_path)
    select array_agg(photo_path) into paths from g;
  for x in select user_id, count(*) n from public.suggestions where photo_path = any (paths) group by 1 loop
    perform private.push(array[x.user_id], case when x.n = 1 then 'Tu foto no ha entrado esta vez' else x.n || ' de tus fotos no han entrado esta vez' end, coalesce(r, 'Puedes mandar otras cuando quieras.'), '#/proponer');
  end loop;
  return coalesce(paths, '{}');
end $$;
alter table public.ideas add column if not exists reason text check (char_length(reason) <= 200);
create function public.reject_idea(p_id uuid, p_reason text) returns void language plpgsql security definer set search_path to '' as $$
declare r text := nullif(left(btrim(p_reason), 200), ''); i public.ideas;
begin
  if not private.is_admin() then raise exception 'NO_ADMIN'; end if;
  select * into i from public.ideas where id = p_id and status = 'pending'; if not found then return; end if;
  perform public.resolve_idea(p_id, false);
  update public.ideas set reason = r where id = p_id;
  perform private.push(array[i.user_id], 'Tu colección «' || i.name || '» no sale esta vez', coalesce(r, 'Puedes proponer otra cuando quieras.'), '#/proponer');
end $$;
-- Colecciones completadas que aún no se han celebrado
alter table public.rewards add column if not exists seen boolean not null default false;
update public.rewards set seen = true;
create function private.done_new(uid uuid) returns json language sql stable security definer set search_path to '' as $$
  select coalesce(json_agg(json_build_object('id', k.id, 'name', k.name, 'cover', k.cover_path)), '[]') from public.rewards r join public.collections k on r.key = 'complete:' || k.id where r.user_id = uid and not r.seen;
$$;
create function public.see_done() returns void language sql security definer set search_path to '' as $$ update public.rewards set seen = true where user_id = auth.uid() and key like 'complete:%' and not seen; $$;
create function public.see_photos() returns void language sql security definer set search_path to '' as $$ update public.suggestions set seen = true where user_id = auth.uid() and status <> 'pending' and not seen; $$;

do $$
declare p record; d text; f text;
begin
  for p in select * from (values
    (1, 'private.card_json(public.cards,uuid)', '''collection_id'', c.collection_id,', '''no'', private.card_no(c), ''at'', o.first_at, ''collection_id'', c.collection_id,'),
    (2, 'public.open_pack(uuid)', 'n := case when p_collection is null then 5 else 3 end;', 'n := (select case when p_collection is null then pack_cards else col_cards end from public.settings);'),
    (3, 'public.open_pack(uuid)', 'p.pity >= 80', 'p.pity >= (select pity_max from public.settings)'),
    (4, 'public.open_pack(uuid)', 'now() + interval ''5 hours''', 'now() + make_interval(secs => (select (free_hours * 3600)::double precision from public.settings))'),
    (5, 'public.redeem_code(text)', 'greatest(pity, 80)', 'greatest(pity, (select pity_max from public.settings))'),
    (6, 'public.my_state()', '''pity_max'', 80', '''pity_max'', (select pity_max from public.settings), ''free_hours'', (select free_hours from public.settings), ''pack_cards'', (select pack_cards from public.settings), ''col_cards'', (select col_cards from public.settings), ''photos_new'', (select count(*) from public.suggestions s where s.user_id = p.id and s.status <> ''pending'' and not s.seen)'),
    (7, 'public.my_state()', '''trades_in'',', '''done'', private.done_new(p.id), ''trades_in'','),
    (8, 'public.my_state()', 'k.ends_at is not null as event', 'k.ends_at is not null as event, private.fresh_cards(p.id, k.id) as fresh'),
    (9, 'private.award_complete(uuid)', 'having count(*) >= 10', 'having count(*) >= 8'),
    (10, 'public.resolve_suggestion(uuid,boolean)', 'end' || chr(10) || '    where id = p_id', 'end, resolved_at = now()' || chr(10) || '    where id = p_id'),
    (11, 'public.resolve_suggestion(uuid,boolean)', 'k := private.thank(s.user_id, 1);', 'k := private.thank(s.user_id, 1); update public.suggestions set reward = k where id = s.id;')
  ) v(i, sig, a, b) order by i loop
    if p.a = p.b then continue; end if;
    d := replace(pg_get_functiondef(p.sig::regprocedure), chr(13), ''); f := replace(d, p.a, p.b);
    if f = d then raise exception 'sin cambios: % %', p.i, p.sig; end if;
    execute f;
  end loop;
end $$;
update public.settings set special_price = 80 where special_price = 60;
revoke all on function private.set_seq(), private.card_no(public.cards), private.fresh_cards(uuid, uuid), public.see_collection(uuid), public.card_info(uuid), public.rename_member(uuid, text), public.reject_photos(uuid[], text), public.see_photos(), public.see_done(), public.reject_idea(uuid, text), private.done_new(uuid) from public, anon, authenticated;
grant execute on function public.see_collection(uuid), public.card_info(uuid), public.rename_member(uuid, text), public.reject_photos(uuid[], text), public.see_photos(), public.see_done(), public.reject_idea(uuid, text) to authenticated;
