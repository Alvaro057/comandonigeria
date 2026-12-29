-- Avance de cada uno en cada mapa de Ztarders: ronda más alta jugando solo y hasta qué paso del secreto ha llegado
create table private.zt_avance (user_id uuid not null references public.profiles(id) on delete cascade, map text not null, round int not null default 0, step int not null default 0, at timestamptz not null default now(), primary key (user_id, map));
alter table private.zt_avance enable row level security; revoke all on private.zt_avance from public, anon, authenticated;
insert into private.zt_avance (user_id, map, step) select distinct user_id, 'casino', 5 from private.zt_eggs;
create function public.zt_avanza(p_run uuid, p_map text, p_round int, p_step int) returns void language plpgsql security definer set search_path to '' as $$
declare r public.game_runs; q int;
begin
  select * into r from public.game_runs where id = p_run and user_id = auth.uid() and game = 'ztarders' and started_at > now() - interval '3 hours'; if not found or p_map !~ '^[a-z]{2,20}$' or p_step not between 0 and 12 then raise exception 'BAD_RUN'; end if;
  q := case when r.team is null then greatest(0, least(p_round, 2 + floor(extract(epoch from now() - r.started_at) / 12)::int)) else 0 end;
  insert into private.zt_avance as a (user_id, map, round, step) values (r.user_id, p_map, q, p_step) on conflict (user_id, map) do update set at = case when excluded.round > a.round then now() else a.at end, round = greatest(a.round, excluded.round), step = greatest(a.step, excluded.step);
end $$;
revoke all on function public.zt_avanza(uuid, text, int, int) from public, anon; grant execute on function public.zt_avanza(uuid, text, int, int) to authenticated;
do $$ declare d text; o text; begin
  o := replace(pg_get_functiondef('public.zt_inicio'::regproc), chr(13), ''); d := replace(o, '''open'', (select', '''mine'', (select coalesce(jsonb_object_agg(a.map, jsonb_build_object(''round'', a.round, ''step'', a.step)), ''{}'') from private.zt_avance a where a.user_id = auth.uid()), ''rounds'', (select coalesce(jsonb_agg(jsonb_build_object(''map'', a.map, ''who'', p.display_name, ''me'', p.id = auth.uid(), ''round'', a.round) order by a.round desc, a.at), ''[]'') from private.zt_avance a join public.profiles p on p.id = a.user_id where a.round > 0),
    ''open'', (select'); if d = o then raise exception 'I'; end if; execute d;
end $$;
notify pgrst, 'reload schema';
