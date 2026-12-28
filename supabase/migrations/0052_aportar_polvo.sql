-- Aportar fotos y colecciones da polvo en vez de sobres de colección, y el paquete de 1,50 € trae 700
update public.settings set help = '{"photo": {"k": "dust", "n": 30}, "idea": {"k": "dust", "n": 100}, "cover": {"k": "dust", "n": 0}, "wish": {"k": "dust", "n": 0}}' where id;
update public.products set dust = 700, name = '700 de polvo' where key = 'polvo3' and dust = 600;
