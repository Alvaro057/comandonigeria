-- Pisa Alpargatas en directo: quien juega va contando sus aciertos y los demás lo ven con unos segundos de retraso
create table if not exists private.song_live (run uuid primary key references public.song_runs (id) on delete cascade, user_id uuid not null references public.profiles (id) on delete cascade, song_id uuid not null references public.songs (id) on delete cascade, diff text not null, vs uuid references private.song_vs (id) on delete set null, hits text not null default '', snap jsonb not null default '{}', done smallint not null default 0, at timestamptz not null default now());
create table if not exists private.song_watch (run uuid not null references private.song_live (run) on delete cascade, user_id uuid not null references public.profiles (id) on delete cascade, at timestamptz not null default now(), primary key (run, user_id));
create table if not exists private.song_cheer (id bigint generated always as identity primary key, run uuid not null references private.song_live (run) on delete cascade, user_id uuid not null references public.profiles (id) on delete cascade, e smallint not null check (e between 0 and 5), at timestamptz not null default now());
create index if not exists song_live_at on private.song_live (at); create index if not exists song_live_user on private.song_live (user_id); create index if not exists song_live_song on private.song_live (song_id); create index if not exists song_live_vs on private.song_live (vs); create index if not exists song_watch_user on private.song_watch (user_id); create index if not exists song_cheer_run on private.song_cheer (run, id); create index if not exists song_cheer_user on private.song_cheer (user_id);
alter table private.song_live enable row level security; alter table private.song_watch enable row level security; alter table private.song_cheer enable row level security; revoke all on private.song_live, private.song_watch, private.song_cheer from public, anon, authenticated;

create or replace function private.cheers_json(p_run uuid, p_since bigint, p_not uuid) returns jsonb language sql stable security definer set search_path to '' as $$
  select coalesce(jsonb_agg(jsonb_build_object('id', x.id, 'who', p.display_name, 'e', x.e) order by x.id), '[]') from (select * from private.song_cheer c where c.run = p_run and c.id > coalesce(p_since, 0) and c.user_id is distinct from p_not and c.at > now() - interval '15 seconds' order by c.id desc limit 8) x join public.profiles p on p.id = x.user_id $$;
create or replace function private.viewers(p_run uuid) returns int language sql stable security definer set search_path to '' as $$ select count(*)::int from private.song_watch where run = p_run and at > now() - interval '9 seconds' $$;
-- La persona que juega: manda lo nuevo y recibe cuántos miran y qué le dicen. p_done: 1 terminada, 2 dejada a medias
create or replace function public.live_beat(p_run uuid, p_from int, p_hits text, p_snap jsonb, p_since bigint, p_done int) returns jsonb language plpgsql security definer set search_path to '' as $$
declare uid uuid := auth.uid(); r public.song_runs; s jsonb;
begin
  select * into r from public.song_runs where id = p_run and user_id = uid and started_at > now() - interval '40 minutes'; if not found then raise exception 'BAD_RUN'; end if;
  if p_from not between 0 and 5000 or coalesce(p_hits, '') ~ '[^0-3]' or length(p_hits) > 1200 or p_done not between 0 and 2 then raise exception 'BAD_RUN'; end if;
  select jsonb_object_agg(k, coalesce((p_snap ->> k)::numeric::int, 0)) into s from unnest(array['ms', 'score', 'combo', 'run2', 'hot', 'cold']) k;
  insert into private.song_live as l (run, user_id, song_id, diff, vs, hits, snap, done) values (r.id, uid, r.song_id, r.diff, (select i.vs from private.song_vs_in i where i.run = r.id), coalesce(p_hits, ''), s, p_done)
    on conflict (run) do update set hits = left(left(l.hits, p_from) || coalesce(p_hits, ''), 5000), snap = excluded.snap, done = greatest(l.done, p_done), at = now();
  return jsonb_build_object('n', private.viewers(p_run), 'cheers', private.cheers_json(p_run, p_since, uid));
end $$;
create or replace function public.live_list() returns jsonb language sql stable security definer set search_path to '' as $$
  select case when private.is_member() then coalesce(jsonb_agg(jsonb_build_object('run', l.run, 'who', p.display_name, 'song', s.name, 'cover', s.cover_path, 'diff', l.diff, 'vs', l.vs, 'score', (l.snap ->> 'score')::int, 'left', greatest(0, round(s.secs - (l.snap ->> 'ms')::numeric / 1000)), 'n', private.viewers(l.run)) order by l.vs nulls last, (l.snap ->> 'score')::int desc), '[]') end
  from private.song_live l join public.profiles p on p.id = l.user_id join public.songs s on s.id = l.song_id where l.done = 0 and l.at > now() - interval '10 seconds' and l.user_id <> auth.uid() $$;
