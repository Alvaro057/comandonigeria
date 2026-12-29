-- Cambiar polvo por bits: 2 de polvo por 1 bit, hasta 100 bits al día. Solo en ese sentido
create table if not exists private.changes (user_id uuid not null references public.profiles(id) on delete cascade, day date not null, bits int not null check (bits between 0 and 100), primary key (user_id, day));
alter table private.changes enable row level security;
create or replace function public.change_left() returns int language sql stable security definer set search_path to '' as $f$
  select case when private.is_member() then 100 - coalesce((select bits from private.changes where user_id = auth.uid() and day = private.today()), 0) else 0 end; $f$;
create or replace function public.dust_to_bits(p_bits int) returns json language plpgsql security definer set search_path to '' as $f$
declare p public.profiles; had int;
begin
  if p_bits is null or p_bits not in (25, 50, 100) then raise exception 'BAD_KIND'; end if;
  select * into p from public.profiles where id = auth.uid() for update; if not found then raise exception 'NO_MEMBER'; end if;
  select coalesce((select bits from private.changes where user_id = p.id and day = private.today()), 0) into had;
  if had + p_bits > 100 then raise exception 'BUY_LIMIT'; end if; if p.dust < p_bits * 2 then raise exception 'NO_DUST'; end if;
  update public.profiles set dust = dust - p_bits * 2, bits = bits + p_bits where id = p.id;
  insert into private.changes (user_id, day, bits) values (p.id, private.today(), p_bits) on conflict (user_id, day) do update set bits = private.changes.bits + excluded.bits;
  return json_build_object('dust', p.dust - p_bits * 2, 'bits', p.bits + p_bits, 'left', 100 - had - p_bits);
end $f$;
revoke all on function public.change_left(), public.dust_to_bits(int) from public, anon; grant execute on function public.change_left(), public.dust_to_bits(int) to authenticated;
notify pgrst, 'reload schema';
