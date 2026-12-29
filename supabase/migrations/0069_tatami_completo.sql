-- El Tatami al completo: duelos con amigos, el Maestro, cinturón a la vista, tienda propia, probadores y estreno
alter table private.belts add column if not exists tester boolean not null default false, add column if not exists m_day date, add column if not exists m_w int not null default 0, add column if not exists m_l int not null default 0;
create or replace function private.tat_mode() returns text language sql stable security definer set search_path to '' as $$ select coalesce((select value from private.config where key = 'tatami'), 'admin') $$;
create or replace function private.tat_open(uid uuid) returns boolean language sql stable security definer set search_path to '' as $$ select coalesce((select private.tat_mode() = 'on' or p.role = 'admin' or exists (select 1 from private.belts z where z.user_id = p.id and z.tester) from public.profiles p where p.id = uid), false) $$;
create or replace function private.tat_belt_of(uid uuid) returns int language sql stable security definer set search_path to '' as $$ select coalesce((select private.tat_belt(z.pts, z.black_at is not null) from private.belts z where z.user_id = uid), 0) $$;
create or replace function private.tat_deck(uid uuid) returns uuid[] language sql volatile security definer set search_path to '' as $$ select case when private.tat_deck_ok(uid, (select deck from private.belts where user_id = uid)) then (select deck from private.belts where user_id = uid) else private.tat_pick(uid, 20, false) end $$;

-- Limpia lo que se quedó a medias. Dejar plantado al Maestro cuenta como derrota
create or replace function private.tat_tidy(uid uuid, bots boolean) returns void language plpgsql security definer set search_path to '' as $$
declare d private.tatami;
begin
  update private.tatami set status = 'cancelled', ended_at = now() where status = 'asked' and uid in (a, b) and created_at < now() - interval '3 minutes';
  for d in select * from private.tatami where status = 'live' and uid in (a, b) and ((b is not null and deadline < now() - interval '2 minutes') or (b is null and (bots or created_at < now() - interval '2 hours'))) for update loop
    if d.level = 9 then d.state := d.state || '{"quit": "a"}'; d := private.tat_end(d, 'b'); else d.status := 'cancelled'; d.ended_at := now(); d.ver := d.ver + 1; end if; perform private.tat_save(d);
  end loop;
end $$;

