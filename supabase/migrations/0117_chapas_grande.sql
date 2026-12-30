-- Fútbol Chapa grande: tienda propia, cosas del pase, carrera con divisiones y copas, retos y entrenamiento
insert into public.accessories (kind, style, name, price, active, exclusive, theme)
select v.k, v.s, v.n, v.p, v.a, true, v.t from (values
  ('kchapa','enero','Corona de Oriente',250,true,'enero'),
  ('kcampo','enero','Plaza de Oriente',400,true,'enero'),
  ('kestela','enero','Polvo de estrellas',250,true,'enero'),
  ('kflecha','enero','Flecha real',200,true,'enero'),
  ('kchapa','febrero','Aro de purpurina',250,true,'febrero'),
  ('kcampo','febrero','La comparsa',400,true,'febrero'),
  ('kestela','febrero','Serpentinas al aire',250,true,'febrero'),
  ('kflecha','febrero','Flecha de carnaval',200,true,'febrero'),
  ('kchapa','marzo','Aro de pólvora',250,true,'marzo'),
  ('kcampo','marzo','Plaza de la falla',400,true,'marzo'),
  ('kestela','marzo','Mecha encendida',250,true,'marzo'),
  ('kflecha','marzo','Flecha de fuego',200,true,'marzo'),
  ('kchapa','abril','Aro de lunares',250,true,'abril'),
  ('kcampo','abril','El Real de la Feria',400,true,'abril'),
  ('kestela','abril','Farolillos en fila',250,true,'abril'),
  ('kflecha','abril','Flecha de feria',200,true,'abril'),
  ('kchapa','mayo','Aro de pétalos',250,true,'mayo'),
  ('kcampo','mayo','Patio de flores',400,true,'mayo'),
  ('kestela','mayo','Pétalos al viento',250,true,'mayo'),
  ('kflecha','mayo','Flecha florida',200,true,'mayo'),
  ('kchapa','junio','Aro de brasas',250,true,'junio'),
  ('kcampo','junio','Noche de hogueras',400,true,'junio'),
  ('kestela','junio','Pavesas',250,true,'junio'),
  ('kflecha','junio','Flecha de brasas',200,true,'junio'),
  ('kchapa','julio','Aro flotador',250,true,'julio'),
  ('kcampo','julio','El chiringuito',400,true,'julio'),
  ('kestela','julio','Salpicón',250,true,'julio'),
  ('kflecha','julio','Flecha de playa',200,true,'julio'),
  ('kchapa','agosto','Aro de discoteca',250,true,'agosto'),
  ('kcampo','agosto','La verbena',400,true,'agosto'),
  ('kestela','agosto','Notas al aire',250,true,'agosto'),
  ('kflecha','agosto','Flecha de verbena',200,true,'agosto'),
  ('kchapa','septiembre','Aro de barrica',250,true,'septiembre'),
  ('kcampo','septiembre','La viña',400,true,'septiembre'),
  ('kestela','septiembre','Uvas rodando',250,true,'septiembre'),
  ('kflecha','septiembre','Flecha de vendimia',200,true,'septiembre'),
  ('kchapa','octubre','Aro de calabaza',250,true,'octubre'),
  ('kcampo','octubre','El cementerio',400,true,'octubre'),
  ('kestela','octubre','Espíritus',250,true,'octubre'),
  ('kflecha','octubre','Flecha embrujada',200,true,'octubre'),
  ('kchapa','noviembre','Aro de hojas',250,true,'noviembre'),
  ('kcampo','noviembre','El castañar',400,true,'noviembre'),
  ('kestela','noviembre','Hojas al viento',250,true,'noviembre'),
  ('kflecha','noviembre','Flecha de otoño',200,true,'noviembre'),
  ('kchapa','diciembre','Aro de acebo',250,true,'diciembre'),
  ('kcampo','diciembre','El mercadillo',400,true,'diciembre'),
  ('kestela','diciembre','Copos',250,true,'diciembre'),
  ('kflecha','diciembre','Flecha navideña',200,true,'diciembre'),
  ('kchapa','cobre','De cobre',120,true,null),
  ('kchapa','barberia','De barbería',160,true,null),
  ('kchapa','leopardo','Leopardo',200,true,null),
  ('kchapa','hielo','De hielo',220,true,null),
  ('kchapa','plata','De plata',260,true,null),
  ('kchapa','neon','Neón',300,true,null),
  ('kchapa','galaxia','Galaxia',360,true,null),
  ('kchapa','oro','De oro',500,true,null),
  ('kcampo','salon','El salón',300,true,null),
  ('kcampo','azotea','La azotea',350,true,null),
  ('kcampo','futbolin','El futbolín',400,true,null),
  ('kcampo','luna','La luna',500,true,null),
  ('kestela','humo','Humo',120,true,null),
  ('kestela','burbujas','Burbujas',160,true,null),
  ('kestela','corazones','Corazones',180,true,null),
  ('kestela','rayo','Rayo',240,true,null),
  ('kestela','fuego','Fuego',280,true,null),
  ('kestela','arcoiris','Arcoíris',340,true,null),
  ('kflecha','tiza','De tiza',80,true,null),
  ('kflecha','tigre','De tigre',140,true,null),
  ('kflecha','neon','Neón',180,true,null),
  ('kflecha','arcoiris','Arcoíris',240,true,null),
  ('cbalon','papel','Bola de papel',80,true,null),
  ('cbalon','tenis','Pelota de tenis',120,true,null),
  ('cbalon','canica','Canica',140,true,null),
  ('cbalon','naranja','Media naranja',160,true,null),
  ('cbalon','sandia','Sandía',200,true,null),
  ('cbalon','disco','Bola de espejos',320,true,null),
  ('cgol','pipas','Lluvia de pipas',100,true,null),
  ('cgol','aviones','Aviones de papel',140,true,null),
  ('cgol','corazones','Corazones',180,true,null),
  ('cgol','musica','Música',200,true,null),
  ('cgol','estrellas','Estrellas',240,true,null),
  ('cgol','billetes','Billetes',340,true,null),
  ('kchapa','copa1','Aro del Recreo',100,false,null),
  ('kchapa','copa2','Aro Relámpago',150,false,null),
  ('kchapa','copa3','Aro de los Valientes',200,false,null),
  ('kchapa','copa4','Aro Gigante',250,false,null),
  ('kchapa','copa5','Aro Loco',300,false,null),
  ('kchapa','campeon','Campeón de la Superliga',500,false,null)) v (k, s, n, p, a, t)
