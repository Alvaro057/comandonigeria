-- Las notas de la historia de Ztarders que ha encontrado cada uno
create table private.zt_notas (user_id uuid not null references public.profiles(id) on delete cascade, n int not null check (n between 1 and 40), at timestamptz not null default now(), primary key (user_id, n));
alter table private.zt_notas enable row level security; revoke all on private.zt_notas from public, anon, authenticated;
create function public.zt_notas() returns jsonb language sql stable security definer set search_path to '' as $$
  select case when private.is_member() then (select coalesce(jsonb_agg(n order by n), '[]') from private.zt_notas where user_id = auth.uid()) end $$;
create function public.zt_nota(p_n int) returns void language plpgsql security definer set search_path to '' as $$
begin
  if not private.is_member() then raise exception 'NO_MEMBER'; end if; insert into private.zt_notas (user_id, n) values (auth.uid(), p_n) on conflict do nothing;
end $$;
revoke all on function public.zt_notas(), public.zt_nota(int) from public, anon; grant execute on function public.zt_notas(), public.zt_nota(int) to authenticated;
notify pgrst, 'reload schema';
