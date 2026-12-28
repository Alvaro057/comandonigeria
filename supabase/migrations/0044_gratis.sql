-- Canciones gratis: las tiene todo el grupo sin comprarlas
alter table public.songs add column if not exists free boolean not null default false;
do $$ declare d text; n text;
begin
  d := replace(pg_get_functiondef('private.has_song(uuid,uuid)'::regprocedure), chr(13), '');
  n := replace(d, 'select sid = (select default_song from public.settings) or', 'select sid = (select default_song from public.settings) or exists (select 1 from public.songs f where f.id = sid and f.free) or'); if n = d then raise exception 'has_song'; end if; execute n;
  d := replace(pg_get_functiondef('public.songs_home()'::regprocedure), chr(13), '');
  n := replace(d, $q$'unlock', s.unlock,$q$, $q$'unlock', case when s.free then 'free' else s.unlock end,$q$); if n = d then raise exception 'songs_home'; end if; execute n;
  d := replace(pg_get_functiondef('public.admin_songs()'::regprocedure), chr(13), '');
  n := replace(d, $q$'unlock', s.unlock,$q$, $q$'unlock', case when s.free then 'free' else s.unlock end,$q$); if n = d then raise exception 'admin_songs'; end if; execute n;
  d := replace(pg_get_functiondef('public.save_song(jsonb)'::regprocedure), chr(13), '');
  n := replace(d, $q$u text := p_song ->> 'unlock';$q$, $q$fr boolean := p_song ->> 'unlock' = 'free'; u text := case when p_song ->> 'unlock' = 'free' then 'prize' else p_song ->> 'unlock' end;$q$);
  n := replace(n, 'secs, bpm, charts, unlock) values', 'secs, bpm, charts, free, unlock) values');
  n := replace(n, $q$p_song -> 'charts', u) returning$q$, $q$p_song -> 'charts', fr, u) returning$q$);
  n := replace(n, 'unlock = u, active =', 'unlock = u, free = fr, active =');
  n := replace(n, 'active = s.active, exclusive', 'active = s.active and not fr, exclusive');
  n := replace(n, 'price, exclusive, image_path) select', 'price, active, exclusive, image_path) select');
  n := replace(n, $q$name, pr, u = 'prize', cover_path$q$, $q$name, pr, not fr, u = 'prize', cover_path$q$);
if n not like '%fr boolean%' or n not like '%charts, free, unlock) values%' or n not like '%, fr, u) returning%' or n not like '%free = fr, active%' or n not like '%and not fr, exclusive%' or n not like '%price, active, exclusive%' or n not like '%pr, not fr, u =%' then raise exception 'save_song'; end if; execute n;
end $$;
notify pgrst, 'reload schema';
