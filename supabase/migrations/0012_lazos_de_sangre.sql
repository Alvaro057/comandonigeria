-- Lazos de Sangre: colección secreta con rareza propia (Lealtad). Sus cartas no salen en
-- sobres ni se fabrican, cambian o enseñan: las reparte el admin a quien estuvo en cada quedada.
alter table public.collections add column if not exists secret boolean not null default false, add column if not exists frame_path text;
alter table public.collections add constraint secreta_sin_fechas check (not secret or (ends_at is null and not base));
create unique index collections_secret_key on public.collections (secret) where secret;
alter table public.owned_cards add column if not exists seen boolean not null default true;   -- false = carta de Lealtad sin destapar
insert into public.rarities (tier, key, name, weight, dust_value, craft_cost) values (8, 'lealtad', 'Lealtad', 0, 0, null);
insert into public.collections (name, secret) values ('Lazos de Sangre', true);

-- ¿Quien pregunta tiene ya alguna carta de Lealtad?
create function private.bonded() returns boolean language sql stable security definer set search_path to '' as $$
  select exists (select 1 from public.owned_cards o join public.cards c on c.id = o.card_id
    where o.user_id = (select auth.uid()) and c.tier = 8 and c.status = 'published');
$$;
revoke all on function private.bonded() from public;
grant execute on function private.bonded() to authenticated;
alter policy "ver colecciones" on public.collections using ((select private.is_admin()) or (active and (select private.is_member()) and (not secret or (select private.bonded()))));
alter policy "miembros ven rarezas" on public.rarities using ((select private.is_member()) and (tier < 8 or (select private.is_admin()) or (select private.bonded())));

-- La rareza y la colección van siempre juntas
create function private.bond_card() returns trigger language plpgsql security definer set search_path to '' as $$
begin
  if exists (select 1 from public.collections k where k.id = new.collection_id and k.secret) then
    if new.market_of is not null or (tg_op = 'UPDATE' and old.collection_id <> new.collection_id and (
         exists (select 1 from public.owned_cards o where o.card_id = new.id) or exists (select 1 from public.cards x where x.market_of = new.id))) then
      raise exception 'BOND_OWNED'; end if;
    new.tier := 8;
  elsif new.tier = 8 then raise exception 'BOND_ONLY'; end if;
  return new;
end $$;
revoke all on function private.bond_card() from public;
create trigger lealtad before insert or update of collection_id, tier on public.cards for each row execute function private.bond_card();

