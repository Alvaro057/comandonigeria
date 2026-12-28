-- Pase de pago mejorado (tapetes de temporada, premios dobles, nivel 1 al activarlo) y regalo diario en la tienda
insert into public.accessories (kind, style, name, price, exclusive, theme, created_at) select 'mat', k, n, 200, true, k, '2026-12-01' from (values ('enero', 'Caravana de Oriente'), ('febrero', 'Pista de Carnaval'), ('marzo', 'Noche de la cremà'), ('abril', 'El real de la feria'), ('mayo', 'Patio de flores'), ('junio', 'Hoguera en la playa'), ('julio', 'Toallas al sol'), ('agosto', 'Plaza de la verbena'), ('septiembre', 'Viñedo al atardecer'), ('octubre', 'Cementerio viejo'), ('noviembre', 'Bosque de castaños'), ('diciembre', 'Valle nevado')) v(k, n);
-- Un nivel puede dar varias cosas: la principal y, en "plus", las demás
create function private.reward_view(g jsonb) returns jsonb language sql stable security definer set search_path to '' as $$
  select case when jsonb_typeof(g) is distinct from 'object' then g else g || case when g ->> 'k' = 'acc' then coalesce((select jsonb_build_object('kind', a.kind, 'style', a.style, 'name', a.name, 'image', a.image_path, 'c', private.title_look(a)) from public.accessories a where a.id = (g ->> 'a')::uuid), '{}') else '{}' end
    || case when jsonb_typeof(g -> 'plus') = 'array' then jsonb_build_object('plus', (select coalesce(jsonb_agg(case when x ->> 'k' = 'acc' then x || (select jsonb_build_object('kind', a.kind, 'style', a.style, 'name', a.name, 'image', a.image_path, 'c', private.title_look(a)) from public.accessories a where a.id = (x ->> 'a')::uuid) else x end order by o), '[]') from jsonb_array_elements(g -> 'plus') with ordinality e(x, o))) else '{}' end end; $$;
create or replace function private.rewards_view(rs jsonb) returns jsonb language sql stable security definer set search_path to '' as $$
  select jsonb_agg(jsonb_build_object('f', private.reward_view(x -> 'f'), 'p', private.reward_view(x -> 'p')) order by o) from jsonb_array_elements(rs) with ordinality e(x, o); $$;
create or replace function private.pass_collect(uid uuid, pid uuid, only_key text) returns jsonb language plpgsql security definer set search_path to '' as $$
declare p public.passes; u public.user_passes; lvl int; g jsonb; x jsonb; t text; k text; got jsonb := '[]'; a public.accessories; newk text[] := '{}';
begin
  select * into p from public.passes where id = pid; select * into u from public.user_passes where user_id = uid and pass_id = pid for update; if not found then return got; end if;
  for lvl in 1..least(jsonb_array_length(p.rewards), u.points / p.step) loop
    foreach t in array array['f', 'p'] loop
      k := t || lvl; g := p.rewards -> (lvl - 1) -> t;
      continue when g is null or jsonb_typeof(g) <> 'object' or (t = 'p' and not u.paid) or k = any (u.claimed) or (only_key is not null and k <> only_key);
      for x in select g - 'plus' union all select value from jsonb_array_elements(case when jsonb_typeof(g -> 'plus') = 'array' then g -> 'plus' else '[]' end) loop
        if x ->> 'k' = 'acc' then
          select * into a from public.accessories where id = (x ->> 'a')::uuid;
          if found then insert into public.user_accessories (user_id, accessory_id) values (uid, a.id) on conflict do nothing; if not found then perform private.give(uid, 'bits', 60); got := got || '{"k": "bits", "n": 60}'::jsonb; else got := got || jsonb_build_object('k', 'acc', 'name', a.name, 'kind', a.kind); end if; end if;
        else perform private.give(uid, x ->> 'k', (x ->> 'n')::int); got := got || x; end if;
      end loop;
      newk := newk || k;
    end loop;
  end loop;
  update public.user_passes set claimed = claimed || newk where user_id = uid and pass_id = pid;
  return got;
end $$;
-- Al activarlo ya se está en el nivel 1: el primer premio, al momento
create or replace function private.pass_buy(uid uuid) returns void language plpgsql security definer set search_path to '' as $$
declare p public.passes := private.current_pass();
begin
  if p.id is null then raise exception 'NO_PASS'; end if;
  insert into public.user_passes as u (user_id, pass_id, paid, points) values (uid, p.id, true, p.step) on conflict (user_id, pass_id) do update set paid = true, points = greatest(u.points, p.step);