create or replace function private.tat_end(d private.tatami, w text) returns private.tatami language plpgsql security definer set search_path to '' as $$
declare k text; uid uuid; z private.belts; add_ int; bits int; cr int; was int; ok boolean; turns int := coalesce((d.state ->> 'turn')::int, 0); quit text := d.state ->> 'quit'; pr jsonb := '{}'; onn boolean := private.tat_mode() = 'on'; same int := 0; wk date := private.week_of(private.today()); wp int; ex jsonb;
begin
  d.status := 'done'; d.winner := w; d.ended_at := now(); d.ver := d.ver + 1; d.deadline := null;
  if d.b is not null then select count(*) into same from private.tatami x where x.status = 'done' and x.day = d.day and x.id <> d.id and ((x.a = d.a and x.b = d.b) or (x.a = d.b and x.b = d.a)) and (x.state ->> 'turn')::int >= 3; end if;
  foreach k in array array['a', 'b'] loop
    uid := case k when 'a' then d.a else d.b end; continue when uid is null; add_ := 0; cr := 0; bits := 0; ex := '{}';
    insert into private.belts (user_id) values (uid) on conflict do nothing; select * into z from private.belts where user_id = uid for update;
    if z.day is distinct from private.today() then z.day := private.today(); z.bot_pts := 0; z.fr_pts := 0; z.wins_day := 0; end if;
    was := private.tat_belt(z.pts, z.black_at is not null); ok := turns >= 3 and coalesce(quit, '') not in (k, 'x');
    if d.level = 9 then   -- el Maestro no da puntos: a dos victorias, el cinturón negro
      if w = 'a' then z.m_w := z.m_w + 1; else z.m_l := z.m_l + (w = 'b')::int; end if; if z.m_w >= 2 then z.black_at := coalesce(z.black_at, now()); end if; ex := jsonb_build_object('mw', z.m_w, 'ml', z.m_l);
    elsif ok and w <> 'x' then
      if d.b is null then add_ := greatest(0, least(case when d.level < least(8, was + 1) then case when w = k then 5 else 0 end when w = k then 15 when was < 3 then 5 else 0 end, 60 - z.bot_pts)); z.bot_pts := z.bot_pts + add_;
      elsif same < 2 then add_ := greatest(0, least(case when w = k then 30 when was < 3 then 10 else 0 end, 90 - z.fr_pts)); z.fr_pts := z.fr_pts + add_; end if;
    end if;
    if ok and w = k and z.wins_day < 3 and onn then cr := 5; z.wins_day := z.wins_day + 1; end if;
    if ok then bits := private.count_play(uid); end if;
    if cr > 0 then perform private.give(uid, 'crowns', cr); end if;
    -- Clasificación de la semana: 3 por ganar y 1 por perder contra amigos
    if onn and turns >= 3 and w <> 'x' then
      wp := case when d.b is null or same >= 2 or quit = k then 0 when w = k then 3 else 1 end;
      insert into public.fight_weeks as f (week, user_id, points, wins, losses, all_wins) values (wk, uid, wp, (d.b is not null and w = k)::int, (d.b is not null and w <> k)::int, (w = k)::int) on conflict (week, user_id) do update set points = f.points + wp, wins = f.wins + (d.b is not null and w = k)::int, losses = f.losses + (d.b is not null and w <> k)::int, all_wins = f.all_wins + (w = k)::int, at = now();
    end if;
    update private.belts set pts = z.pts + add_, day = z.day, bot_pts = z.bot_pts, fr_pts = z.fr_pts, wins_day = z.wins_day, black_at = z.black_at, m_w = z.m_w, m_l = z.m_l, wins = z.wins + (w = k)::int, losses = z.losses + (w not in (k, 'x'))::int, streak = case when w = k then z.streak + 1 when w = 'x' then z.streak else 0 end where user_id = uid;
    pr := pr || jsonb_build_object(k, ex || jsonb_build_object('pts', add_, 'crowns', cr, 'bits', bits, 'from', z.pts, 'was', was, 'belt', private.tat_belt(z.pts + add_, z.black_at is not null)));
  end loop;
  d.prize := pr; return d;
end $$;

create or replace function private.tat_reward(b int) returns jsonb language sql immutable set search_path to '' as $$ select (array['[{"k":"crowns","n":40}]', '[{"k":"pack","n":1}]', '[{"k":"special","n":1}]', '[{"k":"crowns","n":80}]', '[{"k":"special","n":2}]', '[{"k":"acc","kind":"mat","s":"tatami","name":"Tapete Tatami"}]', '[{"k":"special","n":2},{"k":"relic","n":1}]', '[{"k":"acc","kind":"frame","s":"maestro","name":"Marco del Maestro"},{"k":"acc","kind":"title","s":"Cinturón negro","name":"Título Cinturón negro"},{"k":"special","n":3}]']::jsonb[])[b] $$;
create or replace function private.tat_need(st text) returns int language sql immutable set search_path to '' as $$ select coalesce((jsonb_build_object('dorado', 4, 'sombra', 3, 'terremoto', 3, 'sello', 5, 'cascada', 2, 'dojo', 4) ->> st)::int, 0) $$;
create or replace function private.tat_goods() returns setof public.accessories language sql stable security definer set search_path to '' as $$ select * from public.accessories where kind in ('golpe', 'remate') or (kind = 'mat' and style in ('bambu', 'cascada', 'dojo')) $$;

