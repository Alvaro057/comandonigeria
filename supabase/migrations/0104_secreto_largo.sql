-- El secreto del casino pasa de 5 a 9 pasos: los tres primeros son los mismos; lo ya completado se conserva en zt_eggs
update private.zt_avance set step = 3 where map in ('casino', 'pcasino') and step between 4 and 8;