where not exists (select 1 from public.accessories a where a.kind = v.k and a.style = v.s);

create table if not exists private.ch_carrera (user_id uuid primary key references public.profiles(id) on delete cascade, div int not null default 1, temp int not null default 1, jor int not null default 0, res jsonb not null default '[]', mejor int not null default 1, titulos int not null default 0, copas jsonb not null default '{}', retos jsonb not null default '{}', mejoras int[] not null default '{0,0,0,0}', at timestamptz not null default now());
alter table private.ch_carrera enable row level security;

-- Estrellas: las de los retos, 5 por ascenso, 8 por copa (2 si la repites) y 5 por Superliga, menos lo gastado en entrenar
create or replace function private.ch_estrellas(c private.ch_carrera) returns int language sql stable set search_path to '' as $$
  select coalesce((select sum(value::int) from jsonb_each_text(c.retos)), 0)::int + 5 * (c.mejor - 1) + 5 * c.titulos + coalesce((select sum(6 + 2 * (value ->> 'n')::int) from jsonb_each(c.copas) where (value ->> 'n')::int > 0), 0)::int - coalesce((select sum((array[0, 3, 9, 19, 34, 56])[m + 1]) from unnest(c.mejoras) m), 0)::int $$;
create or replace function private.ch_mi_carrera(uid uuid) returns json language sql stable security definer set search_path to '' as $$
  select coalesce((select json_build_object('div', c.div, 'temp', c.temp, 'jor', c.jor, 'res', c.res, 'mejor', c.mejor, 'titulos', c.titulos, 'copas', c.copas, 'retos', c.retos, 'mejoras', c.mejoras, 'estrellas', private.ch_estrellas(c)) from private.ch_carrera c where c.user_id = uid), json_build_object('div', 1, 'temp', 1, 'jor', 0, 'res', '[]'::json, 'mejor', 1, 'titulos', 0, 'copas', '{}'::json, 'retos', '{}'::json, 'mejoras', '[0,0,0,0]'::json, 'estrellas', 0)) $$;

