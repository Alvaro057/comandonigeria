-- Más cosméticos de cartas, categoría «efecto de carta» y una rotación que no repite ni enseña lo que ya se tiene
alter index public.user_accessories_pkey rename to user_accessories_v2_pkey; alter index public.accessories_pkey rename to accessories_v2_pkey; alter index public.user_accessories_accessory_id_idx rename to user_accessories_v2_acc_idx;
alter table public.user_accessories rename to user_accessories_v2; alter table public.accessories rename to accessories_v2; alter table public.user_accessories_v2 set schema respaldo; alter table public.accessories_v2 set schema respaldo;
create table public.accessories (id uuid primary key default gen_random_uuid(), kind text not null check (char_length(kind) between 2 and 20), style text not null check (char_length(style) between 1 and 60), name text not null check (char_length(name) between 1 and 60),
  price int not null default 100 check (price between 60 and 1000), image_path text, active boolean not null default true, exclusive boolean not null default false, created_at timestamptz not null default now(), theme text);
insert into public.accessories (id, kind, style, name, price, image_path, active, exclusive, created_at, theme) select id, kind, style, name, price, image_path, active, exclusive, created_at, theme from respaldo.accessories_v2;
create table public.user_accessories (user_id uuid not null references public.profiles (id) on delete cascade, accessory_id uuid not null references public.accessories (id) on delete cascade, at timestamptz not null default now(), primary key (user_id, accessory_id));
insert into public.user_accessories select * from respaldo.user_accessories_v2;
create index on public.user_accessories (accessory_id);
alter table public.accessories enable row level security; alter table public.user_accessories enable row level security; revoke all on public.accessories, public.user_accessories from anon, authenticated; grant select, insert, update on public.accessories to authenticated;
create policy "admin ve accesorios" on public.accessories for select to authenticated using ((select private.is_admin()));
create policy "admin crea accesorios" on public.accessories for insert to authenticated with check ((select private.is_admin()));
create policy "admin cambia accesorios" on public.accessories for update to authenticated using ((select private.is_admin())) with check ((select private.is_admin()));
create function private.title_look(a public.accessories) returns text language sql immutable set search_path to '' as $$ select case when a.kind <> 'title' then null when a.theme is not null then a.theme when a.exclusive or a.price >= 180 then 't5' when a.price >= 120 then 't4' when a.price >= 100 then 't3' when a.price >= 80 then 't2' else 't1' end $$;
insert into public.accessories (kind, style, name, price, created_at) select k, s, n, p, '2026-12-01' from (values
  ('cardframe', 'obras', 'Zona de obras', 60), ('cardframe', 'rosquilla', 'Rosquilla', 60), ('cardframe', 'pixel', 'Ocho bits', 80), ('cardframe', 'lagos', 'Tela de Lagos', 80), ('cardframe', 'cine', 'Rollo de película', 100), ('cardframe', 'bambu', 'Bambú', 100), ('cardframe', 'madera', 'Tablones de barco', 120), ('cardframe', 'pintura', 'Muro pintado', 120), ('cardframe', 'hielo', 'Bloque de hielo', 140), ('cardframe', 'letrero', 'Letrero luminoso', 160), ('cardframe', 'marmol', 'Mármol y oro', 180), ('cardframe', 'escamas', 'Escamas de dragón', 200),
  ('back', 'globos', 'Globos al amanecer', 60), ('back', 'gato', 'El gato del tejado', 80), ('back', 'carretera', 'Carretera nocturna', 100), ('back', 'cerezo', 'La puerta del cerezo', 120), ('back', 'barco', 'El barco perdido', 140), ('back', 'castillo', 'Castillo en las nubes', 160), ('back', 'leon', 'Rey de la sabana', 180), ('back', 'volcan', 'La noche del volcán', 200),
  ('glow', 'halo', 'Halo dorado', 60), ('glow', 'petalos', 'Lluvia de pétalos', 80), ('glow', 'ventisca', 'Ventisca', 100), ('glow', 'humo', 'Humo de reservado', 120), ('glow', 'llamas', 'Envuelta en llamas', 160), ('glow', 'voltaje', 'Alto voltaje', 180), ('glow', 'arcoiris', 'Arcoíris líquido', 200),
  ('fx', 'confeti', 'Confeti', 80), ('fx', 'notas', 'Notas musicales', 100), ('banner', 'ladrillo', 'Pared de barrio', 60), ('banner', 'tormenta', 'Tormenta', 140)) v(k, s, n, p);