create or replace function public.tat_home() returns jsonb language plpgsql security definer set search_path to '' as $$
declare uid uuid := auth.uid(); z private.belts; own boolean; b int;
begin
  if not private.tat_open(uid) then raise exception 'NOT_YET'; end if;
  insert into private.belts (user_id) values (uid) on conflict do nothing; perform private.tat_tidy(uid, false); select * into z from private.belts where user_id = uid; b := private.tat_belt(z.pts, z.black_at is not null); own := private.tat_deck_ok(uid, z.deck);
  update public.profiles set last_seen = now() where id = uid;
  return jsonb_build_object('test', private.tat_mode() <> 'on', 'pts', z.pts, 'belt', b, 'got', z.got, 'wins', z.wins, 'losses', z.losses, 'streak', z.streak, 'bot_left', 60 - case when z.day = private.today() then z.bot_pts else 0 end, 'fr_left', 90 - case when z.day = private.today() then z.fr_pts else 0 end, 'cr_left', 3 - case when z.day = private.today() then z.wins_day else 0 end,
    'rewards', (select jsonb_agg(private.tat_reward(q) order by q) from generate_series(1, 8) q), 'own', own, 'deck', (select jsonb_agg(private.tat_face(x, uid) order by private.tat_el(c), private.tat_pow(c), c.id) from unnest(private.tat_deck(uid)) x join public.cards c on c.id = x),
    'master', case when b = 7 then jsonb_build_object('w', case when z.m_day = private.today() then z.m_w else 0 end, 'l', case when z.m_day = private.today() then z.m_l else 0 end) end,
    'live', (select t.id from private.tatami t where t.status = 'live' and uid in (t.a, t.b) order by t.created_at desc limit 1),
    'people', (select coalesce(jsonb_agg(jsonb_build_object('id', q.id, 'who', q.display_name, 'belt', private.tat_belt_of(q.id), 'on', coalesce(q.last_seen > now() - interval '45 seconds', false), 'busy', exists (select 1 from private.tatami d where d.status = 'live' and d.b is not null and q.id in (d.a, d.b)), 'left', greatest(0, 2 - (select count(*) from private.tatami d where d.status = 'done' and d.day = private.today() and ((d.a = uid and d.b = q.id) or (d.a = q.id and d.b = uid)) and (d.state ->> 'turn')::int >= 3))) order by coalesce(q.last_seen > now() - interval '45 seconds', false) desc, q.display_name), '[]') from public.profiles q where q.id <> uid and private.tat_open(q.id)),
    'testers', case when private.tat_mode() <> 'on' and exists (select 1 from public.profiles where id = uid and role = 'admin') then (select coalesce(jsonb_agg(jsonb_build_object('id', q.id, 'who', q.display_name, 'on', coalesce(y.tester, false)) order by q.display_name), '[]') from public.profiles q left join private.belts y on y.user_id = q.id where q.id <> uid) end,
    'rank', (select coalesce(jsonb_agg(jsonb_build_object('who', q.display_name, 'me', q.id = uid, 'points', w.points, 'wins', w.wins, 'losses', w.losses) order by w.points desc, w.wins desc, w.at), '[]') from public.fight_weeks w join public.profiles q on q.id = w.user_id where private.tat_mode() = 'on' and w.week = private.week_of(private.today()) and w.points > 0),
    'end', ((private.week_of(private.today()) + 7)::timestamp at time zone 'Europe/Madrid'));
end $$;

create or replace function public.tat_bot(p_level int) returns jsonb language plpgsql security definer set search_path to '' as $$
declare uid uuid := auth.uid(); z private.belts; d private.tatami; mine uuid[]; theirs uuid[]; bl int;
begin
  if not private.tat_open(uid) then raise exception 'NOT_YET'; end if; perform 1 from public.profiles where id = uid for update;
  insert into private.belts (user_id) values (uid) on conflict do nothing;
  if exists (select 1 from private.tatami where status = 'live' and b is not null and uid in (a, b) and deadline > now() - interval '2 minutes') then raise exception 'DUEL_BUSY'; end if;
  perform private.tat_tidy(uid, true); select * into z from private.belts where user_id = uid for update; bl := private.tat_belt(z.pts, z.black_at is not null);
  if p_level = 9 then
    if bl <> 7 then raise exception 'NO_USER'; end if;
    if z.m_day is distinct from private.today() then update private.belts set m_day = private.today(), m_w = 0, m_l = 0 where user_id = uid; elsif z.m_l >= 2 then raise exception 'MASTER_DAY'; end if;
  elsif p_level is null or p_level not between 1 and 8 or p_level > bl + 1 then raise exception 'NO_USER'; end if;
  mine := private.tat_deck(uid); theirs := private.tat_pick(uid, case when p_level = 9 then 22 else least(20, 16 + p_level / 2) end, true);
  insert into private.tatami (a, level, state, seen) values (uid, p_level, jsonb_build_object('a', private.tat_side(mine), 'b', private.tat_side(theirs), 'turn', 0), mine) returning * into d;
  return private.tat_view(d, uid);
