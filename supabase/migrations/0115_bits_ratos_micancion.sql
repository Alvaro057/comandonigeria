-- 1. Bits sin límite diario y según lo bien que se juega
update public.settings set bits_day = 0;
comment on column public.settings.bits_day is 'Máximo de bits al día jugando. 0 = sin límite';

-- g: bits que se han ganado. bits_game es el volumen general: 5 = normal, 10 = el doble
create or replace function private.count_play(uid uuid, g int) returns integer language plpgsql security definer set search_path to '' as $function$
declare p public.profiles; s public.settings; wk date := private.week_of(private.today()); t int; goal_now int;
begin
  select * into s from public.settings; select * into p from public.profiles where id = uid for update;
  if p.play_day is distinct from private.today() then p.plays_today := 0; p.bits_today := 0; end if;
  g := greatest(0, round(coalesce(g, 5) * s.bits_game / 5.0)::int); if s.bits_day > 0 then g := greatest(0, least(g, s.bits_day - p.bits_today)); end if;
  update public.profiles set play_day = private.today(), plays_today = p.plays_today + 1, bits_today = p.bits_today + g, bits = bits + g where id = uid;
  if p.plays_today < 15 then
    perform private.pass_add(uid, 10);
    insert into public.group_weeks (week, goal) values (wk, s.group_goal) on conflict do nothing;
    select goal into goal_now from public.group_weeks where week = wk for update;
    insert into public.group_plays as x (week, user_id, plays) values (wk, uid, 1) on conflict (week, user_id) do update set plays = x.plays + 1;
    select sum(plays) into t from public.group_plays where week = wk;
    if t = goal_now then perform private.push(array(select user_id from public.group_plays where week = wk), '¡Objetivo del grupo conseguido!', 'Entre todos habéis hecho ' || t || ' partidas. El premio llega el lunes, y aún puedes subir el tuyo.', '#/misiones'); end if;
  end if;
  return g;
end $function$;
create or replace function private.count_play(uid uuid) returns integer language sql security definer set search_path to '' as $$ select private.count_play(uid, 5) $$;

-- Cuánto vale cada juego. En los de puntos cortos, puntos por bit; en los largos crece más despacio cuanto más puntos
create or replace function private.bits_por(g text, n numeric, secs numeric) returns int language sql immutable set search_path to '' as $$
  select case when coalesce(n, 0) <= 0 then 0 else greatest(1, least(
    ceil(greatest(secs, 6) / 6)::int,   -- nunca más de 10 por minuto de partida
    case g when 'caja' then least(20, round(n / 7)) when 'corona' then least(20, round(n / 6)) when 'salto' then least(20, round(n / 8)) when 'eco' then least(20, round(n / 2.5))
      when 'tajo' then least(25, round(n / 11)) when 'zigzag' then least(25, round(n / 30)) when 'lluvia' then least(25, round(n / 28)) when 'torre' then least(20, round(n / 7)) when 'trilero' then least(20, round(n / 2)) when 'carril' then least(20, round(n / 9))
      when 'asedio' then least(40, round(sqrt(n) / 4)) when 'fusion' then least(40, round(n / 100)) when 'fusiondia' then least(40, round(n / 90)) when 'defensa' then least(40, round(n / 260))
      when 'ztarders' then least(150, round(sqrt(n) / 5)) when 'huida' then least(100, round(sqrt(n) / 12)) else least(20, round(n / 10)) end::int)) end $$;
-- Una canción: por lo que dura, la nota sacada y la dificultad
create or replace function private.bits_cancion(p numeric, d text, secs numeric) returns int language sql immutable set search_path to '' as $$
  select case when p < 15 then 0 else greatest(1, round(least(secs, 600) / 30 * case when p >= 115 then 1.2 when p >= 90 then 1 when p >= 70 then 0.85 when p >= 45 then 0.65 else 0.4 end * case d when 'e' then 0.8 when 'h' then 1.15 when 'x' then 1.35 else 1 end)::int) end $$;


CREATE OR REPLACE FUNCTION public.finish_game(p_run uuid, p_score integer)
 RETURNS json
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  uid uuid := auth.uid(); r public.game_runs; g private.games; wk date := private.week_of(private.today());
  old_best int; earned int; gain int := 0; nb int := 0; lead record; place int;