create or replace function public.ch_inicio() returns json language sql stable security definer set search_path to '' as $$
  select case when private.is_member() then json_build_object('bits', (select bits from public.profiles where id = auth.uid()), 'nombre', (select display_name from public.profiles where id = auth.uid()),
    'cartas', (select coalesce(json_agg(c order by o), '[]') from private.ch_equipos e, unnest(e.cartas) with ordinality x(c, o) where e.user_id = auth.uid() and exists (select 1 from public.owned_cards w where w.user_id = auth.uid() and w.card_id = c)),
    'tema', (select c.theme from private.current_pass() c), 'cosas', (select coalesce(json_agg(json_build_object('id', a.id, 'k', a.kind, 's', a.style)), '[]') from public.user_accessories u join public.accessories a on a.id = u.accessory_id where u.user_id = auth.uid() and a.kind in ('cbalon', 'cgol', 'kchapa', 'kcampo', 'kestela', 'kflecha')),
    'puesto', (select coalesce(json_object_agg(e.key, e.value ->> 's'), '{}') from public.profiles pr, jsonb_each(pr.look) e where pr.id = auth.uid() and e.key in ('cbalon', 'cgol', 'kchapa', 'kcampo', 'kestela', 'kflecha')),
    'tienda', (select coalesce(json_agg(json_build_object('id', a.id, 'k', a.kind, 's', a.style, 'n', a.name, 'p', a.price, 'pase', a.theme is not null, 'gana', not a.active, 'mio', m.mio) order by m.mio desc, a.theme is not null desc, not a.active, a.price), '[]') from public.accessories a, lateral (select exists (select 1 from public.user_accessories u where u.user_id = auth.uid() and u.accessory_id = a.id) mio) m where a.kind in ('cbalon', 'cgol', 'kchapa', 'kcampo', 'kestela', 'kflecha') and (m.mio or a.theme is null or a.theme = (select c.theme from private.current_pass() c))),
    'liga', private.ch_mi_carrera(auth.uid()),
    'ligas', (select coalesce(json_agg(json_build_object('who', p.display_name, 'me', p.id = auth.uid(), 'div', c.mejor, 't', c.titulos, 'r', (select coalesce(sum(value::int), 0) from jsonb_each_text(c.retos))) order by c.titulos desc, c.mejor desc, c.at), '[]') from private.ch_carrera c join public.profiles p on p.id = c.user_id),
    'semana', (select coalesce(json_agg(json_build_object('who', p.display_name, 'me', p.id = auth.uid(), 'g', x.g, 't', x.t) order by x.g desc, x.t desc), '[]') from (select user_id, count(*) filter (where gana) g, sum(goles) t from private.ch_partidos where week = private.week_of(private.today()) group by 1) x join public.profiles p on p.id = x.user_id),
    'salas', (select coalesce(json_agg(json_build_object('id', r.id, 'map', r.map, 'who', p.display_name, 'n', (select count(*) from private.zt_in i where i.room = r.id and i.state = 'in' and i.at > now() - interval '25 seconds')) order by r.created_at desc), '[]') from private.zt_rooms r join public.profiles p on p.id = r.host join private.zt_in h on h.room = r.id and h.user_id = r.host and h.state = 'in' and h.at > now() - interval '25 seconds' where r.map like 'co:chapa:%' and r.status = 'open' and r.host <> auth.uid())) end $$;

