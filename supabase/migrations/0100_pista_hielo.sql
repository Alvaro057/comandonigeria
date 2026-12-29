-- La pista de hielo va con la canción Navidad 2026: sale del Pase de Reyes (nivel 6) y de cualquier tienda
update public.passes set rewards = jsonb_set(rewards, '{5,p}', '{"k":"bits","n":60,"plus":[{"k":"pack","n":1}]}') where rewards #>> '{5,p,a}' = (select id::text from public.accessories where kind = 'pista' and style = 'hielo');
update public.accessories set theme = null, active = false where kind = 'pista' and style = 'hielo';
