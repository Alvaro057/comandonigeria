-- Premio único por descubrir el secreto de Ztarders: un título y una mascota que no se venden
insert into public.accessories (kind, style, name, price, active, exclusive) select v.*, false, true from (values ('title', 'Quebró la banca', 'Quebró la banca', 1000), ('mascota', 'ztarder', 'Zombi elegante', 1000)) v (k, s, n, p) where not exists (select 1 from public.accessories a where a.kind = v.k and a.style = v.s);
create or replace function public.ztarders_secreto(p_run uuid) returns boolean language plpgsql security definer set search_path to '' as $$
declare n int;
begin
  if not private.is_member() then raise exception 'NO_MEMBER'; end if;
  if not exists (select 1 from public.game_runs where id = p_run and user_id = auth.uid() and game = 'ztarders' and score is null and started_at < now() - interval '4 minutes') then raise exception 'BAD_RUN'; end if;
  insert into public.user_accessories (user_id, accessory_id) select auth.uid(), id from public.accessories where exclusive and theme is null and ((kind = 'title' and style = 'Quebró la banca') or (kind = 'mascota' and style = 'ztarder')) on conflict do nothing; get diagnostics n = row_count; return n > 0;
end $$;
revoke all on function public.ztarders_secreto(uuid) from public, anon, authenticated; grant execute on function public.ztarders_secreto(uuid) to authenticated;
notify pgrst, 'reload schema';
