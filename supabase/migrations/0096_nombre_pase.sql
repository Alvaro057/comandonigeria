-- El nombre dorado es solo del Pase Premium (lo pone looks() mientras el pase está en marcha y pagado): fuera de la tienda
update public.accessories set active = false where kind = 'nombre' and style = 'oro';
update public.profiles set look = look - 'nombre' where look -> 'nombre' ->> 's' = 'oro';
