-- Fútbol Chapa: juego aparte con sus partidos, sus salas (mapa «co:chapa:formato:nivel») y las cartas que cada uno pone en sus chapas
create table private.ch_equipos (user_id uuid primary key references public.profiles(id) on delete cascade, cartas uuid[] not null default '{}', at timestamptz not null default now());
create table private.ch_partidos (run uuid primary key references public.game_runs(id) on delete cascade, user_id uuid not null references public.profiles(id) on delete cascade, nivel int, fav int not null, con int not null, goles int not null, gana boolean not null, week date not null, dia date not null, team uuid, at timestamptz not null default now());
create index on private.ch_partidos (week, user_id); alter table private.ch_equipos enable row level security; alter table private.ch_partidos enable row level security;

create or replace function public.ch_inicio() returns json language sql stable security definer set search_path to '' as $$
  select case when private.is_member() then json_build_object('bits', (select bits from public.profiles where id = auth.uid()), 'nombre', (select display_name from public.profiles where id = auth.uid()),
    'cartas', (select coalesce(json_agg(c order by o), '[]') from private.ch_equipos e, unnest(e.cartas) with ordinality x(c, o) where e.user_id = auth.uid() and exists (select 1 from public.owned_cards w where w.user_id = auth.uid() and w.card_id = c)),
    'tema', (select c.theme from private.current_pass() c), 'cosas', (select coalesce(json_agg(json_build_object('id', a.id, 'k', a.kind, 's', a.style)), '[]') from public.user_accessories u join public.accessories a on a.id = u.accessory_id where u.user_id = auth.uid() and a.kind in ('cbalon', 'cgol')),
    'puesto', (select coalesce(json_object_agg(e.key, e.value ->> 's'), '{}') from public.profiles pr, jsonb_each(pr.look) e where pr.id = auth.uid() and e.key in ('cbalon', 'cgol')),
    'semana', (select coalesce(json_agg(json_build_object('who', p.display_name, 'me', p.id = auth.uid(), 'g', x.g, 't', x.t) order by x.g desc, x.t desc), '[]') from (select user_id, count(*) filter (where gana) g, sum(goles) t from private.ch_partidos where week = private.week_of(private.today()) group by 1) x join public.profiles p on p.id = x.user_id),
    'salas', (select coalesce(json_agg(json_build_object('id', r.id, 'map', r.map, 'who', p.display_name, 'n', (select count(*) from private.zt_in i where i.room = r.id and i.state = 'in' and i.at > now() - interval '25 seconds')) order by r.created_at desc), '[]') from private.zt_rooms r join public.profiles p on p.id = r.host join private.zt_in h on h.room = r.id and h.user_id = r.host and h.state = 'in' and h.at > now() - interval '25 seconds' where r.map like 'co:chapa:%' and r.status = 'open' and r.host <> auth.uid())) end $$;

-- Las cartas de las chapas: hasta cinco, tuyas y sin repetir. La primera es el portero
create or replace function public.ch_pon(p_cartas uuid[]) returns void language plpgsql security definer set search_path to '' as $function$
declare uid uuid := auth.uid(); begin
  if not private.is_member() then raise exception 'NO_MEMBER'; end if;
  if p_cartas is null or cardinality(p_cartas) > 5 or cardinality(p_cartas) <> (select count(distinct w.card_id) from public.owned_cards w where w.user_id = uid and w.card_id = any (p_cartas)) then raise exception 'NO_CARD'; end if;
  insert into private.ch_equipos (user_id, cartas) values (uid, p_cartas) on conflict (user_id) do update set cartas = excluded.cartas, at = now();
end $function$;
create or replace function public.ch_empieza(p_nivel int) returns uuid language plpgsql security definer set search_path to '' as $function$
declare i uuid; begin
  if not private.is_member() then raise exception 'NO_MEMBER'; end if; if p_nivel is null or p_nivel not between 0 and 2 then raise exception 'BAD_GAME'; end if;
  insert into public.game_runs (user_id, game, day, daily, map) values (auth.uid(), 'chapas', private.today(), false, 'bot:' || p_nivel) returning id into i; return i;