-- Lo que ha salido en el escaparate de cada persona, por rotación
create table public.shop_slots (user_id uuid not null references public.profiles (id) on delete cascade, since date not null, accessory_id uuid not null references public.accessories (id) on delete cascade, primary key (user_id, since, accessory_id));
create index on public.shop_slots (accessory_id); alter table public.shop_slots enable row level security; revoke all on public.shop_slots from anon, authenticated;
create function private.shop_since() returns date language sql stable security definer set search_path to '' as $$ select date '2026-12-28' + ((private.today() - date '2026-12-28') / acc_days) * acc_days from public.settings; $$;
-- Elige lo que hace más tiempo que no sale (primero, lo que nunca ha salido) y no se tiene. Dos marcos de carta, dos dorsos, dos títulos y dos canciones; uno de lo demás
create function private.shop_roll(uid uuid) returns void language plpgsql security definer set search_path to '' as $$
declare d date := private.shop_since();
begin
  perform 1 from public.profiles where id = uid for update; if not found or exists (select 1 from public.shop_slots where user_id = uid and since = d) then return; end if;
  insert into public.shop_slots (user_id, since, accessory_id)
  select uid, d, id from (select x.id, x.kind, row_number() over (partition by x.kind order by exists (select 1 from public.user_accessories u where u.user_id = uid and u.accessory_id = x.id), (select max(s.since) from public.shop_slots s where s.user_id = uid and s.accessory_id = x.id) nulls first, random()) as r
    from public.accessories x where x.active and not x.exclusive and (x.kind = 'song' or (x.created_at at time zone 'Europe/Madrid')::date < d) and (x.kind <> 'song' or x.style <> coalesce((select default_song::text from public.settings), ''))) q
  where r <= case when kind in ('title', 'song', 'cardframe', 'back') then 2 else 1 end;
  -- Siempre hay algo a 60
  if not exists (select 1 from public.shop_slots s join public.accessories a on a.id = s.accessory_id where s.user_id = uid and s.since = d and a.price = 60) then
    insert into public.shop_slots (user_id, since, accessory_id) select uid, d, x.id from public.accessories x where x.active and not x.exclusive and x.price = 60 and (x.kind = 'song' or (x.created_at at time zone 'Europe/Madrid')::date < d) and (x.kind <> 'song' or x.style <> coalesce((select default_song::text from public.settings), ''))
      order by exists (select 1 from public.user_accessories u where u.user_id = uid and u.accessory_id = x.id), (select max(s.since) from public.shop_slots s where s.user_id = uid and s.accessory_id = x.id) nulls first, random() limit 1;
  end if;
end $$;
create or replace function private.shop_for(uid uuid) returns table (id uuid) language sql stable security definer set search_path to '' as $$
  select s.accessory_id from public.shop_slots s join public.accessories a on a.id = s.accessory_id and a.active and not a.exclusive where s.user_id = uid and s.since = private.shop_since(); $$;
do $$ declare p record; d text; f text; begin
  for p in select * from (values
    (1, 'public.shop()', '  select * into s from public.settings;', '  select * into s from public.settings; perform private.shop_roll(p.id);'),
    (2, 'public.equip(text,uuid)', '''cardframe'', ''mat'')', '''cardframe'', ''mat'', ''glow'')'),
    (3, 'public.looks()', '- ''mat''', '- ''mat'' - ''glow'''),
    (4, 'private.duel_view(public.duels,uuid)', '''mat'', look -> ''mat'')', '''mat'', look -> ''mat'', ''glow'', look -> ''glow'')')
  ) v(i, sig, a, b) order by i loop
    d := replace(pg_get_functiondef(p.sig::regprocedure), chr(13), ''); f := replace(d, p.a, p.b); if f = d then raise exception 'sin cambios: % %', p.i, p.sig; end if; execute f;
  end loop; end $$;
revoke all on function private.title_look(public.accessories), private.shop_since(), private.shop_roll(uuid) from public, anon, authenticated;
notify pgrst, 'reload schema';
