-- Comando Nigeria TCG · esquema inicial
-- Regla general: el navegador solo puede LEER lo suyo. Todo lo que reparte
-- cartas, polvo o sobres pasa por funciones que se ejecutan en el servidor.

create schema if not exists private;

-- ───────────── Tablas ─────────────

create table public.rarities (
  tier        smallint primary key,
  key         text not null unique,
  name        text not null,
  weight      numeric not null check (weight >= 0),  -- % por carta
  dust_value  int not null,                          -- polvo por repetida
  craft_cost  int                                    -- null = no se puede fabricar
);

insert into public.rarities values
  (1, 'comun',      'Común',      59.65, 5,    40),
  (2, 'poco_comun', 'Poco común', 25,    10,   100),
  (3, 'rara',       'Rara',       10,    25,   250),
  (4, 'epica',      'Épica',      4,     100,  800),
  (5, 'legendaria', 'Legendaria', 1,     400,  2500),
  (6, 'mitica',     'Mítica',     0.3,   800,  6000),
  (7, 'secreta',    'Secreta',    0.05,  1600, null);

create table public.profiles (
  id             uuid primary key references auth.users (id) on delete cascade,
  username       text not null unique,
  display_name   text not null check (char_length(display_name) between 2 and 20),
  role           text not null default 'player' check (role in ('player', 'admin')),
  dust           int not null default 0 check (dust >= 0),
  bonus_packs    int not null default 0 check (bonus_packs >= 0),
  pity           int not null default 0,
  packs_opened   int not null default 0,
  last_free_day  date,
  created_at     timestamptz not null default now()
);

create table public.collections (
  id          uuid primary key default gen_random_uuid(),
  name        text not null check (char_length(name) between 1 and 40),
  cover_path  text,
  active      boolean not null default true,
  created_at  timestamptz not null default now()
);

create table public.cards (
  id             uuid primary key default gen_random_uuid(),
  number         int generated always as identity,
  collection_id  uuid not null references public.collections (id) on delete restrict,
  tier           smallint not null references public.rarities (tier),
  name           text not null check (char_length(name) between 1 and 40),
  photo_path     text not null unique,
  thumb_path     text not null unique,
  status         text not null default 'draft' check (status in ('draft', 'published', 'withdrawn')),
  withdrawn_by   uuid references public.profiles (id) on delete set null,
  created_at     timestamptz not null default now()
);
create index on public.cards (collection_id, tier) where status = 'published';
create index on public.cards (tier);
create index on public.cards (withdrawn_by);

create table public.owned_cards (
  user_id   uuid not null references public.profiles (id) on delete cascade,
  card_id   uuid not null references public.cards (id) on delete cascade,
  times     int not null default 1,
  first_at  timestamptz not null default now(),
  primary key (user_id, card_id)
);
create index on public.owned_cards (card_id);

create table public.pack_opens (
  id             bigint generated always as identity primary key,
  user_id        uuid not null references public.profiles (id) on delete cascade,
  collection_id  uuid references public.collections (id) on delete set null,
  free           boolean not null,
  cards          uuid[] not null,
  opened_at      timestamptz not null default now()
);
create index on public.pack_opens (user_id);
create index on public.pack_opens (collection_id);

create table public.invites (
  token       text primary key default encode(extensions.gen_random_bytes(12), 'hex'),
  role        text not null default 'player' check (role in ('player', 'admin')),
  max_uses    int not null default 1 check (max_uses between 1 and 50),
  uses        int not null default 0,
  expires_at  timestamptz not null default now() + interval '7 days',
  created_at  timestamptz not null default now()
);

create table public.codes (
  code        text primary key check (code ~ '^[A-Z0-9]{4,20}$'),
  packs       int not null default 0 check (packs between 0 and 20),
  dust        int not null default 0 check (dust between 0 and 10000),
  expires_at  timestamptz not null default now() + interval '1 day',
  created_at  timestamptz not null default now(),
  check (packs + dust > 0)
);

create table public.code_uses (
  code     text not null references public.codes (code) on delete cascade,
  user_id  uuid not null references public.profiles (id) on delete cascade,
  used_at  timestamptz not null default now(),
  primary key (code, user_id)
);
create index on public.code_uses (user_id);

-- ───────────── Ayudas internas ─────────────

create function private.is_member() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.profiles where id = (select auth.uid()));
$$;

create function private.is_admin() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.profiles where id = (select auth.uid()) and role = 'admin');
$$;

create function private.can_see_card(cid uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.cards c join public.owned_cards o on o.card_id = c.id
    where c.id = cid and c.status = 'published' and o.user_id = (select auth.uid()));
$$;