begin
  perform 1 from public.profiles where id = uid for update;
  if not found then raise exception 'NO_MEMBER'; end if;
  select * into r from public.game_runs where id = p_run and user_id = uid and score is null
    and started_at > now() - case when game = 'ztarders' then interval '12 hours' else interval '3 hours' end for update;
  if not found then raise exception 'BAD_RUN'; end if;
  select * into g from private.games where key = r.game;
  if p_score < 0 or p_score > g.cap or extract(epoch from now() - r.started_at) * 1000 < p_score * g.ms then
    raise exception 'BAD_SCORE'; end if;

  select best into old_best from public.game_best where user_id = uid and game = r.game;
  if r.team is null and p_score > coalesce(old_best, 0) then
    insert into public.game_best values (uid, r.game, p_score)
      on conflict (user_id, game) do update set best = excluded.best;
  end if;

  if r.daily or g.always then
    -- 5 por jugar y más cuanto mejor lo haces. A partir de 120 al día, 1 por partida
    select coalesce(sum(dust), 0) into earned from public.game_runs where user_id = uid and day = r.day;
    gain := case when p_score > 0 then greatest(0, least(5 + floor(p_score * g.rate / 4)::int, 120 - earned)) else 0 end;
  end if;
  if g.always then
    select user_id, score into lead from public.game_weeks where week = wk and game = r.game order by score desc, at limit 1;
  else
    select user_id, score into lead from public.game_runs
      where day = r.day and game = r.game and daily and score > 0 order by score desc, started_at limit 1;
  end if;
  update public.game_runs set score = p_score, dust = gain where id = r.id;
  update public.profiles set dust = dust + gain, games_played = games_played + case when p_score > 0 then 1 else 0 end where id = uid;
  if p_score > 0 and now() - r.started_at > interval '8 seconds' then nb := private.count_play(uid, private.bits_por(r.game, p_score, extract(epoch from now() - r.started_at))); end if;

  if g.always then
    if p_score > 0 and r.team is null then
      insert into public.game_weeks as w (week, game, user_id, score) values (wk, r.game, uid, p_score)
        on conflict (week, game, user_id) do update set score = excluded.score, at = now() where excluded.score > w.score;
    end if;
    select 1 + count(*) into place from public.game_weeks where week = wk and game = r.game and user_id <> uid
      and score > coalesce((select score from public.game_weeks where week = wk and game = r.game and user_id = uid), 0);
  elsif r.daily then
    select 1 + count(*) into place from (select user_id, max(score) s from public.game_runs
        where day = r.day and game = r.game and daily and user_id <> uid group by user_id) o
      where o.s > (select max(score) from public.game_runs where day = r.day and game = r.game and daily and user_id = uid);
  end if;
  if r.team is null and (g.always or r.daily) and lead.user_id is not null and lead.user_id <> uid and p_score > lead.score then
    perform private.push(array[lead.user_id],
      (select display_name from public.profiles where id = uid) || ' te ha quitado el primer puesto',
      'Ha hecho ' || p_score || ' puntos en ' || coalesce(g.title, 'uno de los juegos de hoy') || '.', '#/juegos');
  end if;
  return json_build_object('dust', gain, 'bits', nb, 'bits_today', (select bits_today from public.profiles where id = uid), 'bits_day', (select bits_day from public.settings), 'earned', coalesce(earned, 0) + gain, 'daily', r.daily, 'always', g.always,
    'team', r.team is not null, 'record', r.team is null and p_score > coalesce(old_best, 0) and p_score > 0, 'best', greatest(coalesce(old_best, 0), p_score), 'place', place);
end $function$;

CREATE OR REPLACE FUNCTION public.finish_song(p_run uuid, p_score integer, p_combo integer)
 RETURNS json
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare uid uuid := auth.uid(); r public.song_runs; s public.songs; old int; g int := 0; place int; n int;
begin
  perform 1 from public.profiles where id = uid for update; if not found then raise exception 'NO_MEMBER'; end if;
  select * into r from public.song_runs where id = p_run and user_id = uid and score is null and started_at > now() - interval '40 minutes' for update; if not found then raise exception 'BAD_RUN'; end if;
  select * into s from public.songs where id = r.song_id; n := jsonb_array_length(s.charts -> r.diff);
  if p_score not between 0 and n * 200 or p_combo < 0 or p_combo > n or extract(epoch from now() - r.started_at) < s.secs * 0.9 then raise exception 'BAD_SCORE'; end if;
  update public.song_runs set score = p_score where id = r.id;
  select score into old from public.song_records where user_id = uid and song_id = s.id and diff = r.diff;
  if p_score > coalesce(old, 0) then insert into public.song_records as b (user_id, song_id, diff, score, combo) values (uid, s.id, r.diff, p_score, p_combo) on conflict (user_id, song_id, diff) do update set score = excluded.score, combo = excluded.combo, at = now(); end if;
  if p_score >= n * 15 then g := private.count_play(uid, private.bits_cancion(p_score::numeric / n, r.diff, s.secs)); update public.profiles set games_played = games_played + 1 where id = uid; end if;
  select 1 + count(*) into place from public.song_records where song_id = s.id and diff = r.diff and user_id <> uid and score > greatest(p_score, coalesce(old, 0));
  return json_build_object('bits', g, 'valid', p_score >= n * 15, 'bits_today', (select bits_today from public.profiles where id = uid), 'bits_day', (select bits_day from public.settings), 'record', p_score > coalesce(old, 0), 'best', greatest(p_score, coalesce(old, 0)), 'place', place);