end $$;
alter table public.profiles add column gift_day date;
create function public.claim_gift() returns json language plpgsql security definer set search_path to '' as $$
declare r numeric := random(); k text; n int;
begin
  update public.profiles set gift_day = private.today() where id = auth.uid() and gift_day is distinct from private.today(); if not found then raise exception 'CLAIMED'; end if;
  k := case when r < 0.5 then 'dust' when r < 0.8 then 'crowns' else 'bits' end; n := case k when 'dust' then 15 + floor(random() * 16) when 'crowns' then 3 + floor(random() * 6) else 5 + floor(random() * 6) end;
  perform private.give(auth.uid(), k, n); return json_build_object('k', k, 'n', n);
end $$;
do $$ declare p record; d text; f text; begin
  for p in select * from (values
    (1, 'public.save_pass(jsonb)', 'jsonb_array_elements(p_pass -> ''rewards'') r, jsonb_each(r) e where', 'jsonb_array_elements(p_pass -> ''rewards'') r, lateral (select value from jsonb_each(r) union all select pl from jsonb_each(r) w, jsonb_array_elements(case when jsonb_typeof(w.value -> ''plus'') = ''array'' then w.value -> ''plus'' else ''[]'' end) pl) e where'),
    (2, 'private.state_more(uuid)', '''theme'', s.theme,', '''theme'', s.theme, ''gift'', p.gift_day is distinct from private.today(),')
  ) v(i, sig, a, b) order by i loop
    d := replace(pg_get_functiondef(p.sig::regprocedure), chr(13), ''); f := replace(d, p.a, p.b); if f = d then raise exception 'sin cambios: % %', p.i, p.sig; end if; execute f;
  end loop; end $$;
-- El pase que ya está en marcha pasa al reparto nuevo, solo si nadie ha recogido ni pagado nada
do $$ declare ps public.passes; T jsonb := '{}'; tt text[]; R jsonb := '[]'; F jsonb; Q jsonb; g jsonb; begin
  for ps in select * from public.passes x where x.status = 'published' and not x.closed and x.theme is not null and jsonb_array_length(x.rewards) = 30 and not exists (select 1 from public.user_passes u where u.pass_id = x.id and (u.paid or u.points >= x.step or cardinality(u.claimed) > 0)) loop
    select jsonb_object_agg(kind, jsonb_build_object('k', 'acc', 'a', id)) into T from public.accessories where theme = ps.theme and kind <> 'title';
    select array_agg(id::text order by name = 'Cuarto Rey Mago', name) into tt from public.accessories where theme = ps.theme and kind = 'title';
    continue when cardinality(tt) < 3 or not (T ?& array['frame', 'back', 'mat', 'fx', 'banner', 'cardframe']);
    F := '{"3": ["dust", 15], "6": ["bits", 5], "9": ["crowns", 5], "12": ["dust", 20], "15": ["pack", 1], "18": ["bits", 5], "21": ["crowns", 5], "24": ["dust", 25], "27": ["bits", 10], "30": ["pack", 1]}';
    Q := '{"2": ["crowns", 25], "3": ["dust", 100], "4": ["bits", 40], "6": ["pack", 1], "7": ["crowns", 30], "8": ["special", 1], "9": ["dust", 120], "11": ["bits", 50], "12": ["pack", 1], "13": ["special", 1], "14": ["crowns", 35], "16": ["dust", 150], "17": ["bits", 50], "18": ["special", 1], "19": ["pack", 2], "21": ["crowns", 40], "22": ["dust", 150], "23": ["special", 1], "24": ["crowns", 40], "26": ["pack", 2], "27": ["special", 1], "29": ["bits", 60]}';
    R := '[]';
    for l in 1..30 loop
      g := case l when 1 then (T -> 'frame') || '{"plus": [{"k": "special", "n": 1}]}' when 5 then jsonb_build_object('k', 'acc', 'a', tt[1]) when 10 then T -> 'fx' when 15 then T -> 'mat' when 20 then T -> 'banner' when 25 then T -> 'cardframe' when 28 then jsonb_build_object('k', 'acc', 'a', tt[2])
        when 30 then (T -> 'back') || jsonb_build_object('plus', jsonb_build_array(jsonb_build_object('k', 'acc', 'a', tt[3]), jsonb_build_object('k', 'special', 'n', 3))) else jsonb_build_object('k', Q -> l::text ->> 0, 'n', (Q -> l::text ->> 1)::int) end;
      R := R || jsonb_build_object('f', case when F ? l::text then jsonb_build_object('k', F -> l::text ->> 0, 'n', (F -> l::text ->> 1)::int) end, 'p', g);
    end loop;
    update public.passes set rewards = R where id = ps.id;
  end loop; end $$;
revoke all on function private.reward_view(jsonb), public.claim_gift() from public, anon, authenticated;
grant execute on function public.claim_gift() to authenticated;
notify pgrst, 'reload schema';
