-- La Horda: cada partida queda apuntada aquí. El tiempo lo cuenta el servidor
create table if not exists private.zt_horda (id uuid primary key default gen_random_uuid(), user_id uuid not null references public.profiles(id) on delete cascade, map text not null, rol text not null check (rol in ('horda', 'vivo')), solo boolean not null default false, at timestamptz not null default now(), fin timestamptz, gana boolean);
create index if not exists zt_horda_user on private.zt_horda (user_id, fin);
alter table private.zt_horda enable row level security;
create or replace function public.zt_horda_on(p_map text, p_rol text, p_solo boolean) returns uuid language plpgsql security definer set search_path to '' as $function$
declare i uuid;
begin
  if not private.is_member() then raise exception 'NO_MEMBER'; end if;
  if p_map is null or p_map not in ('casino', 'navidad', 'metro', 'penal', 'pinaco') or p_rol is null or p_rol not in ('horda', 'vivo') then raise exception 'BAD_GAME'; end if;
  insert into private.zt_horda (user_id, map, rol, solo) values (auth.uid(), p_map, p_rol, coalesce(p_solo, false)) returning id into i; return i;
end $function$;
create or replace function public.zt_horda_fin(p_id uuid, p_gana boolean) returns json language plpgsql security definer set search_path to '' as $function$
declare r private.zt_horda; s int; b int := 0;
begin
  update private.zt_horda set fin = now(), gana = coalesce(p_gana, false) where id = p_id and user_id = auth.uid() and fin is null and at > now() - interval '3 hours' returning * into r;
  if not found then return json_build_object('bits', 0); end if;
  s := extract(epoch from r.fin - r.at)::int; if s >= 90 then b := least(30, s / 25) + case when r.gana then case when r.solo then 5 else 15 end else 0 end; perform private.give(r.user_id, 'bits', b); end if;
  return json_build_object('bits', b);
end $function$;
create or replace function public.zt_horda() returns json language plpgsql stable security definer set search_path to '' as $function$
begin
  if not private.is_member() then raise exception 'NO_MEMBER'; end if;
  return (select coalesce(json_agg(q), '[]') from (select p.display_name who, count(*) filter (where h.rol = 'horda') horda, count(*) filter (where h.rol = 'vivo') vivo from private.zt_horda h join public.profiles p on p.id = h.user_id
    where h.gana and not h.solo and h.fin - h.at >= interval '90 seconds' group by p.id, p.display_name order by count(*) desc, max(h.fin) limit 20) q);
end $function$;
revoke all on function public.zt_horda_on(text, text, boolean), public.zt_horda_fin(uuid, boolean), public.zt_horda() from public, anon;
grant execute on function public.zt_horda_on(text, text, boolean), public.zt_horda_fin(uuid, boolean), public.zt_horda() to authenticated;
notify pgrst, 'reload schema';