end $function$;

CREATE OR REPLACE FUNCTION public.tv_acaba(p_run uuid, p_estrellas integer, p_ola integer, p_puntos integer)
 RETURNS json
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare uid uuid := auth.uid(); r public.game_runs; n int; d int; olas int; antes int; mejor int; nuevas int; earned int; gain int := 0; nb int := 0; secs numeric;
begin
  perform 1 from public.profiles where id = uid for update; if not found then raise exception 'NO_MEMBER'; end if;
  select * into r from public.game_runs where id = p_run and user_id = uid and game = 'torreverso' and score is null and started_at > now() - interval '6 hours' for update;
  if not found then raise exception 'BAD_RUN'; end if;
  n := split_part(r.map, ':', 1)::int; d := split_part(r.map, ':', 2)::int; olas := (array[8, 10, 11, 12, 13, 14, 13, 14, 15, 15, 16, 18])[n + 1]; secs := extract(epoch from now() - r.started_at);
  if p_estrellas is null or p_ola is null or p_puntos is null or p_estrellas not between 0 and 3 or p_ola not between 0 and coalesce(olas, 200) or p_puntos not between 0 and 400000 or (n = 99 and p_estrellas <> 0) or (n < 99 and (p_puntos > 60000 or (p_estrellas > 0 and p_ola <> olas))) or secs < p_ola * 2 then raise exception 'BAD_SCORE'; end if;
  if n = 99 then
    select max(puntos) into mejor from private.tv_infinito where user_id = uid; nuevas := 0;
    if p_ola > 0 then insert into private.tv_infinito (run, user_id, team, ola, puntos, week) values (r.id, uid, r.team, p_ola, p_puntos, private.week_of(private.today())); end if;
  else
    -- En equipo las estrellas cuentan para todos; la mejor marca solo se mueve jugando solo
    select estrellas, puntos into antes, mejor from private.tv_niveles where user_id = uid and nivel = n and dif = d; nuevas := greatest(0, p_estrellas - coalesce(antes, 0));
    insert into private.tv_niveles as t (user_id, nivel, dif, estrellas, puntos, ola, veces) values (uid, n, d, p_estrellas, case when r.team is null then p_puntos else 0 end, p_ola, 1)
      on conflict (user_id, nivel, dif) do update set at = case when excluded.puntos > t.puntos then now() else t.at end, estrellas = greatest(t.estrellas, excluded.estrellas), puntos = greatest(t.puntos, excluded.puntos), ola = greatest(t.ola, excluded.ola), veces = t.veces + 1;
  end if;
  select coalesce(sum(dust), 0) into earned from public.game_runs where user_id = uid and day = r.day;
  if p_ola > 0 then gain := greatest(0, least(5 + least(20, floor(p_ola * 0.8)::int) + p_estrellas * 2, 120 - earned)); end if;
  update public.game_runs set score = p_puntos, dust = gain where id = r.id;
  update public.profiles set dust = dust + gain, bits = bits + nuevas * 2, games_played = games_played + case when p_ola > 0 then 1 else 0 end where id = uid;
  if p_ola > 0 and secs > 25 then nb := private.count_play(uid, greatest(1, least(100, (secs / 10)::int, round(p_ola * case when n = 99 then 0.9 else 0.6 end)::int + p_estrellas * 2))); end if;
  return json_build_object('dust', gain, 'earned', earned + gain, 'bits', nb, 'premio', nuevas * 2, 'nuevas', nuevas, 'record', (r.team is null or n = 99) and p_puntos > coalesce(mejor, 0) and p_puntos > 0, 'mejor', greatest(coalesce(mejor, 0), p_puntos),
    'bits_today', (select bits_today from public.profiles where id = uid), 'bits_day', (select bits_day from public.settings));
end $function$;

