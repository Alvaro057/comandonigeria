-- Pisa Alpargatas: los Desafíos. 50 trozos de canción con su norma, en cinco capítulos de diez
create table if not exists private.pd_retos (n int primary key, t text not null, diff text not null, seg int not null, dens numeric not null, reglas text[] not null, x jsonb not null, m text not null, pct int[] not null,
  song uuid references public.songs(id) on delete set null, ini int, fin int, mid int, tot int, meta int[], minimo int);
create table if not exists private.pd_est (user_id uuid not null references public.profiles(id) on delete cascade, n int not null, est int not null, at timestamptz not null default now(), primary key (user_id, n));
create table if not exists private.pd_runs (user_id uuid primary key references public.profiles(id) on delete cascade, n int not null, at timestamptz not null default clock_timestamp());
alter table private.pd_retos enable row level security; alter table private.pd_est enable row level security; alter table private.pd_runs enable row level security;
revoke all on private.pd_retos, private.pd_est, private.pd_runs from anon, authenticated;

insert into private.pd_retos (n, t, diff, seg, dens, reglas, x, m, pct) values
  (1, 'Calentando', 'e', 30, 1.1, '{}'::text[], '{}'::jsonb, 'ac', array[60, 80, 95]),
  (2, 'Una detrás de otra', 'e', 30, 1.3, '{}'::text[], '{}'::jsonb, 'combo', array[20, 40, 75]),
  (3, 'A sumar', 'e', 35, 1.4, '{}'::text[], '{}'::jsonb, 'pts', array[55, 80, 105]),
  (4, 'Buen oído', 'e', 35, 1.4, '{}'::text[], '{}'::jsonb, 'perf', array[30, 50, 70]),
  (5, 'Vidas contadas', 'e', 35, 1.4, '{}'::text[], '{"vidas":5}'::jsonb, 'vidas', array[1, 3, 5]),
  (6, 'Ahora cuenta', 'e', 40, 1.6, '{}'::text[], '{"mitad":1}'::jsonb, 'ac', array[65, 85, 97]),
  (7, 'No pises ahí', 'e', 35, 1.5, '{}'::text[], '{"trampa":5,"min":60}'::jsonb, 'trampas', array[3, 1, 0]),
  (8, 'Más pisadas', 'n', 30, 2.0, '{}'::text[], '{}'::jsonb, 'ac', array[70, 88, 97]),
  (9, 'Que no se apague', 'n', 35, 2.1, '{}'::text[], '{"barra":0.5}'::jsonb, 'ac', array[75, 90, 98]),
  (10, 'Primer examen', 'n', 40, 2.2, '{}'::text[], '{}'::jsonb, 'pts', array[75, 95, 115]),
  (11, 'Sin soltar', 'n', 35, 2.2, '{}'::text[], '{}'::jsonb, 'combo', array[32, 54, 75]),
  (12, 'Cuenta los fallos', 'n', 35, 2.2, '{}'::text[], '{}'::jsonb, 'fallos', array[9, 4, 1]),
  (13, 'Al milímetro', 'n', 35, 2.3, '{}'::text[], '{}'::jsonb, 'perf', array[50, 66, 78]),
  (14, 'Cada vez más rápido', 'n', 40, 2.2, '{}'::text[], '{"acelera":1.25}'::jsonb, 'ac', array[86, 94, 99]),
  (15, 'No la líes', 'n', 45, 2.3, '{}'::text[], '{"vidas":8}'::jsonb, 'vidas', array[1, 4, 7]),
  (16, 'Campo de minas', 'n', 40, 2.4, '{}'::text[], '{"trampa":5,"min":65}'::jsonb, 'trampas', array[3, 1, 0]),
  (17, 'A pulso', 'n', 45, 2.5, '{}'::text[], '{"barra":0.62}'::jsonb, 'ac', array[90, 96, 99]),
  (18, 'La segunda mitad', 'n', 50, 2.5, '{}'::text[], '{"mitad":1}'::jsonb, 'combo', array[38, 60, 90]),
  (19, 'Pies ligeros', 'h', 30, 2.8, '{}'::text[], '{}'::jsonb, 'ac', array[89, 95, 99]),
  (20, 'Segundo examen', 'h', 40, 3.0, '{}'::text[], '{}'::jsonb, 'pts', array[92, 110, 120]),
  (21, 'Todo se mueve', 'e', 35, 1.6, array['temblor']::text[], '{}'::jsonb, 'fallos', array[7, 3, 1]),
  (22, 'Boca abajo', 'n', 35, 2.1, array['bocabajo']::text[], '{}'::jsonb, 'ac', array[85, 94, 99]),
  (23, 'Tomatada', 'n', 40, 2.2, '{}'::text[], '{"cae":["tomate"]}'::jsonb, 'ac', array[90, 96, 99]),
  (24, 'A oscuras', 'e', 35, 1.7, array['apagon']::text[], '{}'::jsonb, 'ac', array[85, 94, 98]),
  (25, 'Fantasmas', 'n', 40, 2.2, array['fantasma']::text[], '{}'::jsonb, 'combo', array[23, 44, 62]),
  (26, 'Los pies cruzados', 'e', 35, 1.6, array['reves']::text[], '{}'::jsonb, 'ac', array[74, 90, 95]),
  (27, 'Con prisa', 'n', 40, 2.4, array['prisa']::text[], '{}'::jsonb, 'pts', array[72, 105, 118]),
  (28, 'Solo perfectas', 'n', 40, 2.4, array['perfecto']::text[], '{}'::jsonb, 'pts', array[88, 108, 119]),
  (29, 'Apagón general', 'n', 40, 2.4, array['apagon']::text[], '{}'::jsonb, 'ac', array[84, 94, 98]),
  (30, 'Un susto detrás de otro', 'n', 50, 2.4, '{}'::text[], '{"cae":["tomate","temblor","apagon","fantasma","prisa","reves"]}'::jsonb, 'ac', array[86, 95, 98]),
  (31, 'Tomates en el terremoto', 'n', 40, 2.4, array['temblor']::text[], '{"cae":["tomate"]}'::jsonb, 'fallos', array[14, 5, 2]),
  (32, 'Minas a oscuras', 'n', 40, 2.4, array['apagon']::text[], '{"trampa":6,"min":65}'::jsonb, 'trampas', array[3, 1, 0]),
  (33, 'Prisa y fantasmas', 'n', 40, 2.5, array['prisa', 'fantasma']::text[], '{}'::jsonb, 'ac', array[81, 94, 97]),
  (34, 'Boca abajo y con vidas', 'n', 40, 2.3, array['bocabajo']::text[], '{"vidas":10}'::jsonb, 'vidas', array[1, 5, 8]),
  (35, 'Perfectas en el terremoto', 'n', 40, 2.5, array['temblor', 'perfecto']::text[], '{}'::jsonb, 'pts', array[76, 102, 110]),
  (36, 'Cruzados y sin aire', 'e', 45, 1.7, array['reves']::text[], '{"barra":0.6}'::jsonb, 'ac', array[80, 91, 95]),
  (37, 'Acelerón fantasma', 'n', 45, 2.5, array['fantasma']::text[], '{"acelera":1.35}'::jsonb, 'ac', array[84, 95, 98]),
  (38, 'Más pies que vidas', 'h', 40, 3.0, '{}'::text[], '{"vidas":7}'::jsonb, 'vidas', array[1, 4, 6]),
  (39, 'Al trote', 'h', 40, 3.1, array['temblor']::text[], '{"acelera":1.25}'::jsonb, 'combo', array[17, 36, 55]),
  (40, 'Doble o nada', 'h', 50, 3.2, '{}'::text[], '{"cae":["tomate","fantasma","temblor","apagon","prisa","tomate"],"mitad":1}'::jsonb, 'combo', array[28, 52, 80]),
  (41, 'Racha de oro', 'h', 45, 3.4, '{}'::text[], '{}'::jsonb, 'combo', array[28, 52, 80]),
  (42, 'Todo o nada', 'h', 45, 3.4, array['perfecto']::text[], '{}'::jsonb, 'pts', array[86, 112, 120]),
  (43, 'Minas de verdad', 'h', 45, 3.5, '{}'::text[], '{"trampa":4,"min":75}'::jsonb, 'trampas', array[4, 2, 0]),
  (44, 'Sin respirar', 'h', 50, 3.6, '{}'::text[], '{"barra":0.76}'::jsonb, 'ac', array[91, 96, 99]),
  (45, 'Terremoto fantasma', 'h', 45, 3.6, array['temblor', 'fantasma']::text[], '{}'::jsonb, 'ac', array[75, 92, 96]),
  (46, 'Pies cruzados', 'n', 45, 2.6, array['reves']::text[], '{}'::jsonb, 'combo', array[10, 20, 32]),
  (47, 'Experto', 'x', 35, 4.6, '{}'::text[], '{}'::jsonb, 'ac', array[86, 95, 98]),
  (48, 'Experto con prisa', 'x', 40, 5.2, '{}'::text[], '{"acelera":1.2}'::jsonb, 'pts', array[60, 100, 116]),
  (49, 'Seis vidas y a correr', 'h', 50, 3.8, '{}'::text[], '{"vidas":6}'::jsonb, 'vidas', array[1, 3, 5]),
  (50, 'La Alpargata de Oro', 'h', 60, 4.0, '{}'::text[], '{"cae":["tomate","temblor","fantasma","tomate","temblor","fantasma"],"vidas":14,"acelera":1.15}'::jsonb, 'vidas', array[1, 6, 11])
