-- Quien tiene el Pase Premium gana un 50 % más de puntos de pase
create or replace function private.pass_add(uid uuid, n integer) returns void language plpgsql security definer set search_path to '' as $$
declare p public.passes := private.current_pass();
begin
  if p.id is null then return; end if;
  insert into public.user_passes as u (user_id, pass_id, points) values (uid, p.id, n) on conflict (user_id, pass_id) do update set points = u.points + case when u.paid then round(n * 1.5)::int else n end;
end $$;
