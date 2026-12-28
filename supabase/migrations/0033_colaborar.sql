-- Lo que se da por colaborar se elige en el panel: qué y cuánto por foto, colección, portada y sugerencia hecha
alter table public.settings add column help jsonb not null default '{"photo": {"k": "special", "n": 1}, "idea": {"k": "special", "n": 3}, "cover": {"k": "special", "n": 0}, "wish": {"k": "special", "n": 0}}'
  check ((help -> 'photo' ->> 'k') in ('dust', 'crowns', 'bits', 'pack', 'special', 'chest', 'relic') and (help -> 'idea' ->> 'k') in ('dust', 'crowns', 'bits', 'pack', 'special', 'chest', 'relic') and (help -> 'cover' ->> 'k') in ('dust', 'crowns', 'bits', 'pack', 'special', 'chest', 'relic') and (help -> 'wish' ->> 'k') in ('dust', 'crowns', 'bits', 'pack', 'special', 'chest', 'relic')
    and (help -> 'photo' ->> 'n')::int between 0 and 1000 and (help -> 'idea' ->> 'n')::int between 0 and 1000 and (help -> 'cover' ->> 'n')::int between 0 and 1000 and (help -> 'wish' ->> 'n')::int between 0 and 1000);
alter table public.suggestions add column reward_kind text not null default 'special';
alter table public.wishes add column thanked boolean not null default false;
update public.wishes set thanked = true where status = 'done';
create function private.gift_say(k text, n int) returns text language sql immutable set search_path to '' as $$
  select n || ' ' || case k when 'dust' then 'de polvo' when 'crowns' then case n when 1 then 'corona' else 'coronas' end when 'bits' then case n when 1 then 'bit' else 'bits' end when 'pack' then case n when 1 then 'sobre del Comando' else 'sobres del Comando' end
    when 'special' then case n when 1 then 'sobre de colección' else 'sobres de colección' end when 'chest' then case n when 1 then 'cofre' else 'cofres' end else case n when 1 then 'sobre de reliquia' else 'sobres de reliquia' end end; $$;
-- Da el premio y devuelve cuánto: 0 si no hay premio puesto, -1 si ya ha llegado al tope de hoy
create function private.thank(uid uuid, what text) returns int language plpgsql security definer set search_path to '' as $$
declare used int; h jsonb; m int; n int;
begin
  select help -> what, help_limit into h, m from public.settings; n := coalesce((h ->> 'n')::int, 0); if n = 0 then return 0; end if;
  select case when help_day = private.today() then helped else 0 end into used from public.profiles where id = uid for update;
  if not found or used >= m then return -1; end if;
  perform private.give(uid, h ->> 'k', n); update public.profiles set help_day = private.today(), helped = used + 1 where id = uid; return n;
end $$;
create function private.thanks_say(what text, n int) returns text language sql stable security definer set search_path to '' as $$
  select case when n > 0 then 'Has ganado ' || private.gift_say(help -> what ->> 'k', n) || '.' when n < 0 then 'Hoy ya has ganado todos los premios por colaborar.' else '¡Gracias por colaborar!' end from public.settings; $$;
create or replace function public.resolve_suggestion(p_id uuid, p_accept boolean) returns text language plpgsql security definer set search_path to '' as $$
declare s public.suggestions; k int;
begin
  if not private.is_admin() then raise exception 'NO_ADMIN'; end if;
  update public.suggestions set status = case when p_accept then 'accepted' else 'rejected' end, resolved_at = now()
    where id = p_id and status = 'pending' returning * into s;
  if not found then return null; end if;
  if p_accept then
    k := private.thank(s.user_id, 'photo'); update public.suggestions set reward = greatest(k, 0), reward_kind = (select help -> 'photo' ->> 'k' from public.settings) where id = s.id;
    if k > 0 or not exists (select 1 from public.suggestions x where x.idea_id = s.idea_id and x.id <> s.id and x.status = 'accepted') then
      perform private.push(array[s.user_id], 'Tu foto ya es una carta', private.thanks_say('photo', k), case when k > 0 then '#/' else '#/proponer' end); end if;
  end if;
  return s.photo_path;
end $$;
create or replace function public.resolve_idea(p_id uuid, p_accept boolean) returns uuid language plpgsql security definer set search_path to '' as $$
declare i public.ideas; k uuid;
begin
  if not private.is_admin() then raise exception 'NO_ADMIN'; end if;
  update public.ideas set status = case when p_accept then 'accepted' else 'rejected' end where id = p_id and status = 'pending' returning * into i;
  if not found then return null; end if;
  if p_accept then
    insert into public.collections (name) values (i.name) returning id into k;
    update public.suggestions set collection_id = k where idea_id = i.id; update public.ideas set collection_id = k where id = i.id;
    perform private.push(array[i.user_id], 'Tu colección se hace realidad', private.thanks_say('idea', private.thank(i.user_id, 'idea')), '#/');
  end if;
  return k;
end $$;
do $$ declare p record; d text; f text; begin
  for p in select * from (values
    (1, 'public.resolve_cover(uuid,boolean)', '''Ya se ve en '' || i.name || ''.''', '''Ya se ve en '' || i.name || ''. '' || private.thanks_say(''cover'', private.thank(i.user_id, ''cover''))'),
    (9, 'public.answer_wish(uuid,text,text)', 'if p_status = ''done'' and w.status <> ''done'' then', 'if p_status = ''done'' and w.status <> ''done'' then
    if not w.thanked then update public.wishes set thanked = true where id = w.id; k := private.thank(w.user_id, ''wish''); if k > 0 then perform private.push(array[w.user_id], ''Gracias por tu sugerencia'', private.thanks_say(''wish'', k), ''#/''); end if; end if;'),
    (2, 'public.answer_wish(uuid,text,text)', 'nullif(btrim(p_reply), '''');', 'nullif(btrim(p_reply), ''''); k int;'),
    (4, 'private.state_more(uuid)', '''theme'', s.theme,', '''theme'', s.theme, ''help'', s.help, ''help_limit'', s.help_limit,')
  ) v(i, sig, a, b) order by i loop
    d := replace(pg_get_functiondef(p.sig::regprocedure), chr(13), ''); f := replace(d, p.a, p.b); if f = d then raise exception 'sin cambios: % %', p.i, p.sig; end if; execute f;
  end loop; end $$;
revoke all on function private.gift_say(text, int), private.thank(uuid, text), private.thanks_say(text, int) from public, anon, authenticated;
notify pgrst, 'reload schema';