on conflict (n) do update set t = excluded.t, diff = excluded.diff, seg = excluded.seg, dens = excluded.dens, reglas = excluded.reglas, x = excluded.x, m = excluded.m, pct = excluded.pct, song = null;

-- Los premios: no se venden ni salen en ninguna tienda
insert into public.accessories (kind, style, name, price, active, exclusive)
select v.* from (values ('zapa', 'estreno', 'De estreno', 300, false, true), ('pista', 'metronomo', 'Metrónomo', 300, false, true), ('zapa', 'tomatazo', 'Salpicadas', 400, false, true), ('pista', 'doblenada', 'Doble o nada', 400, false, true), ('zapa', 'reina', 'La Alpargata de Oro', 900, false, true), ('fondo', 'trofeos', 'Sala de trofeos', 900, false, true), ('title', 'Pies de oro', 'Pies de oro', 1000, false, true)) v (kind, style, name, price, active, exclusive)
where not exists (select 1 from public.accessories a where a.kind = v.kind and a.style = v.style);
create or replace function private.pd_premio(c int) returns setof public.accessories language sql stable security definer set search_path to '' as $f$
  select a.* from public.accessories a where a.exclusive and case c when 1 then a.kind = 'zapa' and a.style = 'estreno' when 2 then a.kind = 'pista' and a.style = 'metronomo' when 3 then a.kind = 'zapa' and a.style = 'tomatazo' when 4 then a.kind = 'pista' and a.style = 'doblenada' when 5 then (a.kind = 'zapa' and a.style = 'reina') or (a.kind = 'fondo' and a.style = 'trofeos') when 6 then a.kind = 'title' and a.style = 'Pies de oro' else false end order by a.kind desc $f$;