end $$;

create or replace function public.tat_ask(p_rival uuid) returns uuid language plpgsql security definer set search_path to '' as $$
declare uid uuid := auth.uid(); i uuid;
begin
  if not private.tat_open(uid) then raise exception 'NOT_YET'; end if; perform 1 from public.profiles where id = uid for update;
  if p_rival = uid or not private.tat_open(p_rival) then raise exception 'NO_USER'; end if; perform private.tat_tidy(uid, true); perform private.tat_tidy(p_rival, false);
  if exists (select 1 from private.tatami where status = 'live' and b is not null and uid in (a, b)) then raise exception 'DUEL_BUSY'; end if;
  if exists (select 1 from private.tatami where status = 'live' and b is not null and p_rival in (a, b)) then raise exception 'RIVAL_BUSY'; end if;
  update private.tatami set status = 'cancelled', ended_at = now() where a = uid and status = 'asked';
  insert into private.tatami (a, b, status) values (uid, p_rival, 'asked') returning id into i;
  perform private.push(array[p_rival], '¡' || (select display_name from public.profiles where id = uid) || ' te reta en El Tatami!', 'Tienes 3 minutos para aceptar.', '#/tatami');
  return i;
end $$;
create or replace function public.tat_answer(p_id uuid, p_ok boolean) returns jsonb language plpgsql security definer set search_path to '' as $$
declare d private.tatami; uid uuid := auth.uid(); da uuid[]; db uuid[];
begin
  select * into d from private.tatami where id = p_id and b = uid and status = 'asked' and created_at > now() - interval '3 minutes' for update; if not found then raise exception 'NO_DUEL'; end if;
  if not p_ok then update private.tatami set status = 'declined', ended_at = now() where id = d.id; return null; end if;
  perform private.tat_tidy(uid, true);
  if exists (select 1 from private.tatami where status = 'live' and b is not null and id <> d.id and (a in (d.a, d.b) or b in (d.a, d.b))) then raise exception 'RIVAL_BUSY'; end if;
  update private.tatami set status = 'cancelled', ended_at = now() where status = 'asked' and id <> d.id and a = uid;
  da := private.tat_deck(d.a); db := private.tat_deck(d.b); d.status := 'live'; d.ver := 1; d.seen := da || db; d.deadline := now() + interval '35 seconds'; d.state := jsonb_build_object('a', private.tat_side(da), 'b', private.tat_side(db), 'turn', 0);
  perform private.tat_save(d); return private.tat_view(d, uid);
end $$;
create or replace function public.tat_cancel(p_id uuid) returns void language sql security definer set search_path to '' as $$ update private.tatami set status = 'cancelled', ended_at = now() where id = p_id and a = auth.uid() and status = 'asked' $$;
create or replace function public.tat_state(p_id uuid, p_ver int) returns jsonb language plpgsql security definer set search_path to '' as $$
declare d private.tatami; uid uuid := auth.uid();
begin
  select * into d from private.tatami where id = p_id and uid in (a, b); if not found then raise exception 'NO_DUEL'; end if;
  update public.profiles set last_seen = now() where id = uid and (last_seen is null or last_seen < now() - interval '15 seconds');
  if d.status = 'asked' and d.created_at < now() - interval '3 minutes' then update private.tatami set status = 'cancelled', ended_at = now() where id = d.id and status = 'asked'; return '{"status": "cancelled"}'; end if;
  if d.status in ('asked', 'declined', 'cancelled') then return jsonb_build_object('status', d.status); end if;
  if d.status = 'live' and d.deadline < now() then select * into d from private.tatami where id = p_id for update; if d.status = 'live' and d.deadline < now() then d := private.tat_step(d); perform private.tat_save(d); end if; end if;
  if d.ver = p_ver then return jsonb_build_object('same', true, 'left', case when d.deadline is null then null else greatest(0, extract(epoch from d.deadline - now()))::int end, 'racted', jsonb_typeof(d.state -> (case when d.a = uid then 'b' else 'a' end) -> 'act') = 'number'); end if;
  return private.tat_view(d, uid);
