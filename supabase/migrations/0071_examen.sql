-- Los puntos dan derecho a examen; el cinturón se gana venciendo al examinador. Dos intentos al día. Nivel 10 + cinturón
alter table private.belts add column if not exists belt int not null default 0, add column if not exists ex_day date, add column if not exists ex_n int not null default 0;
create or replace function private.tat_now(z private.belts) returns int language sql immutable set search_path to '' as $$ select case when z.black_at is not null then 8 else least(z.belt, 7) end $$;
-- Cinturón al que puede optar ahora, o nada
create or replace function private.tat_exam(z private.belts) returns int language sql immutable set search_path to '' as $$ select case when z.black_at is null and z.belt < 7 and private.tat_belt(z.pts, false) > z.belt then z.belt + 1 end $$;
create or replace function private.tat_belt_of(uid uuid) returns int language sql stable security definer set search_path to '' as $$ select coalesce((select private.tat_now(z) from private.belts z where z.user_id = uid), 0) $$;
do $do$ declare f text; g text; o text := 'private.tat_belt(z.pts, z.black_at is not null)'; r record; begin
  f := replace(pg_get_functiondef('private.tat_end(private.tatami, text)'::regprocedure), chr(13), '');
  g := replace(replace(f, o, 'private.tat_now(z)'), 'private.tat_belt(z.pts + add_, z.black_at is not null)', 'private.tat_now(z)');
  g := replace(g, '    elsif ok and w <> ''x'' then', '    elsif d.level > 10 then' || chr(10) || '      if w = ''a'' then z.belt := greatest(z.belt, d.level - 10); end if; ex := jsonb_build_object(''left'', greatest(0, 2 - z.ex_n));' || chr(10) || '    elsif ok and w <> ''x'' then');
  g := replace(g, 'black_at = z.black_at,', 'black_at = z.black_at, belt = z.belt,'); if g not like '%d.level > 10%' or g not like '%belt = z.belt%' or g like '%z.pts + add_, z.black%' then raise exception 'end'; end if; execute g;

  f := replace(pg_get_functiondef('private.tat_step(private.tatami)'::regprocedure), chr(13), ''); g := replace(f, '0.85, 0.95])[d.level]', '0.85, 0.95, 0, 0.3, 0.45, 0.55, 0.65, 0.75, 0.85, 0.92])[d.level]'); if g = f then raise exception 'step'; end if; execute g;
  f := replace(pg_get_functiondef('private.tat_tidy(uuid, boolean)'::regprocedure), chr(13), ''); g := replace(f, 'if d.level = 9 then', 'if d.level >= 9 then'); if g = f then raise exception 'tidy'; end if; execute g;
  f := replace(pg_get_functiondef('public.tat_claim()'::regprocedure), chr(13), ''); g := replace(f, o, 'private.tat_now(z)'); if g = f then raise exception 'claim'; end if; execute g;
  f := replace(pg_get_functiondef('public.tat_home()'::regprocedure), chr(13), ''); g := replace(f, o, 'private.tat_now(z)');
  g := replace(g, '''master'', case', '''exam'', case when private.tat_exam(z) is not null then jsonb_build_object(''to'', private.tat_exam(z), ''left'', 2 - case when z.ex_day = private.today() then z.ex_n else 0 end) end, ''master'', case'); if g not like '%tat_exam%' or g like '%' || o || '%' then raise exception 'home'; end if; execute g;
  f := replace(pg_get_functiondef('public.tat_bot(integer)'::regprocedure), chr(13), ''); g := replace(f, o, 'private.tat_now(z)');
  g := replace(g, 'if p_level = 9 then' || chr(10), 'if p_level > 10 then' || chr(10) || '    if private.tat_exam(z) is distinct from p_level - 10 then raise exception ''NO_USER''; end if;' || chr(10) || '    if z.ex_day is distinct from private.today() then z.ex_n := 0; end if; if z.ex_n >= 2 then raise exception ''EXAM_DAY''; end if;' || chr(10) || '    update private.belts set ex_day = private.today(), ex_n = z.ex_n + 1 where user_id = uid;' || chr(10) || '  elsif p_level = 9 then' || chr(10));
  g := replace(g, 'case when p_level = 9 then 22 else', 'case when p_level = 9 then 22 when p_level > 10 then least(21, 17 + (p_level - 10) / 2) else'); if g not like '%EXAM_DAY%' or g not like '%least(21%' or g like '%' || o || '%' then raise exception 'bot'; end if; execute g;
  f := replace(pg_get_functiondef('public.tat_launch()'::regprocedure), chr(13), ''); g := replace(f, 'set pts = 0, got = 0,', 'set pts = 0, belt = 0, ex_day = null, ex_n = 0, got = 0,'); if g = f then raise exception 'launch'; end if; execute g;
  f := replace(pg_get_functiondef('private.state_more(uuid)'::regprocedure), chr(13), '');
  g := replace(f, '''belt'', private.tat_belt(coalesce(z.pts, 0), z.black_at is not null), ''ready'', private.tat_belt(coalesce(z.pts, 0), z.black_at is not null) - coalesce(z.got, 0))', '''belt'', private.tat_belt_of(p.id), ''ready'', private.tat_belt_of(p.id) - coalesce(z.got, 0), ''exam'', case when z.user_id is not null and not (z.ex_day is not distinct from private.today() and z.ex_n >= 2) then private.tat_exam(z) end)'); if g = f then raise exception 'state'; end if; execute g;
  for r in select p.oid::regprocedure as f, n.nspname as s from pg_proc p join pg_namespace n on n.oid = p.pronamespace where p.proname like 'tat\_%' and n.nspname in ('public', 'private') loop
    execute 'revoke all on function ' || r.f || ' from public, anon, authenticated'; if r.s = 'public' then execute 'grant execute on function ' || r.f || ' to authenticated'; end if;
  end loop;
end $do$;
notify pgrst, 'reload schema';