create or replace function public.ch_compra(p_id uuid) returns void language plpgsql security definer set search_path to '' as $function$
declare p public.profiles; a public.accessories; begin
  if not private.is_member() then raise exception 'NO_MEMBER'; end if; select * into p from public.profiles where id = auth.uid() for update;
  select * into a from public.accessories where id = p_id and active and theme is null and kind in ('cbalon', 'cgol', 'kchapa', 'kcampo', 'kestela', 'kflecha'); if not found then raise exception 'NO_PRODUCT'; end if;
  if exists (select 1 from public.user_accessories where user_id = p.id and accessory_id = a.id) then raise exception 'HAVE_IT'; end if; if p.bits < a.price then raise exception 'NO_BITS'; end if;
  update public.profiles set bits = bits - a.price where id = p.id; insert into public.user_accessories (user_id, accessory_id) values (p.id, a.id);
end $function$;

-- Empezar un partido de liga o de copa: el servidor apunta de qué jornada es
create or replace function public.ch_juega(p_tipo text, p_n int) returns uuid language plpgsql security definer set search_path to '' as $function$
declare uid uuid := auth.uid(); c private.ch_carrera; i uuid; m text; q jsonb; begin
  if not private.is_member() then raise exception 'NO_MEMBER'; end if; insert into private.ch_carrera (user_id) values (uid) on conflict do nothing; select * into c from private.ch_carrera where user_id = uid;
  if p_tipo = 'liga' then m := format('bot:liga:%s:%s:%s:%s', c.div, c.temp, c.jor, case when c.div <= 3 then 0 when c.div <= 6 then 1 else 2 end);
  elsif p_tipo = 'copa' and p_n between 1 and 5 then if c.mejor < 2 * p_n then raise exception 'BAD_GAME'; end if; q := coalesce(c.copas -> p_n::text, '{}'); m := format('bot:copa:%s:%s:%s:%s', p_n, coalesce(q ->> 't', '0'), coalesce(q ->> 'r', '0'), (array[0, 1, 1, 2, 2])[p_n]);
  else raise exception 'BAD_GAME'; end if;
  insert into public.game_runs (user_id, game, day, daily, map) values (uid, 'chapas', private.today(), false, m) returning id into i; return i;
end $function$;

create or replace function private.ch_da(uid uuid, k text, s text) returns boolean language plpgsql security definer set search_path to '' as $function$
declare n int; begin insert into public.user_accessories (user_id, accessory_id) select uid, a.id from public.accessories a where a.kind = k and a.style = s on conflict do nothing; get diagnostics n = row_count; return n > 0; end $function$;

