-- Foto original de cada carta, para poder volver a encuadrarla sin perder nada
alter table public.cards add column if not exists source_path text;