CREATE OR REPLACE FUNCTION public.co_acaba(p_run uuid, p_valor integer, p_segs integer, p_retos integer[])
 RETURNS json
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare uid uuid := auth.uid(); r public.game_runs; m text; z text; secs numeric; mejor int; earned int; gain int := 0; nb int := 0; nr int := 0; rec boolean := false; pu int; ro timestamptz;
begin
  perform 1 from public.profiles where id = uid for update; if not found then raise exception 'NO_MEMBER'; end if;
  select * into r from public.game_runs where id = p_run and user_id = uid and game = 'coches' and score is null and started_at > now() - interval '3 hours' for update; if not found then raise exception 'BAD_RUN'; end if;
  m := split_part(r.map, ':', 1); z := coalesce(nullif(split_part(r.map, ':', 3), ''), 'ciudad'); secs := extract(epoch from now() - r.started_at) + 3;
  if p_valor is null or p_segs is null or p_segs < 0 or p_segs > secs or p_valor < 0 or (m = 'huida' and p_valor > 3000 + p_segs * 3000) or (m = 'carrera' and (p_valor not between 500 and 9000 or p_valor / 10 > secs or p_segs < p_valor / 10 - 2)) or coalesce(cardinality(p_retos), 0) > 30 then raise exception 'BAD_SCORE'; end if;
  if m = 'huida' then
    if r.team is null then select max(valor) into mejor from private.co_marcas where user_id = uid and modo = m and team is null; rec := p_valor > coalesce(mejor, 0); else select started_at into ro from private.zt_rooms where id = r.team; end if;
    with n as (insert into private.co_retos (user_id, reto) select distinct uid, x from unnest(p_retos) x where x between 0 and 29 on conflict do nothing returning 1) select count(*) into nr from n;
  else select min(valor) into mejor from private.co_marcas where user_id = uid and modo = m and circuito = z; rec := mejor is null or p_valor < mejor; end if;
  if p_valor > 0 then insert into private.co_marcas (run, user_id, modo, valor, coche, week, circuito, team, ronda) values (r.id, uid, m, p_valor, split_part(r.map, ':', 2), private.week_of(private.today()), z, r.team, ro); end if;
  select coalesce(sum(dust), 0) into earned from public.game_runs where user_id = uid and day = r.day;
  if p_segs >= 15 then gain := greatest(0, least(4 + least(21, p_segs / 8), 120 - earned)); end if;
  update public.game_runs set score = p_valor, dust = gain where id = r.id;
  update public.profiles set dust = dust + gain, bits = bits + nr * 3, games_played = games_played + case when p_segs >= 15 then 1 else 0 end where id = uid;
  if p_segs >= 25 then nb := private.count_play(uid, case when m = 'huida' then private.bits_por('huida', p_valor, p_segs) else greatest(3, round(12 * power(least(1, (select min(valor) from private.co_marcas where modo = m and circuito = z)::numeric / greatest(1, p_valor)), 4))::int) end); end if;
  if m = 'huida' and r.team is null then select count(*) + 1 into pu from (select user_id, max(valor) v from private.co_marcas where modo = m and team is null and week = private.week_of(private.today()) and user_id <> uid group by 1) x where x.v > p_valor;
  elsif m = 'carrera' then select count(*) + 1 into pu from (select user_id, min(valor) v from private.co_marcas where modo = m and circuito = z and user_id <> uid group by 1) x where x.v < p_valor; end if;
  return json_build_object('dust', gain, 'bits', nb, 'premio', nr * 3, 'nuevos', nr, 'record', rec, 'puesto', pu, 'total', (select bits from public.profiles where id = uid));
end $function$;