end $$;
create or replace function public.tat_claim() returns jsonb language plpgsql security definer set search_path to '' as $$
declare uid uuid := auth.uid(); z private.belts; b int; g jsonb;
begin
  if not private.tat_open(uid) then raise exception 'NOT_YET'; end if; if private.tat_mode() <> 'on' then raise exception 'TATAMI_TEST'; end if;
  perform 1 from public.profiles where id = uid for update; select * into z from private.belts where user_id = uid for update;
  b := z.got + 1; if b > 8 or b > private.tat_belt(z.pts, z.black_at is not null) then raise exception 'NO_MISSION'; end if;
  for g in select * from jsonb_array_elements(private.tat_reward(b)) loop
    if g ->> 'k' = 'acc' then insert into public.user_accessories (user_id, accessory_id) select uid, id from public.accessories where kind = g ->> 'kind' and style = g ->> 's' limit 1 on conflict do nothing;
    else perform private.give(uid, g ->> 'k', (g ->> 'n')::int); end if;
  end loop;
  update private.belts set got = b where user_id = uid; return jsonb_build_object('belt', b, 'got', private.tat_reward(b));
end $$;

-- Tienda propia, con bits y solo de aspecto. Algunas piden cinturón
create or replace function public.tat_shop() returns jsonb language sql stable security definer set search_path to '' as $$
  select case when private.tat_open(auth.uid()) then (select coalesce(jsonb_agg(jsonb_build_object('id', a.id, 'kind', a.kind, 'style', a.style, 'name', a.name, 'price', a.price, 'need', private.tat_need(a.style), 'mine', exists (select 1 from public.user_accessories u where u.user_id = p.id and u.accessory_id = a.id), 'on', coalesce(p.look -> a.kind ->> 'id' = a.id::text, false)) order by a.kind, a.price, a.name), '[]') from private.tat_goods() a) end from public.profiles p where p.id = auth.uid() $$;
create or replace function public.tat_buy(p_id uuid) returns void language plpgsql security definer set search_path to '' as $$
declare p public.profiles; a public.accessories;
begin
  if not private.tat_open(auth.uid()) then raise exception 'NOT_YET'; end if; select * into p from public.profiles where id = auth.uid() for update;
  select * into a from private.tat_goods() where id = p_id; if not found then raise exception 'NO_PRODUCT'; end if;
  if exists (select 1 from public.user_accessories where user_id = p.id and accessory_id = a.id) then raise exception 'HAVE_IT'; end if;
  if private.tat_belt_of(p.id) < private.tat_need(a.style) then raise exception 'LOW_BELT'; end if; if p.bits < a.price then raise exception 'NO_BITS'; end if;
  update public.profiles set bits = bits - a.price where id = p.id; insert into public.user_accessories (user_id, accessory_id) values (p.id, a.id);
end $$;
insert into public.accessories (kind, style, name, price, active, exclusive) select v.* from (values ('golpe', 'neon', 'Golpes de neón', 150, false, true), ('golpe', 'pixel', 'Golpes pixelados', 150, false, true), ('golpe', 'sombra', 'Golpes de sombra', 220, false, true), ('golpe', 'dorado', 'Golpes de oro', 300, false, true),
  ('remate', 'fuegos', 'Fuegos artificiales', 120, false, true), ('remate', 'lluvia', 'Lluvia de coronas', 160, false, true), ('remate', 'terremoto', 'Terremoto', 220, false, true), ('remate', 'sello', 'Sello del Comando', 320, false, true),
  ('mat', 'bambu', 'Bosque de bambú', 140, false, true), ('mat', 'cascada', 'Cascada', 180, false, true), ('mat', 'dojo', 'Dojo de noche', 240, false, true), ('frame', 'maestro', 'Marco del Maestro', 1000, false, true), ('title', 'Cinturón negro', 'Cinturón negro', 1000, false, true)) v(kind, style, name, price, active, exclusive)
  where not exists (select 1 from public.accessories a where a.kind = v.kind and a.style = v.style);

