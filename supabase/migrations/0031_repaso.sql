-- Repaso: la numeración ya no frena el álbum, y las cartas de un cambio se ven en el muro
create index if not exists cards_col_total on public.cards (collection_id, seq) where market_of is null and tier < 7 and status = 'published';
create or replace function private.card_no(c public.cards) returns text language plpgsql stable security definer set search_path to '' as $$
declare t int; n int; k int;
begin
  if c.tier >= 8 then return null; end if;
  select max(x.seq) into t from public.cards x where x.collection_id = c.collection_id and x.market_of is null and x.tier < 7 and x.status = 'published';
  t := coalesce(t, 0);
  if c.tier < 7 then n := c.seq; if n is null and c.market_of is not null then select m.seq into n from public.cards m where m.id = c.market_of; end if;
  else k := c.number; if c.market_of is not null then select m.number into k from public.cards m where m.id = c.market_of; end if;
    select t + count(*) into n from public.cards s where s.collection_id = c.collection_id and s.market_of is null and s.tier = 7 and s.status = 'published' and s.number <= k; end if;
  return case when n is null then null else lpad(n::text, 3, '0') || '/' || lpad(t::text, 3, '0') end;
end $$;
do $$ declare d text; f text; begin
  d := replace(pg_get_functiondef('private.can_see_file(text)'::regprocedure), chr(13), ''); f := replace(d, 'f.kind in (''open'', ''craft'')', 'f.kind in (''open'', ''craft'', ''trade'')');
  if f = d then raise exception 'sin cambios'; end if; execute f; end $$;

-- Doce temporadas para el pase, con 8 adornos propios cada una (docs/js/temporadas.js los dibuja)
alter table public.accessories add column if not exists theme text;
alter table public.passes add column if not exists theme text;
insert into public.accessories (theme, kind, style, name, price, exclusive, created_at)
select p[1], (array['frame', 'back', 'banner', 'fx', 'cardframe', 'title', 'title', 'title'])[i], case when i < 6 then p[1] else p[i + 1] end, p[i + 1], 200, true, '2026-12-01'
from (select string_to_array(l, '|') as p from unnest(string_to_array('enero|Aro de los Reyes|Noche de Reyes|Camino de Belén|Lluvia de estrellas|Esquinas de oriente|Cuarto Rey Mago|Carbón dulce|Víctima de la cuesta
febrero|Antifaz de aro|Mascarada|Gran baile|Lluvia de antifaces|Esquinas de carnaval|Rey del Carnaval|Disfraz de última hora|Cupido miope
marzo|Aro de fuego fallero|La cremà|Noche de fallas|Chispas de falla|Esquinas en llamas|Fallero mayor|Mascletà andante|Alergia con patas
abril|Aro de farolillo|Lunares y farolillos|Real de la Feria|Farolillos al viento|Esquinas de caseta|Alma de la feria|Rebujito en vena|Primero en la caseta
mayo|Corona de flores|Jardín secreto|Prado en flor|Lluvia de flores|Esquinas floridas|Capullo en flor|Flor de un día|Rey del puente
junio|Aro de hoguera|Noche mágica|Playa de San Juan|Hogueras al cielo|Esquinas de brasas|Saltahogueras|Noche en vela|Chamuscado oficial
julio|Aro de sombrilla|Toalla puesta|Primera línea de playa|Sombrillas voladoras|Esquinas de verano|Socorrista honorario|Moreno gamba|Guiri infiltrado
agosto|Aro verbenero|Pasodoble|Plaza del pueblo|Notas de verbena|Esquinas de orquesta|Rey de la verbena|Pregonero del pueblo|Siesta profesional
septiembre|Aro de racimos|Gran reserva|Viñedo dorado|Lluvia de uvas|Esquinas de vendimia|Pisauvas titulado|Cosecha legendaria|Repetidor de septiembre
octubre|Aro de calabaza|Noche de difuntos|Camposanto|Calabazas flotantes|Esquinas malditas|Alma en pena|Susto y también trato|Calabaza ambulante
noviembre|Aro de otoño|Hojarasca|Bosque dorado|Lluvia de hojas|Esquinas de otoño|Castañero mayor|Hoja caduca|Manta y peli
diciembre|Aro de nieve|Papel de regalo|Bosque nevado|Copos gigantes|Esquinas de escarcha|Cuñado de Nochebuena|Espumillón humano|El Gordo del Comando', chr(10))) l) x, generate_series(1, 8) i;
do $$ declare p record; d text; f text; begin
  for p in select * from (values
    (1, 'public.pass_view()', '''hue'', p.hue,', '''hue'', p.hue, ''theme'', p.theme,'),
    (2, 'private.pass_state(uuid)', '''hue'', p.hue,', '''hue'', p.hue, ''theme'', p.theme,'),
    (3, 'public.admin_passes()', '''exclusive'', a.exclusive)', '''exclusive'', a.exclusive, ''theme'', a.theme)'),
    (4, 'public.save_pass(jsonb)', 'if st = ''published'' then perform', 'update public.passes set theme = p_pass ->> ''theme'' where id = pid;' || chr(10) || '  if st = ''published'' then perform')
  ) v(i, sig, a, b) order by i loop
    d := replace(pg_get_functiondef(p.sig::regprocedure), chr(13), ''); f := replace(d, p.a, p.b);
    if f = d then raise exception 'sin cambios: % %', p.i, p.sig; end if; execute f;
  end loop; end $$;