create or replace function public.live_watch(p_run uuid, p_from int, p_since bigint, p_first boolean) returns jsonb language plpgsql security definer set search_path to '' as $$
declare uid uuid := auth.uid(); l private.song_live; s public.songs;
begin
  if not private.is_member() then raise exception 'NO_MEMBER'; end if; select * into l from private.song_live where run = p_run; if not found or l.user_id = uid then raise exception 'LIVE_GONE'; end if;
  insert into private.song_watch as w (run, user_id) values (p_run, uid) on conflict (run, user_id) do update set at = now();
  update public.profiles set last_seen = now() where id = uid and (last_seen is null or last_seen < now() - interval '15 seconds');
  if p_first then select * into s from public.songs where id = l.song_id; end if;
  return jsonb_build_object('done', case when l.done = 0 and l.at < now() - interval '14 seconds' then 2 else l.done end, 'hits', substr(l.hits, greatest(0, p_from) + 1), 'snap', l.snap, 'age', round(extract(epoch from clock_timestamp() - l.at) * 1000), 'n', private.viewers(p_run), 'cheers', private.cheers_json(p_run, p_since, uid), 'who', (select display_name from public.profiles where id = l.user_id),
      'rivals', (select coalesce(jsonb_agg(jsonb_build_object('id', p.id, 'run', i.run, 'who', p.display_name, 'score', i.score, 'state', case when i.state = 'done' then 'play' else i.state end) order by i.score desc), '[]') from private.song_vs_in i join public.profiles p on p.id = i.user_id where l.vs is not null and i.vs = l.vs and i.user_id <> l.user_id and i.state in ('play', 'done')))
    || case when p_first then jsonb_build_object('audio', s.audio_path, 'secs', s.secs, 'bpm', s.bpm, 'notes', s.charts -> l.diff, 'song', s.name, 'cover', s.cover_path, 'diff', l.diff) else '{}' end;
end $$;
create or replace function public.live_cheer(p_run uuid, p_e int) returns void language plpgsql security definer set search_path to '' as $$
declare uid uuid := auth.uid();
begin
  if not exists (select 1 from private.song_watch where run = p_run and user_id = uid and at > now() - interval '15 seconds') then raise exception 'LIVE_GONE'; end if;
  if (select count(*) from private.song_cheer where user_id = uid and at > now() - interval '5 seconds') >= 6 then return; end if;
  insert into private.song_cheer (run, user_id, e) values (p_run, uid, p_e);
end $$;
do $$ declare d text; n text;
begin
  d := replace(pg_get_functiondef('private.can_hear(text)'::regprocedure), chr(13), '');
  n := replace(d, 'select private.is_admin() or (', $q$select private.is_admin() or (private.is_member() and exists (select 1 from private.song_watch w join private.song_live l on l.run = w.run join public.songs s on s.id = l.song_id where w.user_id = (select auth.uid()) and w.at > now() - interval '10 minutes' and l.at > now() - interval '5 minutes' and s.audio_path = p)) or ($q$); if n = d then raise exception 'can_hear'; end if; execute n;
  d := replace(pg_get_functiondef('public.vs_load(uuid)'::regprocedure), chr(13), ''); n := replace(d, $q$jsonb_build_object('audio', s.audio_path$q$, $q$jsonb_build_object('run', r, 'audio', s.audio_path$q$); if n = d then raise exception 'vs_load'; end if; execute n;
end $$;
revoke all on function private.cheers_json(uuid, bigint, uuid), private.viewers(uuid) from public, anon, authenticated;
revoke all on function public.live_beat(uuid, int, text, jsonb, bigint, int), public.live_list(), public.live_watch(uuid, int, bigint, boolean), public.live_cheer(uuid, int) from public, anon;
grant execute on function public.live_beat(uuid, int, text, jsonb, bigint, int), public.live_list(), public.live_watch(uuid, int, bigint, boolean), public.live_cheer(uuid, int) to authenticated;
notify pgrst, 'reload schema';
