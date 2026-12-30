-- Carreras de noche: coches comprados con bits, marcas de huida y de carrera, y retos
create table if not exists private.co_coches (user_id uuid not null references public.profiles(id) on delete cascade, k text not null check (k ~ '^[a-z]{2,20}$'), precio integer not null, at timestamptz not null default now(), primary key (user_id, k));
create table if not exists private.co_marcas (run uuid primary key, user_id uuid not null references public.profiles(id) on delete cascade, modo text not null check (modo in ('huida', 'carrera')), valor integer not null, coche text not null, week date not null, at timestamptz not null default now());
create index if not exists co_marcas_week on private.co_marcas (modo, week, valor desc);
create table if not exists private.co_retos (user_id uuid not null references public.profiles(id) on delete cascade, reto smallint not null check (reto between 0 and 29), at timestamptz not null default now(), primary key (user_id, reto));
alter table private.co_coches enable row level security; alter table private.co_marcas enable row level security; alter table private.co_retos enable row level security;
revoke all on private.co_coches, private.co_marcas, private.co_retos from public, anon, authenticated;
-- Lo que cuesta cada coche. Los que cuestan 0 son de todos
create or replace function private.co_precio(p_k text) returns integer language sql immutable set search_path to '' as $f$ select case p_k when 'relente' then 0 when 'umbria' then 0 when 'avispa' then 0 when 'macarra' then 150 when 'robado' then 300 end; $f$;
create or replace function public.co_inicio() returns json language sql stable security definer set search_path to '' as $f$
  select case when private.is_member() then json_build_object('bits', (select bits from public.profiles where id = auth.uid()),
    'precios', json_build_object('macarra', private.co_precio('macarra'), 'robado', private.co_precio('robado')),
    'coches', (select coalesce(json_agg(k), '[]') from private.co_coches where user_id = auth.uid()),
    'retos', (select coalesce(json_agg(reto order by reto), '[]') from private.co_retos where user_id = auth.uid()),
    'huida', (select max(valor) from private.co_marcas where user_id = auth.uid() and modo = 'huida'), 'carrera', (select min(valor) from private.co_marcas where user_id = auth.uid() and modo = 'carrera'),
    'semana', (select coalesce(json_agg(json_build_object('who', p.display_name, 'me', p.id = auth.uid(), 'v', x.valor, 'c', x.coche) order by x.valor desc), '[]') from (select distinct on (user_id) user_id, valor, coche from private.co_marcas where modo = 'huida' and week = private.week_of(private.today()) order by user_id, valor desc) x join public.profiles p on p.id = x.user_id),
    'tiempos', (select coalesce(json_agg(json_build_object('who', p.display_name, 'me', p.id = auth.uid(), 'v', x.valor, 'c', x.coche) order by x.valor), '[]') from (select distinct on (user_id) user_id, valor, coche from private.co_marcas where modo = 'carrera' order by user_id, valor) x join public.profiles p on p.id = x.user_id)) end; $f$;
create or replace function public.co_compra(p_k text) returns json language plpgsql security definer set search_path to '' as $f$
declare p public.profiles; c int := private.co_precio(p_k);
begin
  if c is null or c = 0 then raise exception 'BAD_KIND'; end if;
  select * into p from public.profiles where id = auth.uid() for update; if not found then raise exception 'NO_MEMBER'; end if;
  if exists (select 1 from private.co_coches where user_id = p.id and k = p_k) then raise exception 'HAVE_IT'; end if;
  if p.bits < c then raise exception 'NO_BITS'; end if;
  update public.profiles set bits = bits - c where id = p.id; insert into private.co_coches (user_id, k, precio) values (p.id, p_k, c);
  return json_build_object('bits', p.bits - c);