-- Reparte canciones: a cada desafío, el trozo cuyo ritmo se acerque más al que pide, sin repetir mucho. Las de los pases no entran.
-- Si alguna vez se quita una canción, el desafío se queda sin ella y aquí se le busca otra
create or replace function private.pd_monta() returns void language plpgsql security definer set search_path to '' as $f$
declare r private.pd_retos; w record; md int; k int; mt int[]; begin
  if not exists (select 1 from private.pd_retos p left join public.songs s on s.id = p.song and s.active where s.id is null) then return; end if;
  perform pg_advisory_xact_lock(1280128);
  for r in select p.* from private.pd_retos p left join public.songs s on s.id = p.song and s.active where s.id is null order by p.n loop
    select z.* into w from (
      select s.id, i.a, q.n0, q.n1, q.c, q.c / nullif((q.n1 - q.n0) / 1000.0, 0) nps, (select count(*) from private.pd_retos o where o.song = s.id) usos, exists (select 1 from private.pd_retos o where o.song = s.id and abs(o.n - r.n) <= 4) cerca, exists (select 1 from private.pd_retos o where o.song = s.id and o.ini < q.n1 and o.fin > q.n0) pisa
      from public.songs s, lateral (select g.a from unnest(array[greatest(0, coalesce(s.chorus, s.secs * 0.35) - 5), s.secs * 0.1, s.secs * 0.55]) with ordinality g(a, o)) i0(a0), lateral (select greatest(0, least(i0.a0, s.secs - r.seg - 1)) a) i,
        lateral (select min((e ->> 0)::numeric) n0, max((e ->> 0)::numeric) n1, count(*) c from jsonb_array_elements(coalesce(s.charts -> r.diff, '[]'::jsonb)) e where (e ->> 0)::numeric between i.a * 1000 + 500 and (i.a + r.seg) * 1000) q
      where s.active and (s.free or s.unlock <> 'prize') and q.c >= 12) z
    order by abs(z.nps - r.dens) + z.usos * 0.5 + case when z.cerca then 3 else 0 end + case when z.pisa then 1 else 0 end, md5(z.id::text || r.n) limit 1;
    if w.id is null then continue; end if;
    md := case when r.x ? 'mitad' then round((w.n0 + w.n1) / 2)::int end;
    select count(*) into k from public.songs s, jsonb_array_elements(s.charts -> r.diff) e where s.id = w.id and (e ->> 0)::numeric between coalesce(md, w.n0) and w.n1;
    -- Las metas, en notas o puntos redondos
    mt := case when r.m in ('ac', 'perf', 'combo') then array(select greatest(3, round(k * p / 100.0))::int from unnest(r.pct) with ordinality u(p, o) order by o) when r.m = 'pts' then array(select (round(k * p / 100.0) * 100)::int from unnest(r.pct) with ordinality u(p, o) order by o) else r.pct end;
    update private.pd_retos set song = w.id, ini = floor(w.n0), fin = ceil(w.n1), mid = md, tot = k, meta = mt, minimo = case when r.x ? 'min' then ceil(k * (r.x ->> 'min')::numeric / 100) end where n = r.n;
  end loop;