CREATE OR REPLACE FUNCTION public.co_balon(p_run uuid, p_fav integer, p_con integer, p_goles integer, p_segs integer)
 RETURNS json
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare uid uuid := auth.uid(); r public.game_runs; secs numeric; g boolean; earned int; gain int := 0; nb int := 0; pr int := 0; pu int;
begin
  perform 1 from public.profiles where id = uid for update; if not found then raise exception 'NO_MEMBER'; end if;
  select * into r from public.game_runs where id = p_run and user_id = uid and game = 'coches' and score is null and map like 'balon:%' and started_at > now() - interval '3 hours' for update; if not found then raise exception 'BAD_RUN'; end if;
  secs := extract(epoch from now() - r.started_at) + 3;
  if p_fav is null or p_con is null or p_goles is null or p_segs is null or p_segs < 0 or p_segs > secs or p_fav < 0 or p_con < 0 or p_goles < 0 or p_goles > p_fav or p_fav + p_con > 1 + p_segs / 4 then raise exception 'BAD_SCORE'; end if;
  -- Solo cuenta como victoria el partido entero: 3 minutos de reloj
  g := p_fav > p_con and p_segs >= 175;
  if g and (select count(*) from private.co_partidos where user_id = uid and dia = private.today() and gana) < 5 then pr := 3; end if;
  if p_segs >= 60 then insert into private.co_partidos (run, user_id, fav, con, goles, gana, coche, week, dia, team) values (r.id, uid, p_fav, p_con, p_goles, g, split_part(r.map, ':', 2), private.week_of(private.today()), private.today(), r.team); end if;
  select coalesce(sum(dust), 0) into earned from public.game_runs where user_id = uid and day = r.day;
  if p_segs >= 15 then gain := greatest(0, least(4 + least(21, p_segs / 8), 120 - earned)); end if;
  update public.game_runs set score = p_goles, dust = gain where id = r.id;
  update public.profiles set dust = dust + gain, bits = bits + pr, games_played = games_played + case when p_segs >= 15 then 1 else 0 end where id = uid;
  if p_segs >= 25 then nb := private.count_play(uid, greatest(1, round(least(1, p_segs / 175.0) * (case when p_fav > p_con then 8 when p_fav = p_con then 5 else 3 end + least(4, p_goles)))::int)); end if;
  select x.pos into pu from (select user_id, rank() over (order by count(*) filter (where gana) desc, sum(goles) desc) pos from private.co_partidos where week = private.week_of(private.today()) group by 1) x where x.user_id = uid;
  return json_build_object('dust', gain, 'bits', nb, 'premio', pr, 'gana', g, 'puesto', pu, 'total', (select bits from public.profiles where id = uid));
end $function$;

CREATE OR REPLACE FUNCTION private.tat_end(d private.tatami, w text)
 RETURNS private.tatami
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare k text; uid uuid; z private.belts; add_ int; bits int; cr int; was int; ok boolean; turns int := coalesce((d.state ->> 'turn')::int, 0); quit text := d.state ->> 'quit'; pr jsonb := '{}'; onn boolean := private.tat_mode() = 'on'; same int := 0; wk date := private.week_of(private.today()); wp int; ex jsonb;
begin
  d.status := 'done'; d.winner := w; d.ended_at := now(); d.ver := d.ver + 1; d.deadline := null;
  if d.b is not null then select count(*) into same from private.tatami x where x.status = 'done' and x.day = d.day and x.id <> d.id and ((x.a = d.a and x.b = d.b) or (x.a = d.b and x.b = d.a)) and (x.state ->> 'turn')::int >= 3; end if;
  foreach k in array array['a', 'b'] loop
    uid := case k when 'a' then d.a else d.b end; continue when uid is null; add_ := 0; cr := 0; bits := 0; ex := '{}';
    insert into private.belts (user_id) values (uid) on conflict do nothing; select * into z from private.belts where user_id = uid for update;
    if z.day is distinct from private.today() then z.day := private.today(); z.bot_pts := 0; z.fr_pts := 0; z.wins_day := 0; end if;
    was := private.tat_now(z); ok := turns >= 3 and coalesce(quit, '') not in (k, 'x');
    if d.level = 9 then   -- el Maestro no da puntos: a dos victorias, el cinturón negro
      if w = 'a' then z.m_w := z.m_w + 1; else z.m_l := z.m_l + (w = 'b')::int; end if; if z.m_w >= 2 then z.black_at := coalesce(z.black_at, now()); end if; ex := jsonb_build_object('mw', z.m_w, 'ml', z.m_l);
    elsif d.level > 10 then
      if w = 'a' then z.belt := greatest(z.belt, d.level - 10); end if; ex := jsonb_build_object('left', greatest(0, 2 - z.ex_n));
    elsif ok and w <> 'x' then
      if d.b is null then add_ := greatest(0, least(case when d.level < least(8, was + 1) then case when w = k then 5 else 0 end when w = k then 15 when was < 3 then 5 else 0 end, 60 - z.bot_pts)); z.bot_pts := z.bot_pts + add_;
      elsif same < 2 then add_ := greatest(0, least(case when w = k then 30 when was < 3 then 10 else 0 end, 90 - z.fr_pts)); z.fr_pts := z.fr_pts + add_; end if;
    end if;
    if ok and w = k and z.wins_day < 3 and onn then cr := 5; z.wins_day := z.wins_day + 1; end if;
    if ok then bits := private.count_play(uid, case when d.b is not null then case when same >= 5 then 1 when w = k then 10 else 4 end when d.level = 9 then case when w = k then 15 else 4 end when d.level > 10 then case when w = k then 4 + d.level - 10 else 2 end when w = k then 1 + d.level else 1 end); end if;
    if cr > 0 then perform private.give(uid, 'crowns', cr); end if;
    -- Clasificación de la semana: 3 por ganar y 1 por perder contra amigos
    if onn and turns >= 3 and w <> 'x' then
      wp := case when d.b is null or same >= 2 or quit = k then 0 when w = k then 3 else 1 end;
      insert into public.fight_weeks as f (week, user_id, points, wins, losses, all_wins) values (wk, uid, wp, (d.b is not null and w = k)::int, (d.b is not null and w <> k)::int, (w = k)::int) on conflict (week, user_id) do update set points = f.points + wp, wins = f.wins + (d.b is not null and w = k)::int, losses = f.losses + (d.b is not null and w <> k)::int, all_wins = f.all_wins + (w = k)::int, at = now();
    end if;
    update private.belts set pts = z.pts + add_, day = z.day, bot_pts = z.bot_pts, fr_pts = z.fr_pts, wins_day = z.wins_day, black_at = z.black_at, belt = z.belt, m_w = z.m_w, m_l = z.m_l, wins = z.wins + (w = k)::int, losses = z.losses + (w not in (k, 'x'))::int, streak = case when w = k then z.streak + 1 when w = 'x' then z.streak else 0 end where user_id = uid;
    pr := pr || jsonb_build_object(k, ex || jsonb_build_object('pts', add_, 'crowns', cr, 'bits', bits, 'from', z.pts, 'was', was, 'belt', private.tat_now(z)));
  end loop;
  d.prize := pr; return d;