end $f$;
create or replace function public.co_empieza(p_modo text, p_coche text) returns uuid language plpgsql security definer set search_path to '' as $f$
declare i uuid; c int := private.co_precio(p_coche);
begin
  if not private.is_member() then raise exception 'NO_MEMBER'; end if;
  if p_modo is null or p_modo not in ('huida', 'carrera') or c is null or (c > 0 and not exists (select 1 from private.co_coches where user_id = auth.uid() and k = p_coche)) then raise exception 'BAD_GAME'; end if;
  insert into public.game_runs (user_id, game, day, daily, map) values (auth.uid(), 'coches', private.today(), false, p_modo || ':' || p_coche) returning id into i; return i;
end $f$;
-- p_valor: puntos en la huida, décimas de segundo en la carrera
create or replace function public.co_acaba(p_run uuid, p_valor integer, p_segs integer, p_retos integer[]) returns json language plpgsql security definer set search_path to '' as $f$
declare uid uuid := auth.uid(); r public.game_runs; m text; secs numeric; mejor int; earned int; gain int := 0; nb int := 0; nr int := 0; rec boolean; pu int;
begin
  perform 1 from public.profiles where id = uid for update; if not found then raise exception 'NO_MEMBER'; end if;
  select * into r from public.game_runs where id = p_run and user_id = uid and game = 'coches' and score is null and started_at > now() - interval '3 hours' for update; if not found then raise exception 'BAD_RUN'; end if;
  m := split_part(r.map, ':', 1); secs := extract(epoch from now() - r.started_at) + 3;
  if p_valor is null or p_segs is null or p_segs < 0 or p_segs > secs or p_valor < 0 or (m = 'huida' and p_valor > 3000 + p_segs * 3000) or (m = 'carrera' and (p_valor not between 550 and 9000 or p_valor / 10 > secs or p_segs < p_valor / 10 - 2)) or coalesce(cardinality(p_retos), 0) > 30 then raise exception 'BAD_SCORE'; end if;
  if m = 'huida' then select max(valor) into mejor from private.co_marcas where user_id = uid and modo = m; rec := p_valor > coalesce(mejor, 0);
    with n as (insert into private.co_retos (user_id, reto) select distinct uid, x from unnest(p_retos) x where x between 0 and 29 on conflict do nothing returning 1) select count(*) into nr from n;
  else select min(valor) into mejor from private.co_marcas where user_id = uid and modo = m; rec := mejor is null or p_valor < mejor; end if;
  if p_valor > 0 then insert into private.co_marcas (run, user_id, modo, valor, coche, week) values (r.id, uid, m, p_valor, split_part(r.map, ':', 2), private.week_of(private.today())); end if;
  select coalesce(sum(dust), 0) into earned from public.game_runs where user_id = uid and day = r.day;
  if p_segs >= 15 then gain := greatest(0, least(4 + least(21, p_segs / 8), 120 - earned)); end if;
  update public.game_runs set score = p_valor, dust = gain where id = r.id;
  update public.profiles set dust = dust + gain, bits = bits + nr * 3, games_played = games_played + case when p_segs >= 15 then 1 else 0 end where id = uid;
  if p_segs >= 25 then nb := private.count_play(uid); end if;
  if m = 'huida' then select count(*) + 1 into pu from (select user_id, max(valor) v from private.co_marcas where modo = m and week = private.week_of(private.today()) and user_id <> uid group by 1) x where x.v > p_valor;
  else select count(*) + 1 into pu from (select user_id, min(valor) v from private.co_marcas where modo = m and user_id <> uid group by 1) x where x.v < p_valor; end if;
  return json_build_object('dust', gain, 'bits', nb, 'premio', nr * 3, 'nuevos', nr, 'record', rec, 'puesto', pu, 'total', (select bits from public.profiles where id = uid));
end $f$;
revoke all on function private.co_precio(text) from public, anon, authenticated;
revoke all on function public.co_inicio(), public.co_compra(text), public.co_empieza(text, text), public.co_acaba(uuid, integer, integer, integer[]) from public, anon;
grant execute on function public.co_inicio(), public.co_compra(text), public.co_empieza(text, text), public.co_acaba(uuid, integer, integer, integer[]) to authenticated;
notify pgrst, 'reload schema';
