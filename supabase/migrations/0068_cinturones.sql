-- Subir de cinturón cuesta: más puntos, tope también con amigos, los bots fáciles casi no suman y desde el verde perder no da nada
alter table private.belts add column if not exists fr_pts int not null default 0;
create or replace function private.tat_belt(p int, black boolean) returns int language sql immutable set search_path to '' as $$ select case when black then 8 else (select count(*)::int - 1 from unnest(array[0, 100, 300, 700, 1300, 2100, 3200, 4600]) x where x <= p) end $$;
do $do$ declare f text; g text; begin
  f := replace(pg_get_functiondef('private.tat_end(private.tatami, text)'::regprocedure), chr(13), ''); g := f;
  g := replace(g, 'z.bot_pts := 0; z.wins_day := 0;', 'z.bot_pts := 0; z.fr_pts := 0; z.wins_day := 0;');
  g := replace(g, 'least(case when w = k then 15 else 5 end, 60 - z.bot_pts)', 'least(case when d.level < least(8, was + 1) then case when w = k then 5 else 0 end when w = k then 15 when was < 3 then 5 else 0 end, 60 - z.bot_pts)');
  g := replace(g, '< 2 then add_ := case when w = k then 30 else 10 end; end if;', '< 2 then add_ := greatest(0, least(case when w = k then 30 when was < 3 then 10 else 0 end, 90 - z.fr_pts)); z.fr_pts := z.fr_pts + add_; end if;');
  g := replace(g, 'bot_pts = z.bot_pts,', 'bot_pts = z.bot_pts, fr_pts = z.fr_pts,');
  if g not like '%was < 3 then 5%' or g not like '%90 - z.fr_pts%' or g not like '%fr_pts = z.fr_pts%' or g not like '%z.fr_pts := 0%' then raise exception 'end'; end if; execute g;
end $do$;