end $function$;

CREATE OR REPLACE FUNCTION private.duel_end(d duels, w text)
 RETURNS duels
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare k text; uid uuid; pts int; pa int := 0; pb int := 0; wk date := private.week_of(private.today()); ok boolean; turns int := coalesce((d.state ->> 'turn')::int, 0); bits jsonb := '{}';
begin
  d.status := 'done'; d.winner := w; d.ended_at := now(); d.ver := d.ver + 1; d.deadline := null;
  foreach k in array array['a', 'b'] loop
    uid := case k when 'a' then d.a else d.b end; continue when uid is null; pts := 0;
    if d.b is not null and turns >= 3 and w <> 'x' then   -- puntúan 2 al día contra la misma persona y los que diga el ajuste en total
      ok := (select count(*) from public.duels x where x.status = 'done' and x.day = d.day and x.b is not null and x.id <> d.id and uid in (x.a, x.b) and coalesce((x.points ->> (case when x.a = uid then 'a' else 'b' end))::int, 0) > 0) < (select fight_limit from public.settings)
        and (select count(*) from public.duels x where x.status = 'done' and x.day = d.day and x.id <> d.id and ((x.a = d.a and x.b = d.b) or (x.a = d.b and x.b = d.a)) and x.points <> '{}') < 2;
      if ok then pts := case when w = 'x' then 2 when w = k then 3 else 1 end; end if;
      insert into public.fight_weeks as f (week, user_id, points, wins, losses, all_wins) values (wk, uid, pts, (w = k)::int, (w <> k and w <> 'x')::int, (w = k)::int) on conflict (week, user_id) do update set points = f.points + pts, wins = f.wins + (w = k)::int, losses = f.losses + (w <> k and w <> 'x')::int, all_wins = f.all_wins + (w = k)::int, at = now();
    elsif d.b is null and w = k then insert into public.fight_weeks as f (week, user_id, all_wins) values (wk, uid, 1) on conflict (week, user_id) do update set all_wins = f.all_wins + 1; end if;
    if k = 'a' then pa := pts; else pb := pts; end if;
    if turns >= 3 and coalesce(d.state ->> 'quit', '') not in (k, 'x') then bits := bits || jsonb_build_object(k, private.count_play(uid, case when w = k then 8 else 4 end)); end if;
  end loop;
  if pa + pb > 0 then d.points := jsonb_build_object('a', pa, 'b', pb); end if; d.state := d.state || jsonb_build_object('bits', bits);
  return d;
end $function$;

