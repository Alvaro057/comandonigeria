-- La carta de recuerdo del regalo sorpresa: la tiene quien llega al final, y nadie más la ve
alter table public.settings add column surprise_card uuid references public.cards (id) on delete set null;
create function private.surprise_collection() returns uuid language sql stable security definer set search_path to '' as $$ select c.collection_id from public.settings s join public.cards c on c.id = s.surprise_card; $$;
create function public.claim_surprise() returns json language plpgsql security definer set search_path to '' as $$
declare uid uuid; s public.settings; cid uuid; col uuid; got boolean;
begin
  select id into uid from public.profiles where id = auth.uid() for update; if not found then raise exception 'NO_MEMBER'; end if;
  select * into s from public.settings; if s.surprise_photo is null or s.surprise_until is null or s.surprise_until + interval '1 hour' < now() then raise exception 'ALERT_GONE'; end if;
  cid := s.surprise_card;
  if cid is null then
    perform pg_advisory_xact_lock(hashtext('surprise')); select surprise_card into cid from public.settings;
    if cid is null then
      insert into public.collections (name, wheel, announced) values ('Inocentes 2026', true, true) returning id into col;
      insert into public.cards (collection_id, tier, effect, name, photo_path, thumb_path, status, published_at) values (col, 3, 'holo', 'El admin', s.surprise_photo, s.surprise_photo, 'published', now() - interval '2 days') returning id into cid;
      update public.settings set surprise_card = cid where true;
    end if;
  end if;
  insert into public.owned_cards (user_id, card_id) values (uid, cid) on conflict do nothing; got := found;
  return (select private.card_json(c, uid) || jsonb_build_object('is_new', got) from public.cards c where c.id = cid);
end $$;
-- Si se cambia la foto, la carta también
create function private.surprise_sync() returns trigger language plpgsql security definer set search_path to '' as $$
begin if new.surprise_card is not null and new.surprise_photo is not null and new.surprise_photo is distinct from old.surprise_photo then update public.cards set photo_path = new.surprise_photo, thumb_path = new.surprise_photo where id = new.surprise_card; end if; return new; end $$;
create trigger recuerdo after update of surprise_photo on public.settings for each row execute function private.surprise_sync();
do $$ declare p record; d text; f text; begin
  for p in select * from (values
    (1, 'public.album()', 'select private.card_json(c, auth.uid()) as j, c.tier', 'select private.card_json(c, auth.uid()) as j, c.tier, c.collection_id'),
    (2, 'public.album()', '''true'' or tier < 7 or (tier = 8 and private.bonded())', '''true'' or ((tier < 7 or (tier = 8 and private.bonded())) and collection_id is distinct from (select private.surprise_collection()))'),
    (3, 'public.my_state()', 'from public.collections k where k.active and (not k.secret or private.bonded())', 'from public.collections k where k.active and (k.id is distinct from (select private.surprise_collection()) or exists (select 1 from public.owned_cards w where w.user_id = p.id and w.card_id = (select surprise_card from public.settings))) and (not k.secret or private.bonded())')
  ) v(i, sig, a, b) order by i loop
    d := replace(pg_get_functiondef(p.sig::regprocedure), chr(13), ''); f := replace(d, p.a, p.b); if f = d then raise exception 'sin cambios: % %', p.i, p.sig; end if; execute f;
  end loop; end $$;
revoke all on function private.surprise_collection(), private.surprise_sync(), public.claim_surprise() from public, anon, authenticated; grant execute on function public.claim_surprise() to authenticated;
notify pgrst, 'reload schema';
