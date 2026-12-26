-- Quien propone una colección puede proponer también su portada (al enviarla o después). El admin la aprueba.
alter table public.ideas add column if not exists cover_path text, add column if not exists collection_id uuid references public.collections (id) on delete set null;
create index if not exists ideas_collection_id_idx on public.ideas (collection_id);
update public.ideas i set collection_id = (select s.collection_id from public.suggestions s where s.idea_id = i.id and s.collection_id is not null limit 1) where i.status = 'accepted' and i.collection_id is null;

create function public.propose_cover(p_idea uuid, p_path text) returns text language plpgsql security definer set search_path to '' as $$
declare uid uuid := auth.uid(); i public.ideas; who text;
begin
  select * into i from public.ideas where id = p_idea and user_id = uid and status <> 'rejected' for update;
  if not found or p_path not like 'propuestas/' || uid::text || '/%' or length(p_path) > 200 then raise exception 'BAD_PHOTO'; end if;
  update public.ideas set cover_path = p_path where id = i.id;
  if i.status = 'accepted' then
    select display_name into who from public.profiles where id = uid;
    perform private.push(array(select id from public.profiles where role = 'admin' and id <> uid), who || ' propone una portada', 'Para ' || i.name || '. Revísala en el panel.', '#/panel');
  end if;
  return i.cover_path;   -- la anterior, para borrar el archivo
end $$;
create function public.resolve_cover(p_idea uuid, p_accept boolean) returns text language plpgsql security definer set search_path to '' as $$
declare i public.ideas;
begin
  if not private.is_admin() then raise exception 'NO_ADMIN'; end if;
  select * into i from public.ideas where id = p_idea and cover_path is not null for update;
  if not found then return null; end if;
  update public.ideas set cover_path = null where id = i.id;
  if p_accept then perform private.push(array[i.user_id], 'Tu portada está puesta', 'Ya se ve en ' || i.name || '.', '#/coleccion'); end if;
  return i.cover_path;
end $$;
revoke all on function public.propose_cover(uuid, text), public.resolve_cover(uuid, boolean) from public, anon, authenticated;
grant execute on function public.propose_cover(uuid, text), public.resolve_cover(uuid, boolean) to authenticated;

do $$
declare p record; d text; f text;
begin
  for p in select * from (values
    (1, 'public.resolve_idea(uuid,boolean)', 'update public.suggestions set collection_id = k where idea_id = i.id;', 'update public.suggestions set collection_id = k where idea_id = i.id; update public.ideas set collection_id = k where id = i.id;'),
    (2, 'public.my_state()', '(select count(*) from public.ideas where status = ''pending'')', '(select count(*) from public.ideas where status = ''pending'' or (status = ''accepted'' and cover_path is not null))'),
    (3, 'private.can_suggest(text)', '< 60', '< 120')
  ) v(i, sig, a, b) order by i loop
    d := pg_get_functiondef(p.sig::regprocedure); f := replace(d, p.a, p.b);
    if f = d then raise exception 'sin cambios: % %', p.i, p.sig; end if;
    execute f;
  end loop;
end $$;
