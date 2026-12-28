-- Imágenes en avisos y novedades. «Nuevo» con un solo significado
alter table public.news add column images text[] not null default '{}' check (cardinality(images) <= 4); alter table public.alerts add column images text[] not null default '{}' check (cardinality(images) <= 4);
create function private.ok_images(p text[]) returns boolean language sql immutable set search_path to '' as $$ select cardinality(p) <= 4 and not exists (select 1 from unnest(p) x where x is null or x !~ '^avisos/[0-9a-f-]{36}$'); $$;
create function public.post_news(p_title text, p_body text, p_push boolean, p_images text[]) returns void language plpgsql security definer set search_path to '' as $$
begin
  if not private.is_admin() then raise exception 'NO_ADMIN'; end if;
  if not private.ok_images(p_images) then raise exception 'BAD_ALERT'; end if;
  insert into public.news (title, body, images) values (trim(p_title), trim(p_body), p_images);
  if p_push then perform private.push(array(select id from public.profiles where id <> auth.uid()), trim(p_title), left(trim(p_body), 120), '#/novedades'); end if;
end $$;
create function public.see_all_cards() returns void language sql security definer set search_path to '' as $$ update public.owned_cards set opened = true where user_id = auth.uid() and not opened; $$;
do $$ declare p record; d text; f text; begin
  for p in select * from (values
    (1, 'private.fresh_cards(uuid,uuid)', 'c.published_at > now() - interval ''1 day''', 'c.published_at > greatest(now() - interval ''1 day'', (select v.at from public.seen_collections v where v.user_id = uid and v.collection_id = k))'),
    (2, 'private.state_more(uuid)', 'and c.status = ''published'' where o.user_id = p.id and not o.opened', 'and c.status = ''published'' join public.collections k on k.id = c.collection_id and k.active and (k.starts_at is null or k.starts_at <= now()) where o.user_id = p.id and not o.opened'),
    (3, 'public.get_news()', 'n.title, n.body,', 'n.title, n.body, n.images,'),
    (4, 'private.my_alerts(uuid)', '''body'', a.body,', '''body'', a.body, ''images'', a.images,'),
    (5, 'public.send_alert(jsonb)', 'who uuid[]; r uuid;', 'who uuid[]; r uuid; im text[] := array(select jsonb_array_elements_text(coalesce(p_data -> ''images'', ''[]'')));'),
    (6, 'public.send_alert(jsonb)', 'or cardinality(who) = 0', 'or cardinality(who) = 0 or not private.ok_images(im)'),
    (7, 'public.send_alert(jsonb)', '(kind, title, body, options, answer, coin, amount, max_winners, to_users, ends_at) values (k, t, b,', '(kind, title, body, images, options, answer, coin, amount, max_winners, to_users, ends_at) values (k, t, b, im,'),
    (8, 'private.can_see_file(text)', 'exists (select 1 from public.profiles p where p.avatar = path)', 'exists (select 1 from public.profiles p where p.avatar = path)
    or exists (select 1 from public.news n where path = any (n.images) and not n.hidden) or exists (select 1 from public.alerts a where path = any (a.images) and not a.gone and (a.to_users is null or (select auth.uid()) = any (a.to_users)))')
  ) v(i, sig, a, b) order by i loop
    d := replace(pg_get_functiondef(p.sig::regprocedure), chr(13), ''); f := replace(d, p.a, p.b); if f = d then raise exception 'sin cambios: % %', p.i, p.sig; end if; execute f;
  end loop; end $$;
revoke all on function private.ok_images(text[]), public.post_news(text, text, boolean, text[]), public.see_all_cards() from public, anon, authenticated;
grant execute on function public.post_news(text, text, boolean, text[]), public.see_all_cards() to authenticated;
notify pgrst, 'reload schema';