-- 2. Cuánto lleva cada uno jugado a cada juego
create table private.ratos (user_id uuid not null references public.profiles(id) on delete cascade, juego text not null, segs int not null default 0, at timestamptz not null default now(), primary key (user_id, juego));
alter table private.ratos enable row level security;
-- Lo jugado antes de hoy, a ojo: de cada partida, lo que pasó hasta la siguiente, con un tope según el juego
insert into private.ratos (user_id, juego, segs, at)
select u, j, sum(t)::int, now() from (
  select user_id u, case when game like 'fusion%' then 'fusion' else game end j, greatest(0, least(coalesce(extract(epoch from seen - started_at), 1e9), extract(epoch from sig - started_at), case game when 'ztarders' then 900 when 'torreverso' then 600 when 'asedio' then 500 when 'defensa' then 300 when 'fusion' then 300 when 'fusiondia' then 260 when 'coches' then 110 when 'eco' then 70 when 'tajo' then 45 when 'corona' then 27 when 'salto' then 30 else 20 end)) t
    from (select r.*, coalesce(lead(started_at) over (partition by user_id order by started_at), 'infinity') sig from public.game_runs r) r where score is not null or seen is not null
  union all select r.user_id, 'pisa', s.secs from public.song_runs r join public.songs s on s.id = r.song_id where r.score is not null
  union all select x.p, 'tatami', greatest(0, least(600, extract(epoch from t.ended_at - t.created_at))) from private.tatami t, lateral (values (t.a), (t.b)) x(p) where x.p is not null and t.status = 'done') q group by 1, 2 having sum(t) >= 1;

create or replace function public.suma_rato(p_juego text, p_segs int) returns void language plpgsql security definer set search_path to '' as $function$
declare uid uuid := auth.uid(); u timestamptz;
begin
  if not private.is_member() then raise exception 'NO_MEMBER'; end if;
  if p_segs is null or p_segs < 1 or not (p_juego in ('pisa', 'coches', 'chapas', 'tatami', 'torreverso') or exists (select 1 from private.games where key = p_juego)) then return; end if;
  if p_juego = 'fusiondia' then p_juego := 'fusion'; end if;
  perform pg_advisory_xact_lock(hashtext('rato' || uid)); select max(at) into u from private.ratos where user_id = uid;
  p_segs := least(p_segs, 300, greatest(0, extract(epoch from now() - coalesce(u, now() - interval '5 minutes'))::int + 5)); if p_segs < 1 then return; end if;
  insert into private.ratos as r (user_id, juego, segs) values (uid, p_juego, p_segs) on conflict (user_id, juego) do update set segs = r.segs + excluded.segs, at = now();
end $function$;
create or replace function public.mis_ratos() returns json language sql stable security definer set search_path to '' as $$
  select coalesce(json_object_agg(juego, segs), '{}') from private.ratos where user_id = auth.uid() and private.is_member() $$;

-- 3. Tu canción en Pisa Alpargatas. El MP3 se queda en el dispositivo de cada uno; aquí solo la huella, los datos y los récords
create table private.mi_cancion (user_id uuid primary key references public.profiles(id) on delete cascade, huella text not null, nombre text not null, segs numeric not null, notas jsonb not null, marcas jsonb not null default '{}', cambios int not null default 0, at timestamptz not null default now());
create table private.mc_runs (id uuid primary key default gen_random_uuid(), user_id uuid not null references public.profiles(id) on delete cascade, huella text not null, diff text not null, score int, at timestamptz not null default now());
create index on private.mc_runs (user_id, at); alter table private.mi_cancion enable row level security; alter table private.mc_runs enable row level security;

create or replace function public.mi_cancion() returns json language sql stable security definer set search_path to '' as $$
  select json_build_object('precio', case when m.user_id is null then 150 else 60 end, 'c', case when m.user_id is not null then json_build_object('huella', m.huella, 'nombre', m.nombre, 'segs', m.segs, 'notas', m.notas, 'marcas', m.marcas) end)
  from (select auth.uid() u) y left join private.mi_cancion m on m.user_id = y.u where private.is_member() $$;

