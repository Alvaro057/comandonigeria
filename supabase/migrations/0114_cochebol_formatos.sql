-- Salas de Cochebol con formato (1: uno contra uno, 2: dos contra dos, 3: juntos contra los bots) y nivel de los bots
do $d$
declare d text; n text;
begin
  d := pg_get_functiondef('private.zt_abre'::regproc); if position('co:balon(' in d) = 0 then n := replace(d, 'p_map in (''co:huida'', ''co:balon'') or', 'p_map = ''co:huida'' or p_map ~ ''^co:balon(:[123]:[012])?$'' or'); if n = d then raise exception 'zt_abre'; end if; execute n; end if;
  d := pg_get_functiondef('public.co_inicio'::regproc); if position('''cb''' in d) = 0 then n := replace(d, '''tema'', (select', '''cb'', 1, ''tema'', (select'); if n = d then raise exception 'co_inicio'; end if; execute n; end if;
end $d$;
notify pgrst, 'reload schema';
