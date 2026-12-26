-- Colección propia del sobre general: sus cartas solo salen ahí y nunca entra en la rotación
alter table public.collections add column base boolean not null default false;
create unique index collections_base_key on public.collections (base) where base;
insert into public.collections (name, base) values ('El Comando', true);

create or replace function private.rotating() returns setof public.collections
language sql stable security definer set search_path = '' as $$
  select k.* from public.collections k where k.active and k.ends_at is null and not k.base
    and exists (select 1 from public.cards c where c.collection_id = k.id and c.status = 'published');
$$;

do $$
declare p record; d text; f text;
begin
  for p in select * from (values
    ('public.my_state()', 'select k.id, k.name, k.cover_path, k.created_at,', 'select k.id, k.name, case when k.base then (select general_cover from public.settings) else k.cover_path end as cover_path, k.base, k.created_at,'),
    ('public.get_news()', 'k.cover_path as cover', 'case when k.base then (select general_cover from public.settings) else k.cover_path end as cover')
  ) v(sig, a, b) loop
    d := pg_get_functiondef(p.sig::regprocedure); f := replace(d, p.a, p.b);
    if f = d then raise exception 'sin cambios: %', p.sig; end if;
    execute f;
  end loop;
end $$;
