-- Cambiar polvo por bits: 5 cambios al día, sin el tope de 100 bits (como mucho 500 bits al día)
alter table private.changes drop constraint if exists changes_bits_check;
alter table private.changes add constraint changes_bits_check check (bits between 0 and 1000);
create or replace function private.change_times(uid uuid) returns int language sql stable security definer set search_path to '' as $f$
  select greatest(0, 5 - coalesce((select times from private.changes where user_id = uid and day = private.today()), 0)); $f$;
create or replace function public.change_left() returns int language sql stable security definer set search_path to '' as $f$
  select case when private.is_member() and private.change_times(auth.uid()) > 0 then 100 else 0 end; $f$;
create or replace function public.dust_to_bits(p_bits int) returns json language plpgsql security definer set search_path to '' as $f$
declare p public.profiles; t int;
begin
  if p_bits is null or p_bits not in (25, 50, 100) then raise exception 'BAD_KIND'; end if;
  select * into p from public.profiles where id = auth.uid() for update; if not found then raise exception 'NO_MEMBER'; end if;
  t := private.change_times(p.id); if t < 1 then raise exception 'CHANGE_DAY'; end if;
  if p.dust < p_bits * 2 then raise exception 'NO_DUST'; end if;
  update public.profiles set dust = dust - p_bits * 2, bits = bits + p_bits where id = p.id;
  insert into private.changes (user_id, day, bits, times) values (p.id, private.today(), p_bits, 1) on conflict (user_id, day) do update set bits = private.changes.bits + excluded.bits, times = private.changes.times + 1;
  return json_build_object('dust', p.dust - p_bits * 2, 'bits', p.bits + p_bits, 'left', public.change_left(), 'times', t - 1);
end $f$;
notify pgrst, 'reload schema';
