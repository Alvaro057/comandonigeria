-- La portada del sobre de reliquia enseña las reliquias activas: solo la miniatura, la foto grande sigue siendo de quien la forja
do $$ declare d text; n text;
begin
  d := replace(pg_get_functiondef('private.can_see_file(text)'::regprocedure), chr(13), '');
  n := replace(d, 'or exists (select 1 from public.relic_pieces rp', $q$or exists (select 1 from private.open_relics() ro join public.cards rc on rc.id = ro.card_id where split_part(rc.thumb_path, '#', 1) = can_see_file.path)
    or exists (select 1 from public.relic_pieces rp$q$); if n = d then raise exception 'can_see_file'; end if; execute n;
  d := replace(pg_get_functiondef('private.state_more(uuid)'::regprocedure), chr(13), '');
  n := replace(d, $q$'relic', jsonb_build_object('open',$q$, $q$'relic', jsonb_build_object('shows', (select coalesce(jsonb_agg(jsonb_build_object('id', ro.id, 'name', rc.name, 'thumb', split_part(rc.thumb_path, '#', 1)) order by ro.created_at desc), '[]') from private.open_relics() ro join public.cards rc on rc.id = ro.card_id), 'open',$q$); if n = d then raise exception 'state_more'; end if; execute n;
end $$;
notify pgrst, 'reload schema';