end $f$;
-- Un capítulo se abre con siete desafíos hechos del anterior
create or replace function private.pd_abierto(uid uuid, c int) returns boolean language sql stable security definer set search_path to '' as $f$
  select c = 1 or (select count(*) >= 7 from private.pd_est where user_id = uid and (n - 1) / 10 + 1 = c - 1) $f$;
create or replace function private.pd_ficha(r private.pd_retos, uid uuid) returns jsonb language sql stable security definer set search_path to '' as $f$
  select jsonb_build_object('n', r.n, 't', r.t, 'd', r.diff, 'reglas', r.reglas, 'x', r.x, 'm', r.m, 'meta', r.meta, 'min', r.minimo, 'tot', r.tot, 'ini', r.ini, 'fin', r.fin, 'mid', r.mid, 'song', s.name, 'cover', s.cover_path, 'est', coalesce((select est from private.pd_est where user_id = uid and n = r.n), 0)) from public.songs s where s.id = r.song $f$;
create or replace function public.pd_estado() returns jsonb language plpgsql security definer set search_path to '' as $f$
declare uid uuid := auth.uid(); begin
  if not private.is_member() then raise exception 'NO_MEMBER'; end if; perform private.pd_monta();
  return jsonb_build_object('l', (select coalesce(jsonb_agg(private.pd_ficha(r, uid) order by r.n), '[]') from private.pd_retos r where r.song is not null),
    'caps', (select jsonb_agg(jsonb_build_object('c', c, 'abierto', private.pd_abierto(uid, c), 'premio', (select coalesce(jsonb_agg(jsonb_build_object('id', a.id, 'kind', a.kind, 's', a.style, 'name', a.name, 'mine', exists (select 1 from public.user_accessories u where u.user_id = uid and u.accessory_id = a.id))), '[]') from private.pd_premio(c) a)) order by c) from generate_series(1, 6) c),
    'top', (select coalesce(jsonb_agg(jsonb_build_object('who', p.display_name, 'me', p.id = uid, 'est', z.e, 'n', z.k) order by z.e desc, z.a), '[]') from (select user_id, sum(est) e, count(*) k, max(at) a from private.pd_est group by 1) z join public.profiles p on p.id = z.user_id));
end $f$;
create or replace function public.pd_empieza(p_n int) returns jsonb language plpgsql security definer set search_path to '' as $f$
declare uid uuid := auth.uid(); r private.pd_retos; begin
  if not private.is_member() then raise exception 'NO_MEMBER'; end if; select * into r from private.pd_retos where n = p_n; if not found or r.song is null then raise exception 'NO_SONG'; end if;
  if not private.pd_abierto(uid, (p_n - 1) / 10 + 1) then raise exception 'BAD_RUN'; end if;
  insert into private.pd_runs (user_id, n) values (uid, p_n) on conflict (user_id) do update set n = excluded.n, at = clock_timestamp();
  return private.pd_ficha(r, uid) || (select jsonb_build_object('audio', s.audio_path, 'secs', s.secs, 'bpm', s.bpm, 'skin', s.skin, 'notes', (select jsonb_agg(e order by (e ->> 0)::numeric) from jsonb_array_elements(s.charts -> r.diff) e where (e ->> 0)::numeric between r.ini and r.fin)) from public.songs s where s.id = r.song);
