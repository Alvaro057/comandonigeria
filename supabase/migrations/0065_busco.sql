-- Las que busco: hasta 5 cartas por persona, con aviso cuando alguien la tiene repetida
create table if not exists private.wants (user_id uuid not null references public.profiles on delete cascade, card_id uuid not null references public.cards on delete cascade, at timestamptz not null default now(), told boolean not null default false, primary key (user_id, card_id));
create index if not exists wants_card on private.wants (card_id);
alter table private.wants enable row level security; revoke all on private.wants from public, anon, authenticated;

-- ¿Hay ya una propuesta entre los dos con esa carta?
create or replace function private.asked(a uuid, b uuid, c uuid) returns boolean language sql stable security definer set search_path to '' as $$
  select exists (select 1 from public.trades t where t.status = 'pending' and ((t.from_user = a and t.to_user = b) or (t.from_user = b and t.to_user = a)) and (c = any (t.give) or c = any (t.want))) $$;

create or replace function private.wants_state(uid uuid) returns jsonb language sql stable security definer set search_path to '' as $$
  select jsonb_build_object('mine', (select coalesce(jsonb_agg(w.card_id order by w.at), '[]') from private.wants w where w.user_id = uid),
    'by', (select coalesce(jsonb_object_agg(z.card_id, z.l), '{}') from (select w.card_id, jsonb_agg(jsonb_build_object('id', p.id, 'name', p.display_name) order by w.at) l from private.wants w join public.profiles p on p.id = w.user_id
      join public.owned_cards o on o.card_id = w.card_id and o.user_id = uid where w.user_id <> uid group by 1) z),
    'in', (select count(*) from private.wants w join public.owned_cards o on o.card_id = w.card_id and o.user_id = uid and o.copies > 1 where w.user_id <> uid and not private.asked(uid, w.user_id, w.card_id)),
    'out', (select count(*) from private.wants w where w.user_id = uid and exists (select 1 from public.owned_cards o where o.card_id = w.card_id and o.user_id <> uid and o.copies > 1) and not exists (select 1 from public.trades t where t.status = 'pending' and t.from_user = uid and w.card_id = any (t.want)))) $$;

create or replace function public.want_card(p_card uuid, p_on boolean) returns jsonb language plpgsql security definer set search_path to '' as $$
declare uid uuid := auth.uid();
begin
  perform 1 from public.profiles where id = uid for update; if not found then raise exception 'NO_MEMBER'; end if;
  if not coalesce(p_on, false) then delete from private.wants where user_id = uid and card_id = p_card; return private.wants_state(uid); end if;
  if exists (select 1 from public.owned_cards where user_id = uid and card_id = p_card) then raise exception 'HAVE_CARD'; end if;
  if not exists (select 1 from public.cards c join public.collections k on k.id = c.collection_id and k.active and not k.secret and (k.starts_at is null or k.starts_at <= now()) where c.id = p_card and c.status = 'published' and c.tier < 8
     and (c.tier < 7 or exists (select 1 from public.owned_cards o where o.card_id = c.id))) then raise exception 'NO_CARD'; end if;
  if (select count(*) from private.wants where user_id = uid and card_id <> p_card) >= 5 then raise exception 'WANT_LIMIT'; end if;
  insert into private.wants (user_id, card_id) values (uid, p_card) on conflict do nothing;
  return private.wants_state(uid);
end $$;

create or replace function public.wants() returns json language sql stable security definer set search_path to '' as $$
  select json_build_object('mine', (select coalesce(json_agg(private.card_json(c, auth.uid()) || jsonb_build_object('name', case when h.l is null then null else c.name end, 'who', coalesce(h.l, '[]')) order by w.at), '[]')
      from private.wants w join public.cards c on c.id = w.card_id and c.status = 'published'
      left join lateral (select jsonb_agg(jsonb_build_object('id', p.id, 'name', p.display_name, 'n', o.copies, 'asked', private.asked(auth.uid(), p.id, c.id)) order by o.copies desc, p.display_name) l from public.owned_cards o join public.profiles p on p.id = o.user_id where o.card_id = c.id) h on true
      where w.user_id = auth.uid()),
    'others', (select coalesce(json_agg(private.card_json(c, auth.uid()) || jsonb_build_object('who', jsonb_build_object('id', p.id, 'name', p.display_name, 'asked', private.asked(auth.uid(), p.id, c.id))) order by (o.copies > 1) desc, c.tier desc, w.at), '[]')
      from private.wants w join public.cards c on c.id = w.card_id and c.status = 'published' join public.owned_cards o on o.card_id = c.id and o.user_id = auth.uid() join public.profiles p on p.id = w.user_id where w.user_id <> auth.uid()))
  where private.is_member() $$;

-- Para elegir: lo que te falta y alguien tiene repetido
create or replace function public.want_pick() returns json language sql stable security definer set search_path to '' as $$
  select coalesce(json_agg(private.card_json(c, auth.uid()) || jsonb_build_object('spare', s.n) order by c.tier desc, c.number), '[]')
  from (select o.card_id, count(*) n from public.owned_cards o where o.copies > 1 and o.user_id <> auth.uid() group by 1) s
  join public.cards c on c.id = s.card_id and c.status = 'published' and c.tier < 8 join public.collections k on k.id = c.collection_id and k.active and not k.secret
  where private.is_member() and not exists (select 1 from public.owned_cards m where m.user_id = auth.uid() and m.card_id = c.id) $$;

-- Al conseguirla sale de tu lista; y si a otro se le repite, se avisa una sola vez a quien la busca
create or replace function private.wants_watch() returns trigger language plpgsql security definer set search_path to '' as $$
declare ids uuid[];
begin
  if tg_op = 'INSERT' then delete from private.wants where user_id = new.user_id and card_id = new.card_id; end if;
  if new.copies > 1 and (tg_op = 'INSERT' or old.copies = 1) then
    with u as (update private.wants set told = true where card_id = new.card_id and user_id <> new.user_id and not told returning user_id) select array_agg(user_id) into ids from u;
    if ids is not null then perform private.push(ids, (select display_name from public.profiles where id = new.user_id) || ' tiene repetida una que buscas', 'Proponle un cambio.', '#/intercambiar'); end if;
  end if;
  return null;
end $$;
create or replace trigger wants_watch after insert or update of copies on public.owned_cards for each row execute function private.wants_watch();

do $do$ declare f text; g text; begin
  f := replace(pg_get_functiondef('private.state_more(uuid)'::regprocedure), chr(13), '');
  g := replace(f, '''gold'', p.gold_packs,', '''gold'', p.gold_packs, ''wants'', private.wants_state(p.id),'); if g = f then raise exception 'state'; end if; execute g;
end $do$;
revoke all on function private.asked(uuid, uuid, uuid), private.wants_state(uuid), private.wants_watch(), public.want_card(uuid, boolean), public.wants(), public.want_pick() from public, anon, authenticated;
grant execute on function public.want_card(uuid, boolean), public.wants(), public.want_pick() to authenticated;
notify pgrst, 'reload schema';