-- Un archivo solo lo ve quien tiene la carta (y mientras siga publicada),
-- o cualquier miembro si es la portada de una colección activa.
create function private.can_see_file(path text) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
      select 1 from public.cards c join public.owned_cards o on o.card_id = c.id
      where (c.photo_path = path or c.thumb_path = path)
        and c.status = 'published' and o.user_id = (select auth.uid()))
    or (private.is_member() and exists (
      select 1 from public.collections k where k.cover_path = path and k.active));
$$;

create function private.today() returns date
language sql stable set search_path = '' as $$
  select (now() at time zone 'Europe/Madrid')::date;
$$;

revoke all on all functions in schema private from public;
grant usage on schema private to authenticated;
grant execute on function private.is_member(), private.is_admin(),
  private.can_see_card(uuid), private.can_see_file(text) to authenticated;

-- ───────────── Permisos ─────────────

revoke all on all tables in schema public from anon, authenticated;
grant select on public.rarities, public.profiles, public.collections, public.cards,
  public.owned_cards, public.pack_opens, public.invites, public.codes to authenticated;
grant insert, update, delete on public.collections, public.cards to authenticated;
grant insert, delete on public.invites, public.codes to authenticated;
grant select, insert, update, delete on all tables in schema public to service_role;

alter table public.rarities    enable row level security;
alter table public.profiles    enable row level security;
alter table public.collections enable row level security;
alter table public.cards       enable row level security;
alter table public.owned_cards enable row level security;
alter table public.pack_opens  enable row level security;
alter table public.invites     enable row level security;
alter table public.codes       enable row level security;
alter table public.code_uses   enable row level security;

create policy "miembros ven rarezas" on public.rarities for select to authenticated
  using ((select private.is_member()));
create policy "cada uno su perfil, admin todos" on public.profiles for select to authenticated
  using (id = (select auth.uid()) or (select private.is_admin()));
create policy "ver colecciones" on public.collections for select to authenticated
  using ((select private.is_admin()) or (active and (select private.is_member())));
create policy "ver mis cartas" on public.cards for select to authenticated
  using ((select private.is_admin()) or private.can_see_card(id));
create policy "ver mis copias" on public.owned_cards for select to authenticated
  using (user_id = (select auth.uid()));
create policy "ver mis sobres" on public.pack_opens for select to authenticated
  using (user_id = (select auth.uid()));

create policy "admin crea colecciones"  on public.collections for insert to authenticated with check ((select private.is_admin()));
create policy "admin edita colecciones" on public.collections for update to authenticated using ((select private.is_admin())) with check ((select private.is_admin()));
create policy "admin borra colecciones" on public.collections for delete to authenticated using ((select private.is_admin()));
create policy "admin crea cartas"  on public.cards for insert to authenticated with check ((select private.is_admin()));
create policy "admin edita cartas" on public.cards for update to authenticated using ((select private.is_admin())) with check ((select private.is_admin()));
create policy "admin borra cartas" on public.cards for delete to authenticated using ((select private.is_admin()));
create policy "admin ve invitaciones"   on public.invites for select to authenticated using ((select private.is_admin()));
create policy "admin crea invitaciones" on public.invites for insert to authenticated with check ((select private.is_admin()));
create policy "admin borra invitaciones" on public.invites for delete to authenticated using ((select private.is_admin()));
create policy "admin ve códigos"   on public.codes for select to authenticated using ((select private.is_admin()));
create policy "admin crea códigos" on public.codes for insert to authenticated with check ((select private.is_admin()));
create policy "admin borra códigos" on public.codes for delete to authenticated using ((select private.is_admin()));

-- ───────────── Fotos privadas ─────────────

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('fotos', 'fotos', false, 6291456, array['image/jpeg', 'image/webp', 'image/png']);

create policy "fotos: ver las mías" on storage.objects for select to authenticated
  using (bucket_id = 'fotos' and ((select private.is_admin()) or private.can_see_file(name)));
create policy "fotos: admin sube" on storage.objects for insert to authenticated
  with check (bucket_id = 'fotos' and (select private.is_admin()));
create policy "fotos: admin cambia" on storage.objects for update to authenticated
  using (bucket_id = 'fotos' and (select private.is_admin()));
create policy "fotos: admin borra" on storage.objects for delete to authenticated
  using (bucket_id = 'fotos' and (select private.is_admin()));

-- ───────────── Juego ─────────────