end $f$;
-- p_r: p, g, o (pisadas), m (sin pisar), a (al aire), tr (trampas), combo, score, vidas
create or replace function public.pd_acaba(p_n int, p_r jsonb) returns jsonb language plpgsql security definer set search_path to '' as $f$
declare uid uuid := auth.uid(); q private.pd_runs; r private.pd_retos; h int; ms int; ai int; tr int; pf int; cb int; sc int; v int; e int := 0; a int; c int := (p_n - 1) / 10 + 1; dur numeric; nuevo jsonb := '[]'; b int := 0; k int; begin
  if not private.is_member() then raise exception 'NO_MEMBER'; end if; perform 1 from public.profiles where id = uid for update;
  select * into q from private.pd_runs where user_id = uid and n = p_n for update; select * into r from private.pd_retos where n = p_n; if q.n is null or r.song is null or q.at < now() - interval '1 hour' then raise exception 'BAD_RUN'; end if;
  pf := coalesce((p_r ->> 'p')::int, 0); h := pf + coalesce((p_r ->> 'g')::int, 0) + coalesce((p_r ->> 'o')::int, 0); ms := coalesce((p_r ->> 'm')::int, 0); ai := coalesce((p_r ->> 'a')::int, 0); tr := coalesce((p_r ->> 'tr')::int, 0); cb := coalesce((p_r ->> 'combo')::int, 0); sc := coalesce((p_r ->> 'score')::int, 0);
  dur := (r.fin - r.ini) / 1000.0 * 2 / (coalesce((r.x ->> 'acelera')::numeric, 1) + 1);
  if least(pf, h, ms, ai, tr, cb, sc, h - pf) < 0 or h + ms <> r.tot or cb > h or sc > h * 200 or extract(epoch from clock_timestamp() - q.at) < dur * 0.95 then raise exception 'BAD_SCORE'; end if;
  delete from private.pd_runs where user_id = uid;
  v := case r.m when 'ac' then h when 'perf' then pf when 'combo' then cb when 'pts' then sc when 'fallos' then ms + ai when 'trampas' then tr when 'vidas' then (r.x ->> 'vidas')::int - ms - ai - tr end;
  if r.x ? 'vidas' and ms + ai + tr >= (r.x ->> 'vidas')::int then e := 0;
  elsif r.minimo is not null and h < r.minimo then e := 0;
  else select count(*) into e from unnest(r.meta) g where case when r.m in ('fallos', 'trampas') then v <= g else v >= g end; end if;
  select est into a from private.pd_est where user_id = uid and n = p_n; a := coalesce(a, 0);
  if e > a then
    insert into private.pd_est (user_id, n, est) values (uid, p_n, e) on conflict (user_id, n) do update set est = excluded.est, at = now(); b := 3 * (e - a); perform private.give(uid, 'bits', b);
    select count(*) into k from private.pd_est where user_id = uid and (n - 1) / 10 + 1 = c;
    if k = 10 then with g as (insert into public.user_accessories (user_id, accessory_id) select uid, id from private.pd_premio(c) on conflict do nothing returning accessory_id) select coalesce(jsonb_agg(jsonb_build_object('id', x.id, 'kind', x.kind, 's', x.style, 'name', x.name)), '[]') into nuevo from g join public.accessories x on x.id = g.accessory_id; end if;
    if (select sum(est) from private.pd_est where user_id = uid) >= 150 then with g as (insert into public.user_accessories (user_id, accessory_id) select uid, id from private.pd_premio(6) on conflict do nothing returning accessory_id) select nuevo || coalesce(jsonb_agg(jsonb_build_object('id', x.id, 'kind', x.kind, 's', x.style, 'name', x.name)), '[]') into nuevo from g join public.accessories x on x.id = g.accessory_id; end if;
  end if;
  return public.pd_estado() || jsonb_build_object('est', e, 'antes', a, 'bits', b, 'val', v, 'nuevo', nuevo);
end $f$;
-- La canción de un desafío se puede bajar solo mientras lo juegas
do $m$ declare d text; n text; begin
  d := pg_get_functiondef('private.can_hear(text)'::regprocedure);
  if position('pd_runs' in d) = 0 then
    n := replace(d, 'select private.is_admin() or (', 'select private.is_admin() or (private.is_member() and exists (select 1 from private.pd_runs u join private.pd_retos k on k.n = u.n join public.songs s on s.id = k.song where u.user_id = (select auth.uid()) and u.at > now() - interval ''1 hour'' and s.audio_path = p)) or (');
    if n = d then raise exception 'can_hear'; end if; execute n;
  end if;
end $m$;
do $m$ declare f text; begin
  foreach f in array array['pd_estado()', 'pd_empieza(int)', 'pd_acaba(int, jsonb)'] loop execute format('revoke all on function public.%s from public, anon', f); execute format('grant execute on function public.%s to authenticated', f); end loop;
end $m$;
select private.pd_monta();
notify pgrst, 'reload schema';
