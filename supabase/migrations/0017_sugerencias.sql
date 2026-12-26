-- Buzón de sugerencias: cada uno deja ideas, el grupo vota y el admin responde
create table public.wishes (
  id uuid primary key default gen_random_uuid(), user_id uuid not null references public.profiles (id) on delete cascade,
  kind text not null check (kind in ('idea', 'juego', 'fallo', 'cartas')), body text not null check (char_length(body) between 5 and 300),
  status text not null default 'new' check (status in ('new', 'thinking', 'doing', 'done', 'no', 'gone')),
  reply text check (char_length(reply) <= 300), created_at timestamptz not null default now(), moved_at timestamptz not null default now());
create table public.wish_votes (wish_id uuid not null references public.wishes (id) on delete cascade, user_id uuid not null references public.profiles (id) on delete cascade,
  active boolean not null default true, primary key (wish_id, user_id));
create index wishes_user_id_idx on public.wishes (user_id);
create index wish_votes_user_id_idx on public.wish_votes (user_id);
alter table public.wishes enable row level security; alter table public.wish_votes enable row level security;
revoke all on public.wishes, public.wish_votes from anon, authenticated;

create function public.wishes() returns json language sql stable security definer set search_path to '' as $$
  select coalesce(json_agg(json_build_object('id', w.id, 'kind', w.kind, 'body', w.body, 'status', w.status, 'reply', w.reply, 'at', w.created_at, 'moved', w.moved_at,
    'who', p.display_name, 'mine', w.user_id = auth.uid(), 'votes', v.n, 'voted', v.me) order by w.created_at desc), '[]')
  from public.wishes w join public.profiles p on p.id = w.user_id
  cross join lateral (select count(*) as n, coalesce(bool_or(x.user_id = auth.uid()), false) as me from public.wish_votes x where x.wish_id = w.id and x.active) v
  where w.status <> 'gone' and private.is_member();
$$;
create function public.send_wish(p_kind text, p_body text) returns uuid language plpgsql security definer set search_path to '' as $$
declare uid uuid := auth.uid(); t text := btrim(regexp_replace(p_body, '\s+', ' ', 'g')); k uuid; who text;
begin
  select display_name into who from public.profiles where id = uid for update;
  if not found then raise exception 'NO_MEMBER'; end if;
  if t is null or char_length(t) not between 5 and 300 or p_kind is null or p_kind not in ('idea', 'juego', 'fallo', 'cartas') then raise exception 'BAD_WISH'; end if;
  if (select count(*) from public.wishes where user_id = uid and created_at > now() - interval '1 day') >= 5 then raise exception 'MANY_WISHES'; end if;
  insert into public.wishes (user_id, kind, body) values (uid, p_kind, t) returning id into k;
  insert into public.wish_votes (wish_id, user_id) values (k, uid);
  perform private.push(array(select id from public.profiles where role = 'admin' and id <> uid), 'Sugerencia de ' || who, left(t, 120), '#/sugerencias');
  return k;
end $$;
create function public.vote_wish(p_wish uuid) returns boolean language plpgsql security definer set search_path to '' as $$
declare r boolean;
begin
  if not private.is_member() then raise exception 'NO_MEMBER'; end if;
  if not exists (select 1 from public.wishes where id = p_wish and status in ('new', 'thinking', 'doing')) then raise exception 'NO_WISH'; end if;
  insert into public.wish_votes as v (wish_id, user_id) values (p_wish, auth.uid()) on conflict (wish_id, user_id) do update set active = not v.active returning active into r;
  return r;
end $$;
-- El admin responde y cambia el estado. Quien la escribió puede quitar la suya si aún no tiene respuesta
create function public.answer_wish(p_wish uuid, p_status text, p_reply text) returns void language plpgsql security definer set search_path to '' as $$
declare w public.wishes; r text := nullif(btrim(p_reply), '');
begin
  select * into w from public.wishes where id = p_wish and status <> 'gone' for update;
  if not found then raise exception 'NO_WISH'; end if;
  if not private.is_admin() and not (w.user_id = auth.uid() and w.status = 'new' and w.reply is null and p_status = 'gone') then raise exception 'NO_ADMIN'; end if;
  if p_status is null or p_status not in ('new', 'thinking', 'doing', 'done', 'no', 'gone') or char_length(r) > 300 then raise exception 'BAD_WISH'; end if;
  if w.status = p_status and w.reply is not distinct from r then return; end if;
  update public.wishes set status = p_status, reply = r, moved_at = now() where id = w.id;
  if p_status = 'done' and w.status <> 'done' then
    perform private.push(array(select user_id from public.wish_votes where wish_id = w.id and active and user_id <> auth.uid()), '¡Hecho! Ya está en la app', left(w.body, 120), '#/sugerencias');
  elsif p_status <> 'gone' and w.user_id <> auth.uid() then
    perform private.push(array[w.user_id], 'Han respondido a tu sugerencia', coalesce(left(r, 120), left(w.body, 120)), '#/sugerencias');
  end if;
end $$;
revoke all on function public.wishes(), public.send_wish(text, text), public.vote_wish(uuid), public.answer_wish(uuid, text, text) from public, anon, authenticated;
grant execute on function public.wishes(), public.send_wish(text, text), public.vote_wish(uuid), public.answer_wish(uuid, text, text) to authenticated;

do $$
declare d text := pg_get_functiondef('public.my_state()'::regprocedure); f text;
begin
  f := replace(d, '''suggestions_in'',', '''wishes_in'', case when p.role = ''admin'' then (select count(*) from public.wishes w where w.status = ''new'' and w.reply is null and w.user_id <> p.id) else 0 end, ''suggestions_in'',');
  if f = d then raise exception 'sin cambios'; end if;
  execute f;
end $$;