-- Después de guardar el partido: mueve la liga o la copa. Los demás partidos de la jornada los juega el servidor
create or replace function public.ch_avanza(p_run uuid) returns json language plpgsql security definer set search_path to '' as $function$
declare uid uuid := auth.uid(); c private.ch_carrera; g private.ch_partidos; m text[]; q jsonb; j jsonb; k int; x int[]; a int; b int; gana int; pos int; nb int := 0; sube boolean := false; item text; fin json; r int; n int; t int; w numeric;
begin
  select * into c from private.ch_carrera where user_id = uid for update; if not found then raise exception 'BAD_RUN'; end if;
  select * into g from private.ch_partidos where run = p_run and user_id = uid; if not found then raise exception 'BAD_RUN'; end if;
  select string_to_array(map, ':') into m from public.game_runs where id = p_run;
  if m[2] = 'liga' then
    if m[3]::int <> c.div or m[4]::int <> c.temp or m[5]::int <> c.jor then raise exception 'BAD_RUN'; end if;
    j := jsonb_build_array(jsonb_build_array(0, c.jor + 1, g.fav, g.con));
    for k in 0..1 loop
      x := (array[[2, 5], [3, 4], [3, 1], [4, 5], [4, 2], [5, 1], [5, 3], [1, 2], [1, 4], [2, 3]])[c.jor * 2 + k + 1 : c.jor * 2 + k + 1][1:2]; a := x[1][1]; b := x[1][2];
      w := 0.5 + 0.09 * (a - b); gana := floor(random() * 3); j := j || jsonb_build_array(case when random() < w then jsonb_build_array(a, b, 3, gana) else jsonb_build_array(a, b, gana, 3) end);
    end loop;
    c.res := c.res || jsonb_build_array(j); c.jor := c.jor + 1;
    if c.jor >= 5 then
      with p as (select (z ->> 0)::int e, (z ->> 2)::int f, (z ->> 3)::int s from jsonb_array_elements(c.res) d, jsonb_array_elements(d) z union all select (z ->> 1)::int, (z ->> 3)::int, (z ->> 2)::int from jsonb_array_elements(c.res) d, jsonb_array_elements(d) z),
        tt as (select e, sum(case when f > s then 3 when f = s then 1 else 0 end) pt, sum(f - s) df, sum(f) gf from p group by e)
      select y.o into pos from (select e, row_number() over (order by pt desc, df desc, gf desc, e) o from tt) y where y.e = 0;
      fin := json_build_object('res', c.res, 'div', c.div, 'pos', pos);
      if pos = 1 then nb := nb + 20 + 5 * c.div; end if;
      if c.div < 10 and pos <= 2 then sube := true; if c.div + 1 > c.mejor then nb := nb + 40 + 10 * c.div; c.mejor := c.div + 1; end if; c.div := c.div + 1;
      elsif c.div = 10 and pos = 1 then c.titulos := c.titulos + 1; nb := nb + case when c.titulos = 1 then 300 else 60 end; if private.ch_da(uid, 'kchapa', 'campeon') then item := 'campeon'; end if; end if;
      c.temp := c.temp + 1; c.jor := 0; c.res := '[]';
    end if;
  elsif m[2] = 'copa' then
    k := m[3]::int; q := coalesce(c.copas -> m[3], '{}'); t := coalesce((q ->> 't')::int, 0); r := coalesce((q ->> 'r')::int, 0); n := coalesce((q ->> 'n')::int, 0);
    if m[4]::int <> t or m[5]::int <> r then raise exception 'BAD_RUN'; end if;
    if g.gana and r < 3 then r := r + 1; fin := json_build_object('copa', k, 'pasa', true);
    elsif g.gana then n := n + 1; r := 0; t := t + 1; nb := case when n = 1 then 60 + 40 * k else 25 end; if private.ch_da(uid, 'kchapa', 'copa' || k) then item := 'copa' || k; end if; fin := json_build_object('copa', k, 'campeon', true);
    else r := 0; t := t + 1; fin := json_build_object('copa', k, 'fuera', true); end if;
    c.copas := c.copas || jsonb_build_object(m[3], jsonb_build_object('r', r, 'n', n, 't', t));
  else raise exception 'BAD_RUN'; end if;
  update private.ch_carrera set div = c.div, temp = c.temp, jor = c.jor, res = c.res, mejor = c.mejor, titulos = c.titulos, copas = c.copas, at = now() where user_id = uid;
  if nb > 0 then update public.profiles set bits = bits + nb where id = uid; end if;
  return json_build_object('fin', fin, 'sube', sube, 'bits', nb, 'item', item);
end $function$;