create or replace function public.tat_tester(p_user uuid, p_on boolean) returns void language plpgsql security definer set search_path to '' as $$
begin
  if not exists (select 1 from public.profiles where id = auth.uid() and role = 'admin') then raise exception 'NOT_ADMIN'; end if;
  insert into private.belts (user_id, tester) values (p_user, coalesce(p_on, false)) on conflict (user_id) do update set tester = excluded.tester;
end $$;
-- Estreno: todos empiezan de blanco y lo probado se borra
create or replace function public.tat_launch() returns void language plpgsql security definer set search_path to '' as $$
begin
  if not exists (select 1 from public.profiles where id = auth.uid() and role = 'admin') then raise exception 'NOT_ADMIN'; end if;
  if private.tat_mode() = 'on' then return; end if;
  delete from private.tatami where true; update private.belts set pts = 0, got = 0, black_at = null, day = null, bot_pts = 0, fr_pts = 0, wins_day = 0, wins = 0, losses = 0, streak = 0, m_day = null, m_w = 0, m_l = 0 where true;
  update private.config set value = 'on' where key = 'tatami';
end $$;

do $do$ declare f text; g text; r record; begin
  f := replace(pg_get_functiondef('public.equip(text, uuid)'::regprocedure), chr(13), ''); g := replace(f, '''mat'', ''glow'')', '''mat'', ''glow'', ''golpe'', ''remate'')'); if g = f then raise exception 'equip'; end if; execute g;
  f := replace(pg_get_functiondef('public.looks()'::regprocedure), chr(13), '');
  g := replace(f, 'look - ''back'' - ''cardframe'' - ''mat'' - ''glow'')', '(look - ''back'' - ''cardframe'' - ''mat'' - ''glow'' - ''golpe'' - ''remate'') || case when private.tat_open(auth.uid()) and private.tat_open(id) then jsonb_build_object(''belt'', private.tat_belt_of(id)) else ''{}'' end)'); g := replace(g, 'where look <> ''{}'' and', 'where (look <> ''{}'' or private.tat_open(auth.uid())) and'); if g = f or g not like '%belt%' then raise exception 'looks'; end if; execute g;
  f := replace(pg_get_functiondef('public.duel_ping()'::regprocedure), chr(13), '');
  g := replace(f, '''ask'', (select json_build_object(''id'', d.id', '''tat'', (select json_build_object(''id'', d.id, ''who'', p.display_name, ''belt'', private.tat_belt_of(p.id)) from private.tatami d join public.profiles p on p.id = d.a where d.b = auth.uid() and d.status = ''asked'' and d.created_at > now() - interval ''3 minutes'' order by d.created_at desc limit 1), ''ask'', (select json_build_object(''id'', d.id'); if g = f then raise exception 'ping'; end if; execute g;
  f := replace(pg_get_functiondef('private.state_more(uuid)'::regprocedure), chr(13), '');
  g := replace(f, '(select jsonb_build_object(''belt'', private.tat_belt(', '(select jsonb_build_object(''on'', private.tat_mode() = ''on'', ''belt'', private.tat_belt('); g := replace(g, '- coalesce(z.got, 0)) from (select 1) o', '- coalesce(z.got, 0)) from (select 1) o'); if g = f then raise exception 'state'; end if; execute g;
  f := replace(pg_get_functiondef('private.tat_view(private.tatami, uuid)'::regprocedure), chr(13), '');
  g := replace(f, '''mat'', look -> ''mat'')', '''mat'', look -> ''mat'', ''golpe'', look -> ''golpe'', ''remate'', look -> ''remate'')'); g := replace(g, '''rival'', (select display_name', '''rbelt'', private.tat_belt_of(v.rid), ''rival'', (select display_name'); if g = f then raise exception 'view'; end if; execute g;
  for r in select p.oid::regprocedure as f, n.nspname as s from pg_proc p join pg_namespace n on n.oid = p.pronamespace where p.proname like 'tat\_%' and n.nspname in ('public', 'private') loop
    execute 'revoke all on function ' || r.f || ' from public, anon, authenticated'; if r.s = 'public' then execute 'grant execute on function ' || r.f || ' to authenticated'; end if;
  end loop;
end $do$;
notify pgrst, 'reload schema';