create function public.my_state() returns json
language plpgsql stable security definer set search_path = '' as $$
declare p public.profiles;
begin
  select * into p from public.profiles where id = auth.uid();
  if not found then raise exception 'NO_MEMBER'; end if;
  return json_build_object(
    'id', p.id, 'username', p.username, 'display_name', p.display_name, 'role', p.role,
    'dust', p.dust, 'bonus_packs', p.bonus_packs, 'pity', p.pity, 'packs_opened', p.packs_opened,
    'free_ready', p.last_free_day is distinct from private.today(),
    'reset_at', ((private.today() + 1)::timestamp at time zone 'Europe/Madrid'),
    'pending_withdrawals', case when p.role = 'admin' then
      (select count(*) from public.cards where status = 'withdrawn' and withdrawn_by is not null) else 0 end,
    'rarities', (select json_agg(r order by r.tier) from public.rarities r),
    'collections', (select coalesce(json_agg(x order by x.created_at desc), '[]') from (
      select k.id, k.name, k.cover_path, k.created_at,
        (select count(*) from public.cards c where c.collection_id = k.id and c.status = 'published') as cards
      from public.collections k where k.active) x));
end $$;

-- Álbum: de las que no tienes solo se sabe el número y la rareza.
-- Las secretas que te faltan ni siquiera aparecen.
create function public.my_album()
returns table (id uuid, number int, collection_id uuid, tier smallint, owned boolean,
               name text, photo_path text, thumb_path text, times int, first_at timestamptz)
language sql stable security definer set search_path = '' as $$
  select c.id, c.number, c.collection_id, c.tier, o.card_id is not null,
         case when o.card_id is not null then c.name end,
         case when o.card_id is not null then c.photo_path end,
         case when o.card_id is not null then c.thumb_path end,
         coalesce(o.times, 0), o.first_at
  from public.cards c
  join public.collections k on k.id = c.collection_id and k.active
  left join public.owned_cards o on o.card_id = c.id and o.user_id = auth.uid()
  where c.status = 'published' and private.is_member()
    and (o.card_id is not null or c.tier < 7)
  order by c.number;
$$;

create function public.open_pack(p_collection uuid) returns json
language plpgsql security definer set search_path = '' as $$
declare
  p public.profiles;
  is_free boolean;
  guaranteed boolean;
  roll numeric;
  want smallint;
  use_tier smallint;
  best smallint := 0;
  c public.cards;
  drawn uuid[] := '{}';
  isnew boolean;
  gain int;
  total int := 0;
  mission int := 0;
  out_cards jsonb := '[]';
begin
  -- "for update" bloquea la fila: dos pulsaciones a la vez no dan dos sobres
  select * into p from public.profiles where id = auth.uid() for update;
  if not found then raise exception 'NO_MEMBER'; end if;

  is_free := p.last_free_day is distinct from private.today();
  if not is_free and p.bonus_packs < 1 then raise exception 'NO_PACKS'; end if;

  if not exists (select 1 from public.cards x join public.collections k on k.id = x.collection_id
                 where k.id = p_collection and k.active and x.status = 'published') then
    raise exception 'EMPTY_COLLECTION';
  end if;

  guaranteed := p.pity >= 30;

  for i in 1..5 loop
    if i = 5 and guaranteed and best < 5 then
      want := 5;
    else
      roll := random() * (select sum(weight) from public.rarities);
      select r.tier into want from (
        select tier, sum(weight) over (order by tier) as upto from public.rarities where weight > 0) r
      where roll < r.upto order by r.tier limit 1;
      want := coalesce(want, 1);
    end if;

    -- Si aún no hay cartas de esa rareza, baja a la más cercana por debajo
    -- (y si tampoco hay, a la primera por encima).
    select x.tier into use_tier from public.cards x
      where x.collection_id = p_collection and x.status = 'published'
      group by x.tier
      order by (x.tier > want), abs(x.tier - want) limit 1;

    select * into c from public.cards x
      where x.collection_id = p_collection and x.status = 'published' and x.tier = use_tier
      order by (x.id = any (drawn)), random() limit 1;

    drawn := drawn || c.id;
    best := greatest(best, c.tier);

    insert into public.owned_cards as o (user_id, card_id) values (p.id, c.id)
      on conflict (user_id, card_id) do update set times = o.times + 1
      returning o.times = 1 into isnew;
    gain := case when isnew then 0 else (select dust_value from public.rarities where tier = c.tier) end;
    total := total + gain;

    out_cards := out_cards || jsonb_build_object('id', c.id, 'number', c.number, 'name', c.name,
      'tier', c.tier, 'photo_path', c.photo_path, 'thumb_path', c.thumb_path, 'is_new', isnew, 'dust', gain);
  end loop;

  if is_free then mission := 10; end if;  -- misión diaria: abrir el sobre de hoy

  update public.profiles set
    dust = dust + total + mission,
    bonus_packs = bonus_packs - case when is_free then 0 else 1 end,
    last_free_day = case when is_free then private.today() else last_free_day end,
    pity = case when best >= 5 then 0 else pity + 1 end,
    packs_opened = packs_opened + 1
  where id = p.id;

  insert into public.pack_opens (user_id, collection_id, free, cards) values (p.id, p_collection, is_free, drawn);

  return json_build_object(
    'cards', (select jsonb_agg(e order by (e ->> 'tier')::int) from jsonb_array_elements(out_cards) e),
    'dust', total, 'mission', mission, 'free', is_free);
