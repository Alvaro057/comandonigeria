-- Cambiar polvo por bits: además del tope diario de 100 bits, 5 cambios por semana (de lunes a domingo)
alter table private.changes add column if not exists times int not null default 0;
create or replace function private.change_times(uid uuid) returns int language sql stable security definer set search_path to '' as $f$
  select greatest(0, 5 - coalesce(sum(times), 0))::int from private.changes where user_id = uid and day >= date_trunc('week', private.today()::timestamp)::date; $f$;
revoke all on function private.change_times(uuid) from public, anon, authenticated;
create or replace function public.change_left() returns int language sql stable security definer set search_path to '' as $f$
  select case when private.is_member() and private.change_times(auth.uid()) > 0 then 100 - coalesce((select bits from private.changes where user_id = auth.uid() and day = private.today()), 0) else 0 end; $f$;
create or replace function public.change_info() returns json language sql stable security definer set search_path to '' as $f$
  select json_build_object('left', public.change_left(), 'times', case when private.is_member() then private.change_times(auth.uid()) else 0 end); $f$;
create or replace function public.dust_to_bits(p_bits int) returns json language plpgsql security definer set search_path to '' as $f$
declare p public.profiles; had int; t int;
begin
  if p_bits is null or p_bits not in (25, 50, 100) then raise exception 'BAD_KIND'; end if;
  select * into p from public.profiles where id = auth.uid() for update; if not found then raise exception 'NO_MEMBER'; end if;
  t := private.change_times(p.id); if t < 1 then raise exception 'CHANGE_WEEK'; end if;
  select coalesce((select bits from private.changes where user_id = p.id and day = private.today()), 0) into had;
  if had + p_bits > 100 then raise exception 'BUY_LIMIT'; end if; if p.dust < p_bits * 2 then raise exception 'NO_DUST'; end if;
  update public.profiles set dust = dust - p_bits * 2, bits = bits + p_bits where id = p.id;
  insert into private.changes (user_id, day, bits, times) values (p.id, private.today(), p_bits, 1) on conflict (user_id, day) do update set bits = private.changes.bits + excluded.bits, times = private.changes.times + 1;
  return json_build_object('dust', p.dust - p_bits * 2, 'bits', p.bits + p_bits, 'left', public.change_left(), 'times', t - 1);
end $f$;
revoke all on function public.change_left(), public.change_info(), public.dust_to_bits(int) from public, anon; grant execute on function public.change_left(), public.change_info(), public.dust_to_bits(int) to authenticated;
notify pgrst, 'reload schema';
