-- El fragmento en el cofre pasa a ser muy raro, para que valgan los sobres de reliquia
alter table public.settings alter column chest_pct set default 5;
update public.settings set chest_pct = 5 where id;