-- Ponerla cuesta 150 bits y cambiarla 60. Volver a elegir la misma, en otro móvil por ejemplo, no cuesta nada
create or replace function public.pon_mi_cancion(p_huella text, p_nombre text, p_segs numeric, p_notas jsonb) returns json language plpgsql security definer set search_path to '' as $function$
declare uid uuid := auth.uid(); m private.mi_cancion; p int; b int; k text;
begin
  select bits into b from public.profiles where id = uid for update; if not found then raise exception 'NO_MEMBER'; end if;
  p_nombre := left(btrim(coalesce(p_nombre, '')), 40);
  if p_huella !~ '^[0-9a-f]{64}$' or p_nombre = '' or p_segs is null or p_segs not between 15 and 600 or jsonb_typeof(p_notas) <> 'object' then raise exception 'BAD_SONG'; end if;
  foreach k in array array['e', 'n', 'h', 'x'] loop if jsonb_typeof(p_notas -> k) is distinct from 'number' or (p_notas ->> k)::numeric not between 5 and 12000 then raise exception 'BAD_SONG'; end if; end loop;
  p_notas := jsonb_build_object('e', (p_notas ->> 'e')::int, 'n', (p_notas ->> 'n')::int, 'h', (p_notas ->> 'h')::int, 'x', (p_notas ->> 'x')::int);
  select * into m from private.mi_cancion where user_id = uid;
  if m.huella = p_huella then update private.mi_cancion set nombre = p_nombre, segs = p_segs, notas = p_notas where user_id = uid; return public.mi_cancion(); end if;
  p := case when m.user_id is null then 150 else 60 end; if b < p then raise exception 'NO_BITS'; end if;
  update public.profiles set bits = bits - p where id = uid;
  insert into private.mi_cancion (user_id, huella, nombre, segs, notas) values (uid, p_huella, p_nombre, p_segs, p_notas) on conflict (user_id) do update set huella = excluded.huella, nombre = excluded.nombre, segs = excluded.segs, notas = excluded.notas, marcas = '{}', cambios = private.mi_cancion.cambios + 1, at = now();
  return public.mi_cancion();
end $function$;
create or replace function public.empieza_mi_cancion(p_diff text) returns uuid language plpgsql security definer set search_path to '' as $function$
declare uid uuid := auth.uid(); i uuid; begin
  if not private.is_member() then raise exception 'NO_MEMBER'; end if; if p_diff not in ('e', 'n', 'h', 'x') then raise exception 'BAD_RUN'; end if;
  insert into private.mc_runs (user_id, huella, diff) select uid, huella, p_diff from private.mi_cancion where user_id = uid returning id into i; if i is null then raise exception 'BAD_RUN'; end if; return i;
end $function$;
create or replace function public.acaba_mi_cancion(p_run uuid, p_score int, p_combo int, p_marca int) returns json language plpgsql security definer set search_path to '' as $function$
declare uid uuid := auth.uid(); r private.mc_runs; m private.mi_cancion; n int; g int := 0; old int; rec boolean;
begin
  perform 1 from public.profiles where id = uid for update; if not found then raise exception 'NO_MEMBER'; end if;
  select * into r from private.mc_runs where id = p_run and user_id = uid and score is null and at > now() - interval '40 minutes' for update; select * into m from private.mi_cancion where user_id = uid; if r.id is null or m.huella is distinct from r.huella then raise exception 'BAD_RUN'; end if;
  n := (m.notas ->> r.diff)::int; if p_score is null or p_score not between 0 and n * 200 or p_combo is null or p_combo not between 0 and n or extract(epoch from now() - r.at) < m.segs * 0.9 then raise exception 'BAD_SCORE'; end if;
  update private.mc_runs set score = p_score where id = r.id; old := coalesce((m.marcas -> r.diff ->> 's')::int, 0); rec := p_score > old;
  if rec then update private.mi_cancion set marcas = marcas || jsonb_build_object(r.diff, jsonb_build_object('s', p_score, 'c', p_combo, 'm', greatest(0, least(2, coalesce(p_marca, 0))))) where user_id = uid; end if;
  -- Las notas las saca el móvil: pocas notas o canción muy corta pagan menos
  if p_score >= n * 15 then g := private.count_play(uid, private.bits_cancion(p_score::numeric / n, r.diff, m.segs * least(1, n / (m.segs * 0.5)))); update public.profiles set games_played = games_played + 1 where id = uid; end if;
  return json_build_object('bits', g, 'valid', p_score >= n * 15, 'record', rec, 'best', greatest(old, p_score), 'bits_today', (select bits_today from public.profiles where id = uid));
end $function$;

revoke all on function private.count_play(uuid, int), private.count_play(uuid), private.bits_por(text, numeric, numeric), private.bits_cancion(numeric, text, numeric) from public, anon, authenticated;
revoke all on function public.suma_rato(text, int), public.mis_ratos(), public.mi_cancion(), public.pon_mi_cancion(text, text, numeric, jsonb), public.empieza_mi_cancion(text), public.acaba_mi_cancion(uuid, int, int, int) from public, anon;
grant execute on function public.suma_rato(text, int), public.mis_ratos(), public.mi_cancion(), public.pon_mi_cancion(text, text, numeric, jsonb), public.empieza_mi_cancion(text), public.acaba_mi_cancion(uuid, int, int, int) to authenticated;
notify pgrst, 'reload schema';
