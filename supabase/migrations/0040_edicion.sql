-- Reliquias como edición especial de una carta que ya existe, con el nombre de la versión
alter table public.relics add column of_card uuid references public.cards (id) on delete set null, add column edition text check (char_length(edition) between 1 and 30);
create index on public.relics (of_card);
create function private.relic_of(cid uuid) returns uuid language plpgsql stable security definer set search_path to '' as $$
begin if cid is not null and not exists (select 1 from public.cards c join public.collections k on k.id = c.collection_id where c.id = cid and c.status = 'published' and c.tier < 8 and c.market_of is null and not k.secret) then raise exception 'BAD_RELIC'; end if; return cid; end $$;
-- Ediciones especiales de una carta que esta persona puede ver
create function private.specials(cid uuid) returns jsonb language sql stable security definer set search_path to '' as $$
  select coalesce(jsonb_agg(jsonb_build_object('id', r.id, 'edition', r.edition, 'name', c.name, 'owned', w.card_id is not null) order by r.created_at), '[]') from public.relics r join public.cards c on c.id = r.card_id and c.status = 'published' left join public.owned_cards w on w.card_id = c.id and w.user_id = auth.uid()
  where r.of_card = cid and (r.ends_at is null or r.ends_at > now() or w.card_id is not null or exists (select 1 from public.user_fragments f where f.relic_id = r.id and f.user_id = auth.uid() and f.copies > 0)); $$;
do $$ declare p record; d text; f text; begin
  for p in select * from (values
    (1, 'public.relics()', 'r.pieces, r.rare, r.cells,', 'r.pieces, r.rare, r.edition, (select jsonb_build_object(''name'', z.name, ''owned'', w.card_id is not null, ''thumb'', case when w.card_id is not null then split_part(z.thumb_path, ''#'', 1) end) from public.cards z left join public.owned_cards w on w.card_id = z.id and w.user_id = auth.uid() where z.id = r.of_card) as of, r.cells,'),
    (2, 'public.admin_relics()', 'select r.id, r.pieces, r.rare,', 'select r.id, r.pieces, r.rare, r.edition, r.of_card, (select z.name from public.cards z where z.id = r.of_card) as of_name,'),
    (3, 'public.save_relic(jsonb)', '(card_id, pieces, rare, cells, seed, note, ends_at) values (cid,', '(of_card, edition, card_id, pieces, rare, cells, seed, note, ends_at) values (private.relic_of((p_relic ->> ''of'')::uuid), nullif(btrim(p_relic ->> ''edition''), ''''), cid,'),
    (4, 'public.save_relic(jsonb)', 'update public.relics set note = nullif(p_relic ->> ''note'', ''''),', 'update public.relics set of_card = private.relic_of((p_relic ->> ''of'')::uuid), edition = nullif(btrim(p_relic ->> ''edition''), ''''), note = nullif(p_relic ->> ''note'', ''''),'),
    (5, 'public.card_info(uuid)', '''owners'', (select count(*)', '''specials'', private.specials(o.id), ''relic'', (select jsonb_build_object(''edition'', r.edition, ''of'', z.name) from public.relics r left join public.cards z on z.id = r.of_card where r.card_id = c.id), ''owners'', (select count(*)'),
    (6, 'private.card_json(public.cards,uuid)', '''name'', c.name,', '''name'', c.name, ''edition'', case when c.tier = 9 then (select r.edition from public.relics r where r.card_id = c.id) end,'),
    (7, 'private.news_cards()', '''|Reúne todos sus fragmentos y fórjala en Álbum, Reliquias.''', '''|'' || coalesce((select r.edition || ''. '' from public.relics r where r.card_id = new.id), '''') || ''Reúne todos sus fragmentos y fórjala en Álbum, Reliquias.''')
  ) v(i, sig, a, b) order by i loop
    d := replace(pg_get_functiondef(p.sig::regprocedure), chr(13), ''); f := replace(d, p.a, p.b); if f = d then raise exception 'sin cambios: % %', p.i, p.sig; end if; execute f;
  end loop; end $$;
revoke all on function private.relic_of(uuid), private.specials(uuid) from public, anon, authenticated;
notify pgrst, 'reload schema';