end $function$;
create or replace function public.ch_acaba(p_run uuid, p_fav int, p_con int, p_goles int, p_segs int) returns json language plpgsql security definer set search_path to '' as $function$
declare uid uuid := auth.uid(); r public.game_runs; secs numeric; g boolean; e boolean; nv int; bot boolean; earned int; gain int := 0; nb int; pu int;
begin
  perform 1 from public.profiles where id = uid for update; if not found then raise exception 'NO_MEMBER'; end if;
  select * into r from public.game_runs where id = p_run and user_id = uid and game = 'chapas' and score is null and started_at > now() - interval '3 hours' for update; if not found then raise exception 'BAD_RUN'; end if;
  secs := extract(epoch from now() - r.started_at) + 3;
  if p_fav is null or p_con is null or p_goles is null or p_segs is null or p_fav not between 0 and 3 or p_con not between 0 and 3 or (p_fav = 3 and p_con = 3) or p_goles not between 0 and p_fav or p_segs < 0 or p_segs > secs or p_segs < (p_fav + p_con) * 2 then raise exception 'BAD_SCORE'; end if;
  bot := r.map like 'bot:%' or r.map like 'chapa:3:%'; nv := case when bot then right(r.map, 1)::int end; g := p_fav > p_con; e := p_fav = p_con;
  insert into private.ch_partidos (run, user_id, nivel, fav, con, goles, gana, week, dia, team) values (r.id, uid, nv, p_fav, p_con, p_goles, g, private.week_of(private.today()), private.today(), r.team);
  select coalesce(sum(dust), 0) into earned from public.game_runs where user_id = uid and day = r.day;
  if p_segs >= 15 then gain := greatest(0, least(4 + least(21, p_segs / 8), 120 - earned)); end if;
  update public.game_runs set score = p_goles, dust = gain where id = r.id; update public.profiles set dust = dust + gain, games_played = games_played + 1 where id = uid;
  -- Más cuanto más difícil el rival, y un bit por gol tuyo. Nunca más de 10 por minuto
  nb := private.count_play(uid, least(ceil(p_segs / 6.0)::int, case when g then case when bot then (array[4, 8, 14])[nv + 1] else 14 end when e then case when bot then (array[2, 4, 7])[nv + 1] else 7 end else case when bot then (array[1, 2, 4])[nv + 1] else 5 end end + p_goles));
  select x.pos into pu from (select user_id, rank() over (order by count(*) filter (where gana) desc, sum(goles) desc) pos from private.ch_partidos where week = private.week_of(private.today()) group by 1) x where x.user_id = uid;
  return json_build_object('dust', gain, 'bits', nb, 'gana', g, 'puesto', pu);
end $function$;
revoke all on function public.ch_inicio(), public.ch_pon(uuid[]), public.ch_empieza(int), public.ch_acaba(uuid, int, int, int, int) from public, anon; grant execute on function public.ch_inicio(), public.ch_pon(uuid[]), public.ch_empieza(int), public.ch_acaba(uuid, int, int, int, int) to authenticated;

-- Salas, avisos y fotos: lo de Carreras de noche, con su hueco para las chapas
do $p$
declare x record; d text; begin
  for x in select * from (values
    ('private.zt_abre(uuid,text,boolean)', 'if p_map = ''co:huida'' or', 'if p_map = ''co:huida'' or p_map ~ ''^co:chapa:[123]:[012]$'' or'),
    ('public.zt_partida(uuid)', 'case when r.map like ''co:%'' then ''coches''', 'case when r.map like ''co:chapa:%'' then ''chapas'' when r.map like ''co:%'' then ''coches'''),
    ('public.zt_invitar(uuid,uuid)', '|| '' te invita a '' || case when', '|| '' te invita a '' || case when exists (select 1 from private.zt_rooms where id = p_room and map like ''co:chapa:%'') then ''Fútbol Chapa'' when'),
    ('public.zt_invitar(uuid,uuid)', 'Entra desde aquí.'', case when', 'Entra desde aquí.'', case when exists (select 1 from private.zt_rooms where id = p_room and map like ''co:chapa:%'') then ''#/chapas'' when'),
    ('public.co_inicio()', 'where r.map like ''co:%'' and r.status', 'where r.map like ''co:%'' and r.map not like ''co:chapa:%'' and r.status'),
    ('private.can_see_file(text)', 'or exists (select 1 from public.events e where e.collection_id = c.collection_id', 'or (c.tier < 7 and exists (select 1 from private.ch_equipos q where c.id = any (q.cartas))) or exists (select 1 from public.events e where e.collection_id = c.collection_id')) v(f, a, b) loop
    d := pg_get_functiondef(x.f::regprocedure); if length(d) - length(replace(d, x.a, '')) <> length(x.a) then raise exception 'No cuadra: % %', x.f, x.a; end if; execute replace(d, x.a, x.b);
  end loop;
end $p$;
notify pgrst, 'reload schema';
