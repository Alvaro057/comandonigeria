-- Cumpleaños: cada uno pone el suyo una vez (solo día y mes). Ese día hay regalo automático y la app se viste de fiesta para todos
create table if not exists private.birthdays (user_id uuid primary key references public.profiles (id) on delete cascade, md int not null, set_at timestamptz not null default now(), given int, seen int);
revoke all on private.birthdays from public, anon, authenticated;
alter table public.feed drop constraint if exists feed_kind_check;
alter table public.feed add constraint feed_kind_check check (kind in ('open', 'craft', 'trade', 'complete', 'streak', 'join', 'game', 'level', 'bday'));

-- Quién cumple hoy. Los del 29 de febrero, el 28 si el año no es bisiesto
create or replace function private.bday_today() returns setof uuid language sql stable security definer set search_path to '' as $$
  select b.user_id from private.birthdays b, (select private.today() as d) t
  where b.md = to_char(t.d, 'MMDD')::int or (b.md = 229 and to_char(t.d, 'MMDD') = '0228' and to_char(t.d + 1, 'MMDD') = '0301') $$;
-- El regalo, una vez al año
create or replace function private.give_birthdays() returns void language plpgsql security definer set search_path to '' as $$
declare u uuid; y int := extract(year from private.today())::int;
begin
  for u in update private.birthdays set given = y where user_id in (select private.bday_today()) and given is distinct from y returning user_id loop
    perform private.give(u, 'special', 3); perform private.give(u, 'relic', 1); perform private.give(u, 'crowns', 200);
    insert into public.feed (user_id, kind) values (u, 'bday');
    perform private.push(array[u], '¡Feliz cumpleaños!', 'Tienes un regalo del Comando esperándote.', '#/');
  end loop;
end $$;
create or replace function private.bday_ok(p int) returns int language plpgsql immutable set search_path to '' as $$
begin perform make_date(2000, p / 100, p % 100); return p; exception when others then raise exception 'BAD_DATE'; end $$;
create or replace function public.set_birthday(p_md int) returns void language plpgsql security definer set search_path to '' as $$
begin
  if not private.is_member() then raise exception 'NO_MEMBER'; end if;
  insert into private.birthdays (user_id, md) values (auth.uid(), private.bday_ok(p_md)) on conflict (user_id) do nothing; if not found then raise exception 'BDAY_SET'; end if;
  perform private.give_birthdays();
end $$;
create or replace function public.bday_seen() returns void language sql security definer set search_path to '' as $$
  update private.birthdays set seen = extract(year from private.today())::int where user_id = auth.uid() $$;
create or replace function public.admin_birthdays() returns json language plpgsql stable security definer set search_path to '' as $$
begin
  if not private.is_admin() then raise exception 'NO_ADMIN'; end if;
  return (select coalesce(json_object_agg(user_id, md), '{}') from private.birthdays);
end $$;
create or replace function public.admin_set_birthday(p_user uuid, p_md int) returns void language plpgsql security definer set search_path to '' as $$
begin
  if not private.is_admin() then raise exception 'NO_ADMIN'; end if;
  insert into private.birthdays (user_id, md) values (p_user, private.bday_ok(p_md)) on conflict (user_id) do update set md = excluded.md;
  perform private.give_birthdays();
end $$;
-- La temática de hoy: si alguien cumple, su día va por delante
create or replace function private.theme_today(t jsonb) returns jsonb language sql stable security definer set search_path to '' as $$
  select case when n.l is null then t else jsonb_set(coalesce(t, '{}'), '{days}', jsonb_build_array(jsonb_build_object('name', '¡Feliz cumple, ' || n.l || '!', 'from', private.today(), 'to', private.today(), 'style', 'cumple', 'hue', 315)) || coalesce(t -> 'days', '[]')) end
  from (select string_agg(p.display_name, ' y ' order by p.display_name) as l from public.profiles p where p.id in (select private.bday_today())) n $$;
do $do$ declare f text; g text; r text; begin
  f := replace(pg_get_functiondef('private.state_more(uuid)'::regprocedure), chr(13), '');
  g := replace(f, '''theme'', s.theme,', '''theme'', private.theme_today(s.theme), ''birthday'', (select b.md from private.birthdays b where b.user_id = p.id), ''bday_new'', exists (select 1 from private.birthdays b where b.user_id = p.id and b.given = extract(year from private.today())::int and b.seen is distinct from b.given), ''bdays'', (select coalesce(jsonb_agg(o.display_name order by o.display_name), ''[]'') from public.profiles o where o.id <> p.id and o.id in (select private.bday_today())),');
  if g = f then raise exception 'state_more'; end if; execute g;
  foreach r in array array['private.bday_today()', 'private.give_birthdays()', 'private.bday_ok(int)', 'private.theme_today(jsonb)', 'public.set_birthday(int)', 'public.bday_seen()', 'public.admin_birthdays()', 'public.admin_set_birthday(uuid, int)'] loop
    execute 'revoke all on function ' || r || ' from public, anon, authenticated'; if r like 'public.%' then execute 'grant execute on function ' || r || ' to authenticated'; end if;
  end loop;
  if to_regnamespace('cron') is not null then execute $c$select cron.schedule('comando-cumples', '3 * * * *', 'select private.give_birthdays()')$c$; end if;
end $do$;
notify pgrst, 'reload schema';
