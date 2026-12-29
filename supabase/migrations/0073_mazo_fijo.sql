-- El mazo automático es el mismo todo el día, y se ven las fotos de las prestadas
alter table private.belts add column if not exists auto uuid[], add column if not exists auto_day date;
create or replace function private.tat_deck(uid uuid) returns uuid[] language plpgsql volatile security definer set search_path to '' as $$
declare z private.belts;
begin
  select * into z from private.belts where user_id = uid; if found and private.tat_deck_ok(uid, z.deck) then return z.deck; end if;
  if z.auto is null or z.auto_day is distinct from private.today() or (select count(*) from public.cards c where c.id = any (z.auto) and c.status = 'published') <> 12 then
    z.auto := private.tat_pick(uid, 20, false); insert into private.belts (user_id, auto, auto_day) values (uid, z.auto, private.today()) on conflict (user_id) do update set auto = excluded.auto, auto_day = excluded.auto_day;
  end if;
  return z.auto;
end $$;
revoke all on function private.tat_deck(uuid) from public, anon, authenticated;
do $do$ declare f text; g text; begin
  f := replace(pg_get_functiondef('private.can_see_file(text)'::regprocedure), chr(13), '');
  g := replace(f, 'or (c.tier < 7 and exists (select 1 from private.tatami g', 'or (c.tier < 7 and exists (select 1 from private.belts z where z.user_id = (select auth.uid()) and c.id = any (z.auto)))' || chr(10) || '        or (c.tier < 7 and exists (select 1 from private.tatami g'); if g = f then raise exception 'file'; end if; execute g;
end $do$;