do $$
declare p record; d text; f text;
begin
  for p in select * from (values
    (1, 'private.sync_market()', 'if not found and new.status = ''published'' then', 'if not found and new.status = ''published'' and new.tier < 8 then'),
    (2, 'private.news_cards()', 'if tg_op = ''UPDATE'' and old.status = ''published'' then', 'if new.tier = 8 or (tg_op = ''UPDATE'' and old.status = ''published'') then'),
    (3, 'private.pool(uuid)', 'k.id = c.collection_id and k.active', 'k.id = c.collection_id and k.active and not k.secret'),
    (4, 'private.rotating()', 'and not k.base', 'and not k.base and not k.secret'),
    (5, 'private.has_all(uuid,uuid[])', 'c.status = ''published''', 'c.status = ''published'' and c.tier < 8'),
    (6, 'private.can_see_file(text)', 'k.cover_path = path and k.active and (', 'path in (k.cover_path, k.frame_path) and k.active and (not k.secret or private.bonded()) and ('),
    (7, 'public.trade_cards(uuid)', 'k.id = c.collection_id and k.active', 'k.id = c.collection_id and k.active and not k.secret'),
    (8, 'public.trade_people()', 'c.status = ''published''', 'c.status = ''published'' and c.tier < 8'),
    (9, 'public.group_members()', 'c.status = ''published''', 'c.status = ''published'' and c.tier < 8'),
    (10, 'public.album()', 'or tier < 7', 'or tier < 7 or (tier = 8 and private.bonded())'),
    (11, 'public.my_state()', 'from public.rarities r)', 'from public.rarities r where r.tier < 8 or p.role = ''admin'' or private.bonded())'),
    (12, 'public.my_state()', 'from public.collections k where k.active and (', 'from public.collections k where k.active and (not k.secret or private.bonded()) and ('),
    (13, 'public.my_state()', 'as cover_path, k.base,', 'as cover_path, k.base, k.secret, k.frame_path,'),
    (14, 'public.my_state()', '''trades_in'',', '''bond_new'', (select count(*) from public.owned_cards o join public.cards c on c.id = o.card_id where o.user_id = p.id and not o.seen and c.tier = 8 and c.status = ''published''), ''trades_in'',')
  ) v(i, sig, a, b) order by i loop
    d := pg_get_functiondef(p.sig::regprocedure); f := replace(d, p.a, p.b);
    if f = d then raise exception 'sin cambios: % %', p.i, p.sig; end if;
    execute f;
  end loop;
end $$;

-- Reparte una carta: la lista es la definitiva. Quien sobra la pierde.
create function public.give_bond(p_card uuid, p_users uuid[]) returns int language plpgsql security definer set search_path to '' as $$
declare c public.cards; fresh uuid[]; x uuid;
begin
  if not private.is_admin() then raise exception 'NO_ADMIN'; end if;
  select * into c from public.cards where id = p_card and tier = 8 for update;
  if not found then raise exception 'NO_CARD'; end if;
  p_users := array(select id from public.profiles where id = any (p_users));
  if cardinality(p_users) = 0 then raise exception 'BOND_EMPTY'; end if;
  with n as (insert into public.owned_cards (user_id, card_id, seen) select u, c.id, false from unnest(p_users) u on conflict (user_id, card_id) do nothing returning user_id)
    select array_agg(user_id) into fresh from n;
  for x in select user_id from public.owned_cards where card_id = c.id and user_id <> all (p_users) loop
    perform private.move_cards(x, p_users[1], array[c.id]);
  end loop;
  update public.owned_cards set copies = 1, times = 1 where card_id = c.id;
  if fresh is not null and c.status = 'published' then
    perform private.push(fresh, 'Solo para los que estuvisteis', 'Tienes algo nuevo esperando en el Comando.', '#/');
  end if;
  return coalesce(cardinality(fresh), 0);
end $$;

-- Destapa lo que te han dado. first = es tu primera vez, se desbloquea el álbum.
create function public.open_bond() returns json language plpgsql security definer set search_path to '' as $$
declare uid uuid := auth.uid(); ids uuid[]; had boolean;
begin
  if not private.is_member() then raise exception 'NO_MEMBER'; end if;
  select exists (select 1 from public.owned_cards o join public.cards c on c.id = o.card_id where o.user_id = uid and o.seen and c.tier = 8 and c.status = 'published') into had;
  with n as (update public.owned_cards o set seen = true from public.cards c where c.id = o.card_id and o.user_id = uid and not o.seen and c.tier = 8 and c.status = 'published' returning o.card_id)
    select array_agg(card_id) into ids from n;
  return json_build_object('first', not had, 'cards', (select coalesce(jsonb_agg(private.card_json(c, uid) || '{"is_new": true}' order by c.number), '[]') from public.cards c where c.id = any (ids)));
end $$;

-- Quién tiene la carta: solo para quien la tiene y para el admin
create function public.bond_people(p_card uuid) returns json language sql stable security definer set search_path to '' as $$
  select coalesce(json_agg(json_build_object('id', p.id, 'name', p.display_name) order by p.display_name), '[]')
  from public.owned_cards o join public.profiles p on p.id = o.user_id join public.cards c on c.id = o.card_id and c.tier = 8
  where o.card_id = p_card and (private.is_admin() or private.can_see_card(p_card));
$$;
revoke all on function public.give_bond(uuid, uuid[]), public.open_bond(), public.bond_people(uuid) from public, anon, authenticated;
grant execute on function public.give_bond(uuid, uuid[]), public.open_bond(), public.bond_people(uuid) to authenticated;