end $$;

create function public.craft_card(p_card uuid) returns json
language plpgsql security definer set search_path = '' as $$
declare p public.profiles; c public.cards; cost int;
begin
  select * into p from public.profiles where id = auth.uid() for update;
  if not found then raise exception 'NO_MEMBER'; end if;
  select x.* into c from public.cards x join public.collections k on k.id = x.collection_id
    where x.id = p_card and x.status = 'published' and k.active;
  if not found then raise exception 'NO_CARD'; end if;
  if exists (select 1 from public.owned_cards where user_id = p.id and card_id = c.id) then
    raise exception 'ALREADY_OWNED'; end if;
  select craft_cost into cost from public.rarities where tier = c.tier;
  if cost is null then raise exception 'NOT_CRAFTABLE'; end if;
  if p.dust < cost then raise exception 'NO_DUST'; end if;
  update public.profiles set dust = dust - cost where id = p.id;
  insert into public.owned_cards (user_id, card_id) values (p.id, c.id);
  return json_build_object('id', c.id, 'number', c.number, 'name', c.name, 'tier', c.tier,
    'photo_path', c.photo_path, 'thumb_path', c.thumb_path, 'is_new', true, 'dust', 0);
end $$;

create function public.redeem_code(p_code text) returns json
language plpgsql security definer set search_path = '' as $$
declare k public.codes; uid uuid := auth.uid();
begin
  if not private.is_member() then raise exception 'NO_MEMBER'; end if;
  select * into k from public.codes where code = upper(trim(p_code)) and expires_at > now();
  if not found then raise exception 'BAD_CODE'; end if;
  insert into public.code_uses (code, user_id) values (k.code, uid) on conflict do nothing;
  if not found then raise exception 'CODE_USED'; end if;
  update public.profiles set dust = dust + k.dust, bonus_packs = bonus_packs + k.packs where id = uid;
  return json_build_object('packs', k.packs, 'dust', k.dust);
end $$;

-- Cualquiera que vea una foto puede quitarla al momento; el admin decide después.
create function public.withdraw_card(p_card uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not private.can_see_card(p_card) then raise exception 'NO_CARD'; end if;
  update public.cards set status = 'withdrawn', withdrawn_by = auth.uid() where id = p_card;
end $$;

create function public.admin_members()
returns table (id uuid, username text, display_name text, role text, dust int, bonus_packs int,
               packs_opened int, cards bigint, last_free_day date)
language plpgsql stable security definer set search_path = '' as $$
begin
  if not private.is_admin() then raise exception 'NO_ADMIN'; end if;
  return query select p.id, p.username, p.display_name, p.role, p.dust, p.bonus_packs, p.packs_opened,
    (select count(*) from public.owned_cards o where o.user_id = p.id), p.last_free_day
    from public.profiles p order by p.created_at;
end $$;

create function public.admin_give_packs(p_user uuid, p_packs int) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not private.is_admin() then raise exception 'NO_ADMIN'; end if;
  if p_packs not between 1 and 20 then raise exception 'BAD_AMOUNT'; end if;
  update public.profiles set bonus_packs = bonus_packs + p_packs where id = p_user;
end $$;

-- ───────────── Registro (solo lo llama la Edge Function) ─────────────

create function public.claim_invite(p_token text) returns text
language sql security definer set search_path = '' as $$
  update public.invites set uses = uses + 1
  where token = p_token and uses < max_uses and expires_at > now()
  returning role;
$$;

create function public.release_invite(p_token text) returns void
language sql security definer set search_path = '' as $$
  update public.invites set uses = greatest(uses - 1, 0) where token = p_token;
$$;

revoke all on all functions in schema public from public, anon, authenticated;
grant execute on function public.my_state(), public.my_album(), public.open_pack(uuid),
  public.craft_card(uuid), public.redeem_code(text), public.withdraw_card(uuid),
  public.admin_members(), public.admin_give_packs(uuid, int) to authenticated;
grant execute on function public.claim_invite(text), public.release_invite(text) to service_role;

insert into public.collections (name) values ('Primera edición');