-- Retos: 60, con hasta 3 estrellas. 3 bits por estrella nueva
create or replace function public.ch_reto(p_n int, p_est int) returns json language plpgsql security definer set search_path to '' as $function$
declare uid uuid := auth.uid(); c private.ch_carrera; a int; nb int; begin
  if not private.is_member() then raise exception 'NO_MEMBER'; end if; if p_n is null or p_est is null or p_n not between 1 and 60 or p_est not between 1 and 3 then raise exception 'BAD_SCORE'; end if;
  insert into private.ch_carrera (user_id) values (uid) on conflict do nothing; select * into c from private.ch_carrera where user_id = uid for update; a := coalesce((c.retos ->> p_n::text)::int, 0);
  if a = 0 and p_n > (select count(*) from jsonb_object_keys(c.retos)) + 3 then raise exception 'BAD_RUN'; end if;
  nb := 3 * greatest(0, p_est - a); if nb > 0 then update private.ch_carrera set retos = retos || jsonb_build_object(p_n::text, p_est) where user_id = uid; update public.profiles set bits = bits + nb where id = uid; end if;
  return json_build_object('bits', nb);
end $function$;
create or replace function public.ch_mejora(p_i int) returns void language plpgsql security definer set search_path to '' as $function$
declare c private.ch_carrera; n int; begin
  if p_i is null or p_i not between 1 and 4 then raise exception 'NO_PRODUCT'; end if; select * into c from private.ch_carrera where user_id = auth.uid() for update; if not found then raise exception 'NO_STARS'; end if;
  n := c.mejoras[p_i]; if n >= 5 then raise exception 'HAVE_IT'; end if; if private.ch_estrellas(c) < (array[3, 6, 10, 15, 22])[n + 1] then raise exception 'NO_STARS'; end if;
  update private.ch_carrera set mejoras[p_i] = n + 1 where user_id = auth.uid();
end $function$;
revoke all on function private.ch_estrellas(private.ch_carrera), private.ch_mi_carrera(uuid), private.ch_da(uuid, text, text) from public, anon, authenticated;
revoke all on function public.ch_compra(uuid), public.ch_juega(text, int), public.ch_avanza(uuid), public.ch_reto(int, int), public.ch_mejora(int) from public, anon; grant execute on function public.ch_compra(uuid), public.ch_juega(text, int), public.ch_avanza(uuid), public.ch_reto(int, int), public.ch_mejora(int) to authenticated;

do $d$
declare d text; n text; p public.passes; r jsonb; x record; a uuid;
begin
  d := pg_get_functiondef('public.equip'::regproc); if position('kchapa' in d) = 0 then n := replace(d, '''cestela'', ''cgol'')', '''cestela'', ''cgol'', ''kchapa'', ''kcampo'', ''kestela'', ''kflecha'')'); if n = d then raise exception 'equip'; end if; execute n; end if;
  d := pg_get_functiondef('public.looks'::regproc); if position('kchapa' in d) = 0 then n := replace(d, '- ''zlapida'')', '- ''zlapida'' - ''kchapa'' - ''kcampo'' - ''kestela'' - ''kflecha'')'); if n = d then raise exception 'looks'; end if; execute n; end if;
  -- Al pase de enero, sin quitar nada. Quien ya tuviera recogido ese nivel lo recibe directamente
  for p in select * from public.passes where theme = 'enero' and ends_at > now() for update loop
    r := p.rewards;
    for x in select * from (values (13, 'kchapa'), (18, 'kestela'), (23, 'kflecha'), (27, 'kcampo')) v (l, k) loop
      select id into a from public.accessories where kind = x.k and style = 'enero';
      continue when a is null or x.l > jsonb_array_length(r) or r::text like '%' || a || '%';
      r := private.pass_add_item(r, x.l - 1, x.k, 'enero'); if r is null or r::text not like '%' || a || '%' then raise exception 'pase %', x.l; end if;
      insert into public.user_accessories (user_id, accessory_id) select u.user_id, a from public.user_passes u where u.pass_id = p.id and u.paid and ('p' || x.l) = any (u.claimed) on conflict do nothing;
    end loop;
    update public.passes set rewards = r where id = p.id;
  end loop;
end $d$;
notify pgrst, 'reload schema';
