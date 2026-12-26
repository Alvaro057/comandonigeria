-- Quien propone una foto también decide cómo se encuadra: z = zoom, x/y = punto que queda en el centro (0-1), r = cuartos de vuelta
alter table public.suggestions add column if not exists frame jsonb;
create function public.frame_photos(p_frames jsonb) returns int language plpgsql security definer set search_path to '' as $$
declare n int;
begin
  if not private.is_member() then raise exception 'NO_MEMBER'; end if;
  if p_frames is null or jsonb_typeof(p_frames) <> 'object' or (select count(*) from jsonb_object_keys(p_frames)) > 40 then raise exception 'BAD_PHOTO'; end if;
  if exists (select 1 from jsonb_each(p_frames) f where jsonb_typeof(f.value) <> 'object' or (f.value ->> 'z') is null or (f.value ->> 'x') is null or (f.value ->> 'y') is null
    or (f.value ->> 'z')::numeric not between 1 and 3.5 or (f.value ->> 'x')::numeric not between 0 and 1 or (f.value ->> 'y')::numeric not between 0 and 1 or coalesce((f.value ->> 'r')::int, 0) not between 0 and 3) then raise exception 'BAD_PHOTO'; end if;
  update public.suggestions s set frame = jsonb_build_object('z', (f.value ->> 'z')::numeric, 'x', (f.value ->> 'x')::numeric, 'y', (f.value ->> 'y')::numeric, 'r', coalesce((f.value ->> 'r')::int, 0))
    from jsonb_each(p_frames) f where s.photo_path = f.key and s.user_id = auth.uid() and s.status = 'pending';
  get diagnostics n = row_count; return n;
end $$;
revoke all on function public.frame_photos(jsonb) from public, anon, authenticated;
grant execute on function public.frame_photos(jsonb) to authenticated;
